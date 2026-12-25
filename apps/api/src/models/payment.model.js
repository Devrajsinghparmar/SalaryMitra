import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    emiId: { type: mongoose.Schema.Types.ObjectId, ref: 'EMI', required: true },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ }, // YYYY-MM
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

paymentSchema.index({ emiId: 1, month: 1 }, { unique: true });

export const Payment = mongoose.model('Payment', paymentSchema);