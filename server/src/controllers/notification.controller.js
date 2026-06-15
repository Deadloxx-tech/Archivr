import Notification from '../models/Notification.js';
import catchAsync from '../utils/catchAsync.js';

// GET /api/v1/notifications
export const getNotifications = catchAsync(async (req, res) => {
  const { isRead, limit } = req.query;
  const filter = { userId: req.userId };
  if (isRead !== undefined) filter.isRead = isRead === 'true';

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit, 10) || 20);

  res.json({ success: true, data: { notifications } });
});

// GET /api/v1/notifications/unread-count
export const getUnreadCount = catchAsync(async (req, res) => {
  const count = await Notification.countDocuments({ userId: req.userId, isRead: false });
  res.json({ success: true, data: { count } });
});

// PATCH /api/v1/notifications/:id/read
export const markRead = catchAsync(async (req, res) => {
  await Notification.findByIdAndUpdate(req.params.id, { isRead: true });
  res.json({ success: true, data: { message: 'Marked as read' } });
});

// PATCH /api/v1/notifications/read-all
export const markAllRead = catchAsync(async (req, res) => {
  await Notification.updateMany({ userId: req.userId, isRead: false }, { isRead: true });
  res.json({ success: true, data: { message: 'All marked as read' } });
});

// DELETE /api/v1/notifications/:id
export const deleteNotification = catchAsync(async (req, res) => {
  await Notification.findByIdAndDelete(req.params.id);
  res.json({ success: true, data: { message: 'Notification dismissed' } });
});
