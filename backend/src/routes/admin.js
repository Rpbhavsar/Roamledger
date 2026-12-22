import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  stats,
  status,
  users,
} from '../controllers/adminController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorizeRoles } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));
router.get('/users', users);
router.patch(
  '/users/:id/status',
  [
    param('id').isInt({ min: 1 }).toInt(),
    body('isActive').isBoolean().toBoolean(),
  ],
  validateRequest,
  status,
);
router.get('/stats', stats);

export default router;
