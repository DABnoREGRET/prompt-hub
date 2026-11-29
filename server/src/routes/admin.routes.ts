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

router.use(authenticate, requireRole('ADMIN'));

router.get('/stats', getAdminStatsHandler);
router.get('/users', listAdminUsersHandler);
router.patch(
  '/users/:id/status',
  validateBody(updateUserStatusSchema),
  updateAdminUserStatusHandler,
);

export default router;
