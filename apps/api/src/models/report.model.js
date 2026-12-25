import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ }, // YYYY-MM
    summaryJson: { type: mongoose.Schema.Types.Mixed, required: true },
    emailedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

reportSchema.index({ userId: 1, month: 1 }, { unique: true });

export const Report = mongoose.model('Report', reportSchema);