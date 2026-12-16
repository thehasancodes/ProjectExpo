import { randomUUID } from 'node:crypto';
import { config } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/app-error.js';
import * as repository from './media.repository.js';
import { getMediaQueue } from './media.queue.js';
import {
  createPrivateDownloadUrl,
  createVideoUploadForm,
  deleteObject,
  inspectStoredObject,
} from './media.storage.js';

const uploadLifetimeSeconds = 10 * 60;

function assertStudentPrincipal(role) {
  if (role !== 'student') {
    throw new AppError(403, 'STUDENT_ACCOUNT_REQUIRED', 'An active student account is required');
  }
}

async function deleteReplacedObjects(keys, mediaId) {
  for (const key of keys) {
    try {
      await deleteObject(key);
    } catch (error) {
      logger.warn({ event: 'media_old_object_cleanup_failed', mediaId, code: error?.name ?? 'STORAGE_ERROR' }, 'Old media object cleanup failed');
    }
  }
}

export async function createUpload({ projectId, userId, role, contentLength }) {
  assertStudentPrincipal(role);
  if (!Number.isInteger(contentLength) || contentLength < 1 || contentLength > config.mediaMaxUploadBytes) {
    throw new AppError(400, 'MEDIA_SIZE_INVALID', 'The video size is outside the allowed range');
  }

  const owned = await repository.findOwnedPendingSubmission(projectId, userId);
  if (!owned || owned.projectStatus !== 'pending_review') {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }

  const mediaId = randomUUID();
  const uploadExpiresAt = new Date(Date.now() + uploadLifetimeSeconds * 1000);
  const objectKey = `original/${owned.submissionId}/${mediaId}.mp4`;
  const prepared = await repository.prepareUpload({
    submissionId: owned.submissionId,
    objectKey,
    expectedSizeBytes: contentLength,
    uploadExpiresAt,
  });
  if (prepared.conflict) {
    throw new AppError(409, 'MEDIA_ALREADY_PROCESSING', 'A video is already uploaded or being processed for this project');
  }

  if (prepared.replacedKeys.length) {
    await deleteReplacedObjects(prepared.replacedKeys, prepared.media.id);
  }

  const form = await createVideoUploadForm({
    key: prepared.media.originalObjectKey,
    expectedSizeBytes: prepared.media.expectedSizeBytes,
    maxSizeBytes: config.mediaMaxUploadBytes,
    expiresInSeconds: uploadLifetimeSeconds,
  });

  return {
    mediaId: prepared.media.id,
    uploadUrl: form.url,
    uploadFields: form.fields,
    expiresAt: prepared.media.uploadExpiresAt,
    maxSizeBytes: config.mediaMaxUploadBytes,
  };
}

function publicMediaStatus(row) {
  return {
    id: row.id,
    status: row.status,
    expectedSizeBytes: row.expectedSizeBytes,
    sizeBytes: row.sizeBytes,
    durationSeconds: row.durationSeconds,
    width: row.width,
    height: row.height,
    failureCode: row.failureCode,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    processedAt: row.processedAt,
  };
}

export async function completeUpload({ projectId, userId, role }) {
  assertStudentPrincipal(role);
  const owned = await repository.findOwnedMedia(projectId, userId);
  if (!owned || owned.userRole !== 'student' || owned.userStatus !== 'active') {
    throw new AppError(404, 'PROJECT_MEDIA_NOT_FOUND', 'Project media not found');
  }

  const { media, projectStatus } = owned;
  if (projectStatus !== 'pending_review') {
    throw new AppError(409, 'PROJECT_NOT_PENDING', 'Video upload is closed for this project');
  }
  if (media.status === 'ready' || media.status === 'processing') {
    return publicMediaStatus(media);
  }
  if (media.status === 'failed') {
    throw new AppError(409, 'MEDIA_PROCESSING_FAILED', 'Request a new upload to replace the failed video');
  }
  if (media.status === 'uploading' && media.uploadExpiresAt <= new Date()) {
    throw new AppError(410, 'MEDIA_UPLOAD_EXPIRED', 'The upload authorization expired; request a new upload');
  }

  const storedObject = await inspectStoredObject(media.originalObjectKey);
  if (!storedObject) {
    throw new AppError(409, 'MEDIA_UPLOAD_INCOMPLETE', 'The video has not reached object storage');
  }
  if (
    storedObject.ContentLength !== media.expectedSizeBytes
    || storedObject.ContentType !== 'video/mp4'
    || storedObject.ContentLength > config.mediaMaxUploadBytes
  ) {
    await repository.markMediaFailed(media.id, 'UPLOAD_METADATA_INVALID');
    throw new AppError(400, 'MEDIA_UPLOAD_INVALID', 'The uploaded video did not match the authorized upload');
  }

  if (media.status === 'uploading') {
    await repository.markMediaQueued(media.id, storedObject.ContentLength);
  }

  try {
    await getMediaQueue().add('process-video', { mediaId: media.id }, { jobId: `media-${media.id}` });
  } catch (error) {
    logger.error({ event: 'media_job_enqueue_failed', mediaId: media.id, code: error?.code ?? 'QUEUE_ERROR' }, 'Media job could not be queued');
    throw new AppError(503, 'MEDIA_QUEUE_UNAVAILABLE', 'Video processing is temporarily unavailable; retry completion');
  }

  const current = await repository.findMediaById(media.id);
  return publicMediaStatus(current);
}

export async function getUploadStatus({ projectId, userId, role }) {
  assertStudentPrincipal(role);
  const owned = await repository.findOwnedMedia(projectId, userId);
  if (!owned || owned.userRole !== 'student' || owned.userStatus !== 'active') {
    throw new AppError(404, 'PROJECT_MEDIA_NOT_FOUND', 'Project media not found');
  }
  return publicMediaStatus(owned.media);
}

export async function getPublishedMediaUrls(projectId) {
  const media = await repository.getPublishedMedia(projectId);
  if (!media) throw new AppError(404, 'PROJECT_MEDIA_NOT_FOUND', 'Project media not found');

  const [videoUrl, previewUrl, thumbnailUrl] = await Promise.all([
    createPrivateDownloadUrl(media.originalObjectKey),
    createPrivateDownloadUrl(media.previewObjectKey),
    createPrivateDownloadUrl(media.thumbnailObjectKey),
  ]);
  return {
    videoUrl,
    previewUrl,
    thumbnailUrl,
    expiresInSeconds: 300,
    durationSeconds: media.durationSeconds,
    width: media.width,
    height: media.height,
  };
}

export async function getPendingReviewMediaUrls(projectId) {
  const media = await repository.getPendingReviewMedia(projectId);
  if (!media) throw new AppError(404, 'PROJECT_MEDIA_NOT_FOUND', 'Ready review media not found');
  const [videoUrl, previewUrl, thumbnailUrl] = await Promise.all([
    createPrivateDownloadUrl(media.originalObjectKey),
    createPrivateDownloadUrl(media.previewObjectKey),
    createPrivateDownloadUrl(media.thumbnailObjectKey),
  ]);
  return {
    videoUrl, previewUrl, thumbnailUrl, expiresInSeconds: 300,
    durationSeconds: media.durationSeconds, width: media.width, height: media.height,
  };
}
