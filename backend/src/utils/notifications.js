import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';

export async function notifyEmployee({ recipient, actor, task, type, title, message }) {
  if (!recipient) return null;
  return Notification.create({ recipient, actor, task, type, title, message });
}

export async function notifyAdmins({ actor, task, type, title, message }) {
  const admins = await User.find({ role: 'Admin', isActive: true }).select('employee');
  const rows = admins
    .filter((admin) => String(admin.employee) !== String(actor))
    .map((admin) => ({ recipient: admin.employee, actor, task, type, title, message }));
  if (!rows.length) return [];
  return Notification.insertMany(rows);
}
