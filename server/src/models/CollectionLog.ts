import mongoose, { Document, Schema } from 'mongoose';

export interface CycleStats {
  sourcesChecked: number;
  sourcesSucceeded: number;
  sourcesFailed: number;
  sourcesUnsupported: number;
  opportunitiesDiscovered: number;
  newlyInserted: number;
  updated: number;
  duplicatesSkipped: number;
  invalidRejected: number;
  expiredMarked: number;
  durationMs: number;
}

export interface ICollectionLogDocument extends Document {
  sourceName: string;
  sourceUrl: string;
  recordsFound: number;
  recordsAdded: number;
  recordsUpdated: number;
  recordsExpired: number;
  invalidRejected: number;
  isUnsupportedRun: boolean;
  status: 'SUCCESS' | 'PARTIAL' | 'FAILED' | 'UNSUPPORTED';
  errorMessage?: string;
  executionDurationMs: number;
  cycleStats?: CycleStats;
  createdAt: Date;
}

const CollectionLogSchema = new Schema<ICollectionLogDocument>(
  {
    sourceName: { type: String, required: true, index: true },
    sourceUrl: { type: String, required: true },
    recordsFound: { type: Number, default: 0 },
    recordsAdded: { type: Number, default: 0 },
    recordsUpdated: { type: Number, default: 0 },
    recordsExpired: { type: Number, default: 0 },
    invalidRejected: { type: Number, default: 0 },
    isUnsupportedRun: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['SUCCESS', 'PARTIAL', 'FAILED', 'UNSUPPORTED'],
      required: true,
    },
    errorMessage: { type: String },
    executionDurationMs: { type: Number, default: 0 },
    cycleStats: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const CollectionLog = mongoose.model<ICollectionLogDocument>(
  'CollectionLog',
  CollectionLogSchema
);
