import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    roleType: {
      type: String,
      enum: ['Editor', 'Content Writer', 'Seller', 'Support', 'Designer', 'Marketer'],
      required: true
    },
    title: { type: String, required: true, trim: true },
    taskDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['todo', 'in_progress', 'completed', 'blocked'],
      default: 'todo'
    },
    completedAt: { type: Date },
    acceptedAt: { type: Date },
    employeeLocked: { type: Boolean, default: false },
    adminReviewStatus: {
      type: String,
      enum: ['pending', 'passed', 'needs_revision'],
      default: 'pending'
    },
    adminReviewNote: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    reviewedAt: { type: Date },
    notes: { type: String, default: '' },
    editor: {
      videoLink: String,
      videoCount: { type: Number, default: 0 },
      videoDurationMinutes: Number,
      videoDurationSeconds: { type: Number, default: 0 },
      platform: { type: String, enum: ['TikTok', 'FB Reels', 'YouTube', 'Other'] },
      views: { type: Number, default: 0 },
      engagements: { type: Number, default: 0 }
    },
    marketer: {
      campaignName: String,
      platform: { type: String, enum: ['Facebook', 'Google', 'TikTok', 'Other'] },
      budgetSpent: { type: Number, default: 0 },
      revenueGenerated: { type: Number, default: 0 },
      leads: { type: Number, default: 0 },
      roas: { type: Number, default: 0 },
      cpl: { type: Number, default: 0 }
    },
    seller: {
      ideasGenerated: { type: Number, default: 0 },
      designsUploaded: { type: Number, default: 0 },
      platform: { type: String, enum: ['Etsy', 'Shopify', 'Amazon', 'Other'] },
      winningProductsFound: { type: Number, default: 0 },
      salesVolume: { type: Number, default: 0 },
      revenueFromNewDesigns: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

taskSchema.pre('save', function calculateDerivedMetrics(next) {
  if (this.roleType === 'Marketer') {
    const spent = Number(this.marketer?.budgetSpent || 0);
    const revenue = Number(this.marketer?.revenueGenerated || 0);
    const leads = Number(this.marketer?.leads || 0);
    this.marketer.roas = spent > 0 ? Number((revenue / spent).toFixed(2)) : 0;
    this.marketer.cpl = leads > 0 ? Number((spent / leads).toFixed(2)) : 0;
  }
  next();
});

export const Task = mongoose.model('Task', taskSchema);
