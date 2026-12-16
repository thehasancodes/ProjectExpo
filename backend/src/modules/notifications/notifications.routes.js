import { Router } from 'express';
import { requireAuthentication } from '../auth/auth.middleware.js';
import * as controller from './notifications.controller.js';

const router = Router();
router.use(requireAuthentication);
router.get('/', controller.list);
router.delete('/', controller.clearAll);
router.patch('/:notificationId/read', controller.markRead);
router.delete('/:notificationId', controller.deleteOne);
export default router;
