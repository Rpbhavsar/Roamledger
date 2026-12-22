import { Router } from 'express';
import { body } from 'express-validator';
import {
  login,
  logout,
  profile,
  register,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validateRequest } from '../middleware/validateRequest.js';

const router = Router();

const nameValidation = body('name')
  .trim()
  .notEmpty()
  .withMessage('Name is required.')
  .isLength({ max: 100 })
  .withMessage('Name must be 100 characters or fewer.');

const emailValidation = body('email')
  .trim()
  .isEmail()
  .withMessage('A valid email is required.')
  .normalizeEmail()
  .isLength({ max: 191 })
  .withMessage('Email must be 191 characters or fewer.');

const passwordValidation = body('password')
  .isString()
  .isLength({ min: 4, max: 72 })
  .withMessage('Password must be between 4 and 72 characters.');

router.post(
  '/register',
  [nameValidation, emailValidation, passwordValidation],
  validateRequest,
  register,
);

router.post(
  '/login',
  [emailValidation, passwordValidation],
  validateRequest,
  login,
);

router.get('/me', authenticate, profile);
router.post('/logout', authenticate, logout);

export default router;
