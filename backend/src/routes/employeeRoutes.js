import { Router } from 'express';
import { createEmployee, deleteEmployee, getEmployee, listEmployees, updateEmployee } from '../controllers/employeeController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);
router.get('/', authorize('Admin'), listEmployees);
router.post('/', authorize('Admin'), createEmployee);
router.get('/:id', authorize('Admin'), getEmployee);
router.patch('/:id', authorize('Admin'), updateEmployee);
router.delete('/:id', authorize('Admin'), deleteEmployee);

export default router;

