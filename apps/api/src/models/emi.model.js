import mongoose from 'mongoose';

const emiSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 1 }, // whole paise
    dueDay: { type: Number, required: true, min: 1, max: 31 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

emiSchema.index({ userId: 1, active: 1 });

export const EMI = mongoose.model('EMI', emiSchema);