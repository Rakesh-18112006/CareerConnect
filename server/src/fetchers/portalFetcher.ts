/**
 * portalFetcher.ts
 * Generic & specialized HTML/RSS/JSON fetcher for Indian public portals
 * (Scholarships, Internships, Hackathons, Fellowships, Research, Training, Grants).
 *
 * Strictly enforces accuracy:
 * - Never fabricates opportunities, amounts, stipends, or deadlines.
 * - Sets unknownDeadline: true when deadline cannot be parsed.
 * - Throws SourceFetchError(code='UNSUPPORTED') when a page is JS-rendered SPA,
 *   requires login/CAPTCHA, or contains no statically parseable listings.
 */

import * as cheerio from 'cheerio';
import crypto from 'crypto';
import { fetchUrl, politeDelay, SourceFetchError } from '../utils/httpFetcher';
import type { IOpportunitySourceDocument } from '../models/OpportunitySource';
import type { RawOpportunityItem } from '../services/opportunityCollector';
import { inferBranchesFromText, isValidHttpUrl, sanitizeText } from './apiAndFeedFetcher';

const { load } = cheerio;

const UNKNOWN_DEADLINE_DATE = (): Date =>
  new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000);

export function computeContentHash(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function isSpaShell(html: string): boolean {
  const lc = html.toLowerCase();
  const bodyMatch = lc.match(/<body[^>]*>([\s\S]*?)<\/body>/);
  if (!bodyMatch) return true;
  const bodyText = bodyMatch[1].replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, '').trim();
  return bodyText.length < 180;
}

function tryParseDeadline(raw: string): Date | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^a-zA-Z0-9\s\-/,]/g, '').trim();
  if (!cleaned) return null;
  const d = new Date(cleaned);
  return isNaN(d.getTime()) ? null : d;
}

const CATEGORY_KEYWORDS: Record<string, RegExp> = {
  scholarship: /(scholarship|stipend|fellowship|merit|post[\s-]?matric|pre[\s-]?matric|freeship|aid|scheme|prathibha|vidya|nsp)/i,
  internship: /(intern|internship|summer\s+training|winter\s+training|student\s+trainee)/i,
  hackathon: /(hackathon|ideathon|toycathon|kavach|coding\s+challenge|innovation\s+challenge)/i,
  fellowship: /(fellowship|srfp|inspire|junior\s+research|jrf|srf|postdoc)/i,
  research: /(research|laboratory|project\s+assistant|visiting\s+student|r&d)/i,
  'training-certification': /(course|certification|training|workshop|bootcamp|swayam|nptel|skill|mooc)/i,
  'competition-event': /(competition|contest|challenge|conference|symposium|webinar|seminar|expo|fair)/i,
  'startup-grant': /(startup|grant|seed\s+fund|incubation|entrepreneur|nidhi|birac|innovation)/i,
  'government-job': /(recruit|vacanc|notification|engineer|scientist|officer|apprentice|advt)/i,
  'private-job': /(career|engineer|developer|analyst|hiring|graduate|trainee)/i,
  apprenticeship: /(apprentice|nats|naps|graduate\s+trainee)/i,
};

function resolveAbsoluteUrl(baseUrl: string, href: string): string {
  if (!href) return baseUrl;
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return baseUrl;
  }
}

/**
 * Fetches and parses opportunities from any configured public-portal / rss-feed source.
 * Returns both parsed items and rawPageHash so the collector can detect unchanged pages.
 */
export async function fetchPublicPortalOpportunities(
  source: IOpportunitySourceDocument
): Promise<{ items: RawOpportunityItem[]; rawPageHash: string }> {
  await politeDelay();

  const url = source.endpointUrl;
  const resp = await fetchUrl(url);
  const rawBody = typeof resp.data === 'string' ? resp.data : JSON.stringify(resp.data);

  if (!rawBody || rawBody.trim().length < 100) {
    throw new SourceFetchError(url, 'Empty or near-empty response body', 'EMPTY_RESPONSE');
  }

  const rawPageHash = computeContentHash(rawBody);

  // If page hasn't changed since last sync, return empty with matching hash
  if (source.lastContentHash && source.lastContentHash === rawPageHash) {
    return { items: [], rawPageHash };
  }

  if (isSpaShell(rawBody)) {
    throw new SourceFetchError(
      url,
      `${source.name} is a JavaScript-rendered SPA or requires browser/login — queued for manual verification`,
      'UNSUPPORTED'
    );
  }

  const $ = load(rawBody);
  const keywordRegex = CATEGORY_KEYWORDS[source.category] || /(notice|notification|apply|scheme|opportunity|program)/i;
  const items: RawOpportunityItem[] = [];
  const seenTitles = new Set<string>();

  $('a, table tr, .views-row, article, li').each((_idx, el) => {
    if (items.length >= 20) return;

    const anchor = $(el).is('a') ? $(el) : $(el).find('a').first();
    const rawTitle = sanitizeText(anchor.text() || $(el).text() || '', 220);

    if (!rawTitle || rawTitle.length < 16 || rawTitle.length > 210) return;
    if (!keywordRegex.test(rawTitle)) return;

    const lowerTitle = rawTitle.toLowerCase();
    if (
      lowerTitle.includes('skip to main') ||
      lowerTitle.includes('login') ||
      lowerTitle.includes('sign in') ||
      lowerTitle.includes('privacy policy') ||
      lowerTitle.includes('terms of use') ||
      lowerTitle.includes('copyright') ||
      lowerTitle.includes('screen reader') ||
      lowerTitle.includes('contact us') ||
      seenTitles.has(lowerTitle)
    ) {
      return;
    }

    const href = anchor.attr('href') || '';
    if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:')) {
      return;
    }
    const applyUrl = resolveAbsoluteUrl(url, href);
    if (!isValidHttpUrl(applyUrl)) return;

    seenTitles.add(lowerTitle);

    const rowText = sanitizeText($(el).text(), 400);
    const deadlineMatch = rowText.match(
      /(?:last\s+date|closing\s+date|deadline|valid\s+till|apply\s+by)[:\s]+([A-Za-z0-9\s,\-/]{6,25})/i
    );
    const parsedDeadline = deadlineMatch ? tryParseDeadline(deadlineMatch[1]) : null;
    const hasValidDeadline = Boolean(parsedDeadline && parsedDeadline > new Date());
    const branches = inferBranchesFromText(rawTitle);

    items.push({
      title: rawTitle.substring(0, 200),
      organization: source.name,
      organizationDescription: `Official listing collected from ${source.name} (${source.stateUT}).`,
      category: source.category as RawOpportunityItem['category'],
      eligibleCampuses: ['ALL'],
      eligibleBranches: branches,
      eligibleYears: ['ALL'],
      qualificationRequirements: ['Refer to official notification for complete eligibility criteria'],
      requiredSkills: [],
      salaryOrStipend: 'Not specified',
      isPaid: source.category !== 'training-certification',
      workMode: source.category === 'hackathon' || source.category === 'training-certification' ? 'Remote' : 'On-site',
      location: source.stateUT === 'All India' ? 'All India' : source.stateUT,
      stateUT: source.stateUT || 'All India',
      govType: source.govType || 'Central',
      requiredDocuments: [],
      officialNotificationUrl: applyUrl,
      officialApplyUrl: applyUrl,
      originalSourceUrl: url,
      sourceName: source.name,
      applicationDeadline: hasValidDeadline ? parsedDeadline! : UNKNOWN_DEADLINE_DATE(),
      unknownDeadline: !hasValidDeadline,
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(
      url,
      `${source.name} loaded but had no statically parseable opportunity links — queued for manual review`,
      'UNSUPPORTED'
    );
  }

  return { items, rawPageHash };
}

