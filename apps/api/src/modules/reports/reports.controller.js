import { z } from 'zod';
import { User } from '../../models/user.model.js';
import { Report } from '../../models/report.model.js';
import { PushToken } from '../../models/pushToken.model.js';
import { getMonthlySummary, getCategoryBreakdown } from '../analytics/analytics.service.js';
import { buildMonthlyReportPdf } from './pdf.service.js';

export const monthParamSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be YYYY-MM'),
});

export const pushTokenSchema = z.object({
  token: z.string().min(10).max(255),
  platform: z.enum(['android', 'ios', 'web']).default('android'),
});

export async function listReports(req, res, next) {
  try {
    const items = await Report.find({ userId: req.user.id }).sort({ month: -1 }).limit(24);
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

export async function getOrBuildReport(req, res, next) {
  try {
    const { month } = req.params;
    const [summary, categories] = await Promise.all([
      getMonthlySummary(req.user.id, month),
      getCategoryBreakdown(req.user.id, month),
    ]);

    const summaryJson = { summary, categories };
    const report = await Report.findOneAndUpdate(
      { userId: req.user.id, month },
      { $set: { summaryJson } },
      { new: true, upsert: true }
    );

    res.json({ report });
  } catch (err) {
    next(err);
  }
}

export async function downloadReportPdf(req, res, next) {
  try {
    const { month } = req.params;
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const [summary, categories] = await Promise.all([
      getMonthlySummary(req.user.id, month),
      getCategoryBreakdown(req.user.id, month),
    ]);

    const pdfBuffer = await buildMonthlyReportPdf({ user, summary, categories });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="SalaryMitra-Statement-${month}.pdf"`
    );
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function registerPushToken(req, res, next) {
  try {
    const record = await PushToken.findOneAndUpdate(
      { token: req.body.token },
      { $set: { userId: req.user.id, platform: req.body.platform } },
      { new: true, upsert: true }
    );
    res.status(201).json({ item: record });
  } catch (err) {
    next(err);
  }
}