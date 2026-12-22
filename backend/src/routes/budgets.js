import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  create,
  getOne,
  list,
  remove,
  update,
} from '../controllers/budgetController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const categories = [
  'dining',
  'groceries',
  'shopping',
  'transport',
  'travel',
  'accommodation',
  'health',
  'healthcare',
  'education',
  'entertainment',
  'rent',
  'utilities',
  'subscriptions',
  'internet',
  'household',
  'insurance',
  'bills',
  'gifts',
  'personal_other',
  'general_other',
];
const periods = ['weekly', 'monthly', 'yearly', 'custom'];
const currencies = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AED', 'AUD', 'CAD'];

const budgetBody = [
  body('name').trim().notEmpty().isLength({ max: 120 }),
  body('amount').isFloat({ min: 0, max: 999999999999999 }).toFloat(),
  body('currencyCode').default('INR').isIn(currencies),
  body('period').isIn(periods),
  body('category').optional({ nullable: true }).isIn(categories),
  body('startDate')
    .if(body('period').equals('custom'))
    .isISO8601({ strict: true }),
  body('endDate')
    .if(body('period').equals('custom'))
    .isISO8601({ strict: true }),
];

router.use(authenticate);
router.get('/', list);
router.get('/:id', param('id').isInt({ min: 1 }).toInt(), validateRequest, getOne);
router.post('/', budgetBody, validateRequest, create);
router.put(
  '/:id',
  [param('id').isInt({ min: 1 }).toInt(), ...budgetBody],
  validateRequest,
  update,
);
router.delete(
  '/:id',
  param('id').isInt({ min: 1 }).toInt(),
  validateRequest,
  remove,
);

export default router;
