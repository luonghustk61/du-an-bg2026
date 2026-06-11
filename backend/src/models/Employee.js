import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ['Editor', 'Marketer', 'Seller', 'Admin', 'Support', 'Designer', 'Content Writer'],
      required: true
    },
    positionTitle: { type: String, default: '' },
    assignedWorkTypes: [{ type: String, enum: ['Editor', 'Content Writer', 'Seller', 'Support', 'Designer', 'Marketer'] }],
    employmentType: { type: String, enum: ['fulltime', 'parttime'], default: 'fulltime' },
    parttimeShift: { type: String, enum: ['morning', 'afternoon', 'none'], default: 'none' },
    department: { type: String, default: 'E-commerce/POD' },
    joinDate: { type: Date, required: true },
    baseSalary: { type: Number, required: true, min: 0 },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    avatarUrl: { type: String, default: '' },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' }
  },
  { timestamps: true }
);

export const Employee = mongoose.model('Employee', employeeSchema);
