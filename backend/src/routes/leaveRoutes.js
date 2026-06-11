import { Router } from 'express';
import { createLeave, deleteLeave, listLeaves, reviewLeave } from '../controllers/leaveController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/', listLeaves);
router.post('/', createLeave);
router.patch('/:id/review', authorize('Admin'), reviewLeave);
router.delete('/:id', authorize('Admin'), deleteLeave);

export default router;
