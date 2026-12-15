import { Router } from 'express';
import authRoutes from './auth.routes.js';
import tenantRoutes from './tenant.routes.js';
import userRoutes from './user.routes.js';
import ticketRoutes from './ticket.routes.js';
import statsRoutes from './stats.routes.js';
import auditRoutes from './audit.routes.js';
import plansRoutes from './plans.routes.js';

const router = Router();

router.use('/plans', plansRoutes);
router.use('/auth', authRoutes);
router.use('/tenants', tenantRoutes);
router.use('/users', userRoutes);
router.use('/tickets', ticketRoutes);
router.use('/stats', statsRoutes);
router.use('/audit', auditRoutes);

export default router;
