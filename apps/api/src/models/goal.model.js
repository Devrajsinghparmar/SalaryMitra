import mongoose from 'mongoose';

const goalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    targetAmount: { type: Number, required: true, min: 1 }, // stored in paise
    savedAmount: { type: Number, default: 0, min: 0 }, // stored in paise
    deadline: { type: Date, default: null },
    color: { type: String, default: '#10b981' },
  },
  { timestamps: true }
);

export const Goal = mongoose.model('Goal', goalSchema);