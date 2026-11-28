import '../config/env';
import nodemailer from 'nodemailer';

async function testGmailSMTP() {
  const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = Number(process.env.EMAIL_PORT) || 587;
  const secure = process.env.EMAIL_SECURE === 'true';
  const user = process.env.EMAIL_USER || '';
  const rawPass = process.env.EMAIL_PASSWORD || process.env.EMAIL_PASS || '';
  const pass = (host.includes('gmail.com') && rawPass.length >= 16) ? rawPass.replace(/\s+/g, '') : rawPass;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: port === 587,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    },
    connectionTimeout: 10000,
  });

  try {
    await transporter.verify();
    console.log('SUCCESS: SMTP connection verified successfully.');
  } catch (error: any) {
    console.log('--- EXACT SMTP ERROR CAPTURE ---');
    console.log(`error.code: ${error.code || 'undefined'}`);
    console.log(`error.command: ${error.command || 'undefined'}`);
    console.log(`error.responseCode: ${error.responseCode || 'undefined'}`);
    console.log(`error.message: ${error.message || 'undefined'}`);
    console.log('--------------------------------');
  }
}

testGmailSMTP();

