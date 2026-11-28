/**
 * apiAndFeedFetcher.ts
 * Real-time structured fetchers for public APIs, embedded Next.js JSON,
 * RSS/Atom feeds, and structured job/internship/scholarship portals.
 *
 * Rules:
 * - Zero fabricated opportunities, deadlines, or URLs.
 * - Sanitizes all extracted text and validates external URLs.
 * - Infers relevant RGUKT branches from actual title/skill keywords when present,
 *   defaulting to ['ALL'] when open to all branches.
 */

import * as cheerio from 'cheerio';
import Parser from 'rss-parser';
import { fetchJson, fetchUrl, politeDelay, SourceFetchError } from '../utils/httpFetcher';
import type { IOpportunitySourceDocument } from '../models/OpportunitySource';
import type { RawOpportunityItem } from '../services/opportunityCollector';

const rssParser = new Parser({ timeout: 10_000 });

const UNKNOWN_DEADLINE_DATE = (): Date =>
  new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000);

export function sanitizeText(input: unknown, maxLen = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isValidHttpUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function inferBranchesFromText(text: string): string[] {
  const t = text.toLowerCase();
  const branches = new Set<string>();
  if (/\b(ece|vlsi|semiconductor|embedded|verilog|fpga|rf|signal|telecom|electronics|pcb|iot)\b/.test(t)) {
    branches.add('ECE');
  }
  if (/\b(cse|software|full[\s-]?stack|backend|frontend|web|ai|ml|data\s+science|cloud|cyber|python|java|react|coding|dsa)\b/.test(t)) {
    branches.add('CSE');
  }
  if (/\b(eee|electrical|power\s+systems|control\s+systems|ev|motor|plc)\b/.test(t)) {
    branches.add('EEE');
  }
  if (/\b(mechanical|cad|solidworks|thermal|robotics|automobile|mechatronics)\b/.test(t)) {
    branches.add('ME');
  }
  if (/\b(civil|autocad|structural|construction|gis)\b/.test(t)) {
    branches.add('CE');
  }
  if (/\b(chemical|process\s+engineering|polymer|petrochemical)\b/.test(t)) {
    branches.add('CHE');
  }
  if (/\b(metallurgy|materials\s+science|mme)\b/.test(t)) {
    branches.add('MME');
  }
  return branches.size > 0 ? Array.from(branches) : ['ALL'];
}

function parseSafeDate(raw: unknown): Date | null {
  if (!raw) return null;
  const d = new Date(String(raw));
  return isNaN(d.getTime()) ? null : d;
}

// ── 1. Unstop Public Opportunity API ─────────────────────────────────────────

const UNSTOP_CATEGORY_MAP: Record<string, RawOpportunityItem['category']> = {
  hackathons: 'hackathon',
  internships: 'internship',
  scholarships: 'scholarship',
  jobs: 'private-job',
  competitions: 'competition-event',
};

export async function fetchUnstopOpportunities(
  source: IOpportunitySourceDocument
): Promise<RawOpportunityItem[]> {
  await politeDelay();
  const data = await fetchJson<any>(source.endpointUrl);
  const rows: any[] = data?.data?.data || [];

  if (!Array.isArray(rows) || rows.length === 0) {
    throw new SourceFetchError(source.endpointUrl, 'Unstop API returned 0 open listings', 'EMPTY_RESPONSE');
  }

  const urlObj = new URL(source.endpointUrl);
  const unstopType = urlObj.searchParams.get('opportunity') || 'competitions';
  const mappedCategory = UNSTOP_CATEGORY_MAP[unstopType] || (source.category as RawOpportunityItem['category']);

  const items: RawOpportunityItem[] = [];
  for (const row of rows) {
    const title = sanitizeText(row.title, 200);
    const org = sanitizeText(row.organisation?.name || 'Unstop Partner Organisation', 160);
    const applyUrl = isValidHttpUrl(row.seo_url)
      ? row.seo_url
      : row.public_url
      ? `https://unstop.com/${String(row.public_url).replace(/^\//, '')}`
      : '';

    if (!title || !isValidHttpUrl(applyUrl)) continue;

    const endDate = parseSafeDate(row.regnRequirements?.end_regn_dt || row.end_date);
    const startDate = parseSafeDate(row.regnRequirements?.start_regn_dt || row.start_date);
    const hasValidDeadline = Boolean(endDate);

    const region = String(row.region || '').toLowerCase();
    const workMode: RawOpportunityItem['workMode'] =
      region === 'online' ? 'Remote' : region === 'hybrid' ? 'Hybrid' : 'On-site';

    let salaryOrStipend = 'Refer to official page';
    let isPaid = true;
    if (Array.isArray(row.prizes) && row.prizes.length > 0) {
      const cash = row.prizes.find((p: any) => p.cash && Number(p.cash) > 0);
      if (cash) {
        salaryOrStipend = `Prizes worth ₹${Number(cash.cash).toLocaleString('en-IN')}+`;
      } else {
        salaryOrStipend = 'Certificates & Prizes';
      }
    } else if (row.jobDetail?.stipend || row.jobDetail?.salary) {
      salaryOrStipend = sanitizeText(String(row.jobDetail.stipend || row.jobDetail.salary), 100);
    } else if (mappedCategory === 'hackathon' || mappedCategory === 'competition-event') {
      isPaid = false;
      salaryOrStipend = 'Recognition / Prizes';
    }

    const filterNames = Array.isArray(row.filters)
      ? row.filters.map((f: any) => sanitizeText(f.name, 40)).filter(Boolean)
      : [];

    const branches = inferBranchesFromText(`${title} ${filterNames.join(' ')}`);

    items.push({
      title,
      organization: org,
      organizationDescription: `Verified listing fetched via Unstop Official Public API (${unstopType}).`,
      category: mappedCategory,
      subCategory: unstopType,
      eligibleCampuses: ['ALL'],
      eligibleBranches: branches,
      eligibleYears: ['ALL'],
      qualificationRequirements: ['Check eligibility criteria on the official Unstop listing'],
      requiredSkills: filterNames.slice(0, 6),
      salaryOrStipend,
      isPaid,
      workMode,
      location: workMode === 'Remote' ? 'Online / Pan India' : 'India',
      stateUT: 'All India',
      govType: 'Private',
      applicationOpeningDate: startDate || undefined,
      applicationDeadline: hasValidDeadline ? endDate! : UNKNOWN_DEADLINE_DATE(),
      unknownDeadline: !hasValidDeadline,
      requiredDocuments: [],
      officialNotificationUrl: applyUrl,
      officialApplyUrl: applyUrl,
      originalSourceUrl: source.endpointUrl,
      sourceName: source.name,
    });
  }

  return items;
}

// ── 2. Devfolio Open Hackathons (__NEXT_DATA__) ──────────────────────────────

export async function fetchDevfolioHackathons(
  source: IOpportunitySourceDocument
): Promise<RawOpportunityItem[]> {
  await politeDelay();
  const resp = await fetchUrl(source.endpointUrl);
  const html = typeof resp.data === 'string' ? resp.data : '';
  const $ = cheerio.load(html);
  const nextDataRaw = $('#__NEXT_DATA__').html();

  if (!nextDataRaw) {
    throw new SourceFetchError(source.endpointUrl, 'Devfolio __NEXT_DATA__ payload not found', 'UNSUPPORTED');
  }

  let openHacks: any[] = [];
  try {
    const parsed = JSON.parse(nextDataRaw);
    const queries = parsed?.props?.pageProps?.dehydratedState?.queries || [];
    for (const q of queries) {
      const candidate = q?.state?.data?.open_hackathons;
      if (Array.isArray(candidate) && candidate.length > 0) {
        openHacks = candidate;
        break;
      }
    }
  } catch {
    throw new SourceFetchError(source.endpointUrl, 'Failed to parse Devfolio JSON payload', 'PARSE_ERROR');
  }

  if (openHacks.length === 0) {
    throw new SourceFetchError(source.endpointUrl, 'Devfolio returned 0 open hackathons', 'EMPTY_RESPONSE');
  }

  const items: RawOpportunityItem[] = [];
  for (const h of openHacks) {
    const title = sanitizeText(h.name, 200);
    const slug = sanitizeText(h.slug, 120);
    if (!title || !slug) continue;

    const applyUrl = `https://${slug}.devfolio.co/`;
    const endsAt = parseSafeDate(h.ends_at);
    const startsAt = parseSafeDate(h.starts_at);
    const isOnline = Boolean(h.is_online);

    items.push({
      title,
      organization: 'Devfolio Community Hackathon',
      organizationDescription: 'Live hackathon listed on Devfolio.',
      category: 'hackathon',
      subCategory: isOnline ? 'Online Hackathon' : 'In-Person Hackathon',
      eligibleCampuses: ['ALL'],
      eligibleBranches: inferBranchesFromText(title),
      eligibleYears: ['ALL'],
      qualificationRequirements: ['Open to university students & builders (check hackathon rules)'],
      requiredSkills: ['Software Development', 'Problem Solving'],
      salaryOrStipend: 'Prizes & Swags (see Devfolio)',
      isPaid: false,
      workMode: isOnline ? 'Remote' : 'On-site',
      location: isOnline ? 'Online / Pan India' : 'India',
      stateUT: 'All India',
      govType: 'Private',
      applicationOpeningDate: startsAt || undefined,
      applicationDeadline: endsAt || UNKNOWN_DEADLINE_DATE(),
      unknownDeadline: !endsAt,
      requiredDocuments: [],
      officialNotificationUrl: applyUrl,
      officialApplyUrl: applyUrl,
      originalSourceUrl: source.endpointUrl,
      sourceName: source.name,
    });
  }

  return items;
}

// ── 3. Internshala Structured Internship Cards ───────────────────────────────

export async function fetchInternshalaInternships(
  source: IOpportunitySourceDocument
): Promise<RawOpportunityItem[]> {
  await politeDelay();
  const resp = await fetchUrl(source.endpointUrl);
  const html = typeof resp.data === 'string' ? resp.data : '';
  const $ = cheerio.load(html);
  const cards = $('.individual_internship');

  if (cards.length === 0) {
    throw new SourceFetchError(source.endpointUrl, 'Internshala returned 0 internship cards', 'UNSUPPORTED');
  }

  const items: RawOpportunityItem[] = [];
  cards.slice(0, 20).each((_idx, el) => {
    const card = $(el);
    const title = sanitizeText(card.find('.job-internship-name, .profile, h3.job-internship-name').first().text(), 180);
    const company = sanitizeText(card.find('.company-name').first().text(), 140);
    const locationRaw = sanitizeText(card.find('.locations a, .location_link, .locations').first().text(), 100) || 'India';
    const stipendRaw = sanitizeText(card.find('.stipend').first().text(), 80) || 'Refer to listing';
    const relHref = card.attr('data-href') || card.find('a.job-title-href').attr('href') || '';
    const applyUrl = relHref.startsWith('http')
      ? relHref
      : relHref
      ? `https://internshala.com${relHref.startsWith('/') ? '' : '/'}${relHref}`
      : '';

    if (!title || !company || !isValidHttpUrl(applyUrl)) return;

    const isRemote = /work from home|remote/i.test(locationRaw);
    const isUnpaid = /unpaid/i.test(stipendRaw);
    const branches = inferBranchesFromText(`${title} ${source.name}`);

    items.push({
      title: `${title} Intern`,
      organization: company,
      organizationDescription: `Internship listing from ${company} via Internshala.`,
      category: 'internship',
      subCategory: branches.includes('ECE') ? 'ECE / Hardware' : 'Engineering',
      eligibleCampuses: ['ALL'],
      eligibleBranches: branches,
      eligibleYears: ['B.Tech-2', 'B.Tech-3', 'B.Tech-4'],
      qualificationRequirements: ['Engineering students (check Internshala listing for skills & duration)'],
      requiredSkills: [],
      salaryOrStipend: stipendRaw,
      isPaid: !isUnpaid,
      workMode: isRemote ? 'Remote' : 'On-site',
      location: locationRaw,
      stateUT: 'All India',
      govType: 'Private',
      applicationDeadline: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      unknownDeadline: true,
      requiredDocuments: ['Resume'],
      officialNotificationUrl: applyUrl,
      officialApplyUrl: applyUrl,
      originalSourceUrl: source.endpointUrl,
      sourceName: source.name,
    });
  });

  return items;
}

// ── 4. Remotive & Arbeitnow Public Job APIs ──────────────────────────────────

export async function fetchRemotiveJobs(
  source: IOpportunitySourceDocument
): Promise<RawOpportunityItem[]> {
  await politeDelay();
  const data = await fetchJson<any>(source.endpointUrl);
  const jobs: any[] = data?.jobs || [];
  if (!Array.isArray(jobs) || jobs.length === 0) {
    throw new SourceFetchError(source.endpointUrl, 'Remotive API returned 0 jobs', 'EMPTY_RESPONSE');
  }

  return jobs
    .filter((j) => {
      const loc = String(j.candidate_required_location || '').toLowerCase();
      return !loc || loc.includes('worldwide') || loc.includes('anywhere') || loc.includes('india') || loc.includes('apac');
    })
    .slice(0, 15)
    .map((j) => ({
      title: sanitizeText(j.title, 200),
      organization: sanitizeText(j.company_name || 'Tech Company', 140),
      organizationDescription: sanitizeText(j.category || 'Remote Software Engineering', 180),
      category: 'private-job' as const,
      subCategory: sanitizeText(j.category, 60),
      eligibleCampuses: ['ALL'],
      eligibleBranches: inferBranchesFromText(`${j.title} ${(j.tags || []).join(' ')}`),
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: ['Check role requirements on official job post'],
      requiredSkills: Array.isArray(j.tags) ? j.tags.slice(0, 6).map((t: any) => sanitizeText(t, 40)) : [],
      salaryOrStipend: sanitizeText(j.salary, 80) || 'Competitive / Not disclosed',
      isPaid: true,
      workMode: 'Remote' as const,
      location: sanitizeText(j.candidate_required_location, 80) || 'Remote (India / Worldwide)',
      stateUT: 'All India',
      govType: 'Private' as const,
      publishedDate: parseSafeDate(j.publication_date) || undefined,
      applicationDeadline: UNKNOWN_DEADLINE_DATE(),
      unknownDeadline: true,
      requiredDocuments: ['Resume'],
      officialNotificationUrl: j.url,
      officialApplyUrl: j.url,
      originalSourceUrl: source.endpointUrl,
      sourceName: source.name,
    }))
    .filter((item) => Boolean(item.title && isValidHttpUrl(item.officialApplyUrl)));
}

export async function fetchArbeitnowJobs(
  source: IOpportunitySourceDocument
): Promise<RawOpportunityItem[]> {
  await politeDelay();
  const data = await fetchJson<any>(source.endpointUrl);
  const jobs: any[] = data?.data || [];
  if (!Array.isArray(jobs) || jobs.length === 0) {
    throw new SourceFetchError(source.endpointUrl, 'Arbeitnow API returned 0 jobs', 'EMPTY_RESPONSE');
  }

  return jobs
    .filter((j) => Boolean(j.remote))
    .slice(0, 12)
    .map((j) => ({
      title: sanitizeText(j.title, 200),
      organization: sanitizeText(j.company_name || 'Tech Employer', 140),
      organizationDescription: 'Remote engineering role fetched from Arbeitnow public job feed.',
      category: 'private-job' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: inferBranchesFromText(`${j.title} ${(j.tags || []).join(' ')}`),
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: ['Refer to official job posting'],
      requiredSkills: Array.isArray(j.tags) ? j.tags.slice(0, 6).map((t: any) => sanitizeText(t, 40)) : [],
      salaryOrStipend: 'Not disclosed',
      isPaid: true,
      workMode: 'Remote' as const,
      location: 'Remote',
      stateUT: 'All India',
      govType: 'Private' as const,
      publishedDate: j.created_at ? new Date(j.created_at * 1000) : undefined,
      applicationDeadline: UNKNOWN_DEADLINE_DATE(),
      unknownDeadline: true,
      requiredDocuments: ['Resume'],
      officialNotificationUrl: j.url,
      officialApplyUrl: j.url,
      originalSourceUrl: source.endpointUrl,
      sourceName: source.name,
    }))
    .filter((item) => Boolean(item.title && isValidHttpUrl(item.officialApplyUrl)));
}

// ── 5. Generic RSS / Atom Feed Fetcher ───────────────────────────────────────

export async function fetchRssFeedOpportunities(
  source: IOpportunitySourceDocument
): Promise<RawOpportunityItem[]> {
  await politeDelay();
  const feed = await rssParser.parseURL(source.endpointUrl);
  const entries = feed?.items || [];

  if (entries.length === 0) {
    throw new SourceFetchError(source.endpointUrl, 'RSS feed returned 0 entries', 'EMPTY_RESPONSE');
  }

  const items: RawOpportunityItem[] = [];
  for (const entry of entries.slice(0, 20)) {
    const title = sanitizeText(entry.title, 200);
    const link = entry.link || '';
    if (!title || !isValidHttpUrl(link)) continue;

    items.push({
      title,
      organization: sanitizeText(entry.creator || feed.title || source.name, 140),
      organizationDescription: sanitizeText(entry.contentSnippet, 220) || `Published via ${source.name}`,
      category: (source.category as RawOpportunityItem['category']) || 'private-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: inferBranchesFromText(`${title} ${entry.contentSnippet || ''}`),
      eligibleYears: ['ALL'],
      qualificationRequirements: ['Refer to official announcement link'],
      requiredSkills: [],
      salaryOrStipend: 'Not specified',
      isPaid: true,
      workMode: 'Remote',
      location: source.stateUT || 'All India',
      stateUT: source.stateUT || 'All India',
      govType: source.govType || 'Private',
      publishedDate: parseSafeDate(entry.pubDate || entry.isoDate) || undefined,
      applicationDeadline: UNKNOWN_DEADLINE_DATE(),
      unknownDeadline: true,
      requiredDocuments: [],
      officialNotificationUrl: link,
      officialApplyUrl: link,
      originalSourceUrl: source.endpointUrl,
      sourceName: source.name,
    });
  }

  return items;
}

