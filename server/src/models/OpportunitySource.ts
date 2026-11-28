import mongoose, { Document, Schema } from 'mongoose';

export type SourceGovType = 'Central' | 'State' | 'UT' | 'Private' | 'Research';

export interface IOpportunitySourceDocument extends Document {
  name: string;
  sourceType: 'official-api' | 'rss-feed' | 'public-portal' | 'manual';
  endpointUrl: string;
  category: string;
  stateUT: string;
  govType: SourceGovType;
  checkIntervalHours: number;
  isActive: boolean;
  isUnsupported: boolean;
  unsupportedReason?: string;
  lastSuccessfulSync?: Date;
  lastFetchAttemptAt?: Date;
  nextScheduledCheck?: Date;
  lastContentHash?: string;
  collectionMethod?: string;
  consecutiveFailures: number;
  lastError?: string;
  totalCollected: number;
  createdAt: Date;
  updatedAt: Date;
}

const OpportunitySourceSchema = new Schema<IOpportunitySourceDocument>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    sourceType: {
      type: String,
      required: true,
      enum: ['official-api', 'rss-feed', 'public-portal', 'manual'],
    },
    endpointUrl: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    stateUT: { type: String, default: 'All India', index: true },
    govType: {
      type: String,
      required: true,
      enum: ['Central', 'State', 'UT', 'Private', 'Research'],
      default: 'Central',
      index: true,
    },
    checkIntervalHours: { type: Number, default: 6 },
    isActive: { type: Boolean, default: true },
    isUnsupported: { type: Boolean, default: false, index: true },
    unsupportedReason: { type: String },
    lastSuccessfulSync: { type: Date },
    lastFetchAttemptAt: { type: Date },
    nextScheduledCheck: { type: Date, index: true },
    lastContentHash: { type: String },
    collectionMethod: { type: String, default: 'HTTP HTML Parser' },
    consecutiveFailures: { type: Number, default: 0 },
    lastError: { type: String },
    totalCollected: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const OpportunitySource = mongoose.model<IOpportunitySourceDocument>(
  'OpportunitySource',
  OpportunitySourceSchema
);
