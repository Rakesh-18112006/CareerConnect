import { Router } from 'express';
import {
  getRoadmaps,
  getRoadmapByIdOrDomain,
  updateProgress,
  getStudentAllProgress,
} from '../controllers/roadmapController';
import { authenticateStudent } from '../middleware/authMiddleware';

const router = Router();

// Soft auth helper for roadmaps
const optionalAuth = (req: any, res: any, next: any) => {
  if (req.headers.authorization) {
    return authenticateStudent(req, res, next);
  }
  next();
};

router.get('/', optionalAuth, getRoadmaps);
router.get('/progress/all', authenticateStudent, getStudentAllProgress);
router.post('/progress', authenticateStudent, updateProgress);
router.get('/:id', optionalAuth, getRoadmapByIdOrDomain);

export default router;

