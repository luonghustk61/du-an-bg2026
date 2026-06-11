import mongoose from 'mongoose';

const leaveRequestSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    type: {
      type: String,
      enum: ['sick', 'personal', 'paid', 'unpaid', 'remote', 'emergency_personal'],
      required: true
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    leaveShift: {
      type: String,
      enum: ['morning', 'afternoon', 'full'],
      default: 'full'
    },
    leaveDayCredit: { type: Number, default: 1 },
    reason: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    reviewedAt: { type: Date },
    reviewNote: { type: String, default: '' }
    ,
    isLateRequest: { type: Boolean, default: false },
    requiresAdminOverride: { type: Boolean, default: false },
    overrideByAdmin: { type: Boolean, default: false },
    overrideReason: { type: String, default: '' }
  },
  { timestamps: true }
);

export const LeaveRequest = mongoose.model('LeaveRequest', leaveRequestSchema);
