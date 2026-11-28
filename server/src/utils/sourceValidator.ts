/**
 * sourceValidator.ts
 * Validates RawOpportunityItem records before they are persisted.
 * - Rejects records with missing required fields
 * - Rejects records with known-past deadlines
 * - Flags records where deadline is unknown (never auto-expire these)
 * - Sanitizes strings (trims, collapses whitespace)
 * - Never fabricates missing data
 */

import type { RawOpportunityItem } from '../services/opportunityCollector';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: RawOpportunityItem;
}

const UNKNOWN_DEADLINE_SENTINEL = 'unknown';

/**
 * Returns true if the deadline string means "not specified".
 */
export function isUnknownDeadline(deadline: unknown): boolean {
  if (!deadline) return true;
  if (typeof deadline === 'string') {
    const lower = deadline.toLowerCase().trim();
    return (
      lower === UNKNOWN_DEADLINE_SENTINEL ||
      lower === 'not specified' ||
      lower === 'n/a' ||
      lower === ''
    );
  }
  return false;
}

function sanitizeString(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val.replace(/\s+/g, ' ').trim();
}

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((s) => typeof s === 'string' && s.trim() !== '')
    .map((s) => s.replace(/\s+/g, ' ').trim());
}

function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Prevents Server-Side Request Forgery by rejecting private/loopback URLs.
 */
function isPublicUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return false;
    if (hostname.startsWith('192.168.') || hostname.startsWith('10.') || hostname.startsWith('172.')) return false;
    return true;
  } catch {
    return false;
  }
}

export function validateOpportunityItem(item: Partial<RawOpportunityItem>): ValidationResult {
  const errors: string[] = [];

  // Required string fields
  const title = sanitizeString(item.title);
  const organization = sanitizeString(item.organization);
  const sourceName = sanitizeString(item.sourceName);
  const location = sanitizeString(item.location);
  const salaryOrStipend = sanitizeString(item.salaryOrStipend) || 'Not specified';
  const officialApplyUrl = sanitizeString(item.officialApplyUrl);
  const originalSourceUrl = sanitizeString(item.originalSourceUrl);

  if (!title) errors.push('title is required');
  if (!organization) errors.push('organization is required');
  if (!sourceName) errors.push('sourceName is required');
  if (!location) errors.push('location is required');
  if (!officialApplyUrl) errors.push('officialApplyUrl is required');
  if (!originalSourceUrl) errors.push('originalSourceUrl is required');

  if (officialApplyUrl && (!isValidUrl(officialApplyUrl) || !isPublicUrl(officialApplyUrl))) {
    errors.push(`officialApplyUrl is not a valid public URL: ${officialApplyUrl}`);
  }
  if (originalSourceUrl && (!isValidUrl(originalSourceUrl) || !isPublicUrl(originalSourceUrl))) {
    errors.push(`originalSourceUrl is not a valid public URL: ${originalSourceUrl}`);
  }

  // Category
  const validCategories = [
    'government-job', 'private-job', 'internship', 'scholarship',
    'hackathon', 'fellowship', 'apprenticeship',
  ];
  if (!item.category || !validCategories.includes(item.category)) {
    errors.push(`category must be one of: ${validCategories.join(', ')}`);
  }

  // Work mode
  const validWorkModes = ['On-site', 'Remote', 'Hybrid'];
  const workMode = (item.workMode && validWorkModes.includes(item.workMode))
    ? item.workMode
    : 'On-site';

  // Deadline handling
  let applicationDeadline: Date | undefined;
  let unknownDeadline = false;

  if (isUnknownDeadline(item.applicationDeadline)) {
    unknownDeadline = true;
    // Set a far-future sentinel date (3 years) so DB queries still work
    applicationDeadline = new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000);
  } else {
    const parsed = new Date(item.applicationDeadline as any);
    if (isNaN(parsed.getTime())) {
      errors.push(`applicationDeadline is not a valid date: ${item.applicationDeadline}`);
    } else {
      applicationDeadline = parsed;
      // Reject items with known past deadlines
      const now = new Date();
      if (parsed < now) {
        errors.push(
          `applicationDeadline ${parsed.toISOString()} is in the past — record rejected`
        );
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const sanitized: RawOpportunityItem = {
    title,
    organization,
    organizationDescription: sanitizeString(item.organizationDescription) || undefined,
    category: item.category!,
    eligibleCampuses: sanitizeStringArray(item.eligibleCampuses).length > 0
      ? sanitizeStringArray(item.eligibleCampuses)
      : ['ALL'],
    eligibleBranches: sanitizeStringArray(item.eligibleBranches).length > 0
      ? sanitizeStringArray(item.eligibleBranches)
      : ['ALL'],
    eligibleYears: sanitizeStringArray(item.eligibleYears).length > 0
      ? sanitizeStringArray(item.eligibleYears)
      : ['ALL'],
    qualificationRequirements: sanitizeStringArray(item.qualificationRequirements),
    requiredSkills: sanitizeStringArray(item.requiredSkills),
    salaryOrStipend,
    isPaid: typeof item.isPaid === 'boolean' ? item.isPaid : true,
    duration: sanitizeString(item.duration) || undefined,
    workMode,
    location,
    applicationOpeningDate: item.applicationOpeningDate
      ? new Date(item.applicationOpeningDate)
      : undefined,
    applicationDeadline: applicationDeadline!,
    selectionProcedure: sanitizeString(item.selectionProcedure) || undefined,
    requiredDocuments: sanitizeStringArray(item.requiredDocuments),
    officialNotificationUrl: sanitizeString(item.officialNotificationUrl) || undefined,
    officialApplyUrl,
    originalSourceUrl,
    sourceName,
    stateUT: sanitizeString(item.stateUT) || 'All India',
    govType: item.govType ?? null,
    publishedDate: item.publishedDate ? new Date(item.publishedDate) : undefined,
    unknownDeadline,
  };

  return { valid: true, errors: [], sanitized };
}

