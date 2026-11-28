/**
 * adminController.ts
 * Admin-only endpoints for source health monitoring, cycle stats,
 * manual sync trigger, and opportunity counts.
 *
 * These endpoints do NOT expose student PII or secrets.
 */

import { Request, Response } from 'express';
import crypto from 'crypto';
import { OpportunitySource } from '../models/OpportunitySource';
import { CollectionLog } from '../models/CollectionLog';
import { Opportunity } from '../models/Opportunity';
import { Student } from '../models/Student';
import { ListingReport } from '../models/ListingReport';
import { AuditLog } from '../models/AuditLog';
import { Announcement } from '../models/Announcement';
import { Notification } from '../models/Notification';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { OpportunityCollectorService } from '../services/opportunityCollector';
import { NotificationHub } from '../services/notificationHub';
import { getAllowedRguktDomains, setAllowedRguktDomains, normalizeStudentId } from '../services/rguktIdentityService';

async function logAdminAction(
  req: AuthenticatedRequest,
  action: string,
  targetType: 'opportunity' | 'student' | 'source' | 'report' | 'announcement' | 'notification' | 'system',
  details: string,
  targetId?: string,
  metadata?: Record<string, any>
) {
  if (!req.student) return;
  await AuditLog.create({
    adminId: req.student._id,
    adminEmail: req.student.email,
    action,
    targetType,
    targetId,
    details,
    metadata,
  });
}

// ── GET /api/admin/sources ────────────────────────────────────────────────────

