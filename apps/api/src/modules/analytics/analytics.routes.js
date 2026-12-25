import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { monthQuerySchema, trendQuerySchema } from './analytics.validation.js';
import * as ctrl from './analytics.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/summary', validate({ query: monthQuerySchema }), ctrl.summary);
router.get('/categories', validate({ query: monthQuerySchema }), ctrl.categories);
router.get('/trend', validate({ query: trendQuerySchema }), ctrl.trend);

export default router;