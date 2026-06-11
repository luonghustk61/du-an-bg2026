import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { Holiday } from '../models/Holiday.js';
import { KpiTarget } from '../models/KpiTarget.js';
import { LeaveRequest } from '../models/LeaveRequest.js';
import { Task } from '../models/Task.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dateKey, eachDay, isWeekend, monthRange, startOfDay } from '../utils/date.js';
import { actualForMetric, kpiProgress } from '../utils/kpi.js';

async function kpiRows(filter, range) {
  const targets = await KpiTarget.find(filter).populate('employee', 'name role');
  return Promise.all(
    targets.map(async (target) => {
      const actual = await actualForMetric({ employee: target.employee._id, metric: target.metric, start: range.start, end: range.end });
      return {
        employee: target.employee,
        metric: target.metric,
        targetValue: target.targetValue,
        actual,
        progress: kpiProgress(target.metric, actual, target.targetValue),
        bonusAmount: target.bonusAmount
      };
    })
  );
}

export const employeeDashboard = asyncHandler(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const range = monthRange(month.slice(0, 4), month.slice(5, 7));
  const yearRange = {
    start: new Date(Number(month.slice(0, 4)), 0, 1),
    end: new Date(Number(month.slice(0, 4)), 11, 31, 23, 59, 59, 999)
  };
  const employee = req.user.employee._id;
  const [attendance, tasksInMonth, kpis, approvedLeavesThisYear, approvedLeavesThisMonth, approvedHolidays] = await Promise.all([
    Attendance.find({ employee, workDate: { $gte: range.start, $lte: range.end } }).sort({ workDate: 1 }),
    Task.find({ employee, taskDate: { $gte: range.start, $lte: range.end } }).sort({ taskDate: -1 }),
    kpiRows({ employee, month }, range),
    LeaveRequest.find({
      employee,
      status: 'approved',
      type: 'paid',
      startDate: { $lte: yearRange.end },
      endDate: { $gte: yearRange.start }
    }),
    LeaveRequest.find({
      employee,
      status: 'approved',
      startDate: { $lte: range.end },
      endDate: { $gte: range.start }
    }),
    Holiday.find({
      isApproved: true,
      date: { $gte: range.start, $lte: range.end }
    })
  ]);
  const tasks = tasksInMonth.slice(0, 12);

  const paidLeavesThisMonth = approvedLeavesThisMonth.filter((leave) => leave.type === 'paid');
  const leaveDaysThisMonth = paidLeavesThisMonth.reduce((sum, leave) => {
    const start = new Date(Math.max(new Date(leave.startDate), range.start));
    const end = new Date(Math.min(new Date(leave.endDate), range.end));
    return sum + Math.max(1, Math.round((end - start) / 86400000) + 1) * Number(leave.leaveDayCredit || 1);
  }, 0);

  const holidayKeys = new Set(approvedHolidays.map((holiday) => dateKey(holiday.date)));
  const leaveKeys = new Set();
  paidLeavesThisMonth.forEach((leave) => {
    eachDay(startOfDay(new Date(Math.max(new Date(leave.startDate), range.start))), startOfDay(new Date(Math.min(new Date(leave.endDate), range.end))))
      .forEach((day) => leaveKeys.add(dateKey(day)));
  });
  const baseRequiredWorkdays = eachDay(range.start, range.end).filter((day) => !isWeekend(day) && !holidayKeys.has(dateKey(day)) && !leaveKeys.has(dateKey(day))).length;
  const requiredWorkDates = eachDay(range.start, range.end)
    .filter((day) => !isWeekend(day) && !holidayKeys.has(dateKey(day)) && !leaveKeys.has(dateKey(day)))
    .map((day) => dateKey(day));
  const requiredWorkDateSet = new Set(requiredWorkDates);
  const makeupRows = attendance.filter((row) => row.workMode === 'makeup' && row.makeupRequest?.status === 'approved');
  const offlineRows = attendance.filter((row) => row.workMode === 'office' && ['present', 'late', 'early_leave', 'partial'].includes(row.status));
  const remoteRows = attendance.filter((row) => row.workMode === 'remote' || row.status === 'remote');
  const leaveRows = attendance.filter((row) => (row.workMode === 'leave' || row.status === 'leave') && row.leaveType === 'paid');
  const taskDateKeys = new Set(tasksInMonth.map((task) => dateKey(task.taskDate)));

  const workdayCredit = (row) => Number(row.makeupRequest?.workdayCredit || row.workdayCredit || 1);
  const isApprovedMakeupRow = (row) => row.workMode === 'makeup' && row.makeupRequest?.status === 'approved';
  const isRequiredPaidWorkRow = (row) => requiredWorkDateSet.has(dateKey(row.workDate)) || isApprovedMakeupRow(row);
  const unpaidLeaveRows = attendance.filter((row) => {
    const key = dateKey(row.workDate);
    if (!requiredWorkDateSet.has(key) && !isApprovedMakeupRow(row)) return false;
    return row.status === 'absent' || (row.workMode === 'leave' && ['unpaid', 'personal', 'emergency_personal'].includes(row.leaveType));
  });
  const noReportRows = [...offlineRows, ...remoteRows, ...makeupRows].filter((row) => isRequiredPaidWorkRow(row) && !taskDateKeys.has(dateKey(row.workDate)));
  const unpaidRows = [...unpaidLeaveRows, ...noReportRows];
  const unpaidDayKeys = [...new Set(unpaidRows.map((row) => dateKey(row.workDate)))].sort();
  const unpaidDays = unpaidRows.reduce((sum, row) => sum + workdayCredit(row), 0);
  const makeupDays = makeupRows.reduce((sum, row) => sum + Number(row.makeupRequest?.workdayCredit || row.workdayCredit || 0), 0);
  const offlineDays = offlineRows.length;
  const remoteDays = remoteRows.length;

  const monthlyStats = {
    offlineDays,
    remoteDays,
    makeupDays,
    totalCreditedWorkDays: offlineDays + remoteDays + makeupDays,
    requiredWorkdays: baseRequiredWorkdays + makeupDays,
    leaveDays: Math.max(leaveDaysThisMonth, leaveRows.length),
    unpaidDays,
    details: {
      offlineDays: offlineRows.map((row) => dateKey(row.workDate)),
      remoteDays: remoteRows.map((row) => dateKey(row.workDate)),
      makeupDays: makeupRows.map((row) => dateKey(row.workDate)),
      leaveDays: [...new Set([...leaveKeys, ...leaveRows.map((row) => dateKey(row.workDate))])].sort(),
      unpaidDays: unpaidDayKeys,
      requiredWorkdays: requiredWorkDates,
      totalCreditedWorkDays: [...new Set([
        ...offlineRows.map((row) => dateKey(row.workDate)),
        ...remoteRows.map((row) => dateKey(row.workDate)),
        ...makeupRows.map((row) => dateKey(row.workDate))
      ])].sort()
    }
  };
  const usedAnnualLeaveDays = approvedLeavesThisYear.reduce((sum, leave) => {
    const start = new Date(Math.max(new Date(leave.startDate), yearRange.start));
    const end = new Date(Math.min(new Date(leave.endDate), yearRange.end));
    return sum + Math.max(1, Math.round((end - start) / 86400000) + 1) * Number(leave.leaveDayCredit || 1);
  }, 0);
  const annualLeaveAllowance = 12;
  const leaveBalance = {
    annualLeaveAllowance,
    usedAnnualLeaveDays,
    remainingAnnualLeaveDays: Math.max(0, annualLeaveAllowance - usedAnnualLeaveDays)
  };

  res.json({ attendance, tasks, kpis, monthlyStats, leaveBalance });
});

export const managerDashboard = asyncHandler(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const range = monthRange(month.slice(0, 4), month.slice(5, 7));
  const [employees, attendanceRows, tasks, kpis] = await Promise.all([
    Employee.find({ status: 'active' }).sort({ name: 1 }),
    Attendance.find({ workDate: { $gte: range.start, $lte: range.end } }).populate('employee', 'name role'),
    Task.find({ taskDate: { $gte: range.start, $lte: range.end } }).populate('employee', 'name role'),
    kpiRows({ month }, range)
  ]);

  const attendanceSummary = employees.map((employee) => {
    const rows = attendanceRows.filter((row) => String(row.employee?._id) === String(employee._id));
    return {
      employee,
      lateDays: rows.filter((row) => row.lateMinutes > 0).length,
      earlyLeaveDays: rows.filter((row) => row.earlyLeaveMinutes > 0).length,
      absentDays: rows.filter((row) => row.status === 'absent').length,
      workingDays: rows.filter((row) => row.status !== 'absent').length
    };
  });

  const leaderboard = employees
    .map((employee) => {
      const rows = kpis.filter((row) => String(row.employee?._id) === String(employee._id));
      const score = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.progress, 0) / rows.length) : 0;
      return {
        employee,
        score,
        completedTasks: tasks.filter((task) => String(task.employee?._id) === String(employee._id) && task.status === 'completed').length
      };
    })
    .sort((a, b) => b.score - a.score || b.completedTasks - a.completedTasks)
    .slice(0, 10);

  res.json({
    totals: {
      employees: employees.length,
      tasks: tasks.length,
      completedTasks: tasks.filter((task) => task.status === 'completed').length,
      averageKpi: kpis.length ? Math.round(kpis.reduce((sum, row) => sum + row.progress, 0) / kpis.length) : 0
    },
    attendanceSummary,
    kpis,
    leaderboard
  });
});
