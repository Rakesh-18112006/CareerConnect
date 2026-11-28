/**
 * testRguktIdentityVerification.ts
 * Tests strict RGUKT email-only registration, Student ID <-> Email first-5-digit matching,
 * one-Student-ID-one-account uniqueness, concurrent registration safety, Student ID immutability,
 * and dual login preservation.
 */
process.env.NODE_ENV = 'test';
delete process.env.EMAIL_USER;
delete process.env.EMAIL_PASSWORD;

import '../config/env';
import http from 'http';
import assert from 'assert';
import axios from 'axios';
import app from '../app';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Student } from '../models/Student';
import { OTPChallenge } from '../models/OTPChallenge';
import * as emailService from '../services/emailService';

let sentOtps: { email: string; otp: string; purpose: string }[] = [];
(emailService as any).sendOTPEmail = async (email: string, otp: string, purpose: string) => {
  sentOtps.push({ email, otp, purpose });
  return { success: true, isSimulated: true, deliveryStage: 'simulated' };
};

async function runTests() {
  await connectDatabase();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const client = axios.create({ baseURL: `http://127.0.0.1:${port}/api`, validateStatus: () => true });

  const basePayload = {
    fullName: 'Ananya Reddy',
    password: 'Password123',
    campus: 'RGUKT Nuzvid',
    branch: 'ECE',
    academicLevel: 'B.Tech',
    currentYear: 'B.Tech-3',
    currentSemester: 'Sem-1',
  };

  try {
    // 1. Personal Gmail rejected
    const gmailRes = await client.post('/auth/register', {
      ...basePayload,
      studentId: 'N2010012345',
      email: '2010012345@gmail.com',
    });
    assert.strictEqual(gmailRes.status, 400);
    assert.strictEqual(gmailRes.data.message, 'Please register using your official RGUKT student email address.');
    console.log('✅ PASS 1: Personal Gmail rejected');

    // 2. Non-RGUKT domain rejected
    const yahooRes = await client.post('/auth/register', {
      ...basePayload,
      studentId: 'N2010012345',
      email: '2010012345@yahoo.com',
    });
    assert.strictEqual(yahooRes.status, 400);
    assert.strictEqual(yahooRes.data.message, 'Please register using your official RGUKT student email address.');
    console.log('✅ PASS 2: Non-RGUKT email domain rejected');

    // 3. Mismatched first 5 digits rejected
    const mismatchRes = await client.post('/auth/register', {
      ...basePayload,
      studentId: 'N2010012345',
      email: '2099912345@rguktn.ac.in',
    });
    assert.strictEqual(mismatchRes.status, 400);
    assert.strictEqual(mismatchRes.data.message, 'Your Student ID does not match your RGUKT email address. Please check both details.');
    console.log('✅ PASS 3: Mismatched first-5-digit Student ID & email rejected');

    // 4. Matching first 5 digits accepted for OTP -> Wrong OTP rejected -> Correct OTP creates account
    sentOtps = [];
    const validReg = await client.post('/auth/register', {
      ...basePayload,
      studentId: 'N2010012345',
      email: '2010099999@rguktn.ac.in',
    });
    assert.strictEqual(validReg.status, 200);
    assert.strictEqual(sentOtps.length, 1);
    const regOtp = sentOtps[0].otp;

    const badOtp = await client.post('/auth/verify-email', { email: '2010099999@rguktn.ac.in', otp: '000000' });
    assert.strictEqual(badOtp.status, 400);

    const goodOtp = await client.post('/auth/verify-email', { email: '2010099999@rguktn.ac.in', otp: regOtp });
    assert.strictEqual(goodOtp.status, 200);
    assert.ok(goodOtp.data.token);
    assert.strictEqual(goodOtp.data.student.studentId, 'N2010012345');
    console.log('✅ PASS 4: Matching 5-digit RGUKT registration + OTP verification succeeded');

    // 5. Existing Student ID with another matching email -> rejected
    const dupSidRes = await client.post('/auth/register', {
      ...basePayload,
      studentId: 'N2010012345',
      email: '2010088888@rguktn.ac.in',
    });
    assert.strictEqual(dupSidRes.status, 409);
    assert.strictEqual(dupSidRes.data.message, 'This Student ID is already registered. Please log in using your registered account.');
    console.log('✅ PASS 5: Duplicate Student ID with different email rejected');

    // 6. Existing email with another Student ID -> rejected
    const dupEmailRes = await client.post('/auth/register', {
      ...basePayload,
      studentId: 'N2010077777',
      email: '2010099999@rguktn.ac.in',
    });
    assert.strictEqual(dupEmailRes.status, 409);
    console.log('✅ PASS 6: Existing email with different Student ID rejected');

    // 7. Concurrent duplicate verifyEmail -> only 1 account created
    sentOtps = [];
    await client.post('/auth/register', {
      ...basePayload,
      campus: 'RGUKT RK Valley',
      studentId: 'R210551234',
      email: 'r210551234@rguktrkv.ac.in',
    });
    const rkvOtp = sentOtps[0].otp;
    const [c1, c2] = await Promise.all([
      client.post('/auth/verify-email', { email: 'r210551234@rguktrkv.ac.in', otp: rkvOtp }),
      client.post('/auth/verify-email', { email: 'r210551234@rguktrkv.ac.in', otp: rkvOtp }),
    ]);
    const successCount = [c1, c2].filter((r) => r.status === 200).length;
    assert.strictEqual(successCount, 1);
    assert.strictEqual(await Student.countDocuments({ studentId: 'R210551234' }), 1);
    console.log('✅ PASS 7: Concurrent duplicate verification created only 1 account');

    // 8. Expired OTP rejected
    sentOtps = [];
    await client.post('/auth/register', {
      ...basePayload,
      campus: 'RGUKT Srikakulam',
      studentId: 'S220111234',
      email: 's220111234@rguktsklm.ac.in',
    });
    const sklmOtp = sentOtps[0].otp;
    await OTPChallenge.updateMany({ email: 's220111234@rguktsklm.ac.in' }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const expRes = await client.post('/auth/verify-email', { email: 's220111234@rguktsklm.ac.in', otp: sklmOtp });
    assert.strictEqual(expRes.status, 400);
    console.log('✅ PASS 8: Expired OTP rejected');

    // 9. Student ID cannot be modified from Profile update
    const token = goodOtp.data.token;
    await client.put('/students/me', { fullName: 'Ananya R', studentId: 'N999999999' }, { headers: { Authorization: `Bearer ${token}` } });
    const meRes = await client.get('/students/me', { headers: { Authorization: `Bearer ${token}` } });
    assert.strictEqual(meRes.data.student.studentId, 'N2010012345');
    console.log('✅ PASS 9: Student ID immutable from profile settings');

    // 10. Dual Login (Password + OTP AND OTP-Only) still works for registered student
    sentOtps = [];
    const pwLogin = await client.post('/auth/login', { email: '2010099999@rguktn.ac.in', password: 'Password123' });
    assert.strictEqual(pwLogin.status, 200);
    const pwOtpRes = await client.post('/auth/verify-login-otp', { email: '2010099999@rguktn.ac.in', otp: sentOtps[0].otp });
    assert.strictEqual(pwOtpRes.status, 200);

    sentOtps = [];
    const otpOnlyReq = await client.post('/auth/otp-only/request', { email: '2010099999@rguktn.ac.in' });
    assert.strictEqual(otpOnlyReq.status, 200);
    const otpOnlyVerify = await client.post('/auth/otp-only/verify', { email: '2010099999@rguktn.ac.in', otp: sentOtps[0].otp });
    assert.strictEqual(otpOnlyVerify.status, 200);
    console.log('✅ PASS 10: Dual login (Password+OTP & OTP-only) verified');

    console.log('\n🎉 ALL STRICT RGUKT IDENTITY & REGISTRATION TESTS PASSED!');
  } finally {
    server.close();
    await disconnectDatabase();
  }
}

runTests().catch((err) => {
  console.error('❌ Identity verification test failed:', err);
  process.exit(1);
});

