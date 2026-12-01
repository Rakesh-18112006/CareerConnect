import '../config/env';
import { getJwtSecret } from '../config/env';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Student } from '../models/Student';
import { Session } from '../models/Session';
import {
  registerSchema,
  verifyEmailOTPSchema,
  loginSchema,
  verifyLoginOTPSchema,
  resendOTPSchema,
  updateProfileSchema,
  emailOnlySchema,
  resetPasswordSchema,
} from '../validators/authValidators';
import { OTPChallenge } from '../models/OTPChallenge';
import { createOTPChallenge, verifyOTPChallenge } from '../services/otpService';
import { sendOTPEmail, maskEmail } from '../services/emailService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { AuditLog } from '../models/AuditLog';
import {
  validateRguktIdentity,
  normalizeEmail,
  normalizeStudentId,
} from '../services/rguktIdentityService';

const getJwtExpiresIn = (): string => process.env.JWT_EXPIRES_IN?.trim() || '7d';

/**
 * Sanitizes and translates low-level database, network, and OpenSSL errors
 * into clear, actionable messages for the frontend.
 */
const formatAuthError = (error: any): string => {
  const msg = error?.message || '';
  if (
    msg.includes('SSL alert number 80') ||
    msg.includes('ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR') ||
    msg.includes('tlsv1 alert internal error')
  ) {
    return 'Database connection rejected by MongoDB Atlas (TLS Alert 80: IP Access Restricted). Please ensure your current IP address is whitelisted in MongoDB Atlas Network Access.';
  }
  if (
    msg.includes('buffering timed out') ||
    msg.includes('MongooseServerSelectionError') ||
    msg.includes('ECONNREFUSED')
  ) {
    return 'Database service is currently unreachable. Please check your MongoDB Atlas connection and internet access.';
  }
  return msg || 'Authentication request failed.';
};

/**
 * Ensures MongoDB connection is ready before executing database operations
 */
const checkDatabaseReady = (res: Response): boolean => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      success: false,
      message: 'Database service is currently offline or connecting. If using MongoDB Atlas, verify your IP is whitelisted under Network Access.',
    });
    return false;
  }
  return true;
};

/**
 * Issues a signed JWT and persists an active Session document for an authenticated student.
 */
const issueStudentSession = async (student: any, req: Request) => {
  const token = jwt.sign(
    {
      studentId: student._id.toString(),
      email: student.email,
      campus: student.campus,
      branch: student.branch,
      jti: crypto.randomUUID(),
    },
    getJwtSecret(),
    { expiresIn: getJwtExpiresIn() as jwt.SignOptions['expiresIn'] }
  );

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await Session.create({
    studentId: student._id,
    tokenHash,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
    isValid: true,
    expiresAt,
  });

  return { token, studentProfile: formatStudentProfile(student) };
};

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const validatedData = registerSchema.parse(req.body);
    const email = normalizeEmail(validatedData.email);
    const studentId = normalizeStudentId(validatedData.studentId);

    // 1. Strict RGUKT domain & Student ID <-> Email first-5-digit validation
    const identityCheck = validateRguktIdentity(email, studentId);
    if (!identityCheck.valid) {
      res.status(400).json({
        success: false,
        code: identityCheck.code,
        message: identityCheck.message,
      });
      return;
    }

    // 2. Check if an account already exists with this email or Student ID (One Student ID = One Account)
    const [existingByEmail, existingByStudentId] = await Promise.all([
      Student.findOne({ email }),
      Student.findOne({ studentId }),
    ]);

    if (existingByEmail && existingByEmail.emailVerified) {
      res.status(409).json({
        success: false,
        message: 'An account with this email address is already registered. Please log in.',
      });
      return;
    }

    if (existingByStudentId && existingByStudentId.emailVerified) {
      res.status(409).json({
        success: false,
        message: 'This Student ID is already registered. Please log in using your registered account.',
      });
      return;
    }

    // 3. Hash password with bcrypt salt
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(validatedData.password, salt);

    // 4. Clean up any unverified draft record for this email/studentId to avoid duplicates
    await Student.deleteMany({
      $or: [{ email }, { studentId }],
      emailVerified: false,
    });

    // 5. Store registration details in OTP challenge metadata
    // Student account will be created in the database ONLY after successful OTP verification
    const registrationPayload = {
      fullName: validatedData.fullName,
      email,
      passwordHash,
      campus: validatedData.campus,
      branch: validatedData.branch,
      academicLevel: validatedData.academicLevel,
      currentYear: validatedData.currentYear,
      currentSemester: validatedData.currentSemester,
      studentId,
      skills: validatedData.skills || [],
      interests: validatedData.interests || [],
    };

    const { otpCode } = await createOTPChallenge(
      email,
      'email_verification',
      registrationPayload
    );
    const emailResult = await sendOTPEmail(email, otpCode, 'verification');

    if (!emailResult.success) {
      res.status(502).json({
        success: false,
        message: `Registration failed to dispatch verification email: ${emailResult.error || 'SMTP delivery rejected'}. Please check your email configuration or try resending.`,
        errorCode: emailResult.errorCode,
        email,
      });
      return;
    }

    const successMessage = emailResult.isSimulated
      ? 'Verification code generated! (Notice: Development simulated mailer active.)'
      : 'A 6-digit verification code has been dispatched to your RGUKT email. Please enter it to complete registration.';

    res.status(200).json({
      success: true,
      message: successMessage,
      email,
      isSimulated: emailResult.isSimulated,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || 'Validation error',
        errors: error.issues,
      });
      return;
    }
    res.status(500).json({ success: false, message: formatAuthError(error) });
  }
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const { email: rawEmail, otp } = verifyEmailOTPSchema.parse(req.body);
    const email = normalizeEmail(rawEmail);

    const verification = await verifyOTPChallenge(email, 'email_verification', otp);
    if (!verification.verified) {
      res.status(400).json({ success: false, message: verification.message });
      return;
    }

    const meta = verification.metadata;
    if (!meta || !meta.passwordHash || !meta.studentId) {
      res.status(400).json({
        success: false,
        message: 'Registration session expired or missing registration details. Please register again.',
      });
      return;
    }

    const normalizedSid = normalizeStudentId(meta.studentId);
    const identityCheck = validateRguktIdentity(email, normalizedSid);
    if (!identityCheck.valid) {
      res.status(400).json({ success: false, message: identityCheck.message });
      return;
    }

    // Double-check Student ID uniqueness before atomic insert
    const existingOwner = await Student.findOne({ studentId: normalizedSid, emailVerified: true });
    if (existingOwner && existingOwner.email !== email) {
      res.status(409).json({
        success: false,
        message: 'This Student ID is already registered. Please log in using your registered account.',
      });
      return;
    }

    let student = await Student.findOne({ email });
    try {
      if (!student) {
        student = await Student.create({
          fullName: meta.fullName,
          email,
          passwordHash: meta.passwordHash,
          campus: meta.campus,
          branch: meta.branch,
          academicLevel: meta.academicLevel,
          currentYear: meta.currentYear,
          currentSemester: meta.currentSemester,
          studentId: normalizedSid,
          skills: meta.skills || [],
          interests: meta.interests || [],
          emailVerified: true,
          isActive: true,
        });
      } else {
        student.fullName = meta.fullName || student.fullName;
        student.passwordHash = meta.passwordHash;
        student.campus = meta.campus || student.campus;
        student.branch = meta.branch || student.branch;
        student.academicLevel = meta.academicLevel || student.academicLevel;
        student.currentYear = meta.currentYear || student.currentYear;
        student.currentSemester = meta.currentSemester || student.currentSemester;
        student.studentId = normalizedSid;
        student.skills = meta.skills || student.skills;
        student.interests = meta.interests || student.interests;
        student.emailVerified = true;
        student.isActive = true;
        await student.save();
      }
    } catch (dbErr: any) {
      if (dbErr?.code === 11000) {
        const isSidConflict = Boolean(dbErr?.keyPattern?.studentId || String(dbErr.message).includes('studentId'));
        res.status(409).json({
          success: false,
          message: isSidConflict
            ? 'This Student ID is already registered. Please log in using your registered account.'
            : 'An account with this email address is already registered. Please log in.',
        });
        return;
      }
      throw dbErr;
    }

    await AuditLog.create({
      adminId: student._id,
      adminEmail: student.email,
      action: 'STUDENT_REGISTERED',
      targetType: 'student',
      targetId: student._id.toString(),
      details: `Verified RGUKT registration for ${student.studentId} (${student.email})`,
    }).catch(() => {});

    const { token, studentProfile } = await issueStudentSession(student, req);

    res.status(200).json({
      success: true,
      message: 'Account registered and verified successfully! Welcome to RGUKT Career Connect.',
      token,
      student: studentProfile,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: formatAuthError(error) });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const { email, password } = loginSchema.parse(req.body);

    const student = await Student.findOne({ email, isActive: true });
    if (!student) {
      res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please verify your email and password.',
      });
      return;
    }

    // Check if email has been verified
    if (!student.emailVerified) {
      // Re-trigger verification OTP
      const { otpCode } = await createOTPChallenge(student.email, 'email_verification');
      const emailResult = await sendOTPEmail(student.email, otpCode, 'verification');

      if (!emailResult.success) {
        res.status(502).json({
          success: false,
          requiresEmailVerification: true,
          message: `Your email is not verified, and dispatching a fresh OTP failed: ${emailResult.error || 'SMTP delivery rejected'}.`,
          errorCode: emailResult.errorCode,
        });
        return;
      }

      const msg = emailResult.isSimulated
        ? 'Your email address has not been verified yet. (Development simulated mailer active: OTP logged to server session).'
        : 'Your email address has not been verified yet. A fresh verification OTP has been dispatched to your email.';

      res.status(403).json({
        success: false,
        requiresEmailVerification: true,
        message: msg,
        isSimulated: emailResult.isSimulated,
      });
      return;
    }

    const isMatch = await bcrypt.compare(password, student.passwordHash);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Incorrect password. Please try again.',
      });
      return;
    }

    // Two-factor authentication: Trigger single-use login OTP challenge
    const { otpCode } = await createOTPChallenge(student.email, 'login_otp', {
      studentId: student._id.toString(),
    });
    const emailResult = await sendOTPEmail(student.email, otpCode, 'login');

    if (!emailResult.success) {
      res.status(502).json({
        success: false,
        requiresLoginOTP: false,
        message: `Credentials verified, but failed to deliver security OTP to your email: ${emailResult.error || 'SMTP delivery rejected'}. Please try again later.`,
        errorCode: emailResult.errorCode,
      });
      return;
    }

    const msg = emailResult.isSimulated
      ? 'Credentials verified! (Development simulated mailer active: Security code logged to server session).'
      : 'Credentials verified! A single-use 6-digit security code has been sent to your email.';

    res.status(200).json({
      success: true,
      requiresLoginOTP: true,
      message: msg,
      email: student.email,
      isSimulated: emailResult.isSimulated,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: formatAuthError(error) });
  }
};

export const verifyLoginOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const { email, otp } = verifyLoginOTPSchema.parse(req.body);

    const verification = await verifyOTPChallenge(email, 'login_otp', otp);
    if (!verification.verified) {
      res.status(400).json({ success: false, message: verification.message });
      return;
    }

    const student = await Student.findOne({ email, isActive: true });
    if (!student) {
      res.status(404).json({ success: false, message: 'Student account not found.' });
      return;
    }

    const { token, studentProfile } = await issueStudentSession(student, req);

    res.status(200).json({
      success: true,
      message: `Welcome back, ${student.fullName}!`,
      token,
      student: studentProfile,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: formatAuthError(error) });
  }
};

/**
 * Passwordless OTP-only login request for existing registered students.
 * Never creates a new account and never reveals whether an email is registered.
 */
export const requestOtpOnly = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const { email } = emailOnlySchema.parse(req.body);

    const safeMessage =
      'If an account is registered with this email, a 6-digit login OTP has been sent.';

    const student = await Student.findOne({ email, isActive: true, emailVerified: true });
    if (!student) {
      console.warn(`[Auth] OTP-only login skipped for ${maskEmail(email)}: no active verified student found.`);
      res.status(200).json({
        success: true,
        message: safeMessage,
        cooldownSeconds: 60,
      });
      return;
    }

    const { otpCode, cooldownRemainingSeconds } = await createOTPChallenge(
      student.email,
      'otp_only_login',
      { studentId: student._id.toString() }
    );
    const emailResult = await sendOTPEmail(student.email, otpCode, 'otp_only');

    if (!emailResult.success) {
      res.status(502).json({
        success: false,
        message: `Failed to deliver login OTP: ${emailResult.error || 'SMTP delivery rejected'}.`,
        errorCode: emailResult.errorCode,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: safeMessage,
      cooldownSeconds: cooldownRemainingSeconds,
      isSimulated: emailResult.isSimulated,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: formatAuthError(error) });
  }
};

/**
 * Verifies OTP-only login challenge and issues an authenticated session.
 */
export const verifyOtpOnly = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const { email, otp } = verifyLoginOTPSchema.parse(req.body);

    const verification = await verifyOTPChallenge(email, 'otp_only_login', otp);
    if (!verification.verified) {
      res.status(400).json({ success: false, message: verification.message });
      return;
    }

    const student = await Student.findOne({ email, isActive: true, emailVerified: true });
    if (!student) {
      res.status(404).json({ success: false, message: 'Student account not found.' });
      return;
    }

    const { token, studentProfile } = await issueStudentSession(student, req);

    res.status(200).json({
      success: true,
      message: `Welcome back, ${student.fullName}!`,
      token,
      student: studentProfile,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: formatAuthError(error) });
  }
};

/**
 * Initiates Forgot Password flow via email OTP without revealing account existence.
 */
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const { email } = emailOnlySchema.parse(req.body);

    const safeMessage =
      'If an account is registered with this email, a password reset OTP has been sent.';

    const student = await Student.findOne({ email, isActive: true });
    if (!student) {
      res.status(200).json({
        success: true,
        message: safeMessage,
        cooldownSeconds: 60,
      });
      return;
    }

    const { otpCode, cooldownRemainingSeconds } = await createOTPChallenge(
      student.email,
      'password_reset',
      { studentId: student._id.toString() }
    );
    const emailResult = await sendOTPEmail(student.email, otpCode, 'reset');

    if (!emailResult.success) {
      res.status(502).json({
        success: false,
        message: `Failed to deliver password reset OTP: ${emailResult.error || 'SMTP delivery rejected'}.`,
        errorCode: emailResult.errorCode,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: safeMessage,
      cooldownSeconds: cooldownRemainingSeconds,
      isSimulated: emailResult.isSimulated,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: formatAuthError(error) });
  }
};

/**
 * Verifies password reset OTP, updates password hash on existing student record,
 * and invalidates active sessions and remaining reset OTPs.
 */
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const { email, otp, newPassword } = resetPasswordSchema.parse(req.body);

    const verification = await verifyOTPChallenge(email, 'password_reset', otp);
    if (!verification.verified) {
      res.status(400).json({ success: false, message: verification.message });
      return;
    }

    const student = await Student.findOne({ email, isActive: true });
    if (!student) {
      res.status(404).json({ success: false, message: 'Student account not found.' });
      return;
    }

    const salt = await bcrypt.genSalt(12);
    student.passwordHash = await bcrypt.hash(newPassword, salt);
    await student.save();

    // Invalidate all active sessions and any remaining reset OTPs
    await Promise.all([
      Session.updateMany({ studentId: student._id }, { isValid: false }),
      OTPChallenge.updateMany(
        { email: student.email, type: 'password_reset', consumed: false },
        { $set: { consumed: true } }
      ),
    ]);

    res.status(200).json({
      success: true,
      message: 'Your password has been updated successfully. Please log in with your new password.',
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      res.status(400).json({
        success: false,
        message: error.issues[0]?.message || 'Validation error',
      });
      return;
    }
    res.status(400).json({ success: false, message: formatAuthError(error) });
  }
};

export const resendOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!checkDatabaseReady(res)) return;
    const { email, type } = resendOTPSchema.parse(req.body);

    if (type === 'otp_only_login' || type === 'password_reset') {
      const student = await Student.findOne({ email, isActive: true });
      if (!student || (type === 'otp_only_login' && !student.emailVerified)) {
        res.status(200).json({
          success: true,
          message: 'If an account is registered with this email, a fresh OTP has been sent.',
          cooldownSeconds: 60,
        });
        return;
      }
    }

    const { otpCode, cooldownRemainingSeconds } = await createOTPChallenge(email, type);
    const purpose =
      type === 'login_otp'
        ? 'login'
        : type === 'otp_only_login'
        ? 'otp_only'
        : type === 'email_verification'
        ? 'verification'
        : 'reset';
    const emailResult = await sendOTPEmail(email, otpCode, purpose);

    if (!emailResult.success) {
      res.status(502).json({
        success: false,
        message: `Failed to dispatch OTP: ${emailResult.error || 'SMTP delivery rejected'}.`,
        errorCode: emailResult.errorCode,
        cooldownSeconds: cooldownRemainingSeconds,
      });
      return;
    }

    const msg = emailResult.isSimulated
      ? 'A fresh OTP code was generated (Development mode: logged to server session).'
      : 'A fresh OTP code has been dispatched to your email.';

    res.status(200).json({
      success: true,
      message: msg,
      cooldownSeconds: cooldownRemainingSeconds,
      isSimulated: emailResult.isSimulated,
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: formatAuthError(error) });
  }
};

export const logout = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (req.sessionId) {
      await Session.findByIdAndUpdate(req.sessionId, { isValid: false });
    }
    res.status(200).json({
      success: true,
      message: 'You have been successfully signed out. Session invalidated.',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error during logout' });
  }
};

export const formatStudentProfile = (student: any) => ({
  _id: student._id,
  fullName: student.fullName,
  email: student.email,
  role: student.role || 'student',
  profilePhoto: student.profilePhoto,
  gender: student.gender,
  dateOfBirth: student.dateOfBirth,
  state: student.state,
  district: student.district,
  permanentAddress: student.permanentAddress,
  collegeName: student.collegeName,
  university: student.university,
  course: student.course,
  campus: student.campus,
  branch: student.branch,
  academicLevel: student.academicLevel,
  currentYear: student.currentYear,
  currentSemester: student.currentSemester,
  admissionYear: student.admissionYear,
  backlogs: student.backlogs ?? 0,
  academicAchievements: student.academicAchievements || [],
  category: student.category,
  subcategory: student.subcategory,
  annualFamilyIncome: student.annualFamilyIncome,
  disabilityStatus: student.disabilityStatus,
  domicileState: student.domicileState,
  studentId: student.studentId,
  skills: student.skills || [],
  interests: student.interests || [],
  careerGoal: student.careerGoal,
  cgpa: student.cgpa,
  phone: student.phone,
  linkedinUrl: student.linkedinUrl,
  githubUrl: student.githubUrl,
  portfolioUrl: student.portfolioUrl,
  emailVerified: student.emailVerified,
  createdAt: student.createdAt,
});

export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    res.status(200).json({
      success: true,
      student: formatStudentProfile(student),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve profile' });
  }
};

export const updateMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const validatedData = updateProfileSchema.parse(req.body);
    // Security: Student ID, email, and role cannot be modified directly from student profile settings
    delete (validatedData as any).studentId;
    delete (validatedData as any).email;
    delete (validatedData as any).role;

    const student = req.student!;
    Object.assign(student, validatedData);
    await student.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      student: formatStudentProfile(student),
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || 'Profile update failed' });
  }
};

export const deleteAccount = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { confirmationText, password } = req.body;
    if (confirmationText !== 'DELETE MY RGUKT ACCOUNT') {
      res.status(400).json({
        success: false,
        message: 'Please type "DELETE MY RGUKT ACCOUNT" exactly to confirm account deletion.',
      });
      return;
    }

    const student = req.student!;
    const isMatch = await bcrypt.compare(password, student.passwordHash);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Invalid password. Account deletion aborted.',
      });
      return;
    }

    // Invalidate all active sessions
    await Session.updateMany({ studentId: student._id }, { isValid: false });

    // Soft delete or anonymize
    student.isActive = false;
    student.deletedAt = new Date();
    await student.save();

    res.status(200).json({
      success: true,
      message: 'Your RGUKT Career Connect account and data have been safely deactivated and scheduled for permanent deletion.',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Account deletion failed' });
  }
};

