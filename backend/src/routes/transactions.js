import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  create,
  getOne,
  list,
  remove,
  update,
} from '../controllers/transactionController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const categories = [
  'dining',
  'shopping',
  'transport',
  'health',
  'entertainment',
  'education',
  'gifts',
  'travel',
  'accommodation',
  'healthcare',
  'bills',
  'personal_other',
  'rent',
  'groceries',
  'utilities',
  'subscriptions',
  'internet',
  'household',
  'insurance',
  'general_other',
  'stay',
  'flights',
  'trip_food',
  'activities',
  'local_travel',
  'trip_shopping',
  'trip_misc',
  'salary',
  'freelance',
  'refund',
  'gift_in',
  'income_other',
];
const paymentMethods = ['upi', 'card', 'cash', 'bank', 'wallet'];
const scopes = ['personal', 'general', 'income', 'trip'];

const transactionBody = [
  body('scope').isIn(scopes).withMessage('Invalid transaction scope.'),
  body('tripId').if(body('scope').equals('trip')).isInt({ min: 1 }).toInt(),
  body('title').trim().notEmpty().isLength({ max: 150 }),
  body('amount').isFloat({ gt: 0, max: 999999999999999 }).toFloat(),
  body('category').isIn(categories).withMessage('Invalid category.'),
  body('paymentMethod').isIn(paymentMethods).withMessage('Invalid payment method.'),
  body('date').isISO8601({ strict: true }).toDate(),
  body('currencyCode')
    .default('INR')
    .isIn(['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AED', 'AUD', 'CAD']),
  body('notes').optional().isString().isLength({ max: 1000 }),
  body('recurring').optional().isBoolean().toBoolean(),
  body('receiptImage').optional().isString().isLength({ max: 10000 }),
];

router.use(authenticate);

router.get(
  '/',
  [
    query('type').optional().isIn(['income', 'expense']),
    query('category').optional().isIn(categories),
    query('paymentMethod').optional().isIn(paymentMethods),
    query('dateFrom').optional().isISO8601({ strict: true }),
    query('dateTo').optional().isISO8601({ strict: true }),
    query('search').optional().isString().isLength({ max: 100 }),
    query('sort').optional().isIn(['date-desc', 'date-asc', 'amount-desc', 'amount-asc']),
  ],
  validateRequest,
  list,
);

router.get(
  '/:id',
  param('id').isInt({ min: 1 }).toInt(),
  validateRequest,
  getOne,
);

router.post('/', transactionBody, validateRequest, create);
router.put('/:id', [
  param('id').isInt({ min: 1 }).toInt(),
  ...transactionBody,
], validateRequest, update);
router.delete(
  '/:id',
  param('id').isInt({ min: 1 }).toInt(),
  validateRequest,
  remove,
);

export default router;
