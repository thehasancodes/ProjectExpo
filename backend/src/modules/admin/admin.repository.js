import { and, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { getDatabase } from '../../database/index.js';
import { createNotification } from '../notifications/notifications.repository.js';
import {
  auditLogs,
  authIdentities,
  emailOutbox,
  notifications,
  projectMembers,
  projectSubmissions,
  projects,
  reviewHistory,
  refreshSessions,
  submissionMedia,
  users,
} from '../../database/schema.js';

export async function listAdminProjects({ status = 'pending_review', limit, offset }) {
  const rows = await getDatabase()
    .select({
      projectId: projects.id,
      projectStatus: projects.status,
      projectCreatedAt: projects.createdAt,
      submissionId: projectSubmissions.id,
      title: projectSubmissions.title,
      description: projectSubmissions.description,
      technologyStack: projectSubmissions.technologyStack,
      githubUrl: projectSubmissions.githubUrl,
      hostedUrl: projectSubmissions.hostedUrl,
      submittedAt: projectSubmissions.submittedAt,
      submitterName: projectMembers.name,
      submitterEmail: users.email,
      mediaStatus: submissionMedia.status,
      mediaSizeBytes: submissionMedia.sizeBytes,
      mediaDurationSeconds: submissionMedia.durationSeconds,
    })
    .from(projects)
    .innerJoin(projectSubmissions, eq(projectSubmissions.projectId, projects.id))
    .innerJoin(projectMembers, and(
      eq(projectMembers.projectId, projects.id),
      eq(projectMembers.role, 'primary_submitter'),
    ))
    .innerJoin(users, eq(users.id, projectMembers.userId))
    .leftJoin(submissionMedia, eq(submissionMedia.submissionId, projectSubmissions.id))
    .where(eq(projects.status, status))
    .orderBy(projects.createdAt, projects.id)
    .limit(limit)
    .offset(offset);

  if (rows.length === 0) return [];
  const members = await getDatabase()
    .select({ projectId: projectMembers.projectId, userId: projectMembers.userId, role: projectMembers.role, name: projectMembers.name, email: projectMembers.email })
    .from(projectMembers)
    .where(inArray(projectMembers.projectId, rows.map((row) => row.projectId)))
    .orderBy(projectMembers.createdAt);
  const membersByProject = new Map();
  for (const member of members) {
    const list = membersByProject.get(member.projectId) ?? [];
    list.push(member);
    membersByProject.set(member.projectId, list);
  }

  return rows.map((row) => ({
    id: row.projectId,
    status: row.projectStatus,
    createdAt: row.projectCreatedAt,
    submission: {
      id: row.submissionId,
      title: row.title,
      description: row.description,
      technologyStack: row.technologyStack,
      githubUrl: row.githubUrl,
      hostedUrl: row.hostedUrl,
      submittedAt: row.submittedAt,
      submitter: { name: row.submitterName, email: row.submitterEmail },
      team: membersByProject.get(row.projectId) ?? [],
    },
    media: {
      status: row.mediaStatus ?? 'not_uploaded',
      sizeBytes: row.mediaSizeBytes,
      durationSeconds: row.mediaDurationSeconds,
    },
  }));
}

export async function listPendingProjects(pagination) {
  return listAdminProjects({ ...pagination, status: 'pending_review' });
}

export async function reviewProject({ projectId, reviewerId, decision, reason }) {
  return getDatabase().transaction(async (tx) => {
    const [project] = await tx.select().from(projects)
      .where(eq(projects.id, projectId))
      .limit(1)
      .for('update');
    if (!project) return { status: 'not_found' };
    if (project.status !== 'pending_review') return { status: 'invalid_transition', currentStatus: project.status };

    const [submission] = await tx.select({ id: projectSubmissions.id, title: projectSubmissions.title })
      .from(projectSubmissions)
      .where(eq(projectSubmissions.projectId, projectId))
      .limit(1);
    if (!submission) return { status: 'not_found' };

    if (decision === 'approved') {
      const [media] = await tx.select({ status: submissionMedia.status })
        .from(submissionMedia)
        .where(eq(submissionMedia.submissionId, submission.id))
        .limit(1);
      if (media?.status !== 'ready') return { status: 'video_not_ready' };
    }

    const nextStatus = decision === 'approved' ? 'published' : 'rejected';
    const [updated] = await tx.update(projects).set({ status: nextStatus, updatedAt: new Date() })
      .where(and(eq(projects.id, projectId), eq(projects.status, 'pending_review')))
      .returning();
    if (!updated) return { status: 'invalid_transition', currentStatus: project.status };

    await tx.insert(reviewHistory).values({
      submissionId: submission.id,
      reviewerId,
      decision,
      reason: decision === 'rejected' ? reason : null,
    });
    await tx.insert(auditLogs).values({
      actorId: reviewerId,
      action: `project.${decision}`,
      resourceType: 'project',
      resourceId: projectId,
      metadata: { decision, ...(decision === 'rejected' ? { reason } : {}) },
    });

    const [submitter] = await tx.select({ userId: users.id, email: users.email })
      .from(projectMembers)
      .innerJoin(users, eq(users.id, projectMembers.userId))
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.role, 'primary_submitter')))
      .limit(1);
    if (submitter) {
      const message = decision === 'approved'
        ? `Your project “${submission.title}” was approved and is now published.`
        : `Your project “${submission.title}” was rejected. Reason: ${reason}`;
      await createNotification(tx, {
        userId: submitter.userId,
        projectId,
        eventType: decision === 'approved' ? 'project_approved' : 'project_rejected',
        title: decision === 'approved' ? 'Project approved' : 'Project review outcome',
        message,
        email: { recipient: submitter.email },
      });
    }

    return { status: 'reviewed', project: updated, decision, reason: decision === 'rejected' ? reason : null };
  });
}

