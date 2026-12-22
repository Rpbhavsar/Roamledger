import { Router } from 'express';
import { query } from 'express-validator';
import {
  categories,
  monthly,
  recent,
  summary,
} from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const dateFilters = [
  query('dateFrom').optional().isISO8601({ strict: true }),
  query('dateTo').optional().isISO8601({ strict: true }),
];

router.use(authenticate);
router.get('/summary', dateFilters, validateRequest, summary);
router.get(
  '/monthly',
  query('months').optional().isInt({ min: 6, max: 12 }).toInt(),
  validateRequest,
  monthly,
);
router.get('/categories', dateFilters, validateRequest, categories);
router.get(
  '/recent-transactions',
  query('limit').optional().isInt({ min: 1, max: 20 }).toInt(),
  validateRequest,
  recent,
);

export default router;
