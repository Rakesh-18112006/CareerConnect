import { Response } from 'express';
import { Roadmap } from '../models/Roadmap';
import { StudentProgress } from '../models/StudentProgress';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export const getRoadmaps = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { branch } = req.query;
    const query: any = {};
    if (branch && branch !== 'ALL') {
      query.branch = branch;
    }

    const roadmaps = await Roadmap.find(query).select(
      'domainId domainName branch introduction marketDemand toolsAndLanguages levels.level levels.topics.id'
    ).lean();

    // Attach student progress if authenticated
    let progressMap: Record<string, number> = {};
    if (req.student) {
      const progressDocs = await StudentProgress.find({ studentId: req.student._id });
      progressDocs.forEach((p) => {
        progressMap[p.domainId] = p.overallProgressPercentage;
      });
    }

    const results = roadmaps.map((r) => {
      let totalTopics = 0;
      r.levels.forEach((l) => {
        totalTopics += l.topics?.length || 0;
      });
      return {
        ...r,
        totalTopics,
        progressPercentage: progressMap[r.domainId] || 0,
      };
    });

    res.status(200).json({ success: true, roadmaps: results });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to fetch roadmaps' });
  }
};

export const getRoadmapByIdOrDomain = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const roadmap = await Roadmap.findOne({
      $or: [{ _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }, { domainId: id }],
    }).lean();

    if (!roadmap) {
      res.status(404).json({ success: false, message: 'Roadmap not found' });
      return;
    }

    let studentProgress = null;
    if (req.student) {
      studentProgress = await StudentProgress.findOne({
        studentId: req.student._id,
        domainId: roadmap.domainId,
      }).lean();
    }

    res.status(200).json({
      success: true,
      roadmap,
      studentProgress: studentProgress || {
        completedTopics: [],
        notes: {},
        projectStatus: {},
        overallProgressPercentage: 0,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve roadmap details' });
  }
};

export const updateProgress = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const { domainId, topicId, completed, note, projectId, projectStatus } = req.body;

    if (!domainId) {
      res.status(400).json({ success: false, message: 'domainId is required' });
      return;
    }

    const roadmap = await Roadmap.findOne({ domainId });
    if (!roadmap) {
      res.status(404).json({ success: false, message: 'Associated roadmap domain not found' });
      return;
    }

    // Count total topics in roadmap
    let totalTopics = 0;
    roadmap.levels.forEach((lvl) => {
      totalTopics += lvl.topics.length;
    });

    let progress = await StudentProgress.findOne({
      studentId: student._id,
      domainId,
    });

    if (!progress) {
      progress = new StudentProgress({
        studentId: student._id,
        roadmapId: roadmap._id,
        domainId,
        completedTopics: [],
        notes: new Map(),
        projectStatus: new Map(),
        overallProgressPercentage: 0,
      });
    }

    // Handle topic toggle
    if (topicId !== undefined && completed !== undefined) {
      const set = new Set(progress.completedTopics);
      if (completed) {
        set.add(topicId);
      } else {
        set.delete(topicId);
      }
      progress.completedTopics = Array.from(set);
    }

    // Handle note update
    if (topicId && note !== undefined) {
      if (!progress.notes) progress.notes = new Map();
      progress.notes.set(topicId, note);
    }

    // Handle project status
    if (projectId && projectStatus) {
      if (!progress.projectStatus) progress.projectStatus = new Map();
      progress.projectStatus.set(projectId, projectStatus);
    }

    // Calculate percentage
    if (totalTopics > 0) {
      const pct = Math.round((progress.completedTopics.length / totalTopics) * 100);
      progress.overallProgressPercentage = Math.min(100, Math.max(0, pct));
    }

    progress.lastUpdated = new Date();
    await progress.save();

    res.status(200).json({
      success: true,
      message: 'Learning progress updated successfully',
      progress: {
        completedTopics: progress.completedTopics,
        notes: Object.fromEntries(progress.notes || new Map()),
        projectStatus: Object.fromEntries(progress.projectStatus || new Map()),
        overallProgressPercentage: progress.overallProgressPercentage,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to update progress' });
  }
};

export const getStudentAllProgress = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const progressList = await StudentProgress.find({ studentId: student._id })
      .populate('roadmapId', 'domainName branch')
      .lean();

    res.status(200).json({
      success: true,
      progressList,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve progress records' });
  }
};

