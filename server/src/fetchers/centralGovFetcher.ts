/**
 * centralGovFetcher.ts
 * Fetches recruitment notices from Central Government portals:
 * ISRO, BEL, ECIL, DRDO, BARC, NTPC, PGCIL, GAIL, ONGC, NHPC,
 * Indian Railways RRB, UPSC, SSC, NCS
 *
 * Rules:
 * - Never fabricates opportunities, deadlines, or URLs
 * - Throws SourceFetchError on network failures
 * - Throws SourceFetchError(code='UNSUPPORTED') if page has no parseable recruitment content
 * - Uses unknownDeadline:true + sentinel date for missing deadlines
 */

import * as cheerio from 'cheerio';
const { load } = cheerio;

import { fetchUrl, politeDelay, SourceFetchError } from '../utils/httpFetcher';
import type { RawOpportunityItem } from '../services/opportunityCollector';

// ── Shared defaults ──────────────────────────────────────────────────────────

const UNKNOWN_DEADLINE_DATE = (): Date =>
  new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000);

const DEFAULT_BRANCHES = ['ECE', 'CSE', 'EEE', 'ME', 'CE'];

function unknownDeadlineFields() {
  return { applicationDeadline: UNKNOWN_DEADLINE_DATE(), unknownDeadline: true as const };
}

function tryParseDeadline(raw: string): Date | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[^a-zA-Z0-9\s\-/,]/g, '').trim();
  if (!cleaned) return null;
  const d = new Date(cleaned);
  return isNaN(d.getTime()) ? null : d;
}

/** Cheerio's Element type is a union; tagName only exists on tag nodes. */
function elTagName(el: unknown): string {
  return (el as any).tagName ?? (el as any).name ?? '';
}

function isSpaShell(html: string): boolean {
  const lc = html.toLowerCase();
  const bodyMatch = lc.match(/<body[^>]*>([\s\S]*?)<\/body>/);
  if (!bodyMatch) return true;
  const bodyText = bodyMatch[1].replace(/<[^>]+>/g, '').trim();
  return bodyText.length < 200;
}

function assertHasContent(html: string, url: string): void {
  if (!html || html.trim().length < 100) {
    throw new SourceFetchError(url, 'Empty or near-empty response body', 'EMPTY_RESPONSE');
  }
}

// ── ISRO ─────────────────────────────────────────────────────────────────────

async function fetchISRO(): Promise<RawOpportunityItem[]> {
  const url = 'https://www.isro.gov.in/Careers.html';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  // ISRO lists notifications in a table / list with anchor links
  $('table tr, .notice-list li, .career-list li, article').each((_i, el) => {
    const text = $(el).text().trim();
    if (!text || text.length < 10) return;

    const link = $(el).find('a').first();
    const title = link.text().trim() || text.substring(0, 120).trim();
    if (!title || title.toLowerCase().includes('advertisement') === false &&
        !/(scientist|engineer|recruitment|vacancy|notification|post|position)/i.test(title)) return;

    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://www.isro.gov.in${href}` : url;

    // Try to find a deadline in the row text
    const deadlineMatch = text.match(
      /(?:last\s+date|closing\s+date|deadline)[:\s]+([A-Za-z0-9\s,\-/]+)/i
    );
    const deadlineRaw = deadlineMatch ? deadlineMatch[1].trim() : '';
    const parsedDeadline = deadlineRaw ? tryParseDeadline(deadlineRaw) : null;

    items.push({
      title: title.substring(0, 200),
      organization: 'Indian Space Research Organisation (ISRO)',
      organizationDescription: 'Department of Space, Government of India.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: ['B.Tech in relevant branch with minimum 65% marks or 6.5 CGPA'],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl !== url ? notifUrl : 'https://www.isro.gov.in/Careers.html',
      originalSourceUrl: url,
      sourceName: 'ISRO ICRB Centralized Recruitment',
      stateUT: 'All India',
      govType: 'Central',
      requiredDocuments: [],
      ...(parsedDeadline && parsedDeadline > new Date()
        ? { applicationDeadline: parsedDeadline }
        : unknownDeadlineFields()),
    });
  });

  if (items.length === 0) {
    // Page loaded but no parseable recruitment rows — mark unsupported
    throw new SourceFetchError(
      url,
      'ISRO careers page has no parseable recruitment listing — site structure may have changed',
      'UNSUPPORTED'
    );
  }

  return items;
}

// ── BEL ──────────────────────────────────────────────────────────────────────

async function fetchBEL(): Promise<RawOpportunityItem[]> {
  const url = 'https://bel-india.in/careers';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('a').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacanc|notification|engineer|project|apprentice)/i.test(text)) return;
    const href = $(el).attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://bel-india.in${href}` : url;

    items.push({
      title: text.substring(0, 200) || 'BEL Recruitment Notification',
      organization: 'Bharat Electronics Limited (BEL)',
      organizationDescription: 'Navratna PSU under the Ministry of Defence, Government of India.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'BEL Recruitment Portal',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'BEL careers page has no parseable recruitment links', 'UNSUPPORTED');
  }

  return items;
}

// ── ECIL ─────────────────────────────────────────────────────────────────────

async function fetchECIL(): Promise<RawOpportunityItem[]> {
  const url = 'https://ecil.co.in/Recruitment.aspx';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  if (isSpaShell(html)) {
    throw new SourceFetchError(url, 'ECIL recruitment page is a JavaScript SPA shell — not statically parseable', 'UNSUPPORTED');
  }

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('table tr').each((_i, el) => {
    const cells = $(el).find('td');
    if (cells.length < 2) return;
    const title = cells.eq(0).text().trim() || cells.eq(1).text().trim();
    if (!title || !/(recruit|vacancy|notification|engineer|technical|apprentice)/i.test(title)) return;

    const link = $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://ecil.co.in/${href.replace(/^\//, '')}` : url;

    const deadlineCell = cells.eq(cells.length - 1).text().trim();
    const parsedDeadline = deadlineCell ? tryParseDeadline(deadlineCell) : null;

    items.push({
      title: title.substring(0, 200),
      organization: 'Electronics Corporation of India Limited (ECIL)',
      organizationDescription: 'Public sector undertaking under Department of Atomic Energy, GoI.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'Hyderabad / All India',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'ECIL Recruitment Portal',
      stateUT: 'Telangana',
      govType: 'Central',
      ...(parsedDeadline && parsedDeadline > new Date()
        ? { applicationDeadline: parsedDeadline }
        : unknownDeadlineFields()),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'ECIL recruitment page has no parseable rows', 'UNSUPPORTED');
  }

  return items;
}

// ── DRDO ─────────────────────────────────────────────────────────────────────

async function fetchDRDO(): Promise<RawOpportunityItem[]> {
  const url = 'https://www.drdo.gov.in/careers';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  // DRDO lists notices in anchor tags or list items
  $('a, li').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|scientist|engineer|ceptam|rat|apprentice)/i.test(text)) return;
    if (text.length < 10 || text.length > 300) return;

    const link = elTagName(el) === 'a' ? $(el) : $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://www.drdo.gov.in${href}` : url;

    items.push({
      title: text.substring(0, 200),
      organization: 'Defence Research and Development Organisation (DRDO)',
      organizationDescription: 'Under Ministry of Defence, Government of India.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'DRDO Recruitment',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'DRDO careers page has no parseable recruitment content', 'UNSUPPORTED');
  }

  return items;
}

// ── BARC ─────────────────────────────────────────────────────────────────────

async function fetchBARC(): Promise<RawOpportunityItem[]> {
  const url = 'https://barc.gov.in/recruitment/index.html';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('table tr, ul li, .content a').each((_i, el) => {
    const link = $(el).find('a').first().length ? $(el).find('a').first() : (elTagName(el) === 'a' ? $(el) : null);
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|stipendiary|scientist|engineer|oces|dgfs)/i.test(text)) return;

    const href = link?.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://barc.gov.in/${href.replace(/^\//, '')}` : url;

    items.push({
      title: text.substring(0, 200) || 'BARC Recruitment Notification',
      organization: 'Bhabha Atomic Research Centre (BARC)',
      organizationDescription: 'Premier nuclear research centre under Department of Atomic Energy, GoI.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'Mumbai / All India',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'BARC Recruitment',
      stateUT: 'Maharashtra',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'BARC recruitment page has no parseable content', 'UNSUPPORTED');
  }

  return items;
}

// ── NTPC ─────────────────────────────────────────────────────────────────────

async function fetchNTPC(): Promise<RawOpportunityItem[]> {
  const url = 'https://www.ntpccareers.net';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  if (isSpaShell(html)) {
    throw new SourceFetchError(url, 'NTPC careers site is a JavaScript SPA — content cannot be scraped without a browser', 'UNSUPPORTED');
  }

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('a').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|engineer|executive|apprentice)/i.test(text)) return;
    const href = $(el).attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://www.ntpccareers.net${href}` : url;

    items.push({
      title: text.substring(0, 200) || 'NTPC Recruitment Notification',
      organization: 'NTPC Limited',
      organizationDescription: 'Maharatna PSU — largest power utility in India under Ministry of Power, GoI.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'NTPC Careers',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'NTPC careers page has no parseable recruitment links', 'UNSUPPORTED');
  }

  return items;
}

