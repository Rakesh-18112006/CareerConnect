import nodemailer from 'nodemailer';
import '../config/env';

export interface EmailDeliveryResult {
  success: boolean;
  messageId?: string;
  accepted?: string[];
  rejected?: string[];
  response?: string;
  isSimulated: boolean;
  deliveryStage?: 'smtp_accepted' | 'simulated' | 'failed';
  note?: string;
  error?: string;
  errorCode?: string;
}

export interface TransporterStatus {
  configured: boolean;
  verified: boolean;
  isSimulated: boolean;
  host: string;
  port: number;
  secure: boolean;
  authUserMasked: string | null;
  fromAddress: string;
  error?: string;
  errorCode?: string;
  command?: string;
  responseCode?: number;
}

let transporter: nodemailer.Transporter | null = null;
let cachedTransporterStatus: TransporterStatus | null = null;
let lastKnownUser: string | null = null;
let lastKnownPass: string | null = null;

/**
 * Safely masks an email address or username for logging (no secrets leaked)
 */
export const maskEmail = (emailStr?: string | null): string => {
  if (!emailStr) return '(none)';
  const parts = emailStr.trim().split('@');
  if (parts.length < 2) {
    return emailStr.length > 3 ? `${emailStr.substring(0, 2)}***` : '***';
  }
  const [local, domain] = parts;
  const maskedLocal = local.length > 2 ? `${local.substring(0, 2)}***` : `${local[0]}***`;
  return `${maskedLocal}@${domain}`;
};

/**
 * Resolves current SMTP configuration from environment variables
 */
export const getSMTPConfig = () => {
  const host = process.env.EMAIL_HOST?.trim() || 'smtp.gmail.com';
  const numericPort = Number(process.env.EMAIL_PORT) || 587;
  const secureSetting = process.env.EMAIL_SECURE;
  // If explicitly set, respect it; otherwise port 465 requires SSL/TLS, port 587 uses STARTTLS
  const secure = secureSetting !== undefined ? secureSetting === 'true' : numericPort === 465;

  const user = process.env.EMAIL_USER?.trim() || null;
  // Support both EMAIL_PASSWORD and EMAIL_PASS (EMAIL_PASSWORD takes precedence)
  const rawPass = process.env.EMAIL_PASSWORD?.trim() || process.env.EMAIL_PASS?.trim() || null;
  
  // Clean Google App Password whitespace: Google App Passwords are 16 letters usually displayed as "xxxx yyyy zzzz wwww"
  const isGoogle = host.includes('gmail.com');
  const pass = (isGoogle && rawPass && rawPass.length >= 16) ? rawPass.replace(/\s+/g, '') : rawPass;

  // Align FROM address with authenticated sender to avoid SPF/DMARC/institutional rejection
  let fromAddress = process.env.EMAIL_FROM?.trim();
  if (!fromAddress) {
    if (user) {
      fromAddress = `"RGUKT Career Connect" <${user}>`;
    } else {
      fromAddress = '"RGUKT Career Connect" <no-reply@rgukt.ac.in>';
    }
  } else {
    // Normalize `Display Name<addr>` -> `"Display Name" <addr>` for strict RFC 5322 compliance
    const angleMatch = fromAddress.match(/^([^<]+)<([^>]+)>$/);
    if (angleMatch) {
      const displayName = angleMatch[1].trim().replace(/^"|"$/g, '');
      const addr = angleMatch[2].trim();
      fromAddress = `"${displayName}" <${addr}>`;
    }
  }

  return {
    host,
    port: numericPort,
    secure,
    user,
    pass,
    fromAddress,
    isConfigured: Boolean(user && pass),
  };
};

/**
 * Initializes or retrieves the Nodemailer transporter instance
 */
export const initTransporter = (forceRefresh = false): nodemailer.Transporter | null => {
  const config = getSMTPConfig();

  // Invalidate cache if credentials or settings have changed
  if (forceRefresh || lastKnownUser !== config.user || lastKnownPass !== config.pass) {
    transporter = null;
    cachedTransporterStatus = null;
    lastKnownUser = config.user;
    lastKnownPass = config.pass;
  }

  if (transporter) return transporter;

  if (config.isConfigured && config.user && config.pass) {
    transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: config.port === 587,
      auth: {
        user: config.user,
        pass: config.pass,
      },
      tls: {
        rejectUnauthorized: true,
        minVersion: 'TLSv1.2',
      },
      // Reasonable timeouts to prevent hanging on network stalls
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });

    console.log(`[EmailService] SMTP transporter initialized: ${config.host}:${config.port} (secure: ${config.secure}, user: ${maskEmail(config.user)})`);
  } else {
    transporter = null;
    console.log('ℹ️ [EmailService] No external SMTP credentials detected in .env.');
    console.log('📬 [EmailService] Simulated mailer active: OTPs will be delivered to server console only.');
  }

  return transporter;
};

/**
 * Verifies the SMTP transporter connection using transporter.verify()
 */
export const verifyTransporter = async (forceRefresh = true): Promise<TransporterStatus> => {
  const config = getSMTPConfig();

  if (!config.isConfigured || !config.user || !config.pass) {
    cachedTransporterStatus = {
      configured: false,
      verified: false,
      isSimulated: true,
      host: config.host,
      port: config.port,
      secure: config.secure,
      authUserMasked: null,
      fromAddress: config.fromAddress,
      error: 'SMTP credentials (EMAIL_USER and EMAIL_PASSWORD) not configured in .env',
      errorCode: 'NO_CREDENTIALS',
    };
    return cachedTransporterStatus;
  }

  const activeTransporter = initTransporter(forceRefresh);
  if (!activeTransporter) {
    cachedTransporterStatus = {
      configured: false,
      verified: false,
      isSimulated: true,
      host: config.host,
      port: config.port,
      secure: config.secure,
      authUserMasked: maskEmail(config.user),
      fromAddress: config.fromAddress,
      error: 'Failed to create nodemailer transport instance',
      errorCode: 'TRANSPORT_INIT_FAILED',
    };
    return cachedTransporterStatus;
  }

  try {
    await activeTransporter.verify();
    console.log(`✅ [EmailService] SMTP connection verification succeeded for ${config.host}:${config.port}`);
    cachedTransporterStatus = {
      configured: true,
      verified: true,
      isSimulated: false,
      host: config.host,
      port: config.port,
      secure: config.secure,
      authUserMasked: maskEmail(config.user),
      fromAddress: config.fromAddress,
    };
    return cachedTransporterStatus;
  } catch (err: any) {
    const errorCode = err.code || (err.responseCode ? `HTTP_${err.responseCode}` : 'SMTP_VERIFY_ERROR');
    console.error(`❌ [EmailService] SMTP verification failed [${errorCode}]:`, err.message);
    cachedTransporterStatus = {
      configured: true,
      verified: false,
      isSimulated: false,
      host: config.host,
      port: config.port,
      secure: config.secure,
      authUserMasked: maskEmail(config.user),
      fromAddress: config.fromAddress,
      error: err.message,
      errorCode,
      command: err.command,
      responseCode: err.responseCode,
    };
    return cachedTransporterStatus;
  }
};

/**
 * Returns the latest transporter status without re-running a full network handshake
 */
export const getTransporterStatus = (): TransporterStatus => {
  if (cachedTransporterStatus) return cachedTransporterStatus;
  const config = getSMTPConfig();
  return {
    configured: config.isConfigured,
    verified: false,
    isSimulated: !config.isConfigured,
    host: config.host,
    port: config.port,
    secure: config.secure,
    authUserMasked: maskEmail(config.user),
    fromAddress: config.fromAddress,
  };
};

/**
 * Dispatches an OTP verification email to the student
 */
export const sendOTPEmail = async (
  recipientEmail: string,
  otpCode: string,
  purpose: 'verification' | 'login' | 'otp_only' | 'reset'
): Promise<EmailDeliveryResult> => {
  const normalizedEmail = recipientEmail.trim().toLowerCase();
  const maskedRecipient = maskEmail(normalizedEmail);

  const titleMap = {
    verification: 'RGUKT Email Verification Code',
    login: 'RGUKT Login Security OTP',
    otp_only: 'RGUKT One-Time Login Code',
    reset: 'RGUKT Password Reset Request',
  };

  const actionMap = {
    verification: 'registration',
    login: 'login authentication',
    otp_only: 'passwordless login',
    reset: 'password reset',
  };

  const subject = `[RGUKT Career Connect] ${titleMap[purpose] || 'Your Verification Code'}: ${otpCode}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; }
        .card { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
        .header { background: #0B192C; padding: 24px; text-align: center; color: #ffffff; }
        .header h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
        .content { padding: 32px 24px; text-align: center; color: #334155; }
        .badge { display: inline-block; padding: 4px 12px; font-size: 12px; font-weight: 600; background: #e0f2fe; color: #0369a1; border-radius: 9999px; margin-bottom: 16px; }
        .otp-box { background: #f1f5f9; border: 2px dashed #cbd5e1; border-radius: 8px; font-size: 32px; font-weight: 800; letter-spacing: 6px; padding: 16px; margin: 24px 0; color: #0f172a; }
        .note { font-size: 13px; color: #64748b; line-height: 1.5; margin-top: 16px; }
        .footer { background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>RGUKT CAREER CONNECT</h1>
        </div>
        <div class="content">
          <span class="badge">Security Authentication</span>
          <h2>${titleMap[purpose]}</h2>
          <p>Please enter the following single-use verification code to complete your ${actionMap[purpose] || 'authentication'}:</p>
          <div class="otp-box">${otpCode}</div>
          <p class="note">This code is valid for <strong>5 minutes</strong>. Never share this code with anyone. If you did not initiate this request, you can safely ignore this email.</p>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} RGUKT Universities Career & Opportunities Portal
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `RGUKT Career Connect - ${titleMap[purpose]}\nYour single-use OTP is: ${otpCode}\nValid for 5 minutes. Do not share this code.`;

  const activeTransporter = initTransporter();
  const config = getSMTPConfig();

  // Mode 1: Simulated Development Delivery (when SMTP is not configured)
  if (!activeTransporter || !config.isConfigured) {
    if (process.env.NODE_ENV === 'production' || process.env.REQUIRE_EMAIL_DELIVERY === 'true') {
      console.error(`❌ [EmailService] Production error: SMTP credentials missing for recipient ${maskedRecipient}.`);
      return {
        success: false,
        isSimulated: false,
        deliveryStage: 'failed',
        error: 'SMTP service is unconfigured on the server. Email delivery cannot proceed in production.',
        errorCode: 'SMTP_UNCONFIGURED',
      };
    }

    console.log('\n======================================================');
    console.log(`📨 [SIMULATED EMAIL DELIVERED (DEVELOPMENT MODE)]`);
    console.log(`Recipient: ${maskedRecipient}`);
    console.log(`Purpose: ${purpose}`);
    console.log(`Subject: ${subject}`);
    // Safe notice: Do not log raw secret in production; in local dev simulation, note presence
    console.log(`Status: OTP generated and available in server session memory.`);
    console.log('Notice: No external SMTP credentials set in .env. Email was NOT dispatched to external inbox.');
    console.log('======================================================\n');

    return {
      success: true,
      isSimulated: true,
      deliveryStage: 'simulated',
      note: 'Simulated dev transport active. OTP was logged to server session; not sent over internet.',
    };
  }

  // Mode 2: Live SMTP Delivery
  try {
    const info = await activeTransporter.sendMail({
      from: config.fromAddress,
      replyTo: config.user || undefined,
      to: normalizedEmail,
      subject,
      text,
      html,
    });

    const acceptedList: string[] = Array.isArray(info.accepted) ? info.accepted.map(String) : [];
    const rejectedList: string[] = Array.isArray(info.rejected) ? info.rejected.map(String) : [];

    console.log(`[EmailService] sendMail result for ${maskedRecipient} (purpose: ${purpose}):`);
    console.log(`  - envelope: ${maskEmail(config.user)} -> ${maskedRecipient}`);
    console.log(`  - messageId: ${info.messageId || 'none'}`);
    console.log(`  - accepted: [${acceptedList.map(maskEmail).join(', ')}]`);
    console.log(`  - rejected: [${rejectedList.map(maskEmail).join(', ')}]`);
    console.log(`  - response: ${info.response || 'none'}`);

    // Check if recipient was explicitly rejected or NOT accepted by the SMTP server
    const isRecipientRejected = rejectedList.some(
      (r) => r.toLowerCase().trim() === normalizedEmail
    );
    const isRecipientAccepted = acceptedList.some(
      (a) => a.toLowerCase().trim() === normalizedEmail
    );

    if (isRecipientRejected || !isRecipientAccepted) {
      console.error(`❌ [EmailService] Recipient ${maskedRecipient} was not accepted by SMTP relay.`);
      return {
        success: false,
        messageId: info.messageId,
        accepted: acceptedList,
        rejected: rejectedList,
        response: info.response,
        isSimulated: false,
        deliveryStage: 'failed',
        error: `SMTP server rejected or did not accept delivery to recipient: ${maskedRecipient}`,
        errorCode: isRecipientRejected ? 'RECIPIENT_REJECTED' : 'RECIPIENT_NOT_ACCEPTED',
      };
    }

    // SMTP Acceptance Confirmed (Note: SMTP 250 acceptance != guaranteed inbox placement; recipient server filters apply)
    return {
      success: true,
      messageId: info.messageId,
      accepted: acceptedList,
      rejected: rejectedList,
      response: info.response,
      isSimulated: false,
      deliveryStage: 'smtp_accepted',
      note: 'Message accepted by SMTP relay server. Final inbox delivery depends on recipient mail server & spam filters.',
    };
  } catch (err: any) {
    const errorCode = err.code || (err.responseCode ? `SMTP_${err.responseCode}` : 'SMTP_SEND_FAILED');
    console.error(
      `❌ [EmailService] Failed to send email via SMTP [${errorCode}] (cmd=${err.command || 'N/A'}, respCode=${err.responseCode || 'N/A'}) to ${maskedRecipient}:`,
      err.response || err.message
    );

    // DO NOT swallow error or falsely report success
    return {
      success: false,
      isSimulated: false,
      deliveryStage: 'failed',
      error: err.response || err.message,
      errorCode,
      note: 'SMTP transmission failed. Please verify credentials, host, port, and recipient address.',
    };
  }
};

/**
 * Dispatches an optional branch-wise or scholarship opportunity alert email
 * using the existing Gmail SMTP transporter.
 */
export const sendOpportunityAlertEmail = async (
  recipientEmail: string,
  studentName: string,
  opp: {
    title: string;
    organization: string;
    category: string;
    eligibleBranches: string[];
    applicationDeadline: Date;
    unknownDeadline?: boolean;
    officialApplyUrl: string;
  }
): Promise<EmailDeliveryResult> => {
  const activeTransporter = initTransporter();
  const config = getSMTPConfig();
  const normalizedEmail = recipientEmail.trim().toLowerCase();

  if (!activeTransporter || !config.isConfigured) {
    return { success: true, isSimulated: true, deliveryStage: 'simulated' };
  }

  const deadlineStr = opp.unknownDeadline
    ? 'See official portal'
    : new Date(opp.applicationDeadline).toLocaleDateString('en-IN');

  const subject = `[RGUKT Career Connect Alert] ${opp.title} — ${opp.organization}`;
  const text = `Hi ${studentName},\n\nA new ${opp.category.replace('-', ' ')} matching your profile was detected:\nTitle: ${opp.title}\nOrganization: ${opp.organization}\nEligible Branches: ${opp.eligibleBranches.join(', ')}\nDeadline: ${deadlineStr}\nOfficial Link: ${opp.officialApplyUrl}\n`;
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
    <h2 style="margin:0 0 8px;color:#0f172a;">New Matching Opportunity</h2>
    <p style="color:#475569;font-size:14px;">Hi ${studentName},</p>
    <p style="color:#334155;font-size:14px;"><strong>${opp.title}</strong> at <strong>${opp.organization}</strong> matches your branch/eligibility profile.</p>
    <ul style="font-size:13px;color:#334155;">
      <li><strong>Category:</strong> ${opp.category}</li>
      <li><strong>Eligible Branches:</strong> ${opp.eligibleBranches.join(', ')}</li>
      <li><strong>Deadline:</strong> ${deadlineStr}</li>
    </ul>
    <a href="${opp.officialApplyUrl}" style="display:inline-block;margin-top:12px;padding:10px 18px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;font-size:13px;">Open Official Application</a>
  </div>`;

  try {
    const info = await activeTransporter.sendMail({
      from: config.fromAddress,
      to: normalizedEmail,
      subject,
      text,
      html,
    });
    return {
      success: true,
      messageId: info.messageId,
      isSimulated: false,
      deliveryStage: 'smtp_accepted',
    };
  } catch (err: any) {
    return {
      success: false,
      isSimulated: false,
      deliveryStage: 'failed',
      error: err.message,
    };
  }
};
