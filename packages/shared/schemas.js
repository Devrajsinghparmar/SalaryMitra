import { z } from 'zod';
import { PAYMENT_MODES } from './constants.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  currency: z.string().length(3).default('INR'),
  timezone: z.string().min(3).max(60).default('Asia/Kolkata'),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1).max(128),
});

export const incomeSchema = z.object({
  source: z.string().trim().min(1).max(100),
  amount: z.number().int().positive(), // whole paise
  date: z.coerce.date(),
  recurring: z.boolean().default(false),
});

export const expenseSchema = z.object({
  categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID'),
  amount: z.number().int().positive(), // whole paise
  date: z.coerce.date(),
  note: z.string().trim().max(300).optional().default(''),
  paymentMode: z.enum(PAYMENT_MODES).default('UPI'),
});

export const emiSchema = z.object({
  name: z.string().trim().min(1).max(100),
  amount: z.number().int().positive(), // whole paise
  dueDay: z.number().int().min(1).max(31),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  active: z.boolean().default(true),
});

export const budgetSchema = z.object({
  categoryId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid category ID'),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be YYYY-MM'),
  limit: z.number().int().positive(), // whole paise
});