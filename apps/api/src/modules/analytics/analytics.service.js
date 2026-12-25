import mongoose from 'mongoose';
import { Income } from '../../models/income.model.js';
import { Expense } from '../../models/expense.model.js';
import { EMI } from '../../models/emi.model.js';
import { Payment } from '../../models/payment.model.js';
import { Budget } from '../../models/budget.model.js';

function getMonthBounds(monthStr) {
  const [year, month] = monthStr.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start, end, year, month, daysInMonth };
}

function getCurrentMonthStr() {
  return new Date().toISOString().slice(0, 7);
}

export async function getMonthlySummary(userId, monthStr = getCurrentMonthStr(), savingsGoal = 0) {
  const uid = new mongoose.Types.ObjectId(userId);
  const { start, end, daysInMonth } = getMonthBounds(monthStr);

  // 1. Aggregate monthly income
  const [incomeAgg] = await Income.aggregate([
    { $match: { userId: uid, date: { $gte: start, $lt: end } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const income = incomeAgg?.total ?? 0;

  // 2. Aggregate monthly expenses
  const [expenseAgg] = await Expense.aggregate([
    { $match: { userId: uid, date: { $gte: start, $lt: end } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const expenseTotal = expenseAgg?.total ?? 0;

  // 3. Active EMIs for this month & payment status
  const activeEmis = await EMI.find({
    userId: uid,
    active: true,
    startDate: mongoose.trusted({ $lt: end }),
    endDate: mongoose.trusted({ $gte: start }),
  })
    .sort({ dueDay: 1 })
    .lean();

  const payments = await Payment.find({ userId: uid, month: monthStr }).lean();
  const paidEmiIds = new Set(payments.map((p) => p.emiId.toString()));

  const emiTotal = activeEmis.reduce((sum, emi) => sum + emi.amount, 0);
  const emiPaidTotal = activeEmis
    .filter((emi) => paidEmiIds.has(emi._id.toString()))
    .reduce((sum, emi) => sum + emi.amount, 0);

  // Next upcoming unpaid EMI
  const todayDay = new Date().getUTCDate();
  const upcomingEmis = activeEmis.filter((emi) => !paidEmiIds.has(emi._id.toString()));
  const nextEmi =
    upcomingEmis.find((emi) => emi.dueDay >= todayDay) || upcomingEmis[0] || null;

  // 4. Financial health calculations (safe against zero income)
  const savings = income - emiTotal - expenseTotal;
  const savingsRate = income > 0 ? Number(((savings / income) * 100).toFixed(2)) : 0;
  const emiRatio = income > 0 ? Number(((emiTotal / income) * 100).toFixed(2)) : 0;
  const emiWarning = emiRatio > 40;

  // Remaining days in the target month
  const now = new Date();
  const currentMonth = getCurrentMonthStr();
  let daysLeft = daysInMonth;
  if (monthStr === currentMonth) {
    daysLeft = Math.max(1, daysInMonth - now.getUTCDate() + 1);
  } else if (monthStr < currentMonth) {
    daysLeft = 0;
  }

  const remainingSpendable = income - emiTotal - savingsGoal - expenseTotal;
  const safeDailyLimit =
    daysLeft > 0 ? Math.max(0, Math.floor(remainingSpendable / daysLeft)) : 0;

  return {
    month: monthStr,
    income,
    emiTotal,
    emiPaidTotal,
    expenseTotal,
    savings,
    savingsRate,
    emiRatio,
    emiWarning,
    safeDailyLimit,
    daysLeft,
    nextEmi: nextEmi
      ? {
          id: nextEmi._id,
          name: nextEmi.name,
          amount: nextEmi.amount,
          dueDay: nextEmi.dueDay,
        }
      : null,
  };
}

export async function getCategoryBreakdown(userId, monthStr = getCurrentMonthStr()) {
  const uid = new mongoose.Types.ObjectId(userId);
  const { start, end } = getMonthBounds(monthStr);

  const grouped = await Expense.aggregate([
    { $match: { userId: uid, date: { $gte: start, $lt: end } } },
    { $group: { _id: '$categoryId', spent: { $sum: '$amount' }, count: { $sum: 1 } } },
    {
      $lookup: {
        from: 'categories',
        localField: '_id',
        foreignField: '_id',
        as: 'category',
      },
    },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    { $sort: { spent: -1 } },
  ]);

  const budgets = await Budget.find({ userId: uid, month: monthStr }).lean();
  const budgetMap = new Map(budgets.map((b) => [b.categoryId.toString(), b.limit]));

  const totalSpent = grouped.reduce((sum, item) => sum + item.spent, 0);

  const items = grouped.map((item) => {
    const catId = item._id.toString();
    const limit = budgetMap.get(catId) ?? null;
    const budgetPercent = limit && limit > 0 ? Number(((item.spent / limit) * 100).toFixed(1)) : null;

    let alert = null;
    if (budgetPercent !== null) {
      if (budgetPercent >= 100) alert = 'EXCEEDED_100';
      else if (budgetPercent >= 80) alert = 'WARNING_80';
    }

    return {
      categoryId: catId,
      name: item.category?.name ?? 'Uncategorized',
      icon: item.category?.icon ?? 'layers',
      spent: item.spent,
      count: item.count,
      sharePercent: totalSpent > 0 ? Number(((item.spent / totalSpent) * 100).toFixed(1)) : 0,
      budgetLimit: limit,
      budgetPercent,
      alert,
    };
  });

  return { month: monthStr, totalSpent, items };
}

export async function getMonthlyTrend(userId, monthsCount = 6) {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const results = [];

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const monthStr = d.toISOString().slice(0, 7);
    const { start, end } = getMonthBounds(monthStr);

    const [inc] = await Income.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const [exp] = await Expense.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lt: end } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const emis = await EMI.find({
      userId: uid,
      active: true,
      startDate: mongoose.trusted({ $lt: end }),
      endDate: mongoose.trusted({ $gte: start }),
    }).lean();

    const income = inc?.total ?? 0;
    const expenseTotal = exp?.total ?? 0;
    const emiTotal = emis.reduce((sum, e) => sum + e.amount, 0);
    const savings = income - emiTotal - expenseTotal;

    results.push({
      month: monthStr,
      income,
      emiTotal,
      expenseTotal,
      savings,
    });
  }

  return { months: results };
}