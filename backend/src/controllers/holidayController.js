import { Holiday } from '../models/Holiday.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { monthRange, startOfDay } from '../utils/date.js';

export const listHolidays = asyncHandler(async (req, res) => {
  const { year = new Date().getFullYear(), month } = req.query;
  const filter = {};
  if (month) {
    const range = monthRange(year, month);
    filter.date = { $gte: range.start, $lte: range.end };
  } else {
    filter.date = {
      $gte: new Date(Number(year), 0, 1),
      $lte: new Date(Number(year), 11, 31, 23, 59, 59, 999)
    };
  }
  const holidays = await Holiday.find(filter).sort({ date: 1 });
  res.json(holidays);
});

export const createHoliday = asyncHandler(async (req, res) => {
  const holiday = await Holiday.findOneAndUpdate(
    { date: startOfDay(req.body.date) },
    {
      date: startOfDay(req.body.date),
      name: req.body.name,
      type: req.body.type || 'company',
      isApproved: req.body.isApproved ?? true,
      isPaid: req.body.isPaid ?? true,
      createdBy: req.user.employee._id
    },
    { upsert: true, new: true, runValidators: true }
  );
  res.status(201).json(holiday);
});

export const updateHoliday = asyncHandler(async (req, res) => {
  const holiday = await Holiday.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!holiday) {
    res.status(404);
    throw new Error('Holiday not found');
  }
  res.json(holiday);
});

export const deleteHoliday = asyncHandler(async (req, res) => {
  const holiday = await Holiday.findByIdAndDelete(req.params.id);
  if (!holiday) {
    res.status(404);
    throw new Error('Holiday not found');
  }
  res.json({ message: 'Holiday deleted' });
});
