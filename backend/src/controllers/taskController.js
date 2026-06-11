import { Task } from '../models/Task.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { monthRange } from '../utils/date.js';
import { notifyAdmins, notifyEmployee } from '../utils/notifications.js';

export const createTask = asyncHandler(async (req, res) => {
  const employee = req.user.role === 'Admin' && req.body.employee ? req.body.employee : req.user.employee._id;
  const assignedBy = req.user.role === 'Admin' ? req.user.employee._id : undefined;
  const payload = { ...req.body, employee, assignedBy };
  if (payload.status === 'completed') {
    payload.completedAt = new Date();
    payload.employeeLocked = req.user.role !== 'Admin';
  }
  const task = await Task.create(payload);
  if (req.user.role === 'Admin') {
    await notifyEmployee({
      recipient: employee,
      actor: req.user.employee._id,
      task: task._id,
      type: 'task_assigned',
      title: 'Có đầu việc mới',
      message: `Admin đã giao việc: ${task.title}`
    });
  } else {
    await notifyAdmins({
      actor: req.user.employee._id,
      task: task._id,
      type: 'task_created',
      title: 'Nhân viên tạo đầu việc',
      message: `${req.user.employee.name} đã tạo đầu việc: ${task.title}`
    });
  }
  res.status(201).json(task);
});

export const listTasks = asyncHandler(async (req, res) => {
  const { year = new Date().getFullYear(), month = new Date().getMonth() + 1, employee } = req.query;
  const range = req.query.startDate && req.query.endDate
    ? {
        start: new Date(new Date(req.query.startDate).setHours(0, 0, 0, 0)),
        end: new Date(new Date(req.query.endDate).setHours(23, 59, 59, 999))
      }
    : monthRange(year, month);
  const filter = { taskDate: { $gte: range.start, $lte: range.end } };

  if (req.user.role !== 'Admin') filter.employee = req.user.employee._id;
  if (req.user.role === 'Admin' && employee) filter.employee = employee;

  const tasks = await Task.find(filter).populate('employee', 'name role positionTitle assignedWorkTypes').sort({ taskDate: -1 });
  res.json(tasks);
});

export const updateTask = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'Admin') filter.employee = req.user.employee._id;
  const existing = await Task.findOne(filter);
  if (!existing) {
    res.status(404);
    throw new Error('Task not found');
  }
  if (req.user.role !== 'Admin' && (existing.employeeLocked || existing.adminReviewStatus === 'passed')) {
    res.status(403);
    throw new Error('Reviewed or locked tasks cannot be edited by employees');
  }
  const payload = { ...req.body };
  if (payload.status === 'completed') {
    payload.completedAt = existing.completedAt || new Date();
    if (req.user.role !== 'Admin') {
      payload.employeeLocked = true;
      payload.adminReviewStatus = 'pending';
    } else if (existing.status !== 'completed') {
      payload.adminReviewStatus = 'pending';
    }
  }
  if (req.user.role !== 'Admin' && payload.status === 'in_progress' && existing.status === 'todo') {
    payload.acceptedAt = new Date();
  }
  if (req.user.role === 'Admin' && (payload.adminReviewStatus || payload.adminReviewNote)) {
    payload.reviewedBy = req.user.employee._id;
    payload.reviewedAt = new Date();
  }
  const task = await Task.findByIdAndUpdate(existing._id, payload, { new: true, runValidators: true });
  await task.save();
  if (req.user.role !== 'Admin' && payload.status === 'in_progress' && existing.status === 'todo') {
    await notifyAdmins({
      actor: req.user.employee._id,
      task: task._id,
      type: 'task_accepted',
      title: 'Nhân viên đã nhận việc',
      message: `${req.user.employee.name} đã nhận việc: ${task.title}`
    });
  }
  if (req.user.role !== 'Admin' && payload.status === 'completed') {
    await notifyAdmins({
      actor: req.user.employee._id,
      task: task._id,
      type: 'task_completed',
      title: 'Nhân viên hoàn thành việc',
      message: `${req.user.employee.name} đã hoàn thành: ${task.title}`
    });
  }
  if (req.user.role === 'Admin' && payload.adminReviewStatus) {
    await notifyEmployee({
      recipient: task.employee,
      actor: req.user.employee._id,
      task: task._id,
      type: 'task_reviewed',
      title: 'Admin đã review đầu việc',
      message: `Kết quả review cho "${task.title}": ${payload.adminReviewStatus}`
    });
  }
  res.json(task);
});

export const deleteTask = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id };
  if (req.user.role !== 'Admin') filter.employee = req.user.employee._id;
  const task = await Task.findOneAndDelete(filter);
  if (!task) {
    res.status(404);
    throw new Error('Task not found');
  }
  res.json({ message: 'Task deleted' });
});
