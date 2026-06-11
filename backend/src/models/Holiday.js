import mongoose from 'mongoose';

const holidaySchema = new mongoose.Schema(
  {
    date: { type: Date, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['public', 'company', 'custom'],
      default: 'company'
    },
    isApproved: { type: Boolean, default: true },
    isPaid: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }
  },
  { timestamps: true }
);

export const Holiday = mongoose.model('Holiday', holidaySchema);
