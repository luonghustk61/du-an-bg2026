import mongoose from 'mongoose';

const kpiTargetSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    roleType: { type: String, enum: ['Editor', 'Content Writer', 'Seller', 'Support', 'Designer', 'Marketer'], required: true },
    period: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'monthly' },
    month: { type: String, required: true },
    metric: {
      type: String,
      enum: [
        'videosCompleted',
        'views',
        'engagements',
        'roas',
        'cpl',
        'ideasGenerated',
        'designsUploaded',
        'winningProductsFound',
        'salesVolume',
        'revenue'
      ],
      required: true
    },
    targetValue: { type: Number, required: true, min: 0 },
    note: { type: String, default: '' },
    bonusAmount: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true }
);

kpiTargetSchema.index({ employee: 1, month: 1, metric: 1 }, { unique: true });

export const KpiTarget = mongoose.model('KpiTarget', kpiTargetSchema);
