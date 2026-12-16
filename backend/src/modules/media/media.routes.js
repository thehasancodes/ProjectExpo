import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAuthentication } from '../auth/auth.middleware.js';
import * as controller from './media.controller.js';

const router = Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(_req, res) {
    res.status(429).json({
      success: false,
      message: 'Too many media requests',
      errors: [{ code: 'RATE_LIMITED' }],
    });
  },
});

router.post('/projects/:projectId/media/upload', uploadLimiter, requireAuthentication, controller.createUpload);
router.post('/projects/:projectId/media/complete', uploadLimiter, requireAuthentication, controller.completeUpload);
router.get('/projects/:projectId/media/status', requireAuthentication, controller.getUploadStatus);
router.get('/projects/:projectId/media', controller.getPublishedMedia);

export default router;
