import { Router } from 'express';
import { incomeSchema, expenseSchema, emiSchema, budgetSchema } from '@salary-mitra/shared';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  objectIdParamSchema,
  categoryBodySchema,
  payEmiBodySchema,
  listQuerySchema,
} from './money.validation.js';
import * as ctrl from './money.controller.js';

const router = Router();
router.use(requireAuth);

// Categories (Topics)
router.get('/categories', ctrl.listCategories);
router.post('/categories', validate({ body: categoryBodySchema }), ctrl.createCategory);
router.delete('/categories/:id', validate({ params: objectIdParamSchema }), ctrl.deleteCategory);

// Incomes
router.get('/incomes', validate({ query: listQuerySchema }), ctrl.listIncomes);
router.post('/incomes', validate({ body: incomeSchema }), ctrl.createIncome);
router.delete('/incomes/:id', validate({ params: objectIdParamSchema }), ctrl.deleteIncome);

// Expenses
router.get('/expenses', validate({ query: listQuerySchema }), ctrl.listExpenses);
router.post('/expenses', validate({ body: expenseSchema }), ctrl.createExpense);
router.delete('/expenses/:id', validate({ params: objectIdParamSchema }), ctrl.deleteExpense);

// EMIs
router.get('/emis', ctrl.listEmis);
router.post('/emis', validate({ body: emiSchema }), ctrl.createEmi);
router.post('/emis/:id/pay', validate({ params: objectIdParamSchema, body: payEmiBodySchema }), ctrl.payEmi);
router.delete('/emis/:id', validate({ params: objectIdParamSchema }), ctrl.deleteEmi);

// Budgets
router.get('/budgets', validate({ query: listQuerySchema }), ctrl.listBudgets);
router.post('/budgets', validate({ body: budgetSchema }), ctrl.upsertBudget);
router.delete('/budgets/:id', validate({ params: objectIdParamSchema }), ctrl.deleteBudget);

export default router;
