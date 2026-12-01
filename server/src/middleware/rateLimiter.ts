import rateLimit from 'express-rate-limit';
import { Request } from 'express';

const safeKeyGenerator = (req: Request): string => {
  const forwarded = req.headers['x-forwarded-for'];
  const forwardedIp = Array.isArray(forwarded)
    ? forwarded[0]
    : forwarded?.split(',')[0]?.trim();
  return req.ip || forwardedIp || req.socket?.remoteAddress || 'unknown';
};

const commonOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: safeKeyGenerator,
  validate: { xForwardedForHeader: false, trustProxy: false },
};

// General API rate limiter
export const apiLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this client. Please slow down and try again later.',
  },
});

// Strict authentication rate limiter (prevent brute force on login / OTP / register)
export const authLimiter = rateLimit({
  ...commonOptions,
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20, // Max 20 attempts per 10 mins
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 10 minutes before trying again.',
  },
});

// AI Chat rate limiter
export const aiChatLimiter = rateLimit({
  ...commonOptions,
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // 20 chat queries per minute
  message: {
    success: false,
    message: 'AI Assistant rate limit reached. Please wait a moment before sending another message.',
  },
});

