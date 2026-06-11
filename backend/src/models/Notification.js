import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
    type: {
      type: String,
      enum: [
        'task_assigned',
        'task_created',
        'task_accepted',
        'task_completed',
        'task_reviewed',
        'kpi_assigned',
        'leave_requested',
        'leave_reviewed',
        'attendance_explanation_submitted',
        'attendance_explanation_reviewed',
        'makeup_requested',
        'makeup_reviewed'
      ],
      required: true
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    readAt: { type: Date, default: null }
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
