import { config } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import * as service from './auth.service.js';
import {
  emailSchemaBody,
  exchangeSchema,
  loginSchema,
  registerSchema,
  verificationSchema,
} from './auth.schemas.js';

const refreshCookie = 'refresh_token';
const refreshCookieOptions = {
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: config.authCookieSameSite,
  path: '/api/v1/auth',
};

function parseBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Request validation failed');
  }
  return result.data;
}

function sessionMetadata(req) {
  return {
    userAgent: req.get('user-agent'),
    ipAddress: req.ip,
  };
}

function setRefreshCookie(res, token, expiresAt) {
  res.cookie(refreshCookie, token, {
    ...refreshCookieOptions,
    expires: expiresAt,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(refreshCookie, refreshCookieOptions);
}

function stateCookieName(state) {
  return `google_oauth_state_${state}`;
}

function setGoogleStateCookie(res, state, value) {
  res.cookie(stateCookieName(state), value, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/api/v1/auth/google/callback',
    maxAge: 10 * 60 * 1000,
  });
}

function clearGoogleStateCookie(res, state) {
  res.clearCookie(stateCookieName(state), {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/api/v1/auth/google/callback',
  });
}

function parseGoogleFlowCookie(value) {
  if (typeof value !== 'string' || value.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(value)) {
    return undefined;
  }

  try {
    const data = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    if (
      typeof data.nonce === 'string'
      && /^[A-Za-z0-9_-]{43}$/.test(data.nonce)
      && typeof data.codeVerifier === 'string'
      // RFC 7636 permits ALPHA / DIGIT / "-" / "." / "_" / "~".
      && /^[A-Za-z0-9._~-]{43,128}$/.test(data.codeVerifier)
    ) {
      return data;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

function frontendCallbackUrl(params, fragment = false) {
  const url = new URL(config.frontendAuthCallbackUrl);
  for (const [key, value] of Object.entries(params)) {
    if (value) {
      if (fragment) {
        url.hash = new URLSearchParams({ [key]: value }).toString();
      } else {
        url.searchParams.set(key, value);
      }
    }
  }
  return url.toString();
}

export async function register(req, res) {
  const result = await service.register(parseBody(registerSchema, req.body));
  res.status(202).json({
    success: true,
    message: 'If registration is available, a verification email will be sent',
    data: result,
  });
}

export async function resendVerification(req, res) {
  const { email } = parseBody(emailSchemaBody, req.body);
  await service.resendVerification(email);
  res.status(202).json({
    success: true,
    message: 'If the account needs verification, instructions will be sent',
    data: { accepted: true },
  });
}

export async function verifyEmail(req, res) {
  const { token } = parseBody(verificationSchema, req.body);
  const result = await service.verifyEmail(token);
  res.status(200).json({
    success: true,
    message: 'Email verified',
    data: result,
  });
}

export async function login(req, res) {
  const session = await service.login(parseBody(loginSchema, req.body), sessionMetadata(req));
  setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
  res.status(200).json({
    success: true,
    message: 'Signed in',
    data: { accessToken: session.accessToken, user: session.user },
  });
}

export async function refresh(req, res) {
  const token = req.cookies?.[refreshCookie];
  if (!token) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required');

  try {
    const session = await service.refresh(token);
    setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
    res.status(200).json({
      success: true,
      message: 'Session refreshed',
      data: { accessToken: session.accessToken, user: session.user },
    });
  } catch (error) {
    clearRefreshCookie(res);
    throw error;
  }
}

export async function logout(req, res) {
  await service.logout(req.cookies?.[refreshCookie]);
  clearRefreshCookie(res);
  res.status(200).json({
    success: true,
    message: 'Signed out',
    data: { loggedOut: true },
  });
}

export async function googleLogin(_req, res) {
  const flow = await service.startGoogleLogin();
  setGoogleStateCookie(res, flow.state, flow.cookieValue);
  res.redirect(flow.url);
}

export async function googleLink(req, res) {
  const flow = await service.startGoogleLink(req.auth.id);
  setGoogleStateCookie(res, flow.state, flow.cookieValue);
  res.status(200).json({
    success: true,
    message: 'Continue to Google to link your account',
    data: { authorizationUrl: flow.url },
  });
}

export async function googleCallback(req, res) {
  const { state, code, error: providerError } = req.query;
  const parsedState = typeof state === 'string' && /^[A-Za-z0-9_-]{43}$/.test(state)
    ? state
    : undefined;
  const flowSecrets = parsedState
    ? parseGoogleFlowCookie(req.cookies?.[stateCookieName(parsedState)])
    : undefined;

  if (parsedState) clearGoogleStateCookie(res, parsedState);

  const callbackFailure = providerError
    ? 'provider_error'
    : !parsedState
      ? 'invalid_state'
      : typeof code !== 'string' || code.length > 4096
        ? 'missing_or_invalid_code'
        : !flowSecrets
          ? 'missing_or_invalid_state_cookie'
          : undefined;

  if (callbackFailure) {
    req.log.warn(
      {
        event: 'google_auth_callback_rejected',
        reason: callbackFailure,
        providerError: ['access_denied', 'invalid_request', 'redirect_uri_mismatch', 'unauthorized_client'].includes(providerError)
          ? providerError
          : providerError ? 'other' : undefined,
        stateCookiePresent: Boolean(parsedState && req.cookies?.[stateCookieName(parsedState)]),
      },
      'Google authorization callback was rejected',
    );
    res.redirect(frontendCallbackUrl({ error: 'google_auth_failed' }));
    return;
  }

  try {
    const result = await service.createGoogleCallbackResult({
      state: parsedState,
      code,
      ...flowSecrets,
    });
    if (result.linked) {
      res.redirect(frontendCallbackUrl({ result: 'google_linked' }));
      return;
    }

    res.redirect(frontendCallbackUrl({ code: result.code }, true));
  } catch (error) {
    req.log.warn(
      { event: 'google_auth_callback_failed', code: error.code ?? 'AUTH_FAILED' },
      'Google authentication failed',
    );
    res.redirect(frontendCallbackUrl({ error: 'google_auth_failed' }));
  }
}

export async function googleExchange(req, res) {
  const { code } = parseBody(exchangeSchema, req.body);
  const session = await service.exchangeGoogleCode(code, sessionMetadata(req));
  setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
  res.status(200).json({
    success: true,
    message: 'Signed in',
    data: { accessToken: session.accessToken, user: session.user },
  });
}
