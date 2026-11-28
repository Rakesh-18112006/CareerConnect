import { Router } from 'express';
import { getMe, updateMe, deleteAccount } from '../controllers/authController';
import { authenticateStudent } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateStudent);

router.get('/me', getMe);
router.put('/me', updateMe);
router.delete('/me', deleteAccount);

export default router;