export async function unpublishProject({ projectId, actorId }) {
  return getDatabase().transaction(async (tx) => {
    const [project] = await tx.select().from(projects)
      .where(eq(projects.id, projectId))
      .limit(1)
      .for('update');
    if (!project) return { status: 'not_found' };
    if (project.status !== 'published') return { status: 'invalid_transition', currentStatus: project.status };

    const [updated] = await tx.update(projects).set({ status: 'unpublished', updatedAt: new Date() })
      .where(and(eq(projects.id, projectId), eq(projects.status, 'published')))
      .returning();
    if (!updated) return { status: 'invalid_transition', currentStatus: project.status };

    await tx.insert(auditLogs).values({
      actorId,
      action: 'project.unpublished',
      resourceType: 'project',
      resourceId: projectId,
      metadata: { previousStatus: 'published', status: 'unpublished' },
    });
    return { status: 'unpublished', project: updated };
  });
}

export async function republishProject({ projectId, actorId }) {
  return getDatabase().transaction(async (tx) => {
    const [project] = await tx.select().from(projects)
      .where(eq(projects.id, projectId)).limit(1).for('update');
    if (!project) return { status: 'not_found' };
    if (project.status !== 'unpublished') return { status: 'invalid_transition', currentStatus: project.status };

    const [submission] = await tx.select({ id: projectSubmissions.id })
      .from(projectSubmissions).where(eq(projectSubmissions.projectId, projectId)).limit(1);
    const [media] = submission
      ? await tx.select({ status: submissionMedia.status }).from(submissionMedia)
          .where(eq(submissionMedia.submissionId, submission.id)).limit(1)
      : [];
    if (media?.status !== 'ready') return { status: 'video_not_ready' };

    const [updated] = await tx.update(projects).set({ status: 'published', updatedAt: new Date() })
      .where(and(eq(projects.id, projectId), eq(projects.status, 'unpublished'))).returning();
    if (!updated) return { status: 'invalid_transition', currentStatus: project.status };
    await tx.insert(auditLogs).values({
      actorId, action: 'project.republished', resourceType: 'project', resourceId: projectId,
      metadata: { previousStatus: 'unpublished', status: 'published' },
    });
    return { status: 'republished', project: updated };
  });
}

