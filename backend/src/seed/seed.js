import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { KpiTarget } from '../models/KpiTarget.js';
import { Holiday } from '../models/Holiday.js';
import { LeaveRequest } from '../models/LeaveRequest.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';

dotenv.config();

const month = new Date().toISOString().slice(0, 7);
const today = new Date();
const day = (offset, hour = 9, minute = 0) => {
  const value = new Date(today);
  value.setDate(value.getDate() + offset);
  value.setHours(hour, minute, 0, 0);
  return value;
};

async function createUser(employee, password, role = 'Employee') {
  const passwordHash = await User.hashPassword(password);
  return User.create({ employee: employee._id, email: employee.email, passwordHash, role });
}

export async function seedDemoData({ connect = true, exit = true } = {}) {
  if (connect) {
    await connectDB();
  }
  await Promise.all([
    User.deleteMany({}),
    Employee.deleteMany({}),
    Attendance.deleteMany({}),
    LeaveRequest.deleteMany({}),
    Holiday.deleteMany({}),
    Task.deleteMany({}),
    KpiTarget.deleteMany({})
  ]);

  const [admin, editor, marketer, seller] = await Employee.create([
    { name: 'Linh Tran', email: 'admin@managerhr.local', role: 'Admin', positionTitle: 'Admin', assignedWorkTypes: ['Support'], joinDate: '2024-01-10', baseSalary: 35000000 },
    { name: 'Minh Pham', email: 'editor@managerhr.local', role: 'Editor', positionTitle: 'Editor/Content Writer', assignedWorkTypes: ['Editor', 'Content Writer'], joinDate: '2024-05-15', baseSalary: 18000000 },
    { name: 'Hoa Nguyen', email: 'marketer@managerhr.local', role: 'Marketer', positionTitle: 'Ads Specialist', assignedWorkTypes: ['Marketer'], joinDate: '2023-11-20', baseSalary: 24000000 },
    { name: 'An Le', email: 'seller@managerhr.local', role: 'Seller', positionTitle: 'Seller/Designer', assignedWorkTypes: ['Seller', 'Designer'], joinDate: '2024-03-01', baseSalary: 20000000 }
  ]);

  await Promise.all([
    createUser(admin, 'Admin123!', 'Admin'),
    createUser(editor, 'Employee123!'),
    createUser(marketer, 'Employee123!'),
    createUser(seller, 'Employee123!')
  ]);

  await Attendance.create([
    { employee: editor._id, workDate: day(-2, 0), scheduleStart: '09:00', scheduleEnd: '17:00', checkInAt: day(-2, 9, 8), checkOutAt: day(-2, 17, 5), lateMinutes: 8, totalWorkingMinutes: 477, status: 'late', explanationStatus: 'required' },
    { employee: marketer._id, workDate: day(-2, 0), scheduleStart: '08:30', scheduleEnd: '16:30', checkInAt: day(-2, 8, 25), checkOutAt: day(-2, 16, 35), totalWorkingMinutes: 490, status: 'present' },
    { employee: seller._id, workDate: day(-2, 0), scheduleStart: '09:00', scheduleEnd: '17:00', checkInAt: day(-2, 9, 0), checkOutAt: day(-2, 16, 30), earlyLeaveMinutes: 30, totalWorkingMinutes: 450, status: 'early_leave', explanation: 'Có lịch khám bệnh cuối giờ chiều.', explanationStatus: 'submitted' },
    { employee: editor._id, workDate: day(-1, 0), scheduleStart: '09:00', scheduleEnd: '17:00', status: 'absent', explanationStatus: 'required' },
    { employee: marketer._id, workDate: day(-1, 0), scheduleStart: '09:00', scheduleEnd: '17:00', workMode: 'remote', status: 'remote' },
    { employee: seller._id, workDate: day(-1, 0), scheduleStart: '09:00', scheduleEnd: '17:00', checkInAt: day(-1, 8, 58), checkOutAt: day(-1, 17, 3), totalWorkingMinutes: 485, status: 'present' }
  ]);

  const year = today.getFullYear();
  await Holiday.create([
    { date: new Date(year, 8, 2), name: 'Quoc khanh 2/9', type: 'public', createdBy: admin._id },
    { date: new Date(year, 3, 18), name: 'Gio to Hung Vuong', type: 'public', createdBy: admin._id },
    { date: new Date(year, 0, 1), name: 'Tet duong lich', type: 'public', createdBy: admin._id }
  ]);

  await Task.create([
    { employee: editor._id, assignedBy: admin._id, roleType: 'Editor', title: 'TikTok winning product video set', taskDate: day(-2), status: 'completed', editor: { videoLink: 'https://example.com/video-1', videoDurationMinutes: 38, platform: 'TikTok', views: 12000, engagements: 860 } },
    { employee: editor._id, assignedBy: admin._id, roleType: 'Editor', title: 'FB Reels retargeting edit', taskDate: day(-1), status: 'completed', editor: { videoLink: 'https://example.com/video-2', videoDurationMinutes: 42, platform: 'FB Reels', views: 8500, engagements: 430 } },
    { employee: marketer._id, assignedBy: admin._id, roleType: 'Marketer', title: 'Father day mug campaign', taskDate: day(-2), status: 'completed', marketer: { campaignName: 'FD Mug Scale', platform: 'Facebook', budgetSpent: 1500, revenueGenerated: 5200, leads: 210 } },
    { employee: seller._id, assignedBy: admin._id, roleType: 'Seller', title: 'Niche research batch', taskDate: day(-1), status: 'completed', seller: { ideasGenerated: 45, designsUploaded: 18, platform: 'Etsy', winningProductsFound: 4, salesVolume: 22, revenueFromNewDesigns: 980 } }
  ]);

  await KpiTarget.create([
    { employee: editor._id, roleType: 'Editor', month, metric: 'videosCompleted', targetValue: 20, bonusAmount: 2000000 },
    { employee: editor._id, roleType: 'Editor', month, metric: 'views', targetValue: 100000, bonusAmount: 1500000 },
    { employee: marketer._id, roleType: 'Marketer', month, metric: 'roas', targetValue: 3, bonusAmount: 3000000 },
    { employee: marketer._id, roleType: 'Marketer', month, metric: 'cpl', targetValue: 8, bonusAmount: 1500000 },
    { employee: seller._id, roleType: 'Seller', month, metric: 'designsUploaded', targetValue: 200, bonusAmount: 2500000 },
    { employee: seller._id, roleType: 'Seller', month, metric: 'winningProductsFound', targetValue: 20, bonusAmount: 2000000 }
  ]);

  await LeaveRequest.create({
    employee: seller._id,
    type: 'personal',
    startDate: day(4),
    endDate: day(4),
    reason: 'Family appointment'
  });

  console.log('Seed complete');
  console.log('Admin: admin@managerhr.local / Admin123!');
  console.log('Employees: editor@managerhr.local, marketer@managerhr.local, seller@managerhr.local / Employee123!');
  if (exit) {
    process.exit(0);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  seedDemoData().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
