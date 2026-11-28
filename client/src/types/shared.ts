export type RGUKTCampus =
  | 'RGUKT Nuzvid'
  | 'RGUKT RK Valley'
  | 'RGUKT Srikakulam'
  | 'RGUKT Ongole';

export type EngineeringBranch =
  | 'ECE'
  | 'CSE'
  | 'EEE'
  | 'ME'
  | 'CE'
  | 'CHE'
  | 'MME';

export type AcademicLevel = 'PUC' | 'B.Tech';

export type AcademicYear =
  | 'PUC-1'
  | 'PUC-2'
  | 'B.Tech-1'
  | 'B.Tech-2'
  | 'B.Tech-3'
  | 'B.Tech-4';

export type AcademicSemester = 'Sem-1' | 'Sem-2';

export interface CampusConfig {
  campus: RGUKTCampus;
  code: string;
  allowedBranches: EngineeringBranch[];
  supportsPUC: boolean;
  location: string;
  officialDomain: string;
}

export const CAMPUS_CONFIGS: Record<RGUKTCampus, CampusConfig> = {
  'RGUKT Nuzvid': {
    campus: 'RGUKT Nuzvid',
    code: 'NUZ',
    allowedBranches: ['ECE', 'CSE', 'EEE', 'ME', 'CE', 'CHE', 'MME'],
    supportsPUC: true,
    location: 'Nuzvid, Eluru District, Andhra Pradesh',
    officialDomain: 'rguktn.ac.in',
  },
  'RGUKT RK Valley': {
    campus: 'RGUKT RK Valley',
    code: 'RKV',
    allowedBranches: ['ECE', 'CSE', 'EEE', 'ME', 'CE', 'CHE', 'MME'],
    supportsPUC: true,
    location: 'Idupulapaya, YSR Kadapa District, Andhra Pradesh',
    officialDomain: 'rguktrkv.ac.in',
  },
  'RGUKT Srikakulam': {
    campus: 'RGUKT Srikakulam',
    code: 'SKLM',
    allowedBranches: ['CSE', 'ECE', 'ME', 'CE', 'EEE'],
    supportsPUC: true,
    location: 'Etcherla, Srikakulam District, Andhra Pradesh',
    officialDomain: 'rguktsklm.ac.in',
  },
  'RGUKT Ongole': {
    campus: 'RGUKT Ongole',
    code: 'ONG',
    allowedBranches: ['CSE', 'ECE', 'ME', 'CE', 'EEE'],
    supportsPUC: true,
    location: 'Ongole, Prakasam District, Andhra Pradesh',
    officialDomain: 'rguktong.ac.in',
  },
};

export type OpportunityCategory =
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

export type WorkMode = 'On-site' | 'Remote' | 'Hybrid';

export type VerificationStatus =
  | 'Verified from official source'
  | 'Recognized Third-Party Source'
  | 'Awaiting verification'
  | 'Updated'
  | 'Expired'
  | 'Withdrawn'
  | 'Source unavailable';

export type TrustTier =
  | 'Officially Verified'
  | 'Recognized Third-Party Source'
  | 'Verification Pending';

export type GovType = 'Central' | 'State' | 'UT' | 'Private' | 'Research' | null;

export interface IOpportunity {
  _id: string;
  title: string;
  organization: string;
  organizationDescription?: string;
  category: OpportunityCategory;
  subCategory?: string;
  domain?: string;
  eligibleCampuses: ('ALL' | RGUKTCampus)[];
  eligibleBranches: ('ALL' | EngineeringBranch)[];
  eligibleYears: ('ALL' | AcademicYear)[];
  qualificationRequirements: string[];
  requiredSkills: string[];
  salaryOrStipend: string;
  isPaid: boolean;
  duration?: string;
  workMode: WorkMode;
  location: string;
  stateUT: string;
  govType: GovType;
  applicationOpeningDate?: string;
  applicationDeadline: string;
  publishedDate?: string;
  unknownDeadline: boolean;
  selectionProcedure?: string;
  requiredDocuments: string[];
  officialNotificationUrl?: string;
  officialApplyUrl: string;
  originalSourceUrl: string;
  sourceName: string;
  lastCheckedDate: string;
  lastUpdatedDate: string;
  verificationStatus: VerificationStatus;
  trustTier?: TrustTier;
  isNspApproved?: boolean;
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
  eventStartDate?: string;
  eventEndDate?: string;
  teamSize?: string;
  themes?: string[];
  prizes?: string;
  isVerified: boolean;
  viewCount?: number;
  saveCount?: number;
  applicationStatus?: 'saved' | 'applied' | 'interview' | 'accepted' | 'rejected';
  eligibilityReason?: string;
}

export const INDIA_STATES_AND_UTS: string[] = [
  'All India',
  // 28 States
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  // 8 Union Territories
  'Andaman & Nicobar Islands', 'Chandigarh',
  'Dadra & Nagar Haveli and Daman & Diu', 'Delhi',
  'Jammu & Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

export interface IStudentProfile {
  _id: string;
  fullName: string;
  email: string;
  role?: 'student' | 'admin';
  profilePhoto?: string;
  gender?: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  dateOfBirth?: string;
  state?: string;
  district?: string;
  permanentAddress?: string;
  collegeName?: string;
  university?: string;
  course?: string;
  campus: RGUKTCampus;
  branch: EngineeringBranch;
  academicLevel: AcademicLevel;
  currentYear: AcademicYear;
  currentSemester: AcademicSemester;
  admissionYear?: number;
  backlogs?: number;
  academicAchievements?: string[];
  category?: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS';
  subcategory?: string;
  annualFamilyIncome?: number;
  disabilityStatus?: 'None' | 'PwD' | 'Prefer not to say';
  domicileState?: string;
  studentId?: string;
  skills: string[];
  interests: string[];
  careerGoal?: string;
  cgpa?: number;
  phone?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface ISubjectRecord {
  subjectCode: string;
  subjectName: string;
  credits: number;
  grade: string;
  gradePoints: number;
  marks?: number;
  maxMarks?: number;
}

export interface IAcademicRecord {
  _id?: string;
  studentId?: string;
  academicYear: string;
  semester: string;
  sgpa: number;
  totalCredits: number;
  backlogsCount: number;
  gradingScale: string;
  subjects: ISubjectRecord[];
  remarks?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface IRoadmapTopic {
  id: string;
  title: string;
  description: string;
  estimatedHours?: number;
  concepts: string[];
  resources: {
    title: string;
    url: string;
    type: 'article' | 'video' | 'course' | 'doc';
    isFree: boolean;
  }[];
}

export interface IRoadmapLevel {
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  topics: IRoadmapTopic[];
  suggestedTools: string[];
  exercises: string[];
  miniProjects: string[];
}

export interface IRoadmap {
  _id: string;
  domainId: string;
  domainName: string;
  branch: EngineeringBranch;
  introduction: string;
  marketDemand: string;
  prerequisites: string[];
  levels: IRoadmapLevel[];
  toolsAndLanguages: string[];
  hardwareTools?: string[];
  majorProjects: {
    title: string;
    description: string;
    techStack: string[];
  }[];
  recommendedBooks: string[];
  recommendedCourses: string[];
  recommendedCertifications: string[];
  interviewTopics: string[];
  govOpportunities: string[];
  privateOpportunities: string[];
}

export interface IStudentProgress {
  studentId: string;
  roadmapId: string;
  domainId: string;
  completedTopics: string[];
  notes: Record<string, string>;
  projectStatus: Record<string, 'not_started' | 'in_progress' | 'completed'>;
  overallProgressPercentage: number;
  lastUpdated: string;
}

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

export interface IResumeData {
  _id?: string;
  studentId: string;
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
  education: {
    institution: string;
    campus: string;
    degree: string;
    branch: string;
    score: string;
    startYear: string;
    endYear: string;
  }[];
  skills: {
    category: string;
    items: string[];
  }[];
  projects: {
    title: string;
    technologies: string[];
    description: string[];
    link?: string;
    startDate?: string;
    endDate?: string;
  }[];
  internships: {
    role: string;
    company: string;
    location: string;
    startDate: string;
    endDate: string;
    highlights: string[];
  }[];
  certifications: {
    name: string;
    issuer: string;
    year: string;
    credentialUrl?: string;
    credentialId?: string;
    certificateId?: string;
  }[];
  selectedCertificateIds?: string[];
  achievements: string[];
  coursework: string[];
  workshopsHackathons?: {
    name: string;
    organizer: string;
    date: string;
    roleOrOutcome?: string;
  }[];
  lastModified: string;
}

export interface ICertificate {
  _id: string;
  studentId: string;
  title: string;
  issuingOrganization: string;
  issueDate: string;
  credentialId?: string;
  credentialUrl?: string;
  description?: string;
  skills: string[];
  originalName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}

export interface INotification {
  _id: string;
  studentId: string;
  title: string;
  message: string;
  type: 'opportunity' | 'deadline' | 'roadmap' | 'system' | 'announcement';
  opportunityName?: string;
  deadlineDate?: string;
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export interface IChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

