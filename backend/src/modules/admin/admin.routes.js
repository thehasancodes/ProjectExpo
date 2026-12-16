import { Router } from 'express';
import { requireAuthentication } from '../auth/auth.middleware.js';
import { requireActiveAdministrator } from './admin.middleware.js';
import * as controller from './admin.controller.js';

const router = Router();

router.use(requireAuthentication, requireActiveAdministrator);
router.get('/projects', controller.listPendingProjects);
router.get('/projects/:projectId/media', controller.getPendingProjectMedia);
router.post('/projects/:projectId/review', controller.reviewProject);
router.post('/projects/:projectId/unpublish', controller.unpublishProject);
router.post('/projects/:projectId/republish', controller.republishProject);
router.delete('/projects/:projectId', controller.permanentlyDeleteProject);
router.post('/projects/:projectId/transfer-ownership', controller.transferOwnership);
router.patch('/users/:userId/status', controller.setAccountStatus);

export default router;
