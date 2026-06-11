import { Router } from 'express';
import { employeeDashboard, managerDashboard } from '../controllers/dashboardController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/employee', employeeDashboard);
router.get('/manager', authorize('Admin'), managerDashboard);

export default router;

