import path from 'path';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

console.log('================================================================');
console.log('   🔍 RGUKT CAREER CONNECT - NODEMAILER OTP DIAGNOSTIC RUNNER');
console.log('================================================================\n');

// 1. Inspect environment variable loading
console.log('[Step 1] Inspecting Environment Variables Loading...');
const candidatePaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), 'server', '.env'),
  path.resolve(__dirname, '../../../.env'),
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../.env'),
  path.resolve(__dirname, '.env'),
];

let loadedPath: string | null = null;
for (const p of candidatePaths) {
  const result = dotenv.config({ path: p });
  if (!result.error && !loadedPath) {
    loadedPath = p;
  }
}

console.log(`- Working Directory (cwd): ${process.cwd()}`);
console.log(`- Loaded .env file from: ${loadedPath || 'NONE FOUND (No .env file exists on disk)'}`);

// 2. Inspect EMAIL_* environment variables
console.log('\n[Step 2] Checking EMAIL Configuration Variables...');
const host = process.env.EMAIL_HOST;
const port = process.env.EMAIL_PORT;
const secure = process.env.EMAIL_SECURE;
const user = process.env.EMAIL_USER;
const pass = process.env.EMAIL_PASS;
const password = process.env.EMAIL_PASSWORD;
const from = process.env.EMAIL_FROM;

const effectivePass = pass || password;

console.log(`- EMAIL_HOST: ${host || '(not set - defaults to smtp.gmail.com)'}`);
console.log(`- EMAIL_PORT: ${port || '(not set - defaults to 587)'}`);
console.log(`- EMAIL_SECURE: ${secure || '(not set - defaults to false)'}`);
console.log(`- EMAIL_USER: ${user ? `${user.substring(0, 3)}***@${user.split('@')[1] || 'domain'}` : '(not set / empty)'}`);
console.log(`- EMAIL_PASS: ${pass ? '[SET - LENGTH: ' + pass.length + ']' : '(not set / empty)'}`);
console.log(`- EMAIL_PASSWORD: ${password ? '[SET - LENGTH: ' + password.length + ']' : '(not set / empty)'}`);
console.log(`- Effective Password Resolved: ${effectivePass ? '[AVAILABLE - LENGTH: ' + effectivePass.length + ']' : '(NONE AVAILABLE)'}`);
console.log(`- EMAIL_FROM: ${from || '(not set - defaults to RGUKT Career Connect <no-reply@rgukt.ac.in>)'}`);

// 3. Test SMTP Verification with actual or mock transporter
console.log('\n[Step 3] Testing Transporter Verification (transporter.verify)...');

async function testVerification() {
  if (user && effectivePass) {
    const numericPort = Number(port) || 587;
    const isSecure = secure !== undefined ? secure === 'true' : numericPort === 465;

    console.log(`Connecting to ${host || 'smtp.gmail.com'}:${numericPort} (secure: ${isSecure})...`);
    const liveTransporter = nodemailer.createTransport({
      host: host || 'smtp.gmail.com',
      port: numericPort,
      secure: isSecure,
      auth: {
        user,
        pass: effectivePass,
      },
    });

    try {
      const verifySuccess = await liveTransporter.verify();
      console.log(`✅ SMTP verification SUCCEEDED: ${verifySuccess}`);
    } catch (err: any) {
      console.log('❌ SMTP verification FAILED:');
      console.log(`   Error Code: ${err.code || 'N/A'}`);
      console.log(`   Command: ${err.command || 'N/A'}`);
      console.log(`   Response Code: ${err.responseCode || 'N/A'}`);
      console.log(`   Response Message: ${err.response || err.message}`);
    }
  } else {
    console.log('ℹ️ Live SMTP credentials not present in environment.');
    console.log('   Testing behavior when invalid credentials are provided to verify error handling:');
    const mockTransporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: 'diagnostic_test@example.com',
        pass: 'invalid_app_password',
      },
      connectionTimeout: 5000,
    });

    try {
      await mockTransporter.verify();
      console.log('   Verification unexpectedly succeeded.');
    } catch (err: any) {
      console.log(`   ✅ Expected verification failure captured: [Code: ${err.code || 'N/A'}, Message: ${err.message}]`);
    }
  }
}

testVerification().then(() => {
  console.log('\n[Diagnostic Step Complete]');
});
