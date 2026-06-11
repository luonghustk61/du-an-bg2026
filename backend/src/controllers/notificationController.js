import { Notification } from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { status = 'all' } = req.query;
  const filter = { recipient: req.user.employee._id };
  if (status === 'unread') filter.readAt = null;
  if (status === 'read') filter.readAt = { $ne: null };

  const notifications = await Notification.find(filter)
    .populate('actor', 'name role positionTitle')
    .populate('task', 'title status taskDate roleType')
    .sort({ createdAt: -1 })
    .limit(80);

  const unreadCount = await Notification.countDocuments({ recipient: req.user.employee._id, readAt: null });
  res.json({ notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.employee._id },
    { readAt: new Date() },
    { new: true }
  );
  if (!notification) {
    res.status(404);
    throw new Error('Notification not found');
  }
  res.json(notification);
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user.employee._id, readAt: null }, { readAt: new Date() });
  res.json({ message: 'Notifications marked as read' });
});
