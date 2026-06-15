import { Router } from 'express';
import { body } from 'express-validator';
import { register, login, refresh, logout, getMe, updateMe, changePassword, updatePreferences } from '../controllers/auth.controller.js';
import { auth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';

const router = Router();

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 50 }),
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.post('/refresh', [body('refreshToken').notEmpty()], validate, refresh);
router.post('/logout', auth, logout);
router.get('/me', auth, getMe);
router.patch('/me', auth, updateMe);
router.patch('/me/password', auth, [body('currentPassword').notEmpty(), body('newPassword').isLength({ min: 8 })], validate, changePassword);
router.patch('/me/preferences', auth, updatePreferences);

export default router;
