import { z } from 'zod';
import { AppError } from '../../utils/app-error.js';
import * as service from './admin.service.js';
import * as mediaService from '../media/media.service.js';
import {
  adminProjectsQuerySchema,
  projectIdParamSchema,
  reviewDecisionSchema,
  transferOwnershipSchema,
  accountStatusSchema,
} from './admin.schemas.js';

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Request validation failed');
  }
  return result.data;
}

export async function listPendingProjects(req, res) {
  const pagination = parse(adminProjectsQuerySchema, req.query);
  const projects = await service.listAdminProjects(pagination);
  res.status(200).json({ success: true, message: 'Pending projects retrieved', data: { projects, pagination } });
}

export async function getPendingProjectMedia(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const media = await mediaService.getPendingReviewMediaUrls(projectId);
  res.status(200).json({ success: true, message: 'Review media retrieved', data: { media } });
}

export async function reviewProject(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const input = parse(reviewDecisionSchema, req.body);
  const result = await service.reviewProject({
    projectId,
    reviewerId: req.auth.id,
    decision: input.decision,
    reason: input.reason,
  });
  res.status(200).json({ success: true, message: 'Project review saved', data: { review: result } });
}

export async function unpublishProject(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const result = await service.unpublishProject({ projectId, actorId: req.auth.id });
  res.status(200).json({ success: true, message: 'Project unpublished', data: { project: result.project } });
}

export async function republishProject(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const result = await service.republishProject({ projectId, actorId: req.auth.id });
  res.status(200).json({ success: true, message: 'Project republished', data: { project: result.project } });
}

export async function permanentlyDeleteProject(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const result = await service.permanentlyDeleteUnpublishedProject({ projectId, actorId: req.auth.id });
  res.status(200).json({ success: true, message: 'Unpublished project permanently deleted', data: { deletion: result } });
}

export async function transferOwnership(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const { targetUserId } = parse(transferOwnershipSchema, req.body);
  const result = await service.transferProjectOwnership({ projectId, targetUserId, actorId: req.auth.id });
  res.status(200).json({ success: true, message: 'Project ownership transferred', data: { transfer: result } });
}

export async function setAccountStatus(req, res) {
  const { userId } = parse(z.object({ userId: z.uuid() }), req.params);
  const { status } = parse(accountStatusSchema, req.body);
  const result = await service.setAccountStatus({ userId, status, actorId: req.auth.id });
  res.status(200).json({ success: true, message: 'Account status updated', data: { user: result.user } });
}
