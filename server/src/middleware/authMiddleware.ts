import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Student, IStudentDocument } from '../models/Student';
import { Session } from '../models/Session';
import { getJwtSecret } from '../config/env';

export interface AuthenticatedRequest extends Request {
  student?: IStudentDocument;
  sessionId?: string;
}

export const authenticateStudent = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Authentication required. Please sign in.',
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    const secret = getJwtSecret();

    let decoded: any;
    try {
      decoded = jwt.verify(token, secret);
    } catch (err: any) {
      res.status(401).json({
        success: false,
        message: 'Invalid or expired authentication session. Please sign in again.',
      });
      return;
    }

    if (!decoded.studentId) {
      res.status(401).json({ success: false, message: 'Malformed authentication token' });
      return;
    }

    // Verify student exists and is active
    const student = await Student.findOne({ _id: decoded.studentId, isActive: true });
    if (!student) {
      res.status(401).json({
        success: false,
        message: 'Student account not found or has been deactivated.',
      });
      return;
    }

    // Verify session validity via token hash
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const session = await Session.findOne({
      studentId: student._id,
      tokenHash,
      isValid: true,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      res.status(401).json({
        success: false,
        message: 'Your session has ended or was invalidated by logout. Please sign in again.',
      });
      return;
    }

    req.student = student;
    req.sessionId = session._id.toString();
    next();
  } catch (error: any) {
    console.error('[AuthMiddleware] Error:', error?.message || error);
    res.status(500).json({
      success: false,
      message: error?.message?.includes('JWT_SECRET')
        ? error.message
        : 'Internal server error during authentication verification',
    });
  }
};

