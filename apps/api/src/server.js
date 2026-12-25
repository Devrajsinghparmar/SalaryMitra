// src/server.js
import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  await connectDB();
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Salary Mitra API running on http://localhost:${env.PORT} and http://0.0.0.0:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});