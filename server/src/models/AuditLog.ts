import mongoose, { Document, Schema } from 'mongoose';

export interface IAuditLogDocument extends Document {
  adminId: mongoose.Types.ObjectId;
  adminEmail: string;
  action: string;
  targetType: 'opportunity' | 'student' | 'source' | 'report' | 'announcement' | 'notification' | 'system';
  targetId?: string;
  details: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLogDocument>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    adminEmail: { type: String, required: true },
    action: { type: String, required: true, index: true },
    targetType: {
      type: String,
      required: true,
      enum: ['opportunity', 'student', 'source', 'report', 'announcement', 'notification', 'system'],
    },
    targetId: { type: String },
    details: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const AuditLog = mongoose.model<IAuditLogDocument>('AuditLog', AuditLogSchema);

