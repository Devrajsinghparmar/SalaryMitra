import { rateLimit } from 'express-rate-limit';

const isProd = process.env.NODE_ENV === 'production';

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProd ? 300 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProd ? 10 : 100, // 10 attempts in production, 100 in local dev
  skipSuccessfulRequests: true, // Successful logins do not count toward lockout
  standardHeaders: true, // Sends RateLimit-* headers
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
  },
});
