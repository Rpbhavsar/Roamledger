import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  addMember,
  create,
  getOne,
  list,
  remove,
  removeMember,
  update,
} from '../controllers/tripController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();
const statuses = ['upcoming', 'ongoing', 'completed', 'cancelled'];
const currencies = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AED', 'AUD', 'CAD'];

const tripBody = [
  body('name').trim().notEmpty().isLength({ max: 150 }),
  body('destination').optional().isString().isLength({ max: 150 }),
  body('startDate').isISO8601({ strict: true }),
  body('endDate').isISO8601({ strict: true }),
  body('budget').isFloat({ min: 0, max: 999999999999999 }).toFloat(),
  body('currencyCode').default('INR').isIn(currencies),
  body('status').isIn(statuses),
  body('notes').optional().isString().isLength({ max: 1000 }),
  body('accent').optional().isString().isLength({ max: 30 }),
  body('coverImage').optional().isString().isLength({ max: 10000 }),
  body('memberIds').optional().isArray({ max: 50 }),
  body('memberIds.*').optional().isInt({ min: 1 }).toInt(),
];

router.use(authenticate);
router.get('/', list);
router.get('/:id', param('id').isInt({ min: 1 }).toInt(), validateRequest, getOne);
router.post('/', tripBody, validateRequest, create);
router.put(
  '/:id',
  [param('id').isInt({ min: 1 }).toInt(), ...tripBody],
  validateRequest,
  update,
);
router.delete('/:id', param('id').isInt({ min: 1 }).toInt(), validateRequest, remove);
router.post(
  '/:id/members',
  [
    param('id').isInt({ min: 1 }).toInt(),
    body('userId').isInt({ min: 1 }).toInt(),
  ],
  validateRequest,
  addMember,
);
router.delete(
  '/:id/members/:userId',
  [
    param('id').isInt({ min: 1 }).toInt(),
    param('userId').isInt({ min: 1 }).toInt(),
  ],
  validateRequest,
  removeMember,
);

export default router;
