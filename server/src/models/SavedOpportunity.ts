import mongoose, { Document, Schema } from 'mongoose';

export interface ISavedOpportunityDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  opportunityId: mongoose.Types.ObjectId;
  applicationStatus: 'saved' | 'applied' | 'interview' | 'accepted' | 'rejected';
  appliedAt?: Date;
  notes?: string;
  createdAt: Date;
}

const SavedOpportunitySchema = new Schema<ISavedOpportunityDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    opportunityId: { type: Schema.Types.ObjectId, ref: 'Opportunity', required: true, index: true },
    applicationStatus: {
      type: String,
      enum: ['saved', 'applied', 'interview', 'accepted', 'rejected'],
      default: 'saved',
      index: true,
    },
    appliedAt: { type: Date },
    notes: { type: String, trim: true },
  },
  { timestamps: true }
);

SavedOpportunitySchema.index({ studentId: 1, opportunityId: 1 }, { unique: true });

export const SavedOpportunity = mongoose.model<ISavedOpportunityDocument>(
  'SavedOpportunity',
  SavedOpportunitySchema
);