export const getSourceHealth = async (_req: Request, res: Response): Promise<void> => {
  try {
    const sources = await OpportunitySource.find({})
      .sort({ consecutiveFailures: -1, name: 1 })
      .lean();

    const grouped = {
      active: sources.filter((s) => s.isActive && !s.isUnsupported && s.consecutiveFailures < 3),
      degraded: sources.filter((s) => s.isActive && !s.isUnsupported && s.consecutiveFailures >= 3),
      unsupported: sources.filter((s) => s.isUnsupported),
      inactive: sources.filter((s) => !s.isActive),
    };

    res.json({
      success: true,
      summary: {
        total: sources.length,
        active: grouped.active.length,
        degraded: grouped.degraded.length,
        unsupported: grouped.unsupported.length,
        inactive: grouped.inactive.length,
      },
      sources: grouped,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET /api/admin/stats ──────────────────────────────────────────────────────

export const getCycleStats = async (_req: Request, res: Response): Promise<void> => {
  try {
    // Last 10 full cycle summary logs
    const cycleSummaries = await CollectionLog.find({ sourceName: 'CYCLE_SUMMARY' })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Category breakdown of current opportunities
    const categoryBreakdown = await Opportunity.aggregate([
      { $match: { verificationStatus: { $ne: 'Expired' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Gov type breakdown
    const govTypeBreakdown = await Opportunity.aggregate([
      { $match: { verificationStatus: { $ne: 'Expired' } } },
      { $group: { _id: '$govType', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Last individual source logs (errors)
    const recentErrors = await CollectionLog.find({
      status: { $in: ['FAILED', 'PARTIAL'] },
      sourceName: { $ne: 'CYCLE_SUMMARY' },
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({
      success: true,
      isSyncRunning: OpportunityCollectorService.isSyncRunning(),
      cycleSummaries,
      categoryBreakdown,
      govTypeBreakdown,
      recentErrors,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── POST /api/admin/sync ──────────────────────────────────────────────────────

export const triggerManualSync = async (_req: Request, res: Response): Promise<void> => {
  if (OpportunityCollectorService.isSyncRunning()) {
    res.status(409).json({ success: false, message: 'A sync cycle is already in progress.' });
    return;
  }

  res.status(202).json({
    success: true,
    message: 'Manual sync triggered (forced refresh across all active sources). Check /api/admin/stats for results.',
  });

  // Run in background — do not await in the response chain
  OpportunityCollectorService.runCollectionCycle(true, false)
    .catch((err) => console.error('[AdminSync] Manual sync error:', err));
};

export const retryFailedSources = async (_req: Request, res: Response): Promise<void> => {
  if (OpportunityCollectorService.isSyncRunning()) {
    res.status(409).json({ success: false, message: 'A sync cycle is already in progress.' });
    return;
  }

  res.status(202).json({
    success: true,
    message: 'Retry cycle started for failed/unsupported sources.',
  });

  OpportunityCollectorService.runCollectionCycle(true, true)
    .catch((err) => console.error('[AdminSync] Retry failed sources error:', err));
};

// ── GET /api/admin/counts ─────────────────────────────────────────────────────

export const getOpportunityCounts = async (_req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();
    const [total, active, upcoming, expired, byCategory, byGovType, byStateUT, byBranch, totalNotifications, unreadNotifications] = await Promise.all([
      Opportunity.countDocuments({}),
      Opportunity.countDocuments({ verificationStatus: { $nin: ['Expired', 'Withdrawn'] } }),
      Opportunity.countDocuments({ applicationOpeningDate: { $gt: now }, verificationStatus: { $nin: ['Expired', 'Withdrawn'] } }),
      Opportunity.countDocuments({ verificationStatus: 'Expired' }),
      Opportunity.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Opportunity.aggregate([
        { $group: { _id: '$govType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Opportunity.aggregate([
        { $group: { _id: '$stateUT', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]),
      Opportunity.aggregate([
        { $unwind: '$eligibleBranches' },
        { $group: { _id: '$eligibleBranches', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Notification.countDocuments({}),
      Notification.countDocuments({ isRead: false }),
    ]);

    res.json({
      success: true,
      total,
      active,
      upcoming,
      expired,
      byCategory,
      byGovType,
      byStateUT,
      byBranch,
      notificationStats: { total: totalNotifications, unread: unreadNotifications },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Student Account Management ───────────────────────────────────────────────

export const listStudents = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const search = (req.query.search as string) || '';
    const query: any = {};
    if (search.trim()) {
      query.$or = [
        { fullName: { $regex: search.trim(), $options: 'i' } },
        { email: { $regex: search.trim(), $options: 'i' } },
        { studentId: { $regex: search.trim(), $options: 'i' } },
      ];
    }
    const students = await Student.find(query)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, students });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const toggleStudentStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { isActive, role } = req.body;
    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found' });
      return;
    }
    if (typeof isActive === 'boolean') student.isActive = isActive;
    if (role === 'student' || role === 'admin') student.role = role;
    await student.save();

    await logAdminAction(
      req,
      'UPDATE_STUDENT',
      'student',
      `Updated student ${student.email} (isActive=${student.isActive}, role=${student.role})`,
      student._id.toString()
    );
    res.json({ success: true, message: 'Student updated', student });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Opportunity Management (Create / Verify / Expire / Delete) ───────────────

export const adminCreateOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const body = req.body;
    const hash = crypto
      .createHash('sha256')
      .update(`${(body.title || '').toLowerCase()}|${(body.organization || '').toLowerCase()}|${(body.officialApplyUrl || '').toLowerCase()}`)
      .digest('hex');

    const opp = await Opportunity.create({
      ...body,
      deduplicationHash: hash,
      trustTier: body.trustTier || 'Officially Verified',
      verificationStatus: body.verificationStatus || 'Verified from official source',
      isVerified: true,
      lastCheckedDate: new Date(),
      lastUpdatedDate: new Date(),
    });

    await logAdminAction(req, 'CREATE_OPPORTUNITY', 'opportunity', `Created ${opp.category}: ${opp.title}`, opp._id.toString());
    res.status(201).json({ success: true, opportunity: opp });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const adminUpdateOpportunityStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { verificationStatus, trustTier, isVerified } = req.body;
    const opp = await Opportunity.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found' });
      return;
    }
    if (verificationStatus) opp.verificationStatus = verificationStatus;
    if (trustTier) opp.trustTier = trustTier;
    if (typeof isVerified === 'boolean') opp.isVerified = isVerified;
    opp.lastUpdatedDate = new Date();
    await opp.save();

    await logAdminAction(
      req,
      'VERIFY_OPPORTUNITY',
      'opportunity',
      `Updated "${opp.title}" status to ${opp.verificationStatus} (${opp.trustTier})`,
      opp._id.toString()
    );
    res.json({ success: true, opportunity: opp });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Reported Listings ────────────────────────────────────────────────────────

export const getListingReports = async (_req: Request, res: Response): Promise<void> => {
  try {
    const reports = await ListingReport.find({})
      .populate('opportunityId', 'title organization category verificationStatus officialApplyUrl')
      .populate('reportedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, reports });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const resolveListingReport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;
    const report = await ListingReport.findByIdAndUpdate(
      id,
      { status, adminNotes, reviewedBy: req.student!._id, reviewedAt: new Date() },
      { new: true }
    );
    if (!report) {
      res.status(404).json({ success: false, message: 'Report not found' });
      return;
    }
    await logAdminAction(req, 'RESOLVE_REPORT', 'report', `Marked report ${id} as ${status}`, id);
    res.json({ success: true, report });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Announcements & Broadcast Notifications ──────────────────────────────────

export const getAnnouncements = async (_req: Request, res: Response): Promise<void> => {
  try {
    const announcements = await Announcement.find({}).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, announcements });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createAnnouncement = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { title, message, severity, linkUrl, broadcastNotification } = req.body;
    const ann = await Announcement.create({
      title,
      message,
      severity: severity || 'info',
      linkUrl,
      isActive: true,
      createdBy: req.student!._id,
    });

    if (broadcastNotification) {
      const activeStudents = await Student.find({ isActive: true }).select('_id').limit(500);
      const notifs = await Notification.insertMany(
        activeStudents.map((s) => ({
          studentId: s._id,
          title,
          message,
          type: 'announcement',
          linkUrl: linkUrl || '/dashboard',
          isRead: false,
        }))
      );
      for (const n of notifs) {
        NotificationHub.pushToStudent(n.studentId.toString(), {
          type: 'new_notification',
          notification: n,
        });
      }
    }

    await logAdminAction(req, 'CREATE_ANNOUNCEMENT', 'announcement', `Published announcement: ${title}`, ann._id.toString());
    res.status(201).json({ success: true, announcement: ann });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const toggleAnnouncement = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const ann = await Announcement.findById(id);
    if (!ann) {
      res.status(404).json({ success: false, message: 'Announcement not found' });
      return;
    }
    ann.isActive = !ann.isActive;
    await ann.save();
    await logAdminAction(req, 'TOGGLE_ANNOUNCEMENT', 'announcement', `Toggled announcement "${ann.title}" active=${ann.isActive}`, id);
    res.json({ success: true, announcement: ann });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Audit Logs ───────────────────────────────────────────────────────────────

export const getAuditLogs = async (_req: Request, res: Response): Promise<void> => {
  try {
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, logs });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Source Directory Management ──────────────────────────────────────────────

export const toggleSourceActive = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const source = await OpportunitySource.findById(id);
    if (!source) {
      res.status(404).json({ success: false, message: 'Source not found' });
      return;
    }
    source.isActive = !source.isActive;
    await source.save();

    await logAdminAction(
      req,
      'TOGGLE_SOURCE',
      'source',
      `Set source "${source.name}" isActive=${source.isActive}`,
      source._id.toString()
    );
    res.json({ success: true, source });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createSource = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, sourceType, endpointUrl, category, stateUT, govType, checkIntervalHours, collectionMethod } = req.body;
    const source = await OpportunitySource.create({
      name,
      sourceType: sourceType || 'public-portal',
      endpointUrl,
      category,
      stateUT: stateUT || 'All India',
      govType: govType || 'Central',
      checkIntervalHours: Number(checkIntervalHours) || 24,
      collectionMethod: collectionMethod || 'Public Portal HTML Parser',
      isActive: true,
    });
    await logAdminAction(req, 'CREATE_SOURCE', 'source', `Added source "${source.name}" (${source.endpointUrl})`, source._id.toString());
    res.status(201).json({ success: true, source });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ── Opportunity Edit / Delete / Verification Queue / Duplicates ──────────────

export const adminUpdateOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const opp = await Opportunity.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found' });
      return;
    }
    const previousTitle = opp.title;
    Object.assign(opp, req.body, { lastUpdatedDate: new Date() });
    await opp.save();

    await logAdminAction(
      req,
      'UPDATE_OPPORTUNITY',
      'opportunity',
      `Edited opportunity "${previousTitle}"`,
      opp._id.toString()
    );
    res.json({ success: true, opportunity: opp });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const adminDeleteOpportunity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const opp = await Opportunity.findByIdAndDelete(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found' });
      return;
    }
    await logAdminAction(
      req,
      'DELETE_OPPORTUNITY',
      'opportunity',
      `Deleted opportunity "${opp.title}" (${opp.organization})`,
      id
    );
    res.json({ success: true, message: 'Opportunity deleted' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getVerificationQueue = async (_req: Request, res: Response): Promise<void> => {
  try {
    const [pendingOpportunities, unsupportedSources] = await Promise.all([
      Opportunity.find({
        verificationStatus: { $in: ['Awaiting verification', 'Source unavailable'] },
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      OpportunitySource.find({ isUnsupported: true }).sort({ updatedAt: -1 }).lean(),
    ]);
    res.json({ success: true, pendingOpportunities, unsupportedSources });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getDuplicateCandidates = async (_req: Request, res: Response): Promise<void> => {
  try {
    const duplicates = await Opportunity.aggregate([
      {
        $group: {
          _id: { title: { $toLower: '$title' }, org: { $toLower: '$organization' } },
          count: { $sum: 1 },
          ids: { $push: '$_id' },
          titles: { $push: '$title' },
          urls: { $push: '$officialApplyUrl' },
        },
      },
      { $match: { count: { $gt: 1 } } },
      { $limit: 30 },
    ]);
    res.json({ success: true, duplicates });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Admin Student ID Correction & RGUKT Domain Allowlist ─────────────────────

export const adminCorrectStudentId = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { studentId, reason } = req.body;
    const normalized = normalizeStudentId(studentId || '');
    if (!/^[NRSO]\d{5,12}$/.test(normalized)) {
      res.status(400).json({ success: false, message: 'Invalid RGUKT Student ID format.' });
      return;
    }

    const existingOwner = await Student.findOne({ studentId: normalized, _id: { $ne: id } });
    if (existingOwner) {
      res.status(409).json({ success: false, message: 'Another account already holds this Student ID.' });
      return;
    }

    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ success: false, message: 'Student not found.' });
      return;
    }

    const oldId = student.studentId || '(unset)';
    student.studentId = normalized;
    await student.save();

    await logAdminAction(
      req,
      'CORRECT_STUDENT_ID',
      'student',
      `Updated Student ID for ${student.email}: ${oldId} -> ${normalized} (Reason: ${reason || 'Admin review'})`,
      student._id.toString()
    );
    res.json({ success: true, student });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
};

export const getRguktDomains = async (_req: Request, res: Response): Promise<void> => {
  res.json({ success: true, domains: getAllowedRguktDomains() });
};

export const updateRguktDomains = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { domains } = req.body;
  if (!Array.isArray(domains) || domains.length === 0) {
    res.status(400).json({ success: false, message: 'Provide a non-empty array of RGUKT domains.' });
    return;
  }
  const updated = setAllowedRguktDomains(domains);
  await logAdminAction(req, 'UPDATE_RGUKT_DOMAINS', 'system', `Updated allowed RGUKT domains: ${updated.join(', ')}`);
  res.json({ success: true, domains: updated });
};
