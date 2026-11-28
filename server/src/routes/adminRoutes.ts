import { Router, Response, NextFunction } from 'express';
import {
  getSourceHealth,
  getCycleStats,
  triggerManualSync,
  retryFailedSources,
  getOpportunityCounts,
  listStudents,
  toggleStudentStatus,
  adminCreateOpportunity,
  adminUpdateOpportunity,
  adminDeleteOpportunity,
  adminUpdateOpportunityStatus,
  getVerificationQueue,
  getDuplicateCandidates,
  adminCorrectStudentId,
  getRguktDomains,
  updateRguktDomains,
  toggleSourceActive,
  createSource,
  getListingReports,
  resolveListingReport,
  getAnnouncements,
  createAnnouncement,
  toggleAnnouncement,
  getAuditLogs,
} from '../controllers/adminController';
import { authenticateStudent, AuthenticatedRequest } from '../middleware/authMiddleware';

const router = Router();

router.use(authenticateStudent);

// Require admin role for sensitive admin management actions
const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (req.student?.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'Admin privileges required for this action.',
    });
    return;
  }
  next();
};

// Monitoring endpoints (authenticated)
router.get('/sources', getSourceHealth);
router.get('/stats', getCycleStats);
router.post('/sync', requireAdmin, triggerManualSync);
router.post('/sync/retry-failed', requireAdmin, retryFailedSources);
router.get('/counts', getOpportunityCounts);

// Admin-only management endpoints
router.get('/students', requireAdmin, listStudents);
router.patch('/students/:id', requireAdmin, toggleStudentStatus);
router.patch('/students/:id/student-id', requireAdmin, adminCorrectStudentId);
router.get('/rgukt-domains', requireAdmin, getRguktDomains);
router.put('/rgukt-domains', requireAdmin, updateRguktDomains);
router.post('/opportunities', requireAdmin, adminCreateOpportunity);
router.patch('/opportunities/:id', requireAdmin, adminUpdateOpportunity);
router.delete('/opportunities/:id', requireAdmin, adminDeleteOpportunity);
router.patch('/opportunities/:id/status', requireAdmin, adminUpdateOpportunityStatus);
router.get('/verification-queue', requireAdmin, getVerificationQueue);
router.get('/duplicates', requireAdmin, getDuplicateCandidates);
router.post('/sources', requireAdmin, createSource);
router.patch('/sources/:id/toggle', requireAdmin, toggleSourceActive);
router.get('/reports', requireAdmin, getListingReports);
router.patch('/reports/:id', requireAdmin, resolveListingReport);
router.get('/announcements', requireAdmin, getAnnouncements);
router.post('/announcements', requireAdmin, createAnnouncement);
router.patch('/announcements/:id/toggle', requireAdmin, toggleAnnouncement);
router.get('/audit-logs', requireAdmin, getAuditLogs);

export default router;

