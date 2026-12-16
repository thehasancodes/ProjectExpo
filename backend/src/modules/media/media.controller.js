import { AppError } from '../../utils/app-error.js';
import * as service from './media.service.js';
import { projectIdParamSchema, uploadRequestSchema } from './media.schemas.js';

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Request validation failed');
  }
  return result.data;
}

export async function createUpload(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const { contentLength } = parse(uploadRequestSchema, req.body);
  const upload = await service.createUpload({
    projectId,
    userId: req.auth.id,
    role: req.auth.role,
    contentLength,
  });
  res.status(201).json({ success: true, message: 'Video upload authorized', data: upload });
}

export async function completeUpload(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const media = await service.completeUpload({
    projectId,
    userId: req.auth.id,
    role: req.auth.role,
  });
  res.status(202).json({ success: true, message: 'Video processing queued', data: { media } });
}

export async function getUploadStatus(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const media = await service.getUploadStatus({
    projectId,
    userId: req.auth.id,
    role: req.auth.role,
  });
  res.status(200).json({ success: true, message: 'Video status retrieved', data: { media } });
}

export async function getPublishedMedia(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const media = await service.getPublishedMediaUrls(projectId);
  res.status(200).json({ success: true, message: 'Published media retrieved', data: { media } });
}
