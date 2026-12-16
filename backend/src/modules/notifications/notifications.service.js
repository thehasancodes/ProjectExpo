import { AppError } from '../../utils/app-error.js';
import * as repository from './notifications.repository.js';

export async function listNotifications(userId, pagination) {
  const result = await repository.listNotifications(userId, pagination);
  if (result.status === 'account_unavailable') {
    throw new AppError(403, 'ACCOUNT_UNAVAILABLE', 'An active account is required');
  }
  return result.notifications;
}

export async function markNotificationRead(userId, notificationId) {
  const result = await repository.markNotificationRead(userId, notificationId);
  if (result.status === 'not_found') {
    throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found');
  }
  return result.notification;
}

export async function deleteNotification(userId, notificationId) {
  const result = await repository.deleteNotification(userId, notificationId);
  if (result.status === 'not_found') {
    throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found');
  }
  return result;
}

export async function clearNotifications(userId) {
  return repository.clearNotifications(userId);
}
