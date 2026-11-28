import { Router } from 'express';
import {
  getOpportunities,
  getOpportunityById,
  getRecommendedOpportunities,
  getEligibleScholarships,
  getSavedOpportunities,
  saveOpportunity,
  unsaveOpportunity,
  updateApplicationStatus,
  reportOpportunity,
  triggerSync,
} from '../controllers/opportunityController';
import { authenticateStudent } from '../middleware/authMiddleware';

const router = Router();

// Soft auth helper for public opportunity browsing
const optionalAuth = (req: any, res: any, next: any) => {
  if (req.headers.authorization) {
    return authenticateStudent(req, res, next);
  }
  next();
};

router.get('/', optionalAuth, getOpportunities);
router.get('/recommended', authenticateStudent, getRecommendedOpportunities);
router.get('/eligible-scholarships', authenticateStudent, getEligibleScholarships);
router.get('/saved', authenticateStudent, getSavedOpportunities);
router.get('/:id', optionalAuth, getOpportunityById);
router.post('/:id/save', authenticateStudent, saveOpportunity);
router.delete('/:id/save', authenticateStudent, unsaveOpportunity);
router.patch('/:id/application-status', authenticateStudent, updateApplicationStatus);
router.post('/:id/report', authenticateStudent, reportOpportunity);
router.post('/sync', triggerSync);

export default router;

