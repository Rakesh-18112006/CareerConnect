import mongoose, { Document, Schema } from 'mongoose';

export interface IStudentAlertPreferenceDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  emailAlertsEnabled: boolean;
  inAppAlertsEnabled: boolean;
  preferredDomains: string[];
  preferredLocations: string[];
  jobTypePreference: 'All' | 'Government' | 'Private';
  workModePreference: 'All' | 'Remote' | 'Hybrid' | 'On-site';
  alertCategories: string[];
  graduationYear?: number;
  createdAt: Date;
  updatedAt: Date;
}

const StudentAlertPreferenceSchema = new Schema<IStudentAlertPreferenceDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, unique: true, index: true },
    emailAlertsEnabled: { type: Boolean, default: false },
    inAppAlertsEnabled: { type: Boolean, default: true },
    preferredDomains: { type: [String], default: [] },
    preferredLocations: { type: [String], default: ['All India'] },
    jobTypePreference: { type: String, enum: ['All', 'Government', 'Private'], default: 'All' },
    workModePreference: { type: String, enum: ['All', 'Remote', 'Hybrid', 'On-site'], default: 'All' },
    alertCategories: {
      type: [String],
      default: ['scholarship', 'internship', 'hackathon', 'government-job', 'private-job', 'fellowship', 'research', 'training-certification'],
    },
    graduationYear: { type: Number },
  },
  { timestamps: true }
);

export const StudentAlertPreference = mongoose.model<IStudentAlertPreferenceDocument>(
  'StudentAlertPreference',
  StudentAlertPreferenceSchema
);