// ── PGCIL ────────────────────────────────────────────────────────────────────

async function fetchPGCIL(): Promise<RawOpportunityItem[]> {
  const url = 'https://www.powergridindia.com/careers';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  if (isSpaShell(html)) {
    throw new SourceFetchError(url, 'PGCIL careers page rendered by JavaScript — not statically parseable', 'UNSUPPORTED');
  }

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('a, table tr').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|engineer|executive|apprentice|et\b)/i.test(text)) return;
    if (text.length < 10) return;

    const link = elTagName(el) === 'a' ? $(el) : $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://www.powergridindia.com${href}` : url;

    items.push({
      title: text.substring(0, 200),
      organization: 'Power Grid Corporation of India Limited (PGCIL)',
      organizationDescription: 'Navratna PSU under Ministry of Power, GoI.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'PGCIL Careers',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'PGCIL careers page has no parseable recruitment content', 'UNSUPPORTED');
  }

  return items;
}

// ── GAIL ─────────────────────────────────────────────────────────────────────

async function fetchGAIL(): Promise<RawOpportunityItem[]> {
  const url = 'https://gailonline.com/jobs-at-gail.html';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  if (isSpaShell(html)) {
    throw new SourceFetchError(url, 'GAIL jobs page is a JavaScript SPA shell — not statically parseable', 'UNSUPPORTED');
  }

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('a, table tr, li').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|engineer|executive|apprentice|gel\b|mt\b)/i.test(text)) return;
    if (text.length < 10) return;

    const link = elTagName(el) === 'a' ? $(el) : $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://gailonline.com/${href.replace(/^\//, '')}` : url;

    items.push({
      title: text.substring(0, 200),
      organization: 'GAIL (India) Limited',
      organizationDescription: 'Maharatna PSU under Ministry of Petroleum and Natural Gas, GoI.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'GAIL Careers',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'GAIL jobs page has no parseable recruitment content', 'UNSUPPORTED');
  }

  return items;
}

// ── ONGC ─────────────────────────────────────────────────────────────────────

async function fetchONGC(): Promise<RawOpportunityItem[]> {
  const url = 'https://ongcindia.com/wps/wcm/connect/en/career/';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  if (isSpaShell(html)) {
    throw new SourceFetchError(url, 'ONGC career page is a JavaScript SPA — not statically parseable', 'UNSUPPORTED');
  }

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('a, li, table tr').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|agt\b|et\b|engineer|apprentice)/i.test(text)) return;
    if (text.length < 10) return;

    const link = elTagName(el) === 'a' ? $(el) : $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://ongcindia.com${href}` : url;

    items.push({
      title: text.substring(0, 200),
      organization: 'Oil and Natural Gas Corporation Limited (ONGC)',
      organizationDescription: 'Maharatna PSU under Ministry of Petroleum and Natural Gas, GoI.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'ONGC Careers',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'ONGC career page has no parseable recruitment content', 'UNSUPPORTED');
  }

  return items;
}

