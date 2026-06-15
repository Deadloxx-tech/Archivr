import { Router } from 'express';
import { getLayout, saveLayout, getStats, getActivity, getWeeklyProgress } from '../controllers/dashboard.controller.js';
import { auth } from '../middleware/auth.middleware.js';

const router = Router();

router.use(auth);
router.get('/layout', getLayout);
router.put('/layout', saveLayout);
router.get('/stats', getStats);
router.get('/activity', getActivity);
router.get('/weekly-progress', getWeeklyProgress);

export default router;
