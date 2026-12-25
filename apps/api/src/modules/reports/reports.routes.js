import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { monthParamSchema, pushTokenSchema } from './reports.controller.js';
import * as ctrl from './reports.controller.js';

const router = Router();
router.use(requireAuth);

router.get('/reports', ctrl.listReports);
router.get('/reports/:month', validate({ params: monthParamSchema }), ctrl.getOrBuildReport);
router.get('/reports/:month/pdf', validate({ params: monthParamSchema }), ctrl.downloadReportPdf);
router.post('/push-tokens', validate({ body: pushTokenSchema }), ctrl.registerPushToken);

export default router;