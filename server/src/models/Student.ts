import mongoose, { Document, Schema } from 'mongoose';

export interface IStudentDocument extends Document {
  fullName: string;
  email: string;
  passwordHash: string;
  role: 'student' | 'admin';
  profilePhoto?: string;
  gender?: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  dateOfBirth?: string;
  state?: string;
  district?: string;
  permanentAddress?: string;
  collegeName?: string;
  university?: string;
  course?: string;
  campus: 'RGUKT Nuzvid' | 'RGUKT RK Valley' | 'RGUKT Srikakulam' | 'RGUKT Ongole';
  branch: 'ECE' | 'CSE' | 'EEE' | 'ME' | 'CE' | 'CHE' | 'MME';
  academicLevel: 'PUC' | 'B.Tech';
  currentYear: 'PUC-1' | 'PUC-2' | 'B.Tech-1' | 'B.Tech-2' | 'B.Tech-3' | 'B.Tech-4';
  currentSemester: 'Sem-1' | 'Sem-2';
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
  isActive: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema = new Schema<IStudentDocument>(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'admin'], default: 'student', index: true },
    profilePhoto: { type: String, trim: true },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
    },
    dateOfBirth: { type: String, trim: true },
    state: { type: String, trim: true },
    district: { type: String, trim: true },
    permanentAddress: { type: String, trim: true },
    collegeName: { type: String, trim: true },
    university: { type: String, trim: true, default: 'Rajiv Gandhi University of Knowledge Technologies (RGUKT)' },
    course: { type: String, trim: true },
    admissionYear: { type: Number },
    backlogs: { type: Number, default: 0, min: 0 },
    academicAchievements: { type: [String], default: [] },
    category: {
      type: String,
      enum: ['General', 'OBC', 'SC', 'ST', 'EWS'],
    },
    subcategory: { type: String, trim: true },
    annualFamilyIncome: { type: Number, min: 0 },
    disabilityStatus: {
      type: String,
      enum: ['None', 'PwD', 'Prefer not to say'],
    },
    domicileState: { type: String, trim: true },
    campus: {
      type: String,
      required: true,
      enum: ['RGUKT Nuzvid', 'RGUKT RK Valley', 'RGUKT Srikakulam', 'RGUKT Ongole'],
      index: true,
    },
    branch: {
      type: String,
      required: true,
      enum: ['ECE', 'CSE', 'EEE', 'ME', 'CE', 'CHE', 'MME'],
      index: true,
    },
    academicLevel: {
      type: String,
      required: true,
      enum: ['PUC', 'B.Tech'],
    },
    currentYear: {
      type: String,
      required: true,
      enum: ['PUC-1', 'PUC-2', 'B.Tech-1', 'B.Tech-2', 'B.Tech-3', 'B.Tech-4'],
    },
    currentSemester: {
      type: String,
      required: true,
      enum: ['Sem-1', 'Sem-2'],
    },
    studentId: { type: String, trim: true, uppercase: true, unique: true, sparse: true, index: true },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    careerGoal: { type: String, trim: true },
    cgpa: { type: Number, min: 0, max: 10 },
    phone: { type: String, trim: true },
    linkedinUrl: { type: String, trim: true },
    githubUrl: { type: String, trim: true },
    portfolioUrl: { type: String, trim: true },
    emailVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date },
  },
  { timestamps: true }
);

export const Student = mongoose.model<IStudentDocument>('Student', StudentSchema);

