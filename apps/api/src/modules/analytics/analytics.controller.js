import * as analyticsService from './analytics.service.js';

export async function summary(req, res, next) {
  try {
    const q = req.validatedQuery ?? req.query;
    const data = await analyticsService.getMonthlySummary(
      req.user.id,
      q.month,
      q.savingsGoal
    );
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function categories(req, res, next) {
  try {
    const q = req.validatedQuery ?? req.query;
    const data = await analyticsService.getCategoryBreakdown(req.user.id, q.month);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function trend(req, res, next) {
  try {
    const q = req.validatedQuery ?? req.query;
    const data = await analyticsService.getMonthlyTrend(req.user.id, q.months);
    res.json(data);
  } catch (err) {
    next(err);
  }
}