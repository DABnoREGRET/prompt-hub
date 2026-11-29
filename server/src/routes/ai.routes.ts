import { Router } from 'express';
import { analyzeContentHandler } from '../controllers/ai.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { createAiRateLimiter } from '../middlewares/rateLimiter.js';
import { validateBody } from '../middlewares/validate.js';
import { analyzeAiSchema } from '../validators/ai.schema.js';

const router = Router();
const aiRateLimiter = createAiRateLimiter();

router.post(
  '/analyze',
  authenticate,
  aiRateLimiter,
  validateBody(analyzeAiSchema),
  analyzeContentHandler,
);

export default router;
