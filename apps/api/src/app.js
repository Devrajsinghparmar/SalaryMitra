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
import goalRoutes from './modules/money/goal.routes.js';
// ...


const app = express();

app.use('/api/v1/goals', goalRoutes);

// Required on Render so Express trusts HTTPS headers and real client IPs
app.set('trust proxy', 1);

const allowedOrigins = Array.from(
  new Set(
    [
      env.WEB_ORIGIN,
      'https://salary-mitra.vercel.app',
      'http://localhost:5173',
      'http://localhost:8081',
    ].filter(Boolean)
  )
);

app.use(
  pinoHttp({
    redact: ['req.headers.authorization', 'req.headers.cookie', 'req.body.password'],
  })
);
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (mobile apps, curl, Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-client-type'],
    exposedHeaders: ['Retry-After', 'RateLimit-Reset'],
  })
);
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

app.use(errorHandler);

export default app;