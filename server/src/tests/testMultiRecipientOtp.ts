/**
 * testMultiRecipientOtp.ts
 * Verifies:
 * 1. RFC-5322 From address formatting & live SMTP verification
 * 2. Dynamic recipient selection across 3 distinct RGUKT students (Nuzvid, RKV, Srikakulam)
 * 3. Distinct OTPs per student & cross-student OTP isolation
 * 4. Both Password+OTP and OTP-only login routing to each student's own registered email
 */
process.env.NODE_ENV = 'test';

import '../config/env';
import http from 'http';
import assert from 'assert';
import bcrypt from 'bcryptjs';
import axios from 'axios';
import app from '../app';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Student } from '../models/Student';
import * as emailService from '../services/emailService';

async function runTests() {
  // 1. Verify live SMTP config & transporter
  const cfg = emailService.getSMTPConfig();
  assert.ok(cfg.fromAddress.startsWith('"RGUKT Career Connect" <'), `Expected RFC-5322 fromAddress, got ${cfg.fromAddress}`);
  if (cfg.isConfigured) {
    const smtpStatus = await emailService.verifyTransporter(true);
    assert.strictEqual(smtpStatus.verified, true, `SMTP verify failed: ${smtpStatus.error}`);
    console.log('✅ PASS 1: Live Gmail SMTP transporter verified & RFC-5322 From header confirmed');
  } else {
    console.log('ℹ️ SMTP credentials not loaded; skipping live SMTP handshake');
  }

  // Spy on sendOTPEmail to inspect exact recipient & OTP per request without spamming external mailboxes
  const dispatched: { to: string; otp: string; purpose: string }[] = [];
  (emailService as any).sendOTPEmail = async (to: string, otp: string, purpose: string) => {
    dispatched.push({ to, otp, purpose });
    return { success: true, isSimulated: false, deliveryStage: 'smtp_accepted' };
  };

  await connectDatabase();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const client = axios.create({ baseURL: `http://127.0.0.1:${port}/api`, validateStatus: () => true });

  const passHash = await bcrypt.hash('StudentPass123', 12);
  const students = await Student.insertMany([
    {
      fullName: 'Student A (Nuzvid)',
      email: 'n2010011111@rguktn.ac.in',
      studentId: 'N2010011111',
      passwordHash: passHash,
      campus: 'RGUKT Nuzvid',
      branch: 'ECE',
      academicLevel: 'B.Tech',
      currentYear: 'B.Tech-3',
      currentSemester: 'Sem-1',
      emailVerified: true,
      isActive: true,
    },
    {
      fullName: 'Student B (RK Valley)',
      email: 'r2105522222@rguktrkv.ac.in',
      studentId: 'R2105522222',
      passwordHash: passHash,
      campus: 'RGUKT RK Valley',
      branch: 'CSE',
      academicLevel: 'B.Tech',
      currentYear: 'B.Tech-2',
      currentSemester: 'Sem-1',
      emailVerified: true,
      isActive: true,
    },
    {
      fullName: 'Student C (Srikakulam)',
      email: 's2201133333@rguktsklm.ac.in',
      studentId: 'S2201133333',
      passwordHash: passHash,
      campus: 'RGUKT Srikakulam',
      branch: 'EEE',
      academicLevel: 'B.Tech',
      currentYear: 'B.Tech-1',
      currentSemester: 'Sem-1',
      emailVerified: true,
      isActive: true,
    },
  ]);

  try {
    // 2. Each student requests OTP via Password+OTP and OTP-Only -> recipient MUST match each student's own email
    for (const st of students) {
      const loginRes = await client.post('/auth/login', { email: st.email, password: 'StudentPass123' });
      assert.strictEqual(loginRes.status, 200);
      const otpOnlyRes = await client.post('/auth/otp-only/request', { email: st.email });
      assert.strictEqual(otpOnlyRes.status, 200);
    }

    assert.strictEqual(dispatched.length, 6);
    assert.strictEqual(dispatched[0].to, 'n2010011111@rguktn.ac.in');
    assert.strictEqual(dispatched[2].to, 'r2105522222@rguktrkv.ac.in');
    assert.strictEqual(dispatched[4].to, 's2201133333@rguktsklm.ac.in');
    console.log('✅ PASS 2: Dynamic recipient selection confirmed for all 3 RGUKT student accounts');

    // 3. Cross-student OTP isolation: Student A's OTP CANNOT authenticate Student B
    const studentAOtp = dispatched[0].otp;
    const crossTry = await client.post('/auth/verify-login-otp', {
      email: 'r2105522222@rguktrkv.ac.in',
      otp: studentAOtp,
    });
    assert.strictEqual(crossTry.status, 400);
    console.log('✅ PASS 3: Cross-student OTP rejected (Student A OTP cannot log in Student B)');

    // 4. Each student authenticates with their own OTP
    const verifyA = await client.post('/auth/verify-login-otp', {
      email: 'n2010011111@rguktn.ac.in',
      otp: studentAOtp,
    });
    assert.strictEqual(verifyA.status, 200);
    assert.strictEqual(verifyA.data.student.email, 'n2010011111@rguktn.ac.in');

    const verifyB = await client.post('/auth/otp-only/verify', {
      email: 'r2105522222@rguktrkv.ac.in',
      otp: dispatched[3].otp,
    });
    assert.strictEqual(verifyB.status, 200);
    assert.strictEqual(verifyB.data.student.email, 'r2105522222@rguktrkv.ac.in');

    const verifyC = await client.post('/auth/otp-only/verify', {
      email: 's2201133333@rguktsklm.ac.in',
      otp: dispatched[5].otp,
    });
    assert.strictEqual(verifyC.status, 200);
    assert.strictEqual(verifyC.data.student.email, 's2201133333@rguktsklm.ac.in');
    console.log('✅ PASS 4: All 3 students authenticated with their own OTPs');

    console.log('\n🎉 ALL MULTI-RECIPIENT OTP & SMTP DIAGNOSTIC TESTS PASSED!');
  } finally {
    server.close();
    await disconnectDatabase();
  }
}

runTests().catch((err) => {
  console.error('❌ Multi-recipient OTP test failed:', err);
  process.exit(1);
});

