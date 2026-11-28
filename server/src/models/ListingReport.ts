import mongoose, { Document, Schema } from 'mongoose';

export interface IListingReportDocument extends Document {
  opportunityId: mongoose.Types.ObjectId;
  reportedBy: mongoose.Types.ObjectId;
  reason: 'broken-link' | 'expired' | 'incorrect-details' | 'unofficial-domain' | 'duplicate' | 'other';
  details: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  adminNotes?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ListingReportSchema = new Schema<IListingReportDocument>(
  {
    opportunityId: { type: Schema.Types.ObjectId, ref: 'Opportunity', required: true, index: true },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    reason: {
      type: String,
      required: true,
      enum: ['broken-link', 'expired', 'incorrect-details', 'unofficial-domain', 'duplicate', 'other'],
    },
    details: { type: String, required: true, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
      default: 'pending',
      index: true,
    },
    adminNotes: { type: String, trim: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'Student' },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

export const ListingReport = mongoose.model<IListingReportDocument>(
  'ListingReport',
  ListingReportSchema
);

