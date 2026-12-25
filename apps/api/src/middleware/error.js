import { env } from '../config/env.js';

export const errorHandler = (err, req, res, _next) => {
  req.log?.error({ err }, 'Unhandled error');
  const status = err.statusCode || 500;
  res.status(status).json({
    message: status === 500 && env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error',
  });
};