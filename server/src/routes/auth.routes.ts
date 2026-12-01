import { Router } from 'express';
import {
  changePassword,
  login,
  logout,
  me,
  refreshSession,
  register,
  updateMe,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { createAuthRateLimiter } from '../middlewares/rateLimiter.js';
import { validateBody } from '../middlewares/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/auth.schema.js';

const router = Router();
const authRateLimiter = createAuthRateLimiter();

router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
});

router.post('/register', authRateLimiter, validateBody(registerSchema), register);
router.post('/login', authRateLimiter, validateBody(loginSchema), login);
router.post('/logout', authenticate, logout);
router.post('/refresh', authenticate, refreshSession);
router.get('/me', authenticate, me);
router.patch('/me', authenticate, validateBody(updateProfileSchema), updateMe);
router.patch(
  '/password',
  authenticate,
  authRateLimiter,
  validateBody(changePasswordSchema),
  changePassword,
);

export default router;
