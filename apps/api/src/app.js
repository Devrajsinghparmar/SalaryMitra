import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './modules/auth/auth.routes.js';
import moneyRoutes from './modules/money/money.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import reportRoutes from './modules/reports/reports.routes.js';
import rateLimit from 'express-rate-limit';

const isProd = process.env.NODE_ENV === 'production';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProd ? 10 : 100, // 10 attempts in production, 100 in local dev
  skipSuccessfulRequests: true, // Successful logins do not count toward the limit
  standardHeaders: true, // Sends Retry-After / RateLimit-* headers
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
  },
});

const app = express();

app.use(
  pinoHttp({
    redact: ['req.headers.authorization', 'req.headers.cookie', 'req.body.password'],
  })
);
app.use(helmet());
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
app.use(generalLimiter);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', moneyRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1', reportRoutes);

app.use(
  cors({
    origin: ['http://localhost:5173', 'http://localhost:8081'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-client-type'],
  })
);

app.use(errorHandler);

export default app;