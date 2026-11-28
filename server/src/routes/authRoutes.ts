import { Router } from 'express';
import {
  register,
  verifyEmail,
  login,
  verifyLoginOTP,
  requestOtpOnly,
  verifyOtpOnly,
  forgotPassword,
  resetPassword,
  resendOTP,
  logout,
} from '../controllers/authController';
import { authLimiter } from '../middleware/rateLimiter';
import { authenticateStudent } from '../middleware/authMiddleware';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/verify-email', authLimiter, verifyEmail);
router.post('/login', authLimiter, login);
router.post('/send-login-otp', authLimiter, login);
router.post('/verify-login-otp', authLimiter, verifyLoginOTP);
router.post('/otp-only/request', authLimiter, requestOtpOnly);
router.post('/otp-only/verify', authLimiter, verifyOtpOnly);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);
router.post('/resend-otp', authLimiter, resendOTP);
router.post('/logout', authenticateStudent, logout);

export default router;

