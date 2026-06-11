import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { KpiTarget } from '../models/KpiTarget.js';
import { Task } from '../models/Task.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { monthRange } from '../utils/date.js';
import { actualForMetric, kpiProgress } from '../utils/kpi.js';
import { calculatePayroll } from '../utils/payroll.js';

export const payrollPreview = asyncHandler(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const range = monthRange(month.slice(0, 4), month.slice(5, 7));
  const standardWorkingDays = Number(req.query.standardWorkingDays || process.env.STANDARD_WORKING_DAYS || 22);
  const employees = await Employee.find({ status: 'active' }).sort({ name: 1 });

  const rows = await Promise.all(
    employees.map(async (employee) => {
      const [attendance, targets, tasks] = await Promise.all([
        Attendance.find({
          employee: employee._id,
          workDate: { $gte: range.start, $lte: range.end },
          $or: [
            { workMode: 'office', status: { $in: ['present', 'late', 'early_leave', 'partial'] } },
            { workMode: 'remote', status: 'remote' },
            { workMode: 'makeup', 'makeupRequest.status': 'approved' },
            { workMode: 'leave', status: 'leave', leaveType: { $in: ['paid', 'sick'] } }
          ]
        }),
        KpiTarget.find({ employee: employee._id, month }),
        Task.find({ employee: employee._id, taskDate: { $gte: range.start, $lte: range.end } }).select('taskDate')
      ]);
      const bonusChecks = await Promise.all(
        targets.map(async (target) => {
          const actual = await actualForMetric({ employee: employee._id, metric: target.metric, start: range.start, end: range.end });
          const achieved = target.metric === 'cpl' ? actual > 0 && actual <= target.targetValue : actual >= target.targetValue;
          return { actual, achieved, bonusAmount: achieved ? target.bonusAmount : 0, progress: kpiProgress(target.metric, actual, target.targetValue) };
        })
      );
      const kpiBonus = bonusChecks.reduce((sum, row) => sum + row.bonusAmount, 0);
      const taskDateKeys = new Set(tasks.map((task) => {
        const value = new Date(task.taskDate);
        return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
      }));
      const actualWorkingDays = attendance.reduce((sum, row) => {
        const value = new Date(row.workDate);
        const key = `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
        const requiresTaskReport = ['office', 'remote', 'makeup'].includes(row.workMode);
        if (requiresTaskReport && !taskDateKeys.has(key)) return sum;
        let credit = Number(row.workdayCredit ?? 1);
        if (['office', 'makeup'].includes(row.workMode)) {
          if (Number(row.lateMinutes || 0) >= 120) credit = 0;
          else if (Number(row.lateMinutes || 0) >= 60) credit = Math.max(0, credit - 0.5);
        }
        return sum + credit;
      }, 0);
      return {
        employee,
        ...calculatePayroll({
          baseSalary: employee.baseSalary,
          actualWorkingDays,
          standardWorkingDays,
          kpiBonus
        })
      };
    })
  );

  res.json(rows);
});