// ── NHPC ─────────────────────────────────────────────────────────────────────

async function fetchNHPC(): Promise<RawOpportunityItem[]> {
  const url = 'https://www.nhpcindia.com/recruitment.aspx';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  if (isSpaShell(html)) {
    throw new SourceFetchError(url, 'NHPC recruitment page is a JavaScript SPA — not statically parseable', 'UNSUPPORTED');
  }

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('a, table tr, li').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|engineer|apprentice|trainee)/i.test(text)) return;
    if (text.length < 10) return;

    const link = elTagName(el) === 'a' ? $(el) : $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://www.nhpcindia.com/${href.replace(/^\//, '')}` : url;

    items.push({
      title: text.substring(0, 200),
      organization: 'NHPC Limited',
      organizationDescription: 'Mini Ratna PSU under Ministry of Power, GoI; hydroelectric power producer.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'NHPC Recruitment',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'NHPC recruitment page has no parseable content', 'UNSUPPORTED');
  }

  return items;
}

// ── Indian Railways RRB ───────────────────────────────────────────────────────

async function fetchRRB(): Promise<RawOpportunityItem[]> {
  const url = 'https://indianrailways.gov.in/railwayboard/view_section.jsp?lang=0&id=0,1,304,366,554';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('a, td, li').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|rrb|ntpc|group\s*[a-d]\b|notification|vacancy|apprentice|loco\s*pilot)/i.test(text)) return;
    if (text.length < 10 || text.length > 300) return;

    const link = elTagName(el) === 'a' ? $(el) : $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://indianrailways.gov.in${href}` : url;

    items.push({
      title: text.substring(0, 200),
      organization: 'Indian Railways / Railway Recruitment Board (RRB)',
      organizationDescription: 'Under Ministry of Railways, Government of India.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl !== url ? notifUrl : 'https://www.rrbapply.gov.in',
      originalSourceUrl: url,
      sourceName: 'Indian Railways RRB',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'Indian Railways page has no parseable RRB recruitment content', 'UNSUPPORTED');
  }

  return items;
}

// ── UPSC ─────────────────────────────────────────────────────────────────────

async function fetchUPSC(): Promise<RawOpportunityItem[]> {
  const url = 'https://upsc.gov.in/notice-board';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('table tr, li, .notice-item').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|advt|examination|ese\b|ies\b|ifs\b|cds\b|capf)/i.test(text)) return;
    if (text.length < 10) return;

    const link = $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://upsc.gov.in${href}` : url;

    // Try deadline from text
    const dlMatch = text.match(/(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})/);
    const parsedDeadline = dlMatch ? tryParseDeadline(dlMatch[0]) : null;

    items.push({
      title: (link.text().trim() || text).substring(0, 200),
      organization: 'Union Public Service Commission (UPSC)',
      organizationDescription: 'Constitutional body for civil services recruitment, Government of India.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: 'https://upsconline.nic.in',
      originalSourceUrl: url,
      sourceName: 'UPSC Recruitment Notices',
      stateUT: 'All India',
      govType: 'Central',
      ...(parsedDeadline && parsedDeadline > new Date()
        ? { applicationDeadline: parsedDeadline }
        : unknownDeadlineFields()),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'UPSC notice board has no parseable recruitment content', 'UNSUPPORTED');
  }

  return items;
}

// ── SSC ──────────────────────────────────────────────────────────────────────

