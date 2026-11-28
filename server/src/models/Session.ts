import mongoose, { Document, Schema } from 'mongoose';

export interface ISessionDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  tokenHash: string;
  ipAddress?: string;
  userAgent?: string;
  isValid: boolean;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SessionSchema = new Schema<ISessionDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    tokenHash: { type: String, required: true, index: true },
    ipAddress: { type: String },
    userAgent: { type: String },
    isValid: { type: Boolean, default: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }, // Auto-delete expired sessions
  },
  { timestamps: true }
);

export const Session = mongoose.model<ISessionDocument>('Session', SessionSchema);

