import { Employee } from '../models/Employee.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listEmployees = asyncHandler(async (_req, res) => {
  const employees = await Employee.find().sort({ name: 1 });
  res.json(employees);
});

export const getEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id);
  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }
  res.json(employee);
});

export const createEmployee = asyncHandler(async (req, res) => {
  const { name, email, role, joinDate, baseSalary, password, department, positionTitle, assignedWorkTypes, employmentType, parttimeShift } = req.body;
  const employee = await Employee.create({ name, email, role, joinDate, baseSalary, department, positionTitle, assignedWorkTypes, employmentType, parttimeShift });
  const passwordHash = await User.hashPassword(password || 'Password123!');
  const userRole = role === 'Admin' ? 'Admin' : 'Employee';
  await User.create({ employee: employee._id, email, passwordHash, role: userRole });
  res.status(201).json(employee);
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await Employee.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }
  await User.findOneAndUpdate({ employee: employee._id }, { email: employee.email, role: employee.role === 'Admin' ? 'Admin' : 'Employee' });
  res.json(employee);
});

export const deleteEmployee = asyncHandler(async (req, res) => {
  const hard = req.query.hard === 'true';
  const employee = hard ? await Employee.findByIdAndDelete(req.params.id) : await Employee.findByIdAndUpdate(req.params.id, { status: 'inactive' }, { new: true });
  if (!employee) {
    res.status(404);
    throw new Error('Employee not found');
  }
  if (hard) {
    await User.findOneAndDelete({ employee: employee._id });
    return res.json({ message: 'Employee deleted' });
  }
  await User.findOneAndUpdate({ employee: employee._id }, { isActive: false });
  res.json({ message: 'Employee deactivated' });
});
