import { z } from 'zod';
import { AppError } from '../../utils/app-error.js';
import * as service from './notifications.service.js';

const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
const idSchema = z.object({ notificationId: z.uuid() });

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new AppError(400, 'VALIDATION_ERROR', 'Request validation failed');
  return result.data;
}

export async function list(req, res) {
  const pagination = parse(paginationSchema, req.query);
  const rows = await service.listNotifications(req.auth.id, pagination);
  res.status(200).json({ success: true, message: 'Notifications retrieved', data: { notifications: rows, pagination } });
}

export async function markRead(req, res) {
  const { notificationId } = parse(idSchema, req.params);
  const notification = await service.markNotificationRead(req.auth.id, notificationId);
  res.status(200).json({ success: true, message: 'Notification marked as read', data: { notification } });
}

export async function deleteOne(req, res) {
  const { notificationId } = parse(idSchema, req.params);
  const result = await service.deleteNotification(req.auth.id, notificationId);
  res.status(200).json({ success: true, message: 'Notification removed from inbox', data: { notification: result } });
}

export async function clearAll(req, res) {
  const result = await service.clearNotifications(req.auth.id);
  res.status(200).json({ success: true, message: 'Notification inbox cleared', data: result });
}
