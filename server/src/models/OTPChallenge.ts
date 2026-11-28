import mongoose, { Document, Schema } from 'mongoose';

export type OTPType = 'email_verification' | 'login_otp' | 'otp_only_login' | 'password_reset';

export interface IOTPChallengeDocument extends Document {
  email: string;
  studentId?: mongoose.Types.ObjectId;
  type: OTPType;
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  consumed: boolean;
  lastResentAt: Date;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const OTPChallengeSchema = new Schema<IOTPChallengeDocument>(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student' },
    type: {
      type: String,
      required: true,
      enum: ['email_verification', 'login_otp', 'otp_only_login', 'password_reset'],
    },
    otpHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    consumed: { type: Boolean, default: false },
    lastResentAt: { type: Date, default: Date.now },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const OTPChallenge = mongoose.model<IOTPChallengeDocument>(
  'OTPChallenge',
  OTPChallengeSchema
);

