process.env.NODE_ENV = 'test';
import '../config/env';
import { getSMTPConfig, maskEmail, sendOTPEmail, verifyTransporter } from '../services/emailService';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Student } from '../models/Student';
import { OTPChallenge } from '../models/OTPChallenge';
import { createOTPChallenge, verifyOTPChallenge } from '../services/otpService';
import bcrypt from 'bcryptjs';

const runEmailTestSuite = async () => {
  console.log('\n================================================================');
  console.log('   🧪 RGUKT CAREER CONNECT - NODEMAILER & OTP FLOW TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, testName: string, detail?: string) => {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  };

  try {
    // ---------------------------------------------------------
    // Suite 1: Environment Variables & SMTP Config Resolution
    // ---------------------------------------------------------
    console.log('[Suite 1] SMTP Configuration & Credential Mapping');

    const config = getSMTPConfig();
    assert(typeof config.host === 'string' && config.host.length > 0, 'SMTP host is resolved (default or env)');
    assert(typeof config.port === 'number' && config.port > 0, `SMTP port is numeric (${config.port})`);
    assert(typeof config.secure === 'boolean', `SMTP secure flag is boolean (${config.secure})`);

    // Verify fallback from EMAIL_PASSWORD if set
    process.env.EMAIL_PASSWORD = 'test_app_password_123';
    delete process.env.EMAIL_PASS;
    const resolvedWithPassword = getSMTPConfig();
    assert(
      resolvedWithPassword.pass === 'test_app_password_123',
      'getSMTPConfig seamlessly resolves EMAIL_PASSWORD as fallback for EMAIL_PASS'
    );
    delete process.env.EMAIL_PASSWORD;

    // Verify safe email masking (no secret leak)
    const masked1 = maskEmail('student@rgukt.ac.in');
    assert(masked1 === 'st***@rgukt.ac.in', `maskEmail properly masks email local-part: ${masked1}`);
    const masked2 = maskEmail('a@b.com');
    assert(!masked2.includes('password') && masked2.includes('***'), `maskEmail masks short emails safely: ${masked2}`);

    // Verify From: address alignment with authenticated user
    process.env.EMAIL_USER = 'officer@rguktn.ac.in';
    delete process.env.EMAIL_FROM;
    const alignedConfig = getSMTPConfig();
    assert(
      alignedConfig.fromAddress === 'RGUKT Career Connect <officer@rguktn.ac.in>',
      'From address aligns with authenticated user to prevent Gmail/Yahoo SPF/DMARC rejection'
    );
    delete process.env.EMAIL_USER;

    // ---------------------------------------------------------
    // Suite 2: SMTP Verification & Error Reporting
    // ---------------------------------------------------------
    console.log('\n[Suite 2] SMTP Transporter Verification (transporter.verify)');

    const verifyResult = await verifyTransporter();
    assert(
      typeof verifyResult.configured === 'boolean',
      'verifyTransporter returns structured boolean configuration state'
    );
    assert(
      verifyResult.isSimulated === !verifyResult.configured,
      `isSimulated accurately reflects configuration state (configured: ${verifyResult.configured}, simulated: ${verifyResult.isSimulated})`
    );
    if (!verifyResult.configured) {
      assert(
        verifyResult.errorCode === 'NO_CREDENTIALS',
        'Unconfigured transport reports NO_CREDENTIALS error code without throwing uncaught exceptions'
      );
    }

    // ---------------------------------------------------------
    // Suite 3: sendOTPEmail Behavior & Distinction
    // ---------------------------------------------------------
    console.log('\n[Suite 3] sendOTPEmail Execution & Delivery Stage');

    // In dev mode without credentials, it must return simulated status
    const testRecipient = 'test.recipient@rguktn.ac.in';
    const otpResult = await sendOTPEmail(testRecipient, '123456', 'verification');

    assert(otpResult.success === true, 'sendOTPEmail completes successfully in dev simulated mode');
    assert(otpResult.isSimulated === true, 'sendOTPEmail explicitly flags output as simulated');
    assert(
      otpResult.deliveryStage === 'simulated',
      'deliveryStage is explicitly set to "simulated" (distinguishing from smtp_accepted)'
    );

    // Verify that production mode forbids simulated sending
    const oldEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const prodResult = await sendOTPEmail(testRecipient, '123456', 'verification');
    assert(
      prodResult.success === false && prodResult.errorCode === 'SMTP_UNCONFIGURED',
      'Production mode strictly blocks unconfigured simulated sending and returns SMTP_UNCONFIGURED'
    );
    process.env.NODE_ENV = oldEnv;

    // ---------------------------------------------------------
    // Suite 4: End-to-End Database OTP Lifecycle
    // ---------------------------------------------------------
    console.log('\n[Suite 4] Full OTP Lifecycle (Create, Hash, Single-Use Invalidation)');
    await connectDatabase();

    const sampleEmail = 'lifecycle.student@rguktn.ac.in';
    const { otpCode } = await createOTPChallenge(sampleEmail, 'email_verification');
    assert(otpCode.length === 6 && /^\d+$/.test(otpCode), 'Generated OTP is exactly 6 digits numerical');

    // Verify challenge in DB
    const challengeInDb = await OTPChallenge.findOne({ email: sampleEmail, type: 'email_verification', consumed: false });
    assert(Boolean(challengeInDb), 'Active challenge stored in database');
    assert(challengeInDb?.otpHash !== otpCode, 'OTP is stored as cryptographic HMAC hash, never in plaintext');

    // Verify challenge verification
    const verifySuccess = await verifyOTPChallenge(sampleEmail, 'email_verification', otpCode);
    assert(verifySuccess.verified === true, 'verifyOTPChallenge successfully validates accurate OTP code');

    // Verify single-use guarantee: Replay should fail immediately
    const replayAttempt = await verifyOTPChallenge(sampleEmail, 'email_verification', otpCode);
    assert(
      replayAttempt.verified === false,
      'Single-use guarantee strictly prevents re-use of consumed OTP'
    );

    // Cleanup
    await OTPChallenge.deleteMany({ email: sampleEmail });
    await disconnectDatabase();

    console.log('\n----------------------------------------------------------------');
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('----------------------------------------------------------------\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err: any) {
    console.error('❌ Test suite failed with exception:', err);
    process.exit(1);
  }
};

runEmailTestSuite();

