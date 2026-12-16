import { and, eq, inArray } from 'drizzle-orm';
import { getDatabase } from '../../database/index.js';
import {
  projectMembers,
  projectSubmissions,
  projects,
  submissionMedia,
  users,
} from '../../database/schema.js';

export async function findOwnedPendingSubmission(projectId, userId) {
  const [row] = await getDatabase()
    .select({
      submissionId: projectSubmissions.id,
      projectId: projects.id,
      projectStatus: projects.status,
      userRole: users.role,
      userStatus: users.status,
    })
    .from(projects)
    .innerJoin(projectSubmissions, eq(projectSubmissions.projectId, projects.id))
    .innerJoin(projectMembers, and(
      eq(projectMembers.projectId, projects.id),
      eq(projectMembers.userId, userId),
      eq(projectMembers.role, 'primary_submitter'),
    ))
    .innerJoin(users, eq(users.id, userId))
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!row || row.userRole !== 'student' || row.userStatus !== 'active') return null;
  return row;
}

export async function findOwnedMedia(projectId, userId) {
  const [row] = await getDatabase()
    .select({ media: submissionMedia, projectStatus: projects.status, userRole: users.role, userStatus: users.status })
    .from(projects)
    .innerJoin(projectSubmissions, eq(projectSubmissions.projectId, projects.id))
    .innerJoin(submissionMedia, eq(submissionMedia.submissionId, projectSubmissions.id))
    .innerJoin(projectMembers, and(
      eq(projectMembers.projectId, projects.id),
      eq(projectMembers.userId, userId),
      eq(projectMembers.role, 'primary_submitter'),
    ))
    .innerJoin(users, eq(users.id, userId))
    .where(eq(projects.id, projectId))
    .limit(1);

  return row ?? null;
}

export async function findMediaById(mediaId) {
  const [row] = await getDatabase().select().from(submissionMedia)
    .where(eq(submissionMedia.id, mediaId))
    .limit(1);
  return row ?? null;
}

export async function prepareUpload({ submissionId, objectKey, expectedSizeBytes, uploadExpiresAt }) {
  return getDatabase().transaction(async (tx) => {
    const [existing] = await tx.select().from(submissionMedia)
      .where(eq(submissionMedia.submissionId, submissionId))
      .limit(1)
      .for('update');

    if (!existing) {
      const [created] = await tx.insert(submissionMedia).values({
        submissionId,
        originalObjectKey: objectKey,
        expectedSizeBytes,
        uploadExpiresAt,
      }).returning();
      return { media: created, replacedKeys: [] };
    }

    if (existing.status === 'uploading' && existing.uploadExpiresAt > new Date()) {
      if (existing.expectedSizeBytes !== expectedSizeBytes) return { conflict: true };
      return { media: existing, replacedKeys: [] };
    }

    if (existing.status !== 'uploading' && existing.status !== 'failed') {
      return { conflict: true };
    }

    const replacedKeys = [
      existing.originalObjectKey,
      existing.previewObjectKey,
      existing.thumbnailObjectKey,
    ].filter(Boolean);
    const [updated] = await tx.update(submissionMedia).set({
      status: 'uploading',
      originalObjectKey: objectKey,
      previewObjectKey: null,
      thumbnailObjectKey: null,
      contentType: 'video/mp4',
      expectedSizeBytes,
      sizeBytes: null,
      durationSeconds: null,
      width: null,
      height: null,
      failureCode: null,
      uploadExpiresAt,
      processedAt: null,
      updatedAt: new Date(),
    }).where(eq(submissionMedia.id, existing.id)).returning();
    return { media: updated, replacedKeys };
  });
}

export async function markMediaQueued(mediaId, sizeBytes) {
  const [updated] = await getDatabase().update(submissionMedia).set({
    status: 'queued',
    sizeBytes,
    failureCode: null,
    updatedAt: new Date(),
  }).where(and(
    eq(submissionMedia.id, mediaId),
    eq(submissionMedia.status, 'uploading'),
  )).returning();
  return updated ?? null;
}

export async function markMediaProcessing(mediaId) {
  const [updated] = await getDatabase().update(submissionMedia).set({
    status: 'processing',
    failureCode: null,
    updatedAt: new Date(),
  }).where(and(
    eq(submissionMedia.id, mediaId),
    inArray(submissionMedia.status, ['queued', 'processing']),
  )).returning();
  return updated ?? null;
}

export async function markMediaReady(mediaId, metadata) {
  const [updated] = await getDatabase().update(submissionMedia).set({
    status: 'ready',
    previewObjectKey: metadata.previewObjectKey,
    thumbnailObjectKey: metadata.thumbnailObjectKey,
    durationSeconds: metadata.durationSeconds,
    width: metadata.width,
    height: metadata.height,
    processedAt: new Date(),
    failureCode: null,
    updatedAt: new Date(),
  }).where(eq(submissionMedia.id, mediaId)).returning();
  return updated ?? null;
}

export async function markMediaFailed(mediaId, failureCode) {
  const [updated] = await getDatabase().update(submissionMedia).set({
    status: 'failed',
    failureCode,
    updatedAt: new Date(),
  }).where(eq(submissionMedia.id, mediaId)).returning();
  return updated ?? null;
}

export async function getPublishedMedia(projectId) {
  const [row] = await getDatabase()
    .select({ media: submissionMedia })
    .from(projects)
    .innerJoin(projectSubmissions, eq(projectSubmissions.projectId, projects.id))
    .innerJoin(submissionMedia, eq(submissionMedia.submissionId, projectSubmissions.id))
    .where(and(eq(projects.id, projectId), eq(projects.status, 'published'), eq(submissionMedia.status, 'ready')))
    .limit(1);
  return row?.media ?? null;
}

export async function getPendingReviewMedia(projectId) {
  const [row] = await getDatabase()
    .select({ media: submissionMedia })
    .from(projects)
    .innerJoin(projectSubmissions, eq(projectSubmissions.projectId, projects.id))
    .innerJoin(submissionMedia, eq(submissionMedia.submissionId, projectSubmissions.id))
    .where(and(eq(projects.id, projectId), eq(projects.status, 'pending_review'), eq(submissionMedia.status, 'ready')))
    .limit(1);
  return row?.media ?? null;
}
