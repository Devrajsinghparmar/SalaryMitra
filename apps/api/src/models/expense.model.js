import mongoose from 'mongoose';
import { PAYMENT_MODES } from '@salary-mitra/shared';

const expenseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    amount: { type: Number, required: true, min: 1 }, // whole paise
    date: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: 300, default: '' },
    paymentMode: { type: String, enum: PAYMENT_MODES, default: 'UPI' },
  },
  { timestamps: true }
);

expenseSchema.index({ userId: 1, date: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);