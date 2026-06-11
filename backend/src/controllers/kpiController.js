import { KpiTarget } from '../models/KpiTarget.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { monthRange } from '../utils/date.js';
import { actualForMetric, kpiProgress } from '../utils/kpi.js';
import { notifyEmployee } from '../utils/notifications.js';

export const createKpi = asyncHandler(async (req, res) => {
  const kpi = await KpiTarget.create(req.body);
  await notifyEmployee({
    recipient: kpi.employee,
    actor: req.user.employee._id,
    type: 'kpi_assigned',
    title: 'Có KPI mới',
    message: `Admin đã set KPI ${kpi.metric}: ${kpi.targetValue}`
  });
  res.status(201).json(kpi);
});

export const listKpis = asyncHandler(async (req, res) => {
  const month = req.query.month || new Date().toISOString().slice(0, 7);
  const filter = { month };
  if (req.user.role !== 'Admin') filter.employee = req.user.employee._id;
  if (req.user.role === 'Admin' && req.query.employee) filter.employee = req.query.employee;

  const range = monthRange(month.slice(0, 4), month.slice(5, 7));
  const targets = await KpiTarget.find(filter).populate('employee', 'name role').sort({ createdAt: -1 });
  const rows = await Promise.all(
    targets.map(async (target) => {
      const actual = await actualForMetric({ employee: target.employee._id, metric: target.metric, start: range.start, end: range.end });
      return {
        ...target.toObject(),
        actual,
        progress: kpiProgress(target.metric, actual, target.targetValue),
        achieved: target.metric === 'cpl' ? actual > 0 && actual <= target.targetValue : actual >= target.targetValue
      };
    })
  );
  res.json(rows);
});

export const updateKpi = asyncHandler(async (req, res) => {
  const kpi = await KpiTarget.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!kpi) {
    res.status(404);
    throw new Error('KPI target not found');
  }
  res.json(kpi);
});

export const deleteKpi = asyncHandler(async (req, res) => {
  const kpi = await KpiTarget.findByIdAndDelete(req.params.id);
  if (!kpi) {
    res.status(404);
    throw new Error('KPI target not found');
  }
  res.json({ message: 'KPI target deleted' });
});
