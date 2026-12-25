import { Agenda } from 'agenda';
import { MongoBackend } from '@agendajs/mongo-backend';
import mongoose from 'mongoose';
import { formatINR } from '@salary-mitra/shared';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { User } from './models/user.model.js';
import { EMI } from './models/emi.model.js';
import { Payment } from './models/payment.model.js';
import { Report } from './models/report.model.js';
import { getMonthlySummary, getCategoryBreakdown } from './modules/analytics/analytics.service.js';
import { buildMonthlyReportPdf } from './modules/reports/pdf.service.js';
import { sendEmail, sendPushToUser } from './modules/reports/notification.service.js';

const agenda = new Agenda({
  backend: new MongoBackend({ address: env.MONGODB_URI, collection: 'agendaJobs' }),
  processEvery: '1 minute',
});

// Job 1: Daily EMI Reminder (3 days before dueDay & on dueDay)
agenda.define('daily-emi-reminders', async () => {
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const today = now.getUTCDate();
  const threeDaysAhead = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), today + 3)).getUTCDate();

  const activeEmis = await EMI.find({
    active: true,
    dueDay: mongoose.trusted({ $in: [today, threeDaysAhead] }),
  }).lean();

  for (const emi of activeEmis) {
    const alreadyPaid = await Payment.findOne({ emiId: emi._id, month: currentMonth }).lean();
    if (alreadyPaid) continue;

    const user = await User.findById(emi.userId).lean();
    if (!user || user.status !== 'active') continue;

    const timing = emi.dueDay === today ? 'due today' : `due in 3 days (Day ${emi.dueDay})`;
    const title = `EMI Reminder: ${emi.name}`;
    const body = `Your ${emi.name} EMI of ${formatINR(emi.amount)} is ${timing}.`;

    await Promise.all([
      sendPushToUser(user._id, { title, body, data: { screen: 'emis', emiId: emi._id.toString() } }),
      sendEmail({
        to: user.email,
        subject: title,
        html: `<p>Hi ${user.name},</p><p>${body}</p><p>Log in to Salary Mitra to mark it paid.</p>`,
      }),
    ]);
  }
});

// Job 2: 1st-of-Month Automated Statement + PDF Email
agenda.define('monthly-summary-reports', async () => {
  const now = new Date();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const targetMonth = prev.toISOString().slice(0, 7);

  const users = await User.find({ status: 'active', reportEmailOn: true }).lean();

  for (const user of users) {
    const existing = await Report.findOne({ userId: user._id, month: targetMonth }).lean();
    if (existing?.emailedAt) continue;

    const [summary, categories] = await Promise.all([
      getMonthlySummary(user._id.toString(), targetMonth),
      getCategoryBreakdown(user._id.toString(), targetMonth),
    ]);

    const pdfBuffer = await buildMonthlyReportPdf({ user, summary, categories });

    await sendEmail({
      to: user.email,
      subject: `Your Salary Mitra Monthly Statement (${targetMonth})`,
      html: `
        <p>Hi ${user.name},</p>
        <p>Here is your financial summary for <strong>${targetMonth}</strong>:</p>
        <ul>
          <li>Income: <strong>${formatINR(summary.income)}</strong></li>
          <li>EMIs: <strong>${formatINR(summary.emiTotal)}</strong></li>
          <li>Expenses: <strong>${formatINR(summary.expenseTotal)}</strong></li>
          <li>Net Savings: <strong>${formatINR(summary.savings)}</strong> (${summary.savingsRate}%)</li>
        </ul>
        <p>Your detailed PDF statement is attached.</p>
      `,
      attachments: [
        {
          filename: `SalaryMitra-Statement-${targetMonth}.pdf`,
          content: pdfBuffer,
        },
      ],
    });

    await Report.findOneAndUpdate(
      { userId: user._id, month: targetMonth },
      { $set: { summaryJson: { summary, categories }, emailedAt: new Date() } },
      { upsert: true }
    );
  }
});

async function startWorker() {
  await connectDB();
  await agenda.start();

  await agenda.every('0 9 * * *', 'daily-emi-reminders');
  await agenda.every('0 8 1 * *', 'monthly-summary-reports');

  console.log('Salary Mitra Agenda worker running (EMI reminders & monthly PDF reports scheduled)');
}

startWorker().catch((err) => {
  console.error('Worker startup failed:', err);
  process.exit(1);
});