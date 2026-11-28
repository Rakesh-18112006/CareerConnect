import mongoose, { Document, Schema } from 'mongoose';

export interface INotificationDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: 'opportunity' | 'deadline' | 'roadmap' | 'system' | 'announcement';
  opportunityName?: string;
  deadlineDate?: Date;
  linkUrl?: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotificationDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      required: true,
      enum: ['opportunity', 'deadline', 'roadmap', 'system', 'announcement'],
      default: 'system',
    },
    opportunityName: { type: String },
    deadlineDate: { type: Date },
    linkUrl: { type: String },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Notification = mongoose.model<INotificationDocument>(
  'Notification',
  NotificationSchema
);

