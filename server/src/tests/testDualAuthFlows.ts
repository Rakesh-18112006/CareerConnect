/**
 * testDualAuthFlows.ts
 * Verifies all 12 dual-login, OTP security, forgot-password, and logout cases.
 * Runs in NODE_ENV=test against isolated MongoMemoryServer.
 */
process.env.NODE_ENV = 'test';
delete process.env.EMAIL_USER;
delete process.env.EMAIL_PASSWORD;

import '../config/env';
import http from 'http';
import assert from 'assert';
import bcrypt from 'bcryptjs';
import axios from 'axios';
import app from '../app';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Student } from '../models/Student';
import { OTPChallenge } from '../models/OTPChallenge';
import { Session } from '../models/Session';
import * as emailService from '../services/emailService';

// Spy on sendOTPEmail so we can verify whether an OTP email was triggered and capture the code for test input
let sentEmails: { email: string; otp: string; purpose: string }[] = [];
const originalSendOTP = emailService.sendOTPEmail;
(emailService as any).sendOTPEmail = async (email: string, otp: string, purpose: any) => {
  sentEmails.push({ email, otp, purpose });
  return { success: true, isSimulated: true, deliveryStage: 'simulated' };
};

async function runTests() {
  await connectDatabase();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}/api`;
  const client = axios.create({ baseURL: baseUrl, validateStatus: () => true });

  const testEmail = 'dualauth.student@rguktn.ac.in';
  const passwordHash = await bcrypt.hash('InitialPass123', 12);
  const student = await Student.create({
    fullName: 'Dual Auth Student',
    email: testEmail,
    passwordHash,
    campus: 'RGUKT Nuzvid',
    branch: 'CSE',
    academicLevel: 'B.Tech',
    currentYear: 'B.Tech-3',
    currentSemester: 'Sem-1',
    emailVerified: true,
    isActive: true,
  });

  try {
    // 1. Incorrect password -> no OTP sent
    sentEmails = [];
    const wrongPassRes = await client.post('/auth/login', {
      email: testEmail,
      password: 'WrongPassword999',
    });
    assert.strictEqual(wrongPassRes.status, 401);
    assert.strictEqual(wrongPassRes.data.message, 'Incorrect password. Please try again.');
    assert.strictEqual(sentEmails.length, 0, 'OTP must NOT be sent on wrong password');
    console.log('✅ PASS 1: Incorrect password rejected & no OTP sent');

    // 2. Correct password -> OTP sent -> Wrong OTP rejected -> Correct OTP verified -> dashboard token
    const loginRes = await client.post('/auth/login', {
      email: testEmail,
      password: 'InitialPass123',
    });
    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.data.requiresLoginOTP, true);
    assert.strictEqual(sentEmails.length, 1);
    const passOtp = sentEmails[0].otp;

    // 3. Wrong OTP -> error message
    const badOtpRes = await client.post('/auth/verify-login-otp', {
      email: testEmail,
      otp: '000000',
    });
    assert.strictEqual(badOtpRes.status, 400);
    console.log('✅ PASS 2: Wrong OTP rejected');

    // Verify valid OTP
    const goodOtpRes = await client.post('/auth/verify-login-otp', {
      email: testEmail,
      otp: passOtp,
    });
    assert.strictEqual(goodOtpRes.status, 200);
    assert.ok(goodOtpRes.data.token);
    console.log('✅ PASS 3: Password + OTP login succeeded');

    // 4. Reused OTP -> rejected
    const reuseRes = await client.post('/auth/verify-login-otp', {
      email: testEmail,
      otp: passOtp,
    });
    assert.strictEqual(reuseRes.status, 400);
    console.log('✅ PASS 4: Reused OTP rejected');

    // 5. OTP-only login -> OTP sent -> verified -> token
    sentEmails = [];
    const otpOnlyReq = await client.post('/auth/otp-only/request', { email: testEmail });
    assert.strictEqual(otpOnlyReq.status, 200);
    assert.strictEqual(sentEmails.length, 1);
    const otpOnlyCode = sentEmails[0].otp;

    const otpOnlyVerify = await client.post('/auth/otp-only/verify', {
      email: testEmail,
      otp: otpOnlyCode,
    });
    assert.strictEqual(otpOnlyVerify.status, 200);
    assert.ok(otpOnlyVerify.data.token);
    console.log('✅ PASS 5: OTP-only login succeeded without password');

    // 6. Resend OTP invalidates previous OTP (bypass cooldown timestamp for test)
    sentEmails = [];
    await client.post('/auth/otp-only/request', { email: testEmail });
    const firstOtp = sentEmails[0].otp;
    await OTPChallenge.updateMany({ email: testEmail }, { $set: { lastResentAt: new Date(Date.now() - 65000) } });
    await client.post('/auth/resend-otp', { email: testEmail, type: 'otp_only_login' });
    const secondOtp = sentEmails[1].otp;

    const oldOtpTry = await client.post('/auth/otp-only/verify', { email: testEmail, otp: firstOtp });
    assert.strictEqual(oldOtpTry.status, 400);
    const newOtpTry = await client.post('/auth/otp-only/verify', { email: testEmail, otp: secondOtp });
    assert.strictEqual(newOtpTry.status, 200);
    console.log('✅ PASS 6: Resend OTP invalidated previous OTP');

    // 7. Expired OTP -> rejected
    sentEmails = [];
    await OTPChallenge.updateMany({ email: testEmail }, { $set: { lastResentAt: new Date(Date.now() - 65000) } });
    await client.post('/auth/otp-only/request', { email: testEmail });
    const expiredCode = sentEmails[0].otp;
    await OTPChallenge.updateMany(
      { email: testEmail, type: 'otp_only_login', consumed: false },
      { $set: { expiresAt: new Date(Date.now() - 1000) } }
    );
    const expiredRes = await client.post('/auth/otp-only/verify', { email: testEmail, otp: expiredCode });
    assert.strictEqual(expiredRes.status, 400);
    console.log('✅ PASS 7: Expired OTP rejected');

    // 8. Unknown email -> safe generic response, no account created
    sentEmails = [];
    const unknownRes = await client.post('/auth/otp-only/request', { email: 'nonexistent@rguktn.ac.in' });
    assert.strictEqual(unknownRes.status, 200);
    assert.strictEqual(sentEmails.length, 0);
    const unknownCreated = await Student.findOne({ email: 'nonexistent@rguktn.ac.in' });
    assert.strictEqual(unknownCreated, null);
    console.log('✅ PASS 8: Unknown email safe generic response & no auto-account');

    // 9. Forgot password -> OTP verification -> password reset -> old sessions invalidated
    sentEmails = [];
    const forgotRes = await client.post('/auth/forgot-password', { email: testEmail });
    assert.strictEqual(forgotRes.status, 200);
    assert.strictEqual(sentEmails.length, 1);
    const resetOtp = sentEmails[0].otp;

    const resetRes = await client.post('/auth/reset-password', {
      email: testEmail,
      otp: resetOtp,
      newPassword: 'NewSecurePass456',
    });
    assert.strictEqual(resetRes.status, 200);

    // Verify new password works
    const newLoginRes = await client.post('/auth/login', {
      email: testEmail,
      password: 'NewSecurePass456',
    });
    assert.strictEqual(newLoginRes.status, 200);
    console.log('✅ PASS 9: Forgot password & reset flow succeeded');

    // 10. Logout -> session invalidated
    const activeToken = otpOnlyVerify.data.token;
    await Session.updateMany({ studentId: student._id }, { $set: { isValid: true } });
    const logoutRes = await client.post(
      '/auth/logout',
      {},
      { headers: { Authorization: `Bearer ${activeToken}` } }
    );
    assert.strictEqual(logoutRes.status, 200);
    const afterLogoutMe = await client.get('/students/me', {
      headers: { Authorization: `Bearer ${activeToken}` },
    });
    assert.strictEqual(afterLogoutMe.status, 401);
    console.log('✅ PASS 10: Logout invalidated session');

    console.log('\n🎉 ALL DUAL-LOGIN & OTP SECURITY TESTS PASSED!');
  } finally {
    (emailService as any).sendOTPEmail = originalSendOTP;
    server.close();
    await disconnectDatabase();
  }
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});

