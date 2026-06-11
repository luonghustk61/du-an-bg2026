import { Router } from 'express';
import { checkIn, checkOut, markAbsent, myAttendance, requestMakeupWork, reviewExplanation, reviewMakeupWork, saveExplanation, teamAttendance, updateAttendanceRecord } from '../controllers/attendanceController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.post('/check-in', checkIn);
router.post('/check-out', checkOut);
router.get('/me', myAttendance);
router.get('/team', authorize('Admin'), teamAttendance);
router.post('/explanation', saveExplanation);
router.post('/makeup-request', requestMakeupWork);
router.post('/record', authorize('Admin'), updateAttendanceRecord);
router.patch('/:id/explanation-review', authorize('Admin'), reviewExplanation);
router.patch('/:id/makeup-review', authorize('Admin'), reviewMakeupWork);
router.post('/absent', authorize('Admin'), markAbsent);

export default router;
