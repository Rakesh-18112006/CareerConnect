import crypto from 'crypto';
import { OTPChallenge, OTPType } from '../models/OTPChallenge';
import { getJwtSecret } from '../config/env';

const OTP_EXPIRY_MINUTES = 5;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_ATTEMPTS = 5;

// Hash OTP using SHA-256 with secret salt
const hashOTP = (otp: string, email: string): string => {
  const secret = getJwtSecret();
  return crypto
    .createHmac('sha256', secret)
    .update(`${email}:${otp}`)
    .digest('hex');
};

// Generate cryptographically secure 6-digit numerical code
export const generateNumericOTP = (): string => {
  const buffer = crypto.randomBytes(4);
  const num = buffer.readUInt32BE(0) % 900000 + 100000;
  return num.toString();
};

export const createOTPChallenge = async (
  email: string,
  type: OTPType,
  metadata?: Record<string, any>
): Promise<{ otpCode: string; cooldownRemainingSeconds: number }> => {
  const normalizedEmail = email.toLowerCase().trim();

  // Check for recent challenge to enforce cooldown
  const existingChallenge = await OTPChallenge.findOne({
    email: normalizedEmail,
    type,
    consumed: false,
  }).sort({ createdAt: -1 });

  if (existingChallenge) {
    const timeSinceLastResend = (Date.now() - existingChallenge.lastResentAt.getTime()) / 1000;
    if (timeSinceLastResend < RESEND_COOLDOWN_SECONDS) {
      const remaining = Math.ceil(RESEND_COOLDOWN_SECONDS - timeSinceLastResend);
      throw new Error(`Please wait ${remaining} seconds before requesting a new OTP.`);
    }
  }

  // Generate new OTP
  const otpCode = generateNumericOTP();
  const otpHash = hashOTP(otpCode, normalizedEmail);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  // Preserve metadata if resending
  const finalMetadata = metadata !== undefined ? metadata : existingChallenge?.metadata;

  // Invalidate any previously unconsumed challenges of this type for this email
  await OTPChallenge.updateMany(
    { email: normalizedEmail, type, consumed: false },
    { $set: { consumed: true } }
  );

  // Create active challenge
  await OTPChallenge.create({
    email: normalizedEmail,
    type,
    otpHash,
    attempts: 0,
    maxAttempts: MAX_ATTEMPTS,
    expiresAt,
    consumed: false,
    lastResentAt: new Date(),
    metadata: finalMetadata,
  });

  return { otpCode, cooldownRemainingSeconds: RESEND_COOLDOWN_SECONDS };
};

export const verifyOTPChallenge = async (
  email: string,
  type: OTPType,
  candidateOTP: string
): Promise<{ verified: boolean; message?: string; metadata?: any }> => {
  const normalizedEmail = email.toLowerCase().trim();

  const challenge = await OTPChallenge.findOne({
    email: normalizedEmail,
    type,
    consumed: false,
  }).sort({ createdAt: -1 });

  if (!challenge) {
    return { verified: false, message: 'No active OTP challenge found or OTP has expired.' };
  }

  // Check expiration
  if (new Date() > challenge.expiresAt) {
    challenge.consumed = true;
    await challenge.save();
    return { verified: false, message: 'OTP has expired. Please request a new one.' };
  }

  // Check attempt limit
  if (challenge.attempts >= challenge.maxAttempts) {
    challenge.consumed = true;
    await challenge.save();
    return {
      verified: false,
      message: 'Maximum verification attempts exceeded. Please request a fresh OTP.',
    };
  }

  // Increment attempts
  challenge.attempts += 1;

  const candidateHash = hashOTP(candidateOTP, normalizedEmail);

  if (candidateHash !== challenge.otpHash) {
    await challenge.save();
    const remaining = challenge.maxAttempts - challenge.attempts;
    return {
      verified: false,
      message: `Invalid OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    };
  }

  // Mark as consumed immediately (single-use guarantee)
  challenge.consumed = true;
  await challenge.save();

  return { verified: true, metadata: challenge.metadata };
};

