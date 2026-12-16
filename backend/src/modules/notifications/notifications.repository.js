import { and, desc, eq, isNull } from 'drizzle-orm';
import { getDatabase } from '../../database/index.js';
import { emailOutbox, notifications, users } from '../../database/schema.js';

export async function createNotification(tx, { userId, projectId, eventType, title, message, email }) {
  const [notification] = await tx.insert(notifications).values({
    userId, projectId, eventType, title, message,
  }).returning();
  if (email) {
    await tx.insert(emailOutbox).values({
      notificationId: notification.id,
      recipient: email.recipient,
      subject: title,
      textBody: message,
      htmlBody: `<p>${escapeHtml(message)}</p>`,
    });
  }
  return notification;
}

export async function createSubmissionAdminNotifications(tx, { projectId, title }) {
  const administrators = await tx.select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, 'administrator'), eq(users.status, 'active')));
  for (const admin of administrators) {
    await createNotification(tx, {
      userId: admin.id,
      projectId,
      eventType: 'project_submitted',
      title: 'Project submitted for review',
      message: `“${title}” is waiting in the review queue.`,
    });
  }
}

export async function listNotifications(userId, { limit, offset }) {
  const [account] = await getDatabase().select({ status: users.status })
    .from(users).where(eq(users.id, userId)).limit(1);
  if (!account || account.status !== 'active') return { status: 'account_unavailable' };
  const rows = await getDatabase().select().from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.deletedAt)))
    .orderBy(desc(notifications.createdAt), desc(notifications.id))
    .limit(limit).offset(offset);
  return { status: 'ok', notifications: rows };
}

export async function markNotificationRead(userId, notificationId) {
  const [row] = await getDatabase().update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId), isNull(notifications.deletedAt), isNull(notifications.readAt)))
    .returning();
  if (row) return { status: 'updated', notification: row };
  const [existing] = await getDatabase().select().from(notifications)
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId), isNull(notifications.deletedAt))).limit(1);
  return existing ? { status: 'already_read', notification: existing } : { status: 'not_found' };
}

export async function deleteNotification(userId, notificationId) {
  const [notification] = await getDatabase().update(notifications)
    .set({ deletedAt: new Date() })
    .where(and(
      eq(notifications.id, notificationId),
      eq(notifications.userId, userId),
      isNull(notifications.deletedAt),
    ))
    .returning({ id: notifications.id });
  return notification ? { status: 'deleted', id: notification.id } : { status: 'not_found' };
}

export async function clearNotifications(userId) {
  const deleted = await getDatabase().update(notifications)
    .set({ deletedAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.deletedAt)))
    .returning({ id: notifications.id });
  return { status: 'cleared', deletedCount: deleted.length };
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}
