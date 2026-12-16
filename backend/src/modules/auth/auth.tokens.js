import { createHash, randomBytes } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { config } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';

const issuer = 'practice-school-api';
const audience = 'practice-school-client';
const accessTokenLifetime = '15m';

function signingKey() {
  if (!config.authAccessTokenSecret) {
    throw new AppError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured');
  }

  return new TextEncoder().encode(config.authAccessTokenSecret);
}

export function assertAccessTokenConfigured() {
  signingKey();
}

export function createOpaqueToken() {
  return randomBytes(32).toString('base64url');
}

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function createAccessToken(user) {
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(accessTokenLifetime)
    .sign(signingKey());
}

export async function verifyAccessToken(token) {
  const { payload } = await jwtVerify(token, signingKey(), {
    issuer,
    audience,
    algorithms: ['HS256'],
  });

  if (typeof payload.sub !== 'string' || !['student', 'administrator'].includes(payload.role)) {
    throw new AppError(401, 'INVALID_ACCESS_TOKEN', 'Authentication is required');
  }

  return { id: payload.sub, role: payload.role };
}

export const authTokenPolicy = Object.freeze({
  accessTokenLifetime,
  refreshSessionLifetimeDays: 90,
  emailVerificationLifetimeHours: 24,
  googleFlowLifetimeMinutes: 10,
  exchangeCodeLifetimeSeconds: 90,
});
