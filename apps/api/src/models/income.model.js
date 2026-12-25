import mongoose from 'mongoose';

const incomeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    source: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 1 }, // whole paise
    date: { type: Date, required: true },
    recurring: { type: Boolean, default: false },
  },
  { timestamps: true }
);

incomeSchema.index({ userId: 1, date: -1 });

export const Income = mongoose.model('Income', incomeSchema);