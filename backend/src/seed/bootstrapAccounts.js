import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import { Employee } from '../models/Employee.js';
import { User } from '../models/User.js';

dotenv.config();

const accounts = [
  {
    employee: {
      name: 'Linh Tran',
      email: 'admin@managerhr.local',
      role: 'Admin',
      positionTitle: 'Admin',
      assignedWorkTypes: ['Support'],
      joinDate: '2024-01-10',
      baseSalary: 35000000
    },
    password: 'Admin123!',
    userRole: 'Admin'
  },
  {
    employee: {
      name: 'Minh Pham',
      email: 'editor@managerhr.local',
      role: 'Editor',
      positionTitle: 'Editor/Content Writer',
      assignedWorkTypes: ['Editor', 'Content Writer'],
      joinDate: '2024-05-15',
      baseSalary: 18000000
    },
    password: 'Employee123!',
    userRole: 'Employee'
  },
  {
    employee: {
      name: 'Hoa Nguyen',
      email: 'marketer@managerhr.local',
      role: 'Marketer',
      positionTitle: 'Ads Specialist',
      assignedWorkTypes: ['Marketer'],
      joinDate: '2023-11-20',
      baseSalary: 24000000
    },
    password: 'Employee123!',
    userRole: 'Employee'
  },
  {
    employee: {
      name: 'An Le',
      email: 'seller@managerhr.local',
      role: 'Seller',
      positionTitle: 'Seller/Designer',
      assignedWorkTypes: ['Seller', 'Designer'],
      joinDate: '2024-03-01',
      baseSalary: 20000000
    },
    password: 'Employee123!',
    userRole: 'Employee'
  }
];

async function upsertAccount({ employee: employeeData, password, userRole }) {
  const employee = await Employee.findOneAndUpdate(
    { email: employeeData.email },
    { ...employeeData, status: 'active' },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const passwordHash = await User.hashPassword(password);
  await User.findOneAndUpdate(
    { email: employee.email },
    { employee: employee._id, email: employee.email, passwordHash, role: userRole, isActive: true },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  return employee.email;
}

async function bootstrapAccounts() {
  await connectDB();
  const emails = [];
  for (const account of accounts) {
    emails.push(await upsertAccount(account));
  }
  console.log(`Bootstrap accounts ready: ${emails.join(', ')}`);
  process.exit(0);
}

bootstrapAccounts().catch((error) => {
  console.error(error);
  process.exit(1);
});
