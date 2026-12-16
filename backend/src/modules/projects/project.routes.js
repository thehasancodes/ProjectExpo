import { Router } from 'express';
import { requireAuthentication } from '../auth/auth.middleware.js';
import * as controller from './project.controller.js';

const router = Router();

router.get('/', controller.listPublishedProjects);
router.get('/mine', requireAuthentication, controller.listMyProjects);
router.get('/:projectId', controller.getPublishedProject);
router.post('/', requireAuthentication, controller.submitProject);

export default router;
