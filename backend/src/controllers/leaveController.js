import { LeaveRequest } from '../models/LeaveRequest.js';
import { Attendance } from '../models/Attendance.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { eachDay, startOfDay } from '../utils/date.js';
import { notifyAdmins, notifyEmployee } from '../utils/notifications.js';

function isWithin24Hours(date) {
  return startOfDay(date).getTime() - Date.now() < 24 * 60 * 60 * 1000;
}

async function applyApprovedLeaveToAttendance(leave) {
  const mode = leave.type === 'remote' ? 'remote' : 'leave';
  const status = leave.type === 'remote' ? 'remote' : 'leave';
  const leaveType = leave.type === 'remote' ? '' : leave.type;
  const shiftConfig = leave.leaveShift === 'morning'
    ? { scheduleStart: '09:00', scheduleEnd: '13:00', credit: 0.5, label: 'Ca sang 09:00-13:00' }
    : leave.leaveShift === 'afternoon'
      ? { scheduleStart: '13:00', scheduleEnd: '17:00', credit: 0.5, label: 'Ca chieu 13:00-17:00' }
      : { scheduleStart: '09:00', scheduleEnd: '17:00', credit: 1, label: 'Ca ca ngay 09:00-17:00' };
  const days = eachDay(startOfDay(leave.startDate), startOfDay(leave.endDate));
  await Promise.all(days.map((day) => Attendance.findOneAndUpdate(
    { employee: leave.employee._id || leave.employee, workDate: startOfDay(day) },
    {
      $setOnInsert: { employee: leave.employee._id || leave.employee, workDate: startOfDay(day) },
      $set: {
        workMode: mode,
        status,
        leaveType,
        scheduleStart: shiftConfig.scheduleStart,
        scheduleEnd: shiftConfig.scheduleEnd,
        workdayCredit: shiftConfig.credit,
        source: 'system',
        adminNote: leave.type === 'remote'
          ? 'Approved remote request'
          : ['unpaid', 'personal', 'emergency_personal'].includes(leave.type)
            ? 'Approved unpaid non-working leave - deducted from paid workdays'
            : `Approved paid leave request - ${shiftConfig.label}`
      }
    },
    { upsert: true, new: true, runValidators: true }
  )));
}

export const createLeave = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'Admin';
  const employee = isAdmin && req.body.employee ? req.body.employee : req.user.employee._id;
  const isLateRequest = isWithin24Hours(req.body.startDate);
  const overrideByAdmin = Boolean(isAdmin && req.body.overrideByAdmin);

  if (req.body.type === 'remote' && isLateRequest && !overrideByAdmin) {
    res.status(400);
    throw new Error('Remote requests must be submitted at least 24 hours in advance. Ask admin for an exception if this is an emergency.');
  }

  const requiresAdminOverride = isLateRequest && ['remote', 'emergency_personal'].includes(req.body.type) && !overrideByAdmin;
  const leaveShift = ['morning', 'afternoon', 'full'].includes(req.body.leaveShift) ? req.body.leaveShift : 'full';
  const leaveDayCredit = leaveShift === 'full' ? 1 : 0.5;
  const leave = await LeaveRequest.create({
    ...req.body,
    employee,
    leaveShift,
    leaveDayCredit,
    isLateRequest,
    requiresAdminOverride,
    overrideByAdmin,
    overrideReason: overrideByAdmin ? req.body.overrideReason || 'Admin exception' : ''
  });
  await notifyAdmins({
    actor: req.user.employee._id,
    type: 'leave_requested',
    title: 'Có đơn nghỉ phép / remote mới',
    message: `${req.user.employee.name} vừa tạo đơn ${req.body.type || 'nghỉ phép'}`
  });
  res.status(201).json(leave);
});

export const listLeaves = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'Admin' ? {} : { employee: req.user.employee._id };
  const leaves = await LeaveRequest.find(filter).populate('employee', 'name role').populate('reviewedBy', 'name').sort({ createdAt: -1 });
  res.json(leaves);
});

export const reviewLeave = asyncHandler(async (req, res) => {
  const { status, reviewNote } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    res.status(400);
    throw new Error('Status must be approved or rejected');
  }
  const leave = await LeaveRequest.findByIdAndUpdate(
    req.params.id,
    { status, reviewNote, reviewedBy: req.user.employee._id, reviewedAt: new Date() },
    { new: true, runValidators: true }
  ).populate('employee', 'name role');
  if (!leave) {
    res.status(404);
    throw new Error('Leave request not found');
  }
  if (status === 'approved') {
    await applyApprovedLeaveToAttendance(leave);
  }
  await notifyEmployee({
    recipient: leave.employee._id,
    actor: req.user.employee._id,
    type: 'leave_reviewed',
    title: 'Đơn nghỉ phép / remote đã được duyệt',
    message: `Đơn của bạn đã được ${status === 'approved' ? 'duyệt' : 'từ chối'}`
  });
  res.json(leave);
});

export const deleteLeave = asyncHandler(async (req, res) => {
  const leave = await LeaveRequest.findByIdAndDelete(req.params.id);
  if (!leave) {
    res.status(404);
    throw new Error('Leave request not found');
  }

  if (leave.status === 'approved') {
    const days = eachDay(startOfDay(leave.startDate), startOfDay(leave.endDate));
    await Promise.all(days.map((day) => Attendance.findOneAndDelete({
      employee: leave.employee,
      workDate: startOfDay(day),
      source: 'system',
      workMode: leave.type === 'remote' ? 'remote' : 'leave',
      scheduleStart: leave.leaveShift === 'afternoon' ? '13:00' : '09:00',
      scheduleEnd: leave.leaveShift === 'morning' ? '13:00' : '17:00',
      workdayCredit: Number(leave.leaveDayCredit || 1),
      ...(leave.type === 'remote' ? {} : { leaveType: leave.type })
    })));
  }

  res.json({ message: 'Leave request deleted' });
});
