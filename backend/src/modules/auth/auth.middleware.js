import { config } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import { verifyAccessToken } from './auth.tokens.js';

export async function requireAuthentication(req, _res, next) {
  const authorization = req.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'Authentication is required'));
    return;
  }

  try {
    req.auth = await verifyAccessToken(authorization.slice('Bearer '.length));
    next();
  } catch (error) {
    next(error);
  }
}

export function requireTrustedOrigin(req, _res, next) {
  const origin = req.get('origin');
  if (!origin || !config.corsOrigins.includes(origin)) {
    next(new AppError(403, 'UNTRUSTED_ORIGIN', 'Request origin is not allowed'));
    return;
  }

  next();
}
