import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    workDate: { type: Date, required: true },
    checkInAt: { type: Date },
    checkOutAt: { type: Date },
    checkInIp: { type: String, default: '' },
    checkOutIp: { type: String, default: '' },
    scheduleStart: { type: String, enum: ['08:30', '09:00', '13:00'], default: '09:00' },
    scheduleEnd: { type: String, enum: ['13:00', '16:30', '17:00'], default: '17:00' },
    workMode: {
      type: String,
      enum: ['office', 'remote', 'leave', 'holiday', 'weekend', 'makeup'],
      default: 'office'
    },
    leaveType: {
      type: String,
      enum: ['sick', 'personal', 'paid', 'unpaid', 'emergency_personal', ''],
      default: ''
    },
    lateMinutes: { type: Number, default: 0 },
    earlyLeaveMinutes: { type: Number, default: 0 },
    totalWorkingMinutes: { type: Number, default: 0 },
    workdayCredit: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['scheduled', 'present', 'late', 'early_leave', 'absent', 'partial', 'remote', 'leave', 'holiday', 'weekend', 'excused'],
      default: 'present'
    },
    explanation: { type: String, default: '' },
    explanationUpdatedAt: { type: Date },
    explanationStatus: {
      type: String,
      enum: ['not_required', 'required', 'submitted', 'approved', 'rejected'],
      default: 'not_required'
    },
    makeupRequest: {
      status: {
        type: String,
        enum: ['none', 'pending', 'approved', 'rejected', 'late'],
        default: 'none'
      },
      shiftType: {
        type: String,
        enum: ['morning', 'afternoon', 'full', ''],
        default: ''
      },
      workdayCredit: { type: Number, default: 0 },
      requestedAt: Date,
      reason: { type: String, default: '' },
      message: { type: String, default: '' },
      reviewedAt: Date,
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }
    },
    adminNote: { type: String, default: '' },
    source: { type: String, enum: ['manual', 'excel', 'system'], default: 'manual' }
  },
  { timestamps: true }
);

attendanceSchema.index({ employee: 1, workDate: 1 }, { unique: true });

export const Attendance = mongoose.model('Attendance', attendanceSchema);
