import { Router } from 'express';
import { payrollPreview } from '../controllers/payrollController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/preview', authorize('Admin'), payrollPreview);

export default router;