export async function permanentlyDeleteUnpublishedProject({ projectId, actorId, removeObject }) {
  return getDatabase().transaction(async (tx) => {
    const [project] = await tx.select().from(projects)
      .where(eq(projects.id, projectId)).limit(1).for('update');
    if (!project) return { status: 'not_found' };
    if (project.status !== 'unpublished') return { status: 'invalid_transition', currentStatus: project.status };

    const [submission] = await tx.select({ id: projectSubmissions.id, title: projectSubmissions.title })
      .from(projectSubmissions).where(eq(projectSubmissions.projectId, projectId)).limit(1);
    if (!submission) return { status: 'not_found' };
    const [media] = await tx.select().from(submissionMedia)
      .where(eq(submissionMedia.submissionId, submission.id)).limit(1);
    const objectKeys = [media?.originalObjectKey, media?.previewObjectKey, media?.thumbnailObjectKey]
      .filter((key) => typeof key === 'string' && key.length > 0);

    // Keep the project row locked until storage and database deletion finish so it
    // cannot be republished while its media is being removed. S3 deletes are idempotent.
    await Promise.all(objectKeys.map((key) => removeObject(key)));

    const projectNotifications = await tx.select({ id: notifications.id }).from(notifications)
      .where(eq(notifications.projectId, projectId));
    const notificationIds = projectNotifications.map((notice) => notice.id);
    if (notificationIds.length) {
      await tx.delete(emailOutbox).where(inArray(emailOutbox.notificationId, notificationIds));
      await tx.delete(notifications).where(inArray(notifications.id, notificationIds));
    }
    await tx.delete(reviewHistory).where(eq(reviewHistory.submissionId, submission.id));
    if (media) await tx.delete(submissionMedia).where(eq(submissionMedia.id, media.id));
    await tx.delete(projectMembers).where(eq(projectMembers.projectId, projectId));
    await tx.delete(projectSubmissions).where(eq(projectSubmissions.id, submission.id));
    await tx.delete(projects).where(eq(projects.id, projectId));
    await tx.insert(auditLogs).values({
      actorId, action: 'project.permanently_deleted', resourceType: 'project', resourceId: projectId,
      metadata: { status: 'unpublished', contentRemoved: true, mediaObjectsRemoved: objectKeys.length },
    });
    return { status: 'deleted', projectId, title: submission.title, mediaObjectsRemoved: objectKeys.length };
  });
}

export async function transferProjectOwnership({ projectId, targetUserId, actorId }) {
  return getDatabase().transaction(async (tx) => {
    const [project] = await tx.select().from(projects)
      .where(eq(projects.id, projectId)).limit(1).for('update');
    if (!project) return { status: 'project_not_found' };
    const [currentOwner] = await tx.select({ id: projectMembers.id, userId: projectMembers.userId, name: projectMembers.name })
      .from(projectMembers)
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.role, 'primary_submitter')))
      .limit(1).for('update');
    if (!currentOwner) return { status: 'project_not_found' };
    if (currentOwner.userId === targetUserId) return { status: 'same_owner' };

    const [target] = await tx.select({ id: projectMembers.id, name: projectMembers.name, userId: users.id, email: users.email })
      .from(projectMembers)
      .innerJoin(users, eq(users.id, projectMembers.userId))
      .where(and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.userId, targetUserId),
        eq(projectMembers.role, 'collaborator'),
        eq(users.role, 'student'),
        eq(users.status, 'active'),
      )).limit(1).for('update');
    if (!target) return { status: 'eligible_team_member_not_found' };

    await tx.update(projectMembers).set({ role: 'collaborator' }).where(eq(projectMembers.id, currentOwner.id));
    await tx.update(projectMembers).set({ role: 'primary_submitter' }).where(eq(projectMembers.id, target.id));
    const [submission] = await tx.select({ title: projectSubmissions.title }).from(projectSubmissions)
      .where(eq(projectSubmissions.projectId, projectId)).limit(1);
    await tx.insert(auditLogs).values({
      actorId,
      action: 'project.ownership_transferred',
      resourceType: 'project',
      resourceId: projectId,
      metadata: { previousOwnerId: currentOwner.userId, newOwnerId: target.userId },
    });
    for (const recipient of [
      { userId: currentOwner.userId, email: null, message: `You are no longer the primary submitter for “${submission?.title ?? 'this project'}”.` },
      { userId: target.userId, email: target.email, message: `You are now the primary submitter for “${submission?.title ?? 'this project'}”.` },
    ]) {
      await createNotification(tx, {
        userId: recipient.userId,
        projectId,
        eventType: 'ownership_transferred',
        title: 'Project ownership updated',
        message: recipient.message,
        ...(recipient.email ? { email: { recipient: recipient.email } } : {}),
      });
    }
    return { status: 'transferred', previousOwnerId: currentOwner.userId, newOwnerId: target.userId };
  });
}

export async function setAccountStatus({ userId, status, actorId }) {
  return getDatabase().transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(830012014)`);
    const [target] = await tx.select().from(users).where(eq(users.id, userId)).limit(1).for('update');
    if (!target) return { status: 'user_not_found' };
    if (target.status === status) return { status: 'unchanged', user: target };
    if (!['active', 'deactivated'].includes(target.status)) return { status: 'invalid_status' };
    if (status === 'deactivated' && target.role === 'administrator') {
      const [{ activeAdmins }] = await tx.select({ activeAdmins: count() }).from(users)
        .where(and(eq(users.role, 'administrator'), eq(users.status, 'active')));
      if (activeAdmins <= 1) return { status: 'last_active_administrator' };
    }

    const [updated] = await tx.update(users).set({ status, updatedAt: new Date() })
      .where(eq(users.id, userId)).returning();
    if (status === 'deactivated') {
      await tx.update(refreshSessions).set({ revokedAt: new Date() })
        .where(and(eq(refreshSessions.userId, userId), isNull(refreshSessions.revokedAt)));
    }
    const eventType = status === 'deactivated' ? 'account_deactivated' : 'account_reactivated';
    await createNotification(tx, {
      userId,
      eventType,
      title: status === 'deactivated' ? 'Account deactivated' : 'Account reactivated',
      message: status === 'deactivated'
        ? 'An administrator deactivated your account. Contact support if you believe this is an error.'
        : 'An administrator reactivated your account. You can sign in again.',
      email: { recipient: target.email },
    });
    await tx.insert(auditLogs).values({
      actorId,
      action: `user.${status}`,
      resourceType: 'user',
      resourceId: userId,
      metadata: { previousStatus: target.status, status },
    });
    return { status: 'updated', user: { id: updated.id, name: updated.name, email: updated.email, role: updated.role, status: updated.status } };
  });
}

export async function promoteGoogleStudentByEmail({ email, auditActorId = null }) {
  return getDatabase().transaction(async (tx) => {
    const [user] = await tx.select({
      user: users,
      providerEmail: authIdentities.providerEmail,
      providerEmailVerified: authIdentities.providerEmailVerified,
    })
      .from(users)
      .innerJoin(authIdentities, and(
        eq(authIdentities.userId, users.id),
        eq(authIdentities.provider, 'google'),
      ))
      .where(and(
        eq(users.email, email),
        eq(users.status, 'active'),
        eq(authIdentities.providerEmail, email),
        eq(authIdentities.providerEmailVerified, true),
      ))
      .limit(1)
      .for('update');
    if (!user) return { status: 'verified_google_account_not_found' };
    if (user.user.role === 'administrator') return { status: 'already_administrator' };

    const [updated] = await tx.update(users).set({ role: 'administrator', updatedAt: new Date() })
      .where(eq(users.id, user.user.id))
      .returning({ id: users.id, email: users.email, role: users.role });
    await tx.insert(auditLogs).values({
      actorId: auditActorId,
      action: 'admin.google_student_promoted',
      resourceType: 'user',
      resourceId: user.user.id,
      metadata: { email, previousRole: user.user.role, role: 'administrator' },
    });
    return { status: 'promoted', user: updated };
  });
}
