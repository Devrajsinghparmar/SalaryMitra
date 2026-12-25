import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('sanitizeFilter', true);
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI);
}