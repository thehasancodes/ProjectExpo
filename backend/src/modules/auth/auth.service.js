import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { config } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/app-error.js';
import {
  assertEmailDeliveryConfigured,
  sendVerificationEmail,
} from './auth.mailer.js';
import * as repository from './auth.repository.js';
import {
  authTokenPolicy,
  assertAccessTokenConfigured,
  createAccessToken,
  createOpaqueToken,
  hashToken,
} from './auth.tokens.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
let dummyPasswordHash;

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    emailVerified: Boolean(user.emailVerifiedAt),
  };
}

function isUniqueViolation(error) {
  return error?.code === '23505';
}

function googleClient() {
  if (!config.google) {
    throw new AppError(503, 'GOOGLE_AUTH_NOT_CONFIGURED', 'Google sign-in is not configured');
  }

  return new OAuth2Client(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri,
  );
}

async function issueSession(user, metadata) {
  const accessToken = await createAccessToken(user);
  const refreshToken = createOpaqueToken();
  const expiresAt = new Date(Date.now() + authTokenPolicy.refreshSessionLifetimeDays * DAY_MS);
  await repository.createSession({
    userId: user.id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
    userAgent: metadata.userAgent?.slice(0, 512),
    ipAddress: metadata.ipAddress?.slice(0, 64),
  });

  return {
    accessToken,
    refreshToken,
    refreshExpiresAt: expiresAt,
    user: publicUser(user),
  };
}

export async function register({ name, email, password }) {
  assertAccessTokenConfigured();
  assertEmailDeliveryConfigured();

  const token = createOpaqueToken();
  let user;

  try {
    user = await repository.createPendingAccount({
      name,
      email,
      passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
      tokenHash: hashToken(token),
      tokenExpiresAt: new Date(Date.now() + authTokenPolicy.emailVerificationLifetimeHours * 60 * MINUTE_MS),
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { accepted: true };
    }
    throw error;
  }

  try {
    await sendVerificationEmail({ email, name, token });
  } catch (error) {
    logger.error({ err: error, userId: user.id }, 'Verification email delivery failed');
  }

  return { accepted: true };
}

export async function resendVerification(email) {
  assertAccessTokenConfigured();
  assertEmailDeliveryConfigured();
  const token = createOpaqueToken();
  const user = await repository.createVerificationToken(
    email,
    hashToken(token),
    new Date(Date.now() + authTokenPolicy.emailVerificationLifetimeHours * 60 * MINUTE_MS),
  );

  if (user) {
    try {
      await sendVerificationEmail({ email, name: user.name, token });
    } catch (error) {
      logger.error({ err: error, userId: user.id }, 'Verification email delivery failed');
    }
  }

  return { accepted: true };
}

export async function verifyEmail(token) {
  assertAccessTokenConfigured();
  const user = await repository.consumeVerificationToken(hashToken(token), new Date());
  if (!user) {
    throw new AppError(400, 'INVALID_VERIFICATION_TOKEN', 'The verification link is invalid or expired');
  }

  return { verified: true };
}

export async function login({ email, password }, metadata) {
  const account = await repository.findPasswordAccount(email);
  if (!account) {
    dummyPasswordHash ??= await argon2.hash(randomBytes(32).toString('hex'), {
      type: argon2.argon2id,
    });
    await argon2.verify(dummyPasswordHash, password);
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  if (!(await argon2.verify(account.identity.passwordHash, password))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }

  if (account.user.status === 'pending_email_verification') {
    throw new AppError(403, 'EMAIL_VERIFICATION_REQUIRED', 'Verify your email before signing in');
  }
  if (account.user.status !== 'active') {
    throw new AppError(403, 'ACCOUNT_UNAVAILABLE', 'This account is unavailable');
  }

  return issueSession(account.user, metadata);
}

export async function refresh(token) {
  assertAccessTokenConfigured();
  const nextToken = createOpaqueToken();
  const result = await repository.rotateSessionToken(
    hashToken(token),
    hashToken(nextToken),
    new Date(),
  );

  if (result.status === 'reused') {
    logger.warn({ event: 'refresh_token_reuse_detected' }, 'Refresh session revoked after token reuse');
    throw new AppError(401, 'REFRESH_TOKEN_REUSED', 'Refresh session has been revoked');
  }
  if (result.status !== 'rotated') {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Authentication is required');
  }

  return {
    accessToken: await createAccessToken(result.user),
    refreshToken: nextToken,
    refreshExpiresAt: result.session.expiresAt,
    user: publicUser(result.user),
  };
}

export async function logout(token) {
  if (token) {
    await repository.revokeSessionByToken(hashToken(token), new Date());
  }
  return { loggedOut: true };
}

export async function beginGoogleFlow(intent, userId) {
  assertAccessTokenConfigured();
  const client = googleClient();
  const state = createOpaqueToken();
  const nonce = createOpaqueToken();
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync();
  const expiresAt = new Date(Date.now() + authTokenPolicy.googleFlowLifetimeMinutes * MINUTE_MS);

  await repository.createAuthFlow({
    stateHash: hashToken(state),
    nonceHash: hashToken(nonce),
    intent,
    userId,
    expiresAt,
  });

  return {
    state,
    cookieValue: Buffer.from(JSON.stringify({ nonce, codeVerifier })).toString('base64url'),
    url: client.generateAuthUrl({
      access_type: 'online',
      prompt: 'select_account',
      response_type: 'code',
      scope: ['openid', 'email', 'profile'],
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    }),
  };
}

export async function completeGoogleFlow({ state, code, nonce, codeVerifier }) {
  const flow = await repository.consumeAuthFlow(hashToken(state), new Date());
  if (!flow) throw new AppError(400, 'INVALID_GOOGLE_FLOW', 'Google sign-in could not be completed');
  if (flow.nonceHash !== hashToken(nonce)) {
    throw new AppError(400, 'INVALID_GOOGLE_FLOW', 'Google sign-in could not be completed');
  }

  const client = googleClient();
  const { tokens } = await client.getToken({ code, codeVerifier });
  if (!tokens.id_token) throw new AppError(401, 'INVALID_GOOGLE_IDENTITY', 'Google identity could not be verified');

  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: config.google.clientId,
  });
  const identity = ticket.getPayload();

  if (
    !identity?.sub
    || !identity.email
    || identity.email_verified !== true
    || identity.nonce !== nonce
  ) {
    throw new AppError(401, 'INVALID_GOOGLE_IDENTITY', 'Google identity could not be verified');
  }

  const email = identity.email.trim().toLowerCase();

  if (flow.intent === 'link') {
    const result = await repository.linkGoogleIdentity(flow.userId, {
      providerSubject: identity.sub,
      email,
    });
    if (result.status === 'identity_in_use') {
      throw new AppError(409, 'GOOGLE_IDENTITY_IN_USE', 'This Google account is linked to another account');
    }
    if (result.status === 'provider_already_linked') {
      throw new AppError(409, 'GOOGLE_PROVIDER_ALREADY_LINKED', 'A Google account is already linked');
    }
    if (result.status === 'invalid_user') {
      throw new AppError(401, 'ACCOUNT_UNAVAILABLE', 'The account could not be authenticated');
    }
    return { linked: true };
  }

  let account = await repository.findGoogleAccount(identity.sub);
  if (account) {
    if (account.user.status !== 'active') {
      throw new AppError(403, 'ACCOUNT_UNAVAILABLE', 'This account is unavailable');
    }
    return { user: account.user };
  }

  const existingUser = await repository.findUserByEmail(email);
  if (existingUser) {
    throw new AppError(
      409,
      'ACCOUNT_LINK_REQUIRED',
      'Sign in with your existing method, then link Google from your account settings',
    );
  }

  try {
    const user = await repository.createGoogleAccount({
      name: identity.name?.trim() || email,
      email,
      providerSubject: identity.sub,
    });
    return { user };
  } catch (error) {
    if (isUniqueViolation(error)) {
      account = await repository.findGoogleAccount(identity.sub);
      if (account?.user.status === 'active') return { user: account.user };
      throw new AppError(409, 'ACCOUNT_LINK_REQUIRED', 'Sign in with your existing method, then link Google');
    }
    throw error;
  }
}

export async function createGoogleExchangeCode(userId) {
  const code = createOpaqueToken();
  await repository.createExchangeCode(
    userId,
    hashToken(code),
    new Date(Date.now() + authTokenPolicy.exchangeCodeLifetimeSeconds * 1000),
  );
  return code;
}

export async function exchangeGoogleCode(code, metadata) {
  assertAccessTokenConfigured();
  const user = await repository.consumeExchangeCode(hashToken(code), new Date());
  if (!user) throw new AppError(400, 'INVALID_EXCHANGE_CODE', 'Google sign-in could not be completed');
  return issueSession(user, metadata);
}

export async function startGoogleLogin() {
  return beginGoogleFlow('login', undefined);
}

export async function startGoogleLink(userId) {
  return beginGoogleFlow('link', userId);
}

export async function createGoogleCallbackResult(params) {
  const result = await completeGoogleFlow(params);
  if (result.linked) return { linked: true };
  const code = await createGoogleExchangeCode(result.user.id);
  return { code };
}
