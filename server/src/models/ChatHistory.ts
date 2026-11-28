import mongoose, { Document, Schema } from 'mongoose';

export interface IChatMessageDocument {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
}

export interface IChatHistoryDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  title: string;
  messages: IChatMessageDocument[];
  createdAt: Date;
  updatedAt: Date;
}

const ChatHistorySchema = new Schema<IChatHistoryDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    title: { type: String, default: 'Career Guidance Discussion' },
    messages: [
      {
        role: { type: String, enum: ['user', 'model'], required: true },
        content: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const ChatHistory = mongoose.model<IChatHistoryDocument>(
  'ChatHistory',
  ChatHistorySchema
);

