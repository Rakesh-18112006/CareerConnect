import mongoose, { Document, Schema } from 'mongoose';

export interface IAnnouncementDocument extends Document {
  title: string;
  message: string;
  severity: 'info' | 'important' | 'urgent';
  linkUrl?: string;
  isActive: boolean;
  expiresAt?: Date;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const AnnouncementSchema = new Schema<IAnnouncementDocument>(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    severity: { type: String, enum: ['info', 'important', 'urgent'], default: 'info' },
    linkUrl: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
    expiresAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
  },
  { timestamps: true }
);

export const Announcement = mongoose.model<IAnnouncementDocument>(
  'Announcement',
  AnnouncementSchema
);

