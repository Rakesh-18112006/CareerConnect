import mongoose, { Document, Schema } from 'mongoose';

export interface IStudentProgressDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  roadmapId: mongoose.Types.ObjectId;
  domainId: string;
  completedTopics: string[];
  notes: Map<string, string>;
  projectStatus: Map<string, 'not_started' | 'in_progress' | 'completed'>;
  overallProgressPercentage: number;
  lastUpdated: Date;
  createdAt: Date;
  updatedAt: Date;
}

const StudentProgressSchema = new Schema<IStudentProgressDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    roadmapId: { type: Schema.Types.ObjectId, ref: 'Roadmap', required: true, index: true },
    domainId: { type: String, required: true, index: true },
    completedTopics: { type: [String], default: [] },
    notes: { type: Map, of: String, default: {} },
    projectStatus: { type: Map, of: String, default: {} },
    overallProgressPercentage: { type: Number, default: 0, min: 0, max: 100 },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

StudentProgressSchema.index({ studentId: 1, domainId: 1 }, { unique: true });

export const StudentProgress = mongoose.model<IStudentProgressDocument>(
  'StudentProgress',
  StudentProgressSchema
);

