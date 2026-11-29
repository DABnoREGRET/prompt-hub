import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import aiRoutes from './ai.routes.js';
import authRoutes from './auth.routes.js';
import bookmarksRoutes from './bookmarks.routes.js';
import categoriesRoutes from './categories.routes.js';
import curatedSkillsRoutes from './curatedSkills.routes.js';
import entriesRoutes from './entries.routes.js';
import healthRoutes from './health.routes.js';
import tagsRoutes from './tags.routes.js';

const apiRouter = Router();

apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/categories', categoriesRoutes);
apiRouter.use('/tags', tagsRoutes);
apiRouter.use('/entries', entriesRoutes);
apiRouter.use('/bookmarks', bookmarksRoutes);
apiRouter.use('/ai', aiRoutes);
apiRouter.use('/curated-skills', curatedSkillsRoutes);
apiRouter.use('/admin', adminRoutes);

export default apiRouter;
