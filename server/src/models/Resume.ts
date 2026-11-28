import mongoose, { Document, Schema } from 'mongoose';

export type ResumeTemplateId =
  | 'modern-professional'
  | 'classic'
  | 'premium-corporate'
  | 'engineering-student'
  | 'fresher'
  | 'software-developer'
  | 'ece-resume'
  | 'vlsi-semiconductor'
  | 'internship'
  | 'ats-friendly'
  | 'modern-blue'
  | 'classic-academic'
  | 'minimal-clean';

export interface IResumeDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  title: string;
  template: ResumeTemplateId;
  fontFamily?: string;
  accentColor?: string;
  visibleSections?: string[];
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    portfolioUrl?: string;
    githubUrl?: string;
    linkedinUrl?: string;
    summary: string;
  };
  education: Array<{
    institution: string;
    campus: string;
    degree: string;
    branch: string;
    score: string;
    startYear: string;
    endYear: string;
  }>;
  skills: Array<{
    category: string;
    items: string[];
  }>;
  projects: Array<{
    title: string;
    technologies: string[];
    description: string[];
    link?: string;
    startDate?: string;
    endDate?: string;
  }>;
  internships: Array<{
    role: string;
    company: string;
    location: string;
    startDate: string;
    endDate: string;
    highlights: string[];
  }>;
  certifications: Array<{
    name: string;
    issuer: string;
    year: string;
    credentialUrl?: string;
    credentialId?: string;
    certificateId?: string;
  }>;
  selectedCertificateIds?: string[];
  achievements: string[];
  coursework: string[];
  workshopsHackathons: Array<{
    name: string;
    organizer: string;
    date: string;
    roleOrOutcome?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const ResumeSchema = new Schema<IResumeDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    title: { type: String, required: true, default: 'My RGUKT Resume' },
    template: {
      type: String,
      enum: [
        'modern-professional',
        'classic',
        'premium-corporate',
        'engineering-student',
        'fresher',
        'software-developer',
        'ece-resume',
        'vlsi-semiconductor',
        'internship',
        'ats-friendly',
        'modern-blue',
        'classic-academic',
        'minimal-clean',
      ],
      default: 'modern-professional',
    },
    fontFamily: { type: String, default: 'Inter' },
    accentColor: { type: String, default: '#1d4ed8' },
    visibleSections: {
      type: [String],
      default: ['summary', 'education', 'skills', 'projects', 'internships', 'certifications', 'achievements', 'workshopsHackathons'],
    },
    personalInfo: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
      location: { type: String, default: '' },
      portfolioUrl: { type: String, default: '' },
      githubUrl: { type: String, default: '' },
      linkedinUrl: { type: String, default: '' },
      summary: { type: String, default: '' },
    },
    education: [
      {
        institution: { type: String, required: true },
        campus: { type: String },
        degree: { type: String },
        branch: { type: String },
        score: { type: String },
        startYear: { type: String },
        endYear: { type: String },
      },
    ],
    skills: [
      {
        category: { type: String, required: true },
        items: { type: [String], default: [] },
      },
    ],
    projects: [
      {
        title: { type: String, required: true },
        technologies: { type: [String], default: [] },
        description: { type: [String], default: [] },
        link: { type: String },
        startDate: { type: String },
        endDate: { type: String },
      },
    ],
    internships: [
      {
        role: { type: String, required: true },
        company: { type: String, required: true },
        location: { type: String },
        startDate: { type: String },
        endDate: { type: String },
        highlights: { type: [String], default: [] },
      },
    ],
    certifications: [
      {
        name: { type: String, required: true },
        issuer: { type: String, required: true },
        year: { type: String },
        credentialUrl: { type: String },
        credentialId: { type: String },
        certificateId: { type: String },
      },
    ],
    selectedCertificateIds: { type: [String], default: [] },
    achievements: { type: [String], default: [] },
    coursework: { type: [String], default: [] },
    workshopsHackathons: [
      {
        name: { type: String, required: true },
        organizer: { type: String, default: '' },
        date: { type: String, default: '' },
        roleOrOutcome: { type: String, default: '' },
      },
    ],
  },
  { timestamps: true }
);

export const Resume = mongoose.model<IResumeDocument>('Resume', ResumeSchema);

