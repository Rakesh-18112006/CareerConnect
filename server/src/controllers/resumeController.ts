import { Response } from 'express';
import { Resume } from '../models/Resume';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export const getResumes = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const resumes = await Resume.find({ studentId: student._id }).sort({ updatedAt: -1 });
    res.status(200).json({ success: true, resumes });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve resumes' });
  }
};

export const getResumeById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;

    const resume = await Resume.findOne({ _id: id, studentId: student._id });
    if (!resume) {
      res.status(404).json({ success: false, message: 'Resume not found' });
      return;
    }

    res.status(200).json({ success: true, resume });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve resume' });
  }
};

export const createResume = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const {
      title,
      template,
      fontFamily,
      accentColor,
      visibleSections,
      personalInfo,
      education,
      skills,
      projects,
      internships,
      certifications,
      selectedCertificateIds,
      achievements,
      coursework,
      workshopsHackathons,
    } = req.body;

    // Use submitted details or prepopulate defaults from student's RGUKT profile
    const defaultPersonalInfo = {
      fullName: student.fullName,
      email: student.email,
      phone: student.phone || '',
      location: student.campus,
      portfolioUrl: student.portfolioUrl || '',
      githubUrl: student.githubUrl || '',
      linkedinUrl: student.linkedinUrl || '',
      summary: student.careerGoal
        ? `Dedicated ${student.branch} Engineering student at ${student.campus}. Passionate about ${student.careerGoal}.`
        : `Motivated and proactive engineering student at Rajiv Gandhi University of Knowledge Technologies (${student.campus}). Strong foundation in analytical problem solving and technical implementation.`,
    };

    const defaultEducation = [
      {
        institution: `Rajiv Gandhi University of Knowledge Technologies (${student.campus})`,
        campus: student.campus,
        degree: student.academicLevel === 'PUC' ? 'Pre-University Course (M.Bi.P.C / M.P.C)' : 'B.Tech in ' + student.branch + ' Engineering',
        branch: student.branch,
        score: student.cgpa ? `CGPA: ${student.cgpa}/10.0` : 'Enrolled Student',
        startYear: '2022',
        endYear: '2026',
      },
    ];

    const defaultSkills = [
      {
        category: 'Core Engineering',
        items: student.skills && student.skills.length > 0 ? student.skills : ['Problem Solving', 'Data Analysis', 'Engineering Fundamentals'],
      },
    ];

    const resume = await Resume.create({
      studentId: student._id,
      title: title || `${student.fullName} - ${student.branch} Resume`,
      template: template || 'modern-professional',
      fontFamily: fontFamily || 'Inter',
      accentColor: accentColor || '#1d4ed8',
      visibleSections: visibleSections || [
        'summary',
        'education',
        'skills',
        'projects',
        'internships',
        'certifications',
        'achievements',
        'workshopsHackathons',
      ],
      personalInfo: personalInfo || defaultPersonalInfo,
      education: education || defaultEducation,
      skills: skills || defaultSkills,
      projects: projects || [],
      internships: internships || [],
      certifications: certifications || [],
      selectedCertificateIds: Array.isArray(selectedCertificateIds) ? selectedCertificateIds : [],
      achievements: achievements || [],
      coursework: coursework || [],
      workshopsHackathons: workshopsHackathons || [],
    });

    res.status(201).json({ success: true, message: 'Resume draft created successfully', resume });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to create resume' });
  }
};

export const updateResume = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;

    const resume = await Resume.findOne({ _id: id, studentId: student._id });
    if (!resume) {
      res.status(404).json({ success: false, message: 'Resume not found' });
      return;
    }

    Object.assign(resume, req.body);
    await resume.save();

    res.status(200).json({ success: true, message: 'Resume updated successfully', resume });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to update resume' });
  }
};

export const deleteResume = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;

    const deleted = await Resume.findOneAndDelete({ _id: id, studentId: student._id });
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Resume not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Resume deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to delete resume' });
  }
};

