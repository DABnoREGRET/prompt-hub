import { Router } from 'express';
import {
  getAdminStatsHandler,
  listAdminUsersHandler,
  updateAdminUserStatusHandler,
} from '../controllers/admin.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.js';
import { validateBody } from '../middlewares/validate.js';
import { updateUserStatusSchema } from '../validators/admin.schema.js';

const router = Router();

router.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  next();
});

router.use(authenticate, requireRole('ADMIN'));

router.get('/stats', getAdminStatsHandler);
router.get('/users', listAdminUsersHandler);
router.patch(
  '/users/:id/status',
  validateBody(updateUserStatusSchema),
  updateAdminUserStatusHandler,
);

export default router;
