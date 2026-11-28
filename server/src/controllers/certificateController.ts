import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { Response } from 'express';
import multer from 'multer';
import { Certificate } from '../models/Certificate';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads', 'certificates');

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination: (req: AuthenticatedRequest, _file, cb) => {
    const studentDir = path.join(UPLOAD_ROOT, req.student!._id.toString());
    fs.mkdirSync(studentDir, { recursive: true });
    cb(null, studentDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, uniqueName);
  },
});

export const certificateUploadMiddleware = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('Unsupported file type. Only PDF, PNG, JPG, and WEBP certificates are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export const listCertificates = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const certificates = await Certificate.find({ studentId: req.student!._id })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, certificates });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to load certificates' });
  }
};

export const uploadCertificate = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'Certificate file (PDF or image) is required.' });
      return;
    }

    const { title, issuingOrganization, issueDate, credentialId, credentialUrl, description, skills } = req.body;
    if (!title || !issuingOrganization || !issueDate) {
      fs.unlink(req.file.path, () => {});
      res.status(400).json({
        success: false,
        message: 'Title, issuing organization, and issue date are required.',
      });
      return;
    }

    const parsedSkills = Array.isArray(skills)
      ? skills
      : typeof skills === 'string'
      ? skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const cert = await Certificate.create({
      studentId: req.student!._id,
      title: String(title).trim(),
      issuingOrganization: String(issuingOrganization).trim(),
      issueDate: String(issueDate).trim(),
      credentialId: credentialId ? String(credentialId).trim() : undefined,
      credentialUrl: credentialUrl ? String(credentialUrl).trim() : undefined,
      description: description ? String(description).trim() : undefined,
      skills: parsedSkills,
      fileName: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      storagePath: req.file.path,
    });

    res.status(201).json({ success: true, certificate: cert });
  } catch (err: any) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    res.status(400).json({ success: false, message: err.message || 'Certificate upload failed' });
  }
};

export const updateCertificate = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const cert = await Certificate.findOne({ _id: req.params.id, studentId: req.student!._id });
    if (!cert) {
      if (req.file?.path) fs.unlink(req.file.path, () => {});
      res.status(404).json({ success: false, message: 'Certificate not found' });
      return;
    }

    const { title, issuingOrganization, issueDate, credentialId, credentialUrl, description, skills } = req.body;
    if (title) cert.title = String(title).trim();
    if (issuingOrganization) cert.issuingOrganization = String(issuingOrganization).trim();
    if (issueDate) cert.issueDate = String(issueDate).trim();
    if (credentialId !== undefined) cert.credentialId = String(credentialId).trim();
    if (credentialUrl !== undefined) cert.credentialUrl = String(credentialUrl).trim();
    if (description !== undefined) cert.description = String(description).trim();
    if (skills !== undefined) {
      cert.skills = Array.isArray(skills)
        ? skills
        : String(skills).split(',').map((s) => s.trim()).filter(Boolean);
    }

    if (req.file) {
      const oldPath = cert.storagePath;
      cert.fileName = req.file.filename;
      cert.originalName = req.file.originalname;
      cert.mimeType = req.file.mimetype;
      cert.fileSize = req.file.size;
      cert.storagePath = req.file.path;
      if (oldPath && fs.existsSync(oldPath)) {
        fs.unlink(oldPath, () => {});
      }
    }

    await cert.save();
    res.json({ success: true, certificate: cert });
  } catch (err: any) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    res.status(400).json({ success: false, message: err.message || 'Failed to update certificate' });
  }
};

export const deleteCertificate = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const cert = await Certificate.findOneAndDelete({
      _id: req.params.id,
      studentId: req.student!._id,
    });
    if (!cert) {
      res.status(404).json({ success: false, message: 'Certificate not found' });
      return;
    }

    if (cert.storagePath && fs.existsSync(cert.storagePath)) {
      fs.unlink(cert.storagePath, () => {});
    }

    res.json({ success: true, message: 'Certificate deleted' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to delete certificate' });
  }
};

export const downloadCertificateFile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const cert = await Certificate.findById(req.params.id);
    if (!cert) {
      res.status(404).json({ success: false, message: 'Certificate not found' });
      return;
    }

    // Strict owner check: prevent one student from accessing another student's uploaded files
    if (!cert.studentId.equals(req.student!._id)) {
      res.status(403).json({ success: false, message: 'Access denied to this certificate file.' });
      return;
    }

    if (!fs.existsSync(cert.storagePath)) {
      res.status(404).json({ success: false, message: 'Certificate file missing from storage' });
      return;
    }

    res.setHeader('Content-Type', cert.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${cert.originalName.replace(/"/g, '')}"`);
    fs.createReadStream(cert.storagePath).pipe(res);
  } catch (err: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve certificate file' });
  }
};