async function fetchSSC(): Promise<RawOpportunityItem[]> {
  const url = 'https://ssc.gov.in/portal/notice-board';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('table tr, li, a').each((_i, el) => {
    const text = $(el).text().trim();
    if (!/(recruit|vacancy|notification|advt|cgl\b|chsl\b|mts\b|je\b|examination|post)/i.test(text)) return;
    if (text.length < 10) return;

    const link = elTagName(el) === 'a' ? $(el) : $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://ssc.gov.in${href}` : url;

    const dlMatch = text.match(/(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})/);
    const parsedDeadline = dlMatch ? tryParseDeadline(dlMatch[0]) : null;

    items.push({
      title: (link.text().trim() || text).substring(0, 200),
      organization: 'Staff Selection Commission (SSC)',
      organizationDescription: 'Central recruitment body for Group B and C posts in Government of India.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'As per government norms',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: 'https://ssc.gov.in',
      originalSourceUrl: url,
      sourceName: 'SSC Notifications',
      stateUT: 'All India',
      govType: 'Central',
      ...(parsedDeadline && parsedDeadline > new Date()
        ? { applicationDeadline: parsedDeadline }
        : unknownDeadlineFields()),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'SSC notice board has no parseable recruitment content', 'UNSUPPORTED');
  }

  return items;
}

// ── NCS ──────────────────────────────────────────────────────────────────────

async function fetchNCS(): Promise<RawOpportunityItem[]> {
  const url = 'https://www.ncs.gov.in/jobseeker/Jobs';
  const resp = await fetchUrl(url);
  const html: string = resp.data as string;
  assertHasContent(html, url);

  if (isSpaShell(html)) {
    throw new SourceFetchError(
      url,
      'NCS Portal is a React/JS SPA — job listings are loaded dynamically and cannot be scraped without a browser',
      'UNSUPPORTED'
    );
  }

  const $ = load(html);
  const items: RawOpportunityItem[] = [];

  $('.job-card, .job-item, [class*="job"], article, li').each((_i, el) => {
    const text = $(el).text().trim();
    if (!text || text.length < 15) return;

    const link = $(el).find('a').first();
    const href = link.attr('href') || '';
    const notifUrl = href.startsWith('http') ? href : href ? `https://www.ncs.gov.in${href}` : url;
    const title = link.text().trim() || text.substring(0, 120);

    items.push({
      title: title.substring(0, 200),
      organization: 'National Career Service (NCS) Portal',
      organizationDescription: 'Ministry of Labour and Employment, Government of India.',
      category: 'government-job',
      eligibleCampuses: ['ALL'],
      eligibleBranches: DEFAULT_BRANCHES,
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: [],
      requiredSkills: [],
      salaryOrStipend: 'Not specified',
      isPaid: true,
      workMode: 'On-site',
      location: 'All India / Various',
      requiredDocuments: [],
      officialNotificationUrl: notifUrl,
      officialApplyUrl: notifUrl,
      originalSourceUrl: url,
      sourceName: 'NCS Portal (National Career Service)',
      stateUT: 'All India',
      govType: 'Central',
      ...unknownDeadlineFields(),
    });
  });

  if (items.length === 0) {
    throw new SourceFetchError(url, 'NCS Portal has no statically parseable job listings', 'UNSUPPORTED');
  }

  return items;
}

// ── Main dispatcher ───────────────────────────────────────────────────────────

export async function fetchCentralGovOpportunities(sourceName: string): Promise<RawOpportunityItem[]> {
  await politeDelay();

  switch (sourceName) {
    case 'ISRO ICRB Centralized Recruitment':
      return fetchISRO();
    case 'BEL Recruitment Portal':
      return fetchBEL();
    case 'ECIL Recruitment Portal':
      return fetchECIL();
    case 'DRDO Recruitment':
      return fetchDRDO();
    case 'BARC Recruitment':
      return fetchBARC();
    case 'NTPC Careers':
      return fetchNTPC();
    case 'PGCIL Careers':
      return fetchPGCIL();
    case 'GAIL Careers':
      return fetchGAIL();
    case 'ONGC Careers':
      return fetchONGC();
    case 'NHPC Recruitment':
      return fetchNHPC();
    case 'Indian Railways RRB':
      return fetchRRB();
    case 'UPSC Recruitment Notices':
      return fetchUPSC();
    case 'SSC Notifications':
      return fetchSSC();
    case 'NCS Portal (National Career Service)':
      return fetchNCS();
    default:
      throw new SourceFetchError(
        '',
        `fetchCentralGovOpportunities: unknown source "${sourceName}"`,
        'UNKNOWN_SOURCE'
      );
  }
}
