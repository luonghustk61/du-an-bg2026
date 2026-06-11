import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { Holiday } from '../models/Holiday.js';
import { LeaveRequest } from '../models/LeaveRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dateKey, eachDay, isWeekend, minutesBetween, monthRange, startOfDay, timeToday } from '../utils/date.js';
import { notifyAdmins, notifyEmployee } from '../utils/notifications.js';

function requestIp(req) {
  return (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().split(',')[0].trim();
}

function attendanceStatus(record) {
  if (record.workMode === 'remote') return 'remote';
  if (record.workMode === 'leave') return 'leave';
  if (record.workMode === 'holiday') return 'holiday';
  if (record.workMode === 'weekend') return 'weekend';
  if (record.workMode === 'makeup' && !record.checkInAt) return 'weekend';
  if (!record.checkInAt && record.workMode === 'office') return 'absent';
  if (record.lateMinutes > 0 && record.earlyLeaveMinutes > 0) return 'partial';
  if (record.lateMinutes > 0) return 'late';
  if (record.earlyLeaveMinutes > 0) return 'early_leave';
  return 'present';
}

function needsExplanation(row) {
  return ['late', 'early_leave', 'partial', 'absent'].includes(row.status) && !['remote', 'leave'].includes(row.workMode);
}

function makeupDeadline(workDate) {
  const deadline = new Date(workDate);
  deadline.setHours(12, 0, 0, 0);
  return deadline;
}

function lateMinutesWithGrace(scheduleStart, timestamp) {
  const rawLate = minutesBetween(timeToday(scheduleStart, timestamp), timestamp);
  return rawLate > 5 ? rawLate : 0;
}

function makeupShiftConfig(shiftType = 'full') {
  if (shiftType === 'morning') return { scheduleStart: '09:00', scheduleEnd: '13:00', workdayCredit: 0.5, label: 'Ca sang 09:00-13:00' };
  if (shiftType === 'afternoon') return { scheduleStart: '13:00', scheduleEnd: '17:00', workdayCredit: 0.5, label: 'Ca chieu 13:00-17:00' };
  return { scheduleStart: '09:00', scheduleEnd: '17:00', workdayCredit: 1, label: 'Ca ca ngay 09:00-17:00' };
}

function normalizeRecord(record) {
  if (!record) return record;
  record.status = attendanceStatus(record);
  record.explanationStatus = needsExplanation(record)
    ? record.explanation
      ? record.explanationStatus === 'approved' || record.explanationStatus === 'rejected'
        ? record.explanationStatus
        : 'submitted'
      : 'required'
    : 'not_required';
  return record;
}

async function buildCalendar({ employeeId, start, end }) {
  const [records, holidays, leaves] = await Promise.all([
    Attendance.find({ employee: employeeId, workDate: { $gte: start, $lte: end } }).sort({ workDate: 1 }),
    Holiday.find({ date: { $gte: start, $lte: end } }),
    LeaveRequest.find({
      employee: employeeId,
      status: 'approved',
      startDate: { $lte: end },
      endDate: { $gte: start }
    })
  ]);

  const recordByDate = new Map(records.map((row) => [dateKey(row.workDate), normalizeRecord(row)]));
  const holidayByDate = new Map(holidays.filter((row) => row.isApproved).map((row) => [dateKey(row.date), row]));

  return eachDay(start, end).map((day) => {
    const key = dateKey(day);
    const holiday = holidayByDate.get(key);
    const leave = leaves.find((row) => startOfDay(row.startDate) <= day && startOfDay(row.endDate) >= day);
    const record = recordByDate.get(key);
    const weekend = isWeekend(day);
    const expectedWorkday = !weekend && !holiday && !leave;

    if (record) {
      const normalized = normalizeRecord(record);
      const approvedMakeup = normalized.workMode === 'makeup' && normalized.makeupRequest?.status === 'approved';
      return {
        ...normalized.toObject(),
        dateKey: key,
        expectedWorkday: approvedMakeup ? true : expectedWorkday,
        holiday,
        leave,
        requiresExplanation: needsExplanation(normalized),
        shiftLabel: `${normalized.scheduleStart}-${normalized.scheduleEnd}`
      };
    }

    const generatedStatus = holiday ? 'holiday' : weekend ? 'weekend' : leave ? 'leave' : 'scheduled';
    return {
      _id: null,
      employee: employeeId,
      workDate: day,
      dateKey: key,
      scheduleStart: '09:00',
      scheduleEnd: '17:00',
      shiftLabel: '09:00-17:00',
      workMode: holiday ? 'holiday' : weekend ? 'weekend' : leave ? 'leave' : 'office',
      status: generatedStatus,
      checkInAt: null,
      checkOutAt: null,
      lateMinutes: 0,
      earlyLeaveMinutes: 0,
      totalWorkingMinutes: 0,
      explanation: '',
      explanationStatus: expectedWorkday && generatedStatus === 'scheduled' ? 'not_required' : 'not_required',
      expectedWorkday,
      holiday,
      leave,
      requiresExplanation: false,
      makeupRequest: { status: 'none', reason: '', message: '' },
      generated: true
    };
  });
}

function rangeFromQuery(req) {
  if (req.query.startDate && req.query.endDate) {
    return { start: startOfDay(req.query.startDate), end: new Date(new Date(req.query.endDate).setHours(23, 59, 59, 999)) };
  }
  const { year = new Date().getFullYear(), month = new Date().getMonth() + 1 } = req.query;
  return monthRange(year, month);
}

export const checkIn = asyncHandler(async (req, res) => {
  const employeeId = req.user.employee._id;
  const now = new Date();
  const workDate = startOfDay(now);
  const scheduleStart = req.body.scheduleStart || '09:00';
  const lateMinutes = lateMinutesWithGrace(scheduleStart, now);
  const record = await Attendance.findOneAndUpdate(
    { employee: employeeId, workDate },
    {
      $setOnInsert: { employee: employeeId, workDate },
      $set: { checkInAt: now, checkInIp: requestIp(req), scheduleStart, scheduleEnd: scheduleStart === '08:30' ? '16:30' : '17:00', lateMinutes }
    },
    { upsert: true, new: true, runValidators: true }
  );
  normalizeRecord(record);
  await record.save();
  await notifyAdmins({
    actor: req.user.employee._id,
    type: 'attendance_explanation_submitted',
    title: 'Có giải trình chấm công mới',
    message: `${req.user.employee.name} vừa gửi giải trình chấm công ngày ${dateKey(workDate)}`
  });
  res.json(record);
});

export const checkOut = asyncHandler(async (req, res) => {
  const employeeId = req.user.employee._id;
  const now = new Date();
  const workDate = startOfDay(now);
  const record = await Attendance.findOne({ employee: employeeId, workDate });

  if (!record?.checkInAt) {
    res.status(400);
    throw new Error('Check in before checking out');
  }

  record.checkOutAt = now;
  record.checkOutIp = requestIp(req);
  record.totalWorkingMinutes = minutesBetween(record.checkInAt, now);
  record.earlyLeaveMinutes = minutesBetween(now, timeToday(record.scheduleEnd || '17:00', now));
  normalizeRecord(record);
  await record.save();
  res.json(record);
});

export const myAttendance = asyncHandler(async (req, res) => {
  const range = rangeFromQuery(req);
  const rows = await buildCalendar({ employeeId: req.user.employee._id, start: range.start, end: range.end });
  res.json(rows);
});

export const teamAttendance = asyncHandler(async (req, res) => {
  const range = rangeFromQuery(req);
  const employees = req.query.employee
    ? await Employee.find({ _id: req.query.employee })
    : await Employee.find({ status: 'active' }).sort({ name: 1 });
  const calendars = await Promise.all(
    employees.map(async (employee) => ({
      employee,
      rows: await buildCalendar({ employeeId: employee._id, start: range.start, end: range.end })
    }))
  );
  res.json(calendars);
});

export const saveExplanation = asyncHandler(async (req, res) => {
  const employee = req.user.role === 'Admin' && req.body.employee ? req.body.employee : req.user.employee._id;
  const workDate = startOfDay(req.body.workDate);
  const record = await Attendance.findOneAndUpdate(
    { employee, workDate },
    {
      $setOnInsert: { employee, workDate, status: 'absent', workMode: 'office', source: 'system' },
      $set: {
        explanation: req.body.explanation || '',
        explanationUpdatedAt: new Date(),
        explanationStatus: req.body.explanation ? 'submitted' : 'required'
      }
    },
    { upsert: true, new: true, runValidators: true }
  );
  normalizeRecord(record);
  await record.save();
  res.json(record);
});

export const updateAttendanceRecord = asyncHandler(async (req, res) => {
  const employee = req.body.employee;
  const workDate = startOfDay(req.body.workDate);
  const scheduleStart = req.body.scheduleStart || '09:00';
  const scheduleEnd = scheduleStart === '08:30' ? '16:30' : '17:00';
  const payload = {
    employee,
    workDate,
    scheduleStart,
    scheduleEnd,
    workMode: req.body.workMode || 'office',
    status: req.body.status || 'present',
    adminNote: req.body.adminNote || '',
    source: req.body.source || 'manual'
  };

  if (req.body.checkInAt) payload.checkInAt = new Date(req.body.checkInAt);
  if (req.body.checkOutAt) payload.checkOutAt = new Date(req.body.checkOutAt);
  if (payload.checkInAt) payload.lateMinutes = lateMinutesWithGrace(scheduleStart, payload.checkInAt);
  if (payload.checkInAt && payload.checkOutAt) {
    payload.totalWorkingMinutes = minutesBetween(payload.checkInAt, payload.checkOutAt);
    payload.earlyLeaveMinutes = minutesBetween(payload.checkOutAt, timeToday(scheduleEnd, payload.checkOutAt));
  }

  const record = await Attendance.findOneAndUpdate({ employee, workDate }, payload, { upsert: true, new: true, runValidators: true });
  normalizeRecord(record);
  await record.save();
  res.status(201).json(record);
});

export const reviewExplanation = asyncHandler(async (req, res) => {
  const record = await Attendance.findByIdAndUpdate(
    req.params.id,
    { explanationStatus: req.body.status, adminNote: req.body.adminNote || '' },
    { new: true, runValidators: true }
  );
  if (!record) {
    res.status(404);
    throw new Error('Attendance record not found');
  }
  await notifyEmployee({
    recipient: record.employee,
    actor: req.user.employee._id,
    type: 'attendance_explanation_reviewed',
    title: 'Giải trình chấm công đã được review',
    message: `Admin đã ${req.body.status === 'approved' ? 'duyệt' : 'từ chối'} giải trình chấm công của bạn`
  });
  res.json(record);
});

export const requestMakeupWork = asyncHandler(async (req, res) => {
  const employee = req.user.employee._id;
  const workDate = startOfDay(req.body.workDate);
  if (!isWeekend(workDate)) {
    res.status(400);
    throw new Error('Makeup work requests are only available for Saturday or Sunday');
  }

  const now = new Date();
  const isLate = now > makeupDeadline(workDate);
  const shiftType = ['morning', 'afternoon', 'full'].includes(req.body.shiftType) ? req.body.shiftType : 'full';
  const shift = makeupShiftConfig(shiftType);
  const message = isLate
    ? 'Dang ky lam bu qua muon. Neu van di lam thi ngay nay khong duoc chap nhan tinh luong.'
    : `Da gui request lam bu ${shift.label}. Vui long cho admin xac nhan.`;

  const record = await Attendance.findOneAndUpdate(
    { employee, workDate },
    {
      $setOnInsert: { employee, workDate, status: 'weekend', source: 'system' },
      $set: {
        scheduleStart: shift.scheduleStart,
        scheduleEnd: shift.scheduleEnd,
        workdayCredit: isLate ? 0 : shift.workdayCredit,
        workMode: isLate ? 'weekend' : 'makeup',
        'makeupRequest.status': isLate ? 'late' : 'pending',
        'makeupRequest.shiftType': shiftType,
        'makeupRequest.workdayCredit': isLate ? 0 : shift.workdayCredit,
        'makeupRequest.requestedAt': now,
        'makeupRequest.reason': req.body.reason || '',
        'makeupRequest.message': message
      }
    },
    { upsert: true, new: true, runValidators: true }
  );

  if (!isLate) {
    await notifyAdmins({
      actor: req.user.employee._id,
      type: 'makeup_requested',
      title: 'Có request làm bù mới',
      message: `${req.user.employee.name} vừa xin làm bù ${shift.label} ngày ${dateKey(workDate)}`
    });
  }
  res.status(isLate ? 409 : 201).json({ record, message, accepted: !isLate });
});

export const reviewMakeupWork = asyncHandler(async (req, res) => {
  const existing = await Attendance.findById(req.params.id);
  if (!existing) {
    res.status(404);
    throw new Error('Attendance record not found');
  }
  const credit = req.body.status === 'approved' ? Number(existing.makeupRequest?.workdayCredit || existing.workdayCredit || 0) : 0;
  const record = await Attendance.findByIdAndUpdate(
    req.params.id,
    {
      'makeupRequest.status': req.body.status,
      'makeupRequest.reviewedAt': new Date(),
      'makeupRequest.reviewedBy': req.user.employee._id,
      workdayCredit: credit,
      adminNote: req.body.adminNote || ''
    },
    { new: true, runValidators: true }
  );
  if (!record) {
    res.status(404);
    throw new Error('Attendance record not found');
  }
  await notifyEmployee({
    recipient: record.employee,
    actor: req.user.employee._id,
    type: 'makeup_reviewed',
    title: 'Request làm bù đã được review',
    message: `Request làm bù của bạn đã được ${req.body.status === 'approved' ? 'duyệt' : 'từ chối'}`
  });
  res.json(record);
});

export const markAbsent = asyncHandler(async (req, res) => {
  const workDate = startOfDay(req.body.workDate || new Date());
  const record = await Attendance.findOneAndUpdate(
    { employee: req.body.employee, workDate },
    { employee: req.body.employee, workDate, status: 'absent', workMode: 'office', totalWorkingMinutes: 0, explanationStatus: 'required' },
    { upsert: true, new: true, runValidators: true }
  );
  res.status(201).json(record);
});
