import { DEFAULT_CATEGORIES } from '@salary-mitra/shared';
import { Category } from '../../models/category.model.js';
import { Income } from '../../models/income.model.js';
import { Expense } from '../../models/expense.model.js';
import { EMI } from '../../models/emi.model.js';
import { Payment } from '../../models/payment.model.js';
import { Budget } from '../../models/budget.model.js';

// --- CATEGORIES (Topics) ---
export async function listCategories(req, res, next) {
  try {
    // Seed global defaults automatically on first request if empty
    const globalCount = await Category.countDocuments({ userId: null });
    if (globalCount === 0) {
      await Category.insertMany(DEFAULT_CATEGORIES.map((c) => ({ ...c, userId: null })));
    }

    const items = await Category.find({
      $or: [{ userId: null }, { userId: req.user.id }],
    }).sort({ userId: 1, name: 1 });

    res.json({ items });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const item = await Category.create({
      userId: req.user.id,
      name: req.body.name,
      icon: req.body.icon,
    });
    res.status(201).json({ item });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Topic with this name already exists' });
    }
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const deleted = await Category.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id, // prevents deleting global categories or other users' topics
    });
    if (!deleted) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}

// --- INCOMES ---
export async function listIncomes(req, res, next) {
  try {
    const { page = 1, limit = 20, from, to } = req.validatedQuery ?? req.query;
    const filter = { userId: req.user.id };
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }

    const [items, total] = await Promise.all([
      Income.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(limit),
      Income.countDocuments(filter),
    ]);
    res.json({ items, total, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function createIncome(req, res, next) {
  try {
    const item = await Income.create({
      userId: req.user.id,
      source: req.body.source,
      amount: req.body.amount,
      date: req.body.date,
      recurring: req.body.recurring,
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
}

export async function deleteIncome(req, res, next) {
  try {
    const deleted = await Income.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}

// --- EXPENSES ---
export async function listExpenses(req, res, next) {
  try {
    const { page = 1, limit = 20, from, to, category } = req.validatedQuery ?? req.query;
    const filter = { userId: req.user.id };
    if (category) filter.categoryId = category;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }

    const [items, total] = await Promise.all([
      Expense.find(filter)
        .populate('categoryId', 'name icon')
        .sort({ date: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Expense.countDocuments(filter),
    ]);
    res.json({ items, total, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function createExpense(req, res, next) {
  try {
    // Verify category exists and is either global or owned by user
    const validCat = await Category.findOne({
      _id: req.body.categoryId,
      $or: [{ userId: null }, { userId: req.user.id }],
    });
    if (!validCat) return res.status(400).json({ message: 'Invalid category' });

    const item = await Expense.create({
      userId: req.user.id,
      categoryId: req.body.categoryId,
      amount: req.body.amount,
      date: req.body.date,
      note: req.body.note,
      paymentMode: req.body.paymentMode,
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const deleted = await Expense.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}

// --- EMIs & PAYMENTS ---
export async function listEmis(req, res, next) {
  try {
    const emis = await EMI.find({ userId: req.user.id }).sort({ dueDay: 1 }).lean();
    const payments = await Payment.find({ userId: req.user.id }).lean();
    const paidSet = new Set(payments.map((p) => `${p.emiId}_${p.month}`));

    const currentMonth = new Date().toISOString().slice(0, 7);
    const items = emis.map((emi) => ({
      ...emi,
      paidThisMonth: paidSet.has(`${emi._id}_${currentMonth}`),
    }));

    res.json({ items });
  } catch (err) {
    next(err);
  }
}

export async function createEmi(req, res, next) {
  try {
    const item = await EMI.create({
      userId: req.user.id,
      name: req.body.name,
      amount: req.body.amount,
      dueDay: req.body.dueDay,
      startDate: req.body.startDate,
      endDate: req.body.endDate,
      active: req.body.active,
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
}

export async function payEmi(req, res, next) {
  try {
    const emi = await EMI.findOne({ _id: req.params.id, userId: req.user.id });
    if (!emi) return res.status(404).json({ message: 'EMI not found' });

    const payment = await Payment.create({
      userId: req.user.id,
      emiId: emi._id,
      month: req.body.month,
    });
    res.status(201).json({ payment });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'EMI already marked paid for this month' });
    }
    next(err);
  }
}

export async function deleteEmi(req, res, next) {
  try {
    const deleted = await EMI.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ message: 'Not found' });
    await Payment.deleteMany({ emiId: deleted._id, userId: req.user.id });
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}

// --- BUDGETS ---
export async function listBudgets(req, res, next) {
  try {
    const q = req.validatedQuery ?? req.query;
    const filter = { userId: req.user.id };
    if (q.month) filter.month = q.month;
    const items = await Budget.find(filter).populate('categoryId', 'name icon');
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

export async function upsertBudget(req, res, next) {
  try {
    const item = await Budget.findOneAndUpdate(
      {
        userId: req.user.id,
        categoryId: req.body.categoryId,
        month: req.body.month,
      },
      { $set: { limit: req.body.limit } },
      { new: true, upsert: true }
    );
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(req, res, next) {
  try {
    const deleted = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ message: 'Not found' });
    res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}