import { Router } from 'express';
import { createKpi, deleteKpi, listKpis, updateKpi } from '../controllers/kpiController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/', listKpis);
router.post('/', authorize('Admin'), createKpi);
router.patch('/:id', authorize('Admin'), updateKpi);
router.delete('/:id', authorize('Admin'), deleteKpi);

export default router;

