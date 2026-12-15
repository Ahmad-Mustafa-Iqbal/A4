import { Router } from 'express';
import { listPlans } from '../controllers/plans.controller.js';

const router = Router();

// Public endpoint: no authentication or tenant context required.
router.get('/', listPlans);

export default router;
