import mongoose, { Document, Schema } from 'mongoose';

export interface ICertificateDocument extends Document {
  studentId: mongoose.Types.ObjectId;
  title: string;
  issuingOrganization: string;
  issueDate: string;
  credentialId?: string;
  credentialUrl?: string;
  description?: string;
  skills: string[];
  fileName: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  fileData?: Buffer;
  storagePath?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CertificateSchema = new Schema<ICertificateDocument>(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
    title: { type: String, required: true, trim: true },
    issuingOrganization: { type: String, required: true, trim: true },
    issueDate: { type: String, required: true, trim: true },
    credentialId: { type: String, trim: true },
    credentialUrl: { type: String, trim: true },
    description: { type: String, trim: true },
    skills: { type: [String], default: [] },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    fileData: { type: Buffer, select: false },
    storagePath: { type: String, required: false },
  },
  { timestamps: true }
);

export const Certificate = mongoose.model<ICertificateDocument>('Certificate', CertificateSchema);

