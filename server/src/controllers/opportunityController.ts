import { Request, Response } from 'express';
import { Opportunity } from '../models/Opportunity';
import { SavedOpportunity } from '../models/SavedOpportunity';
import { ListingReport } from '../models/ListingReport';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { RecommendationService } from '../services/recommendationService';
import { OpportunityCollectorService } from '../services/opportunityCollector';
import { evaluateOpportunityEligibility } from '../services/eligibilityService';

export const getOpportunities = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      category,
      subCategory,
      domain,
      search,
      campus,
      branch,
      year,
      workMode,
      isPaid,
      verificationStatus,
      statusTab,
      sortBy = 'deadline',
      order = 'asc',
      page = '1',
      limit = '12',
      onlyEligible,
      stateUT,
      govType,
      genderEligibility,
      categoryEligibility,
      incomeLimit,
      educationLevel,
      experienceLevel,
      deadlineDays,
    } = req.query;

    const query: any = {};

    // Category filter (supports single or comma-separated list)
    if (category && typeof category === 'string' && category !== 'all') {
      const cats = category.split(',').map((c) => c.trim()).filter(Boolean);
      query.category = cats.length > 1 ? { $in: cats } : cats[0];
    }

    // SubCategory & Domain filters
    if (subCategory && typeof subCategory === 'string' && subCategory !== 'all') {
      query.subCategory = { $regex: subCategory.trim(), $options: 'i' };
    }
    if (domain && typeof domain === 'string' && domain !== 'all') {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { domain: { $regex: domain.trim(), $options: 'i' } },
          { title: { $regex: domain.trim(), $options: 'i' } },
          { requiredSkills: { $regex: domain.trim(), $options: 'i' } },
        ],
      });
    }

    // Work Mode
    if (workMode && workMode !== 'all') {
      query.workMode = workMode;
    }

    // Paid / Unpaid
    if (isPaid !== undefined && isPaid !== 'all') {
      query.isPaid = isPaid === 'true';
    }

    // Lifecycle statusTab (active | upcoming | closed | archived) or explicit verificationStatus
    const nowDate = new Date();
    if (statusTab === 'upcoming') {
      query.verificationStatus = { $nin: ['Expired', 'Withdrawn'] };
      query.applicationOpeningDate = { $gt: nowDate };
    } else if (statusTab === 'closed') {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { verificationStatus: 'Expired' },
          { unknownDeadline: { $ne: true }, applicationDeadline: { $lt: nowDate } },
        ],
      });
    } else if (statusTab === 'archived') {
      query.verificationStatus = { $in: ['Expired', 'Withdrawn', 'Source unavailable'] };
    } else if (verificationStatus && verificationStatus !== 'all') {
      query.verificationStatus = verificationStatus;
    } else {
      query.verificationStatus = { $nin: ['Expired', 'Withdrawn'] };
    }

    // Campus filter
    if (campus && campus !== 'ALL') {
      query.eligibleCampuses = { $in: ['ALL', campus] };
    }

    // Branch filter
    if (branch && branch !== 'ALL') {
      query.eligibleBranches = { $in: ['ALL', branch] };
    }

    // Year filter
    if (year && year !== 'ALL') {
      query.eligibleYears = { $in: ['ALL', year] };
    }

    // State / UT filter
    if (stateUT && typeof stateUT === 'string' && stateUT !== 'All India') {
      query.stateUT = { $in: ['All India', stateUT] };
    }

    // Government type filter
    if (govType && typeof govType === 'string' && govType !== 'all') {
      query.govType = govType;
    }

    // Gender eligibility filter
    if (genderEligibility && typeof genderEligibility === 'string' && genderEligibility !== 'all') {
      query.genderEligibility = { $in: ['All', genderEligibility] };
    }

    // Caste/Category eligibility filter
    if (categoryEligibility && typeof categoryEligibility === 'string' && categoryEligibility !== 'all') {
      query.categoryEligibility = { $in: ['ALL', categoryEligibility] };
    }

    // Income limit filter (show schemes where incomeLimit is >= student's income or unset)
    if (incomeLimit && !isNaN(Number(incomeLimit))) {
      const inc = Number(incomeLimit);
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { incomeLimit: { $exists: false } },
          { incomeLimit: null },
          { incomeLimit: { $gte: inc } },
        ],
      });
    }

    // Education level filter
    if (educationLevel && typeof educationLevel === 'string' && educationLevel !== 'all') {
      query.educationLevel = { $in: ['All', educationLevel] };
    }

    // Experience level filter
    if (experienceLevel && typeof experienceLevel === 'string' && experienceLevel !== 'all') {
      query.experienceLevel = { $in: ['All', experienceLevel] };
    }

    // Deadline within N days
    if (deadlineDays && !isNaN(Number(deadlineDays))) {
      const days = Number(deadlineDays);
      const now = new Date();
      const target = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      query.applicationDeadline = { $gte: now, $lte: target };
    }

    // Student profile eligibility filter toggle (never rejects on optional missing fields)
    if (onlyEligible === 'true' && req.student) {
      query.eligibleCampuses = { $in: ['ALL', req.student.campus] };
      query.eligibleBranches = { $in: ['ALL', req.student.branch] };
      query.eligibleYears = { $in: ['ALL', req.student.currentYear] };
    }

    // Full-text / Regex search (push to $and so it never overwrites other $or filters)
    if (search && typeof search === 'string' && search.trim() !== '') {
      const term = search.trim();
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { title: { $regex: term, $options: 'i' } },
          { organization: { $regex: term, $options: 'i' } },
          { subCategory: { $regex: term, $options: 'i' } },
          { requiredSkills: { $regex: term, $options: 'i' } },
          { location: { $regex: term, $options: 'i' } },
          { stateUT: { $regex: term, $options: 'i' } },
        ],
      });
    }

    // Sort order
    let sortOptions: any = {};
    if (sortBy === 'deadline') {
      sortOptions = { applicationDeadline: order === 'desc' ? -1 : 1 };
    } else if (sortBy === 'newest') {
      sortOptions = { createdAt: -1 };
    } else if (sortBy === 'title') {
      sortOptions = { title: order === 'desc' ? -1 : 1 };
    }

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit as string, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [total, opportunities] = await Promise.all([
      Opportunity.countDocuments(query),
      Opportunity.find(query).sort(sortOptions).skip(skip).limit(limitNum).lean(),
    ]);

    // Check saved status if student is logged in
    let savedIds = new Set<string>();
    if (req.student) {
      const savedDocs = await SavedOpportunity.find({ studentId: req.student._id }).select('opportunityId');
      savedIds = new Set(savedDocs.map((d) => d.opportunityId.toString()));
    }

    const results = opportunities.map((opp) => ({
      ...opp,
      isSaved: savedIds.has(opp._id.toString()),
    }));

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      opportunities: results,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Error fetching opportunities' });
  }
};

export const getOpportunityById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const opp = await Opportunity.findById(id);

    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found' });
      return;
    }

    // Increment view count
    opp.viewCount += 1;
    await opp.save();

    let isSaved = false;
    if (req.student) {
      const saved = await SavedOpportunity.findOne({
        studentId: req.student._id,
        opportunityId: opp._id,
      });
      isSaved = Boolean(saved);
    }

    res.status(200).json({
      success: true,
      opportunity: {
        ...opp.toObject(),
        isSaved,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve opportunity details' });
  }
};

export const getRecommendedOpportunities = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const recommendations = await RecommendationService.getPersonalizedRecommendations(student, 8);

    res.status(200).json({
      success: true,
      recommendations,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to get recommendations' });
  }
};

export const getSavedOpportunities = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const savedList = await SavedOpportunity.find({ studentId: student._id })
      .populate('opportunityId')
      .sort({ createdAt: -1 });

    const opportunities = savedList
      .filter((s) => s.opportunityId) // filter out if deleted
      .map((s) => ({
        ...((s.opportunityId as any).toObject ? (s.opportunityId as any).toObject() : s.opportunityId),
        savedAt: s.createdAt,
        applicationStatus: s.applicationStatus || 'saved',
        appliedAt: s.appliedAt,
        notes: s.notes,
        isSaved: true,
      }));

    res.status(200).json({
      success: true,
      opportunities,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve saved opportunities' });
  }
};

export const saveOpportunity = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;
    const { notes } = req.body;

    const opp = await Opportunity.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found' });
      return;
    }

    const existing = await SavedOpportunity.findOne({
      studentId: student._id,
      opportunityId: opp._id,
    });

    if (existing) {
      existing.notes = notes || existing.notes;
      await existing.save();
      res.status(200).json({ success: true, message: 'Saved opportunity notes updated' });
      return;
    }

    await SavedOpportunity.create({
      studentId: student._id,
      opportunityId: opp._id,
      notes,
    });

    opp.saveCount += 1;
    await opp.save();

    res.status(201).json({ success: true, message: 'Opportunity successfully saved to your profile' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to save opportunity' });
  }
};

