import mongoose, { Document, Schema } from 'mongoose';

export interface IOpportunityChangeHistoryDocument extends Document {
  opportunityId: mongoose.Types.ObjectId;
  changeType: 'CREATED' | 'UPDATED' | 'DEADLINE_EXTENDED' | 'EXPIRED' | 'WITHDRAWN';
  previousValues?: Record<string, any>;
  newValues?: Record<string, any>;
  notes?: string;
  createdAt: Date;
}

const OpportunityChangeHistorySchema = new Schema<IOpportunityChangeHistoryDocument>(
  {
    opportunityId: { type: Schema.Types.ObjectId, ref: 'Opportunity', required: true, index: true },
    changeType: {
      type: String,
      required: true,
      enum: ['CREATED', 'UPDATED', 'DEADLINE_EXTENDED', 'EXPIRED', 'WITHDRAWN'],
    },
    previousValues: { type: Schema.Types.Mixed },
    newValues: { type: Schema.Types.Mixed },
    notes: { type: String },
  },
  { timestamps: true }
);

export const OpportunityChangeHistory = mongoose.model<IOpportunityChangeHistoryDocument>(
  'OpportunityChangeHistory',
  OpportunityChangeHistorySchema
);

