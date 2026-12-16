import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as controller from './auth.controller.js';
import { requireAuthentication, requireTrustedOrigin } from './auth.middleware.js';

const router = Router();

function rateLimitResponse(_req, res) {
  res.status(429).json({
    success: false,
    message: 'Too many authentication attempts',
    errors: [{ code: 'RATE_LIMITED' }],
  });
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: rateLimitResponse,
});

const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: rateLimitResponse,
});

const verificationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: rateLimitResponse,
});

const googleLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: rateLimitResponse,
});

router.post('/register', registrationLimiter, requireTrustedOrigin, controller.register);
router.post('/login', loginLimiter, requireTrustedOrigin, controller.login);
router.post('/email/verify', verificationLimiter, requireTrustedOrigin, controller.verifyEmail);
router.post('/email/resend', verificationLimiter, requireTrustedOrigin, controller.resendVerification);
router.post('/refresh', requireTrustedOrigin, controller.refresh);
router.post('/logout', requireTrustedOrigin, controller.logout);
router.get('/google/login', googleLimiter, controller.googleLogin);
router.get('/google/callback', controller.googleCallback);
router.post('/google/link', googleLimiter, requireTrustedOrigin, requireAuthentication, controller.googleLink);
router.post('/google/exchange', googleLimiter, requireTrustedOrigin, controller.googleExchange);

export default router;