export const unsaveOpportunity = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;

    const deleted = await SavedOpportunity.findOneAndDelete({
      studentId: student._id,
      opportunityId: id,
    });

    if (deleted) {
      await Opportunity.findByIdAndUpdate(id, { $inc: { saveCount: -1 } });
    }

    res.status(200).json({ success: true, message: 'Opportunity removed from your saved list' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to remove saved opportunity' });
  }
};

export const triggerSync = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (req.student?.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'Admin privileges required to trigger manual opportunity collection.',
      });
      return;
    }

    if (OpportunityCollectorService.isSyncRunning()) {
      res.status(409).json({
        success: false,
        message: 'A collection cycle is already running.',
      });
      return;
    }

    // Run collection in background
    OpportunityCollectorService.runCollectionCycle(true).catch((err) =>
      console.error('[Manual Sync] Error:', err.message)
    );

    res.status(202).json({
      success: true,
      message: 'Automated opportunity collection cycle started in background.',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to trigger collection cycle' });
  }
};

export const getEligibleScholarships = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const scholarships = await Opportunity.find({
      category: 'scholarship',
      verificationStatus: { $ne: 'Expired' },
    })
      .sort({ applicationDeadline: 1 })
      .lean();

    const savedDocs = await SavedOpportunity.find({ studentId: student._id }).select('opportunityId');
    const savedIds = new Set(savedDocs.map((d) => d.opportunityId.toString()));

    const eligibleList = scholarships
      .map((sch) => {
        const evalResult = evaluateOpportunityEligibility(student, sch);
        return {
          ...sch,
          isSaved: savedIds.has(sch._id.toString()),
          eligibilityResult: evalResult,
        };
      })
      .filter((item) => item.eligibilityResult.eligible);

    res.status(200).json({
      success: true,
      total: eligibleList.length,
      scholarships: eligibleList,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to evaluate scholarship eligibility' });
  }
};

export const updateApplicationStatus = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;
    const { applicationStatus, notes } = req.body;

    const validStatuses = ['saved', 'applied', 'interview', 'accepted', 'rejected'];
    if (!validStatuses.includes(applicationStatus)) {
      res.status(400).json({ success: false, message: 'Invalid application status.' });
      return;
    }

    const opp = await Opportunity.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const updateData: any = { applicationStatus };
    if (applicationStatus === 'applied') {
      updateData.appliedAt = new Date();
    }
    if (notes !== undefined) {
      updateData.notes = notes;
    }

    const saved = await SavedOpportunity.findOneAndUpdate(
      { studentId: student._id, opportunityId: opp._id },
      { $set: updateData, $setOnInsert: { studentId: student._id, opportunityId: opp._id } },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: `Application status updated to "${applicationStatus}".`,
      saved,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to update application status.' });
  }
};

export const reportOpportunity = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;
    const { reason, details } = req.body;

    if (!reason || !details) {
      res.status(400).json({ success: false, message: 'Reason and details are required.' });
      return;
    }

    const opp = await Opportunity.findById(id);
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const report = await ListingReport.create({
      opportunityId: opp._id,
      reportedBy: student._id,
      reason,
      details,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you. Your report has been submitted for admin verification.',
      report,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to submit report.' });
  }
};

