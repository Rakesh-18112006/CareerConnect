/**
 * rguktIdentityService.ts
 * Enforces strict RGUKT institutional email domain allowlist and
 * Student ID <-> Email first-5-digit matching.
 */

const DEFAULT_RGUKT_DOMAINS = [
  'rguktn.ac.in',
  'rguktrkv.ac.in',
  'rguktsklm.ac.in',
  'rguktong.ac.in',
];

let runtimeAllowedDomains: string[] | null = null;

export function getAllowedRguktDomains(): string[] {
  if (runtimeAllowedDomains) return runtimeAllowedDomains;
  const envDomains = process.env.ALLOWED_RGUKT_DOMAINS;
  if (envDomains && envDomains.trim()) {
    return envDomains
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
  }
  return [...DEFAULT_RGUKT_DOMAINS];
}

export function setAllowedRguktDomains(domains: string[]): string[] {
  runtimeAllowedDomains = domains.map((d) => d.trim().toLowerCase()).filter(Boolean);
  return runtimeAllowedDomains;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeStudentId(studentId: string): string {
  return studentId.trim().toUpperCase();
}

export interface IdentityValidationResult {
  valid: boolean;
  code?: 'INVALID_EMAIL' | 'INVALID_DOMAIN' | 'INVALID_STUDENT_ID' | 'ID_EMAIL_MISMATCH';
  message?: string;
  normalizedEmail?: string;
  normalizedStudentId?: string;
}

export function validateRguktIdentity(
  rawEmail: string,
  rawStudentId: string
): IdentityValidationResult {
  const email = normalizeEmail(rawEmail || '');
  const studentId = normalizeStudentId(rawStudentId || '');

  const atIndex = email.indexOf('@');
  if (atIndex <= 0) {
    return {
      valid: false,
      code: 'INVALID_EMAIL',
      message: 'Please register using your official RGUKT student email address.',
    };
  }

  const localPart = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  const allowedDomains = getAllowedRguktDomains();

  if (!allowedDomains.includes(domain)) {
    return {
      valid: false,
      code: 'INVALID_DOMAIN',
      message: 'Please register using your official RGUKT student email address.',
    };
  }

  // Approved RGUKT Student ID format: N/R/S/O followed by 5 to 12 digits (e.g. N200145, N2010012345)
  if (!/^[NRSO]\d{5,12}$/.test(studentId)) {
    return {
      valid: false,
      code: 'INVALID_STUDENT_ID',
      message: 'Please enter a valid RGUKT Student ID Number (e.g. N200145 or N2010012345).',
    };
  }

  const idDigits = studentId.replace(/\D/g, '').slice(0, 5);
  const emailDigits = localPart.replace(/\D/g, '').slice(0, 5);

  if (idDigits.length < 5 || emailDigits.length < 5 || idDigits !== emailDigits) {
    return {
      valid: false,
      code: 'ID_EMAIL_MISMATCH',
      message: 'Your Student ID does not match your RGUKT email address. Please check both details.',
    };
  }

  return {
    valid: true,
    normalizedEmail: email,
    normalizedStudentId: studentId,
  };
}

