import mongoose, { Document, Schema } from 'mongoose';

export type GovType = 'Central' | 'State' | 'UT' | 'Private' | 'Research' | null;

export interface IOpportunityDocument extends Document {
  title: string;
  organization: string;
  organizationDescription?: string;
  category:
    | 'government-job'
    | 'private-job'
    | 'internship'
    | 'scholarship'
    | 'hackathon'
    | 'fellowship'
    | 'apprenticeship'
    | 'research'
    | 'training-certification'
    | 'competition-event'
    | 'startup-grant'
    | 'mentorship-exchange';
  domain?: string;
  contentHash?: string;
  eligibleCampuses: string[];
  eligibleBranches: string[];
  eligibleYears: string[];
  qualificationRequirements: string[];
  requiredSkills: string[];
  salaryOrStipend: string;
  isPaid: boolean;
  duration?: string;
  workMode: 'On-site' | 'Remote' | 'Hybrid';
  location: string;
  stateUT: string;
  govType: GovType;
  applicationOpeningDate?: Date;
  applicationDeadline: Date;
  publishedDate?: Date;
  unknownDeadline: boolean;
  selectionProcedure?: string;
  requiredDocuments: string[];
  officialNotificationUrl?: string;
  officialApplyUrl: string;
  originalSourceUrl: string;
  sourceName: string;
  deduplicationHash: string;
  lastCheckedDate: Date;
  lastUpdatedDate: Date;
  verificationStatus:
    | 'Verified from official source'
    | 'Recognized Third-Party Source'
    | 'Awaiting verification'
    | 'Updated'
    | 'Expired'
    | 'Withdrawn'
    | 'Source unavailable';
  trustTier?: 'Officially Verified' | 'Recognized Third-Party Source' | 'Verification Pending';
  isNspApproved?: boolean;
  subCategory?: string;
  genderEligibility?: 'All' | 'Female' | 'Male' | 'Other';
  categoryEligibility?: string[];
  incomeLimit?: number;
  eligibleCourses?: string[];
  educationLevel?: string;
  experienceLevel?: string;
  scholarshipAmount?: string;
  applicationProcess?: string;
  vacanciesCount?: number;
  ageLimit?: string;
  categoryRelaxation?: string;
  applicationFee?: string;
  eventStartDate?: Date;
  eventEndDate?: Date;
  teamSize?: string;
  themes?: string[];
  prizes?: string;
  isVerified: boolean;
  viewCount: number;
  saveCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const OpportunitySchema = new Schema<IOpportunityDocument>(
  {
    title: { type: String, required: true, trim: true, index: true },
    organization: { type: String, required: true, trim: true, index: true },
    organizationDescription: { type: String, trim: true },
    category: {
      type: String,
      required: true,
      enum: [
        'government-job',
        'private-job',
        'internship',
        'scholarship',
        'hackathon',
        'fellowship',
        'apprenticeship',
        'research',
        'training-certification',
        'competition-event',
        'startup-grant',
        'mentorship-exchange',
      ],
      index: true,
    },
    eligibleCampuses: { type: [String], default: ['ALL'], index: true },
    eligibleBranches: { type: [String], default: ['ALL'], index: true },
    eligibleYears: { type: [String], default: ['ALL'], index: true },
    qualificationRequirements: { type: [String], default: [] },
    requiredSkills: { type: [String], default: [], index: true },
    salaryOrStipend: { type: String, required: true },
    isPaid: { type: Boolean, default: true, index: true },
    duration: { type: String },
    workMode: {
      type: String,
      required: true,
      enum: ['On-site', 'Remote', 'Hybrid'],
      default: 'On-site',
      index: true,
    },
    location: { type: String, required: true, index: true },
    // India-wide fields
    stateUT: { type: String, default: 'All India', index: true },
    govType: {
      type: String,
      enum: ['Central', 'State', 'UT', 'Private', 'Research', null],
      default: null,
      index: true,
    },
    publishedDate: { type: Date },
    unknownDeadline: { type: Boolean, default: false, index: true },
    applicationOpeningDate: { type: Date },
    applicationDeadline: { type: Date, required: true, index: true },
    selectionProcedure: { type: String },
    requiredDocuments: { type: [String], default: [] },
    officialNotificationUrl: { type: String },
    officialApplyUrl: { type: String, required: true },
    originalSourceUrl: { type: String, required: true },
    sourceName: { type: String, required: true },
    deduplicationHash: { type: String, required: true, unique: true, index: true },
    lastCheckedDate: { type: Date, default: Date.now },
    lastUpdatedDate: { type: Date, default: Date.now },
    verificationStatus: {
      type: String,
      required: true,
      enum: [
        'Verified from official source',
        'Recognized Third-Party Source',
        'Awaiting verification',
        'Updated',
        'Expired',
        'Withdrawn',
        'Source unavailable',
      ],
      default: 'Verified from official source',
      index: true,
    },
    trustTier: {
      type: String,
      enum: ['Officially Verified', 'Recognized Third-Party Source', 'Verification Pending'],
      default: 'Officially Verified',
      index: true,
    },
    isNspApproved: { type: Boolean, default: false },
    subCategory: { type: String, trim: true, index: true },
    domain: { type: String, trim: true, index: true },
    contentHash: { type: String, index: true },
    genderEligibility: { type: String, enum: ['All', 'Female', 'Male', 'Other'], default: 'All' },
    categoryEligibility: { type: [String], default: ['ALL'] },
    incomeLimit: { type: Number },
    eligibleCourses: { type: [String], default: ['ALL'] },
    educationLevel: { type: String, default: 'All' },
    experienceLevel: { type: String, default: 'All' },
    scholarshipAmount: { type: String },
    applicationProcess: { type: String },
    vacanciesCount: { type: Number },
    ageLimit: { type: String },
    categoryRelaxation: { type: String },
    applicationFee: { type: String },
    eventStartDate: { type: Date },
    eventEndDate: { type: Date },
    teamSize: { type: String },
    themes: { type: [String], default: [] },
    prizes: { type: String },
    isVerified: { type: Boolean, default: true, index: true },
    viewCount: { type: Number, default: 0 },
    saveCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

OpportunitySchema.index({ title: 'text', organization: 'text', location: 'text' });
OpportunitySchema.index({ stateUT: 1, govType: 1 });
OpportunitySchema.index({ applicationDeadline: 1, unknownDeadline: 1 });

export const Opportunity = mongoose.model<IOpportunityDocument>(
  'Opportunity',
  OpportunitySchema
);
