import { Router } from 'express';
import { createHoliday, deleteHoliday, listHolidays, updateHoliday } from '../controllers/holidayController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/', listHolidays);
router.post('/', authorize('Admin'), createHoliday);
router.patch('/:id', authorize('Admin'), updateHoliday);
router.delete('/:id', authorize('Admin'), deleteHoliday);

export default router;
