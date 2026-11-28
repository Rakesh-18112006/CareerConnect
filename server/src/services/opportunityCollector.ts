import crypto from 'crypto';
import { Opportunity, IOpportunityDocument } from '../models/Opportunity';
import { OpportunitySource, IOpportunitySourceDocument } from '../models/OpportunitySource';
import { CollectionLog } from '../models/CollectionLog';
import { OpportunityChangeHistory } from '../models/OpportunityChangeHistory';
import { Notification } from '../models/Notification';
import { Student } from '../models/Student';
import { SavedOpportunity } from '../models/SavedOpportunity';
import { StudentAlertPreference } from '../models/StudentAlertPreference';
import { NotificationHub } from './notificationHub';
import { evaluateOpportunityEligibility } from './eligibilityService';
import { sendOpportunityAlertEmail } from './emailService';
import { fetchCentralGovOpportunities } from '../fetchers/centralGovFetcher';
import { fetchPublicPortalOpportunities } from '../fetchers/portalFetcher';
import {
  fetchArbeitnowJobs,
  fetchDevfolioHackathons,
  fetchInternshalaInternships,
  fetchRemotiveJobs,
  fetchRssFeedOpportunities,
  fetchUnstopOpportunities,
  isValidHttpUrl,
  sanitizeText,
} from '../fetchers/apiAndFeedFetcher';
import { SourceFetchError } from '../utils/httpFetcher';

const CENTRAL_GOV_SOURCES = new Set([
  'ISRO ICRB Centralized Recruitment',
  'BEL Recruitment Portal',
  'ECIL Recruitment Portal',
  'DRDO Recruitment',
  'BARC Recruitment',
  'NTPC Careers',
  'PGCIL Careers',
  'GAIL Careers',
  'ONGC Careers',
  'NHPC Recruitment',
  'Indian Railways RRB',
  'UPSC Recruitment Notices',
  'SSC Notifications',
  'NCS Portal (National Career Service)',
]);

export interface RawOpportunityItem {
  title: string;
  organization: string;
  organizationDescription?: string;
  category:
    | 'government-job'
    | 'private-job'
    | 'internship'
    | 'scholarship'
    | 'hackathon'
    | 'fellowship'
    | 'apprenticeship'
    | 'research'
    | 'training-certification'
    | 'competition-event'
    | 'startup-grant'
    | 'mentorship-exchange';
  subCategory?: string;
  domain?: string;
  eligibleCampuses?: string[];
  eligibleBranches?: string[];
  eligibleYears?: string[];
  qualificationRequirements: string[];
  requiredSkills: string[];
  salaryOrStipend: string;
  isPaid: boolean;
  duration?: string;
  workMode: 'On-site' | 'Remote' | 'Hybrid';
  location: string;
  applicationOpeningDate?: Date;
  applicationDeadline: Date;
  selectionProcedure?: string;
  requiredDocuments: string[];
  officialNotificationUrl?: string;
  officialApplyUrl: string;
  originalSourceUrl: string;
  sourceName: string;
  // Extended fields for India-wide aggregation
  stateUT?: string;
  govType?: 'Central' | 'State' | 'UT' | 'Private' | 'Research' | null;
  publishedDate?: Date;
  unknownDeadline?: boolean;
}

function normalizeUrlForHash(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.trim());
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'].forEach((k) =>
      u.searchParams.delete(k)
    );
    return `${u.origin.toLowerCase()}${u.pathname.replace(/\/+$/, '').toLowerCase()}${u.search}`;
  } catch {
    return rawUrl.toLowerCase().trim();
  }
}

// Generate deterministic deduplication hash
export const computeDeduplicationHash = (
  title: string,
  organization: string,
  officialApplyUrl: string
): string => {
  const normTitle = title.toLowerCase().replace(/\s+/g, ' ').trim();
  const normOrg = organization.toLowerCase().replace(/\s+/g, ' ').trim();
  const normUrl = normalizeUrlForHash(officialApplyUrl);
  const normalized = `${normTitle}|${normOrg}|${normUrl}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
};

export const computeItemContentHash = (item: RawOpportunityItem): string => {
  const payload = JSON.stringify({
    title: item.title,
    salaryOrStipend: item.salaryOrStipend,
    deadline: item.unknownDeadline ? 'unknown' : new Date(item.applicationDeadline).toISOString().split('T')[0],
    location: item.location,
    workMode: item.workMode,
    qualificationRequirements: item.qualificationRequirements,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
};

export class OpportunityCollectorService {
  private static isCycleRunning = false;

  public static isSyncRunning(): boolean {
    return this.isCycleRunning;
  }

  private static validateAndSanitizeItem(item: RawOpportunityItem): RawOpportunityItem | null {
    const title = sanitizeText(item.title, 220);
    const organization = sanitizeText(item.organization, 180);
    if (!title || title.length < 4 || !organization) return null;
    if (!isValidHttpUrl(item.officialApplyUrl)) return null;

    return {
      ...item,
      title,
      organization,
      organizationDescription: item.organizationDescription
        ? sanitizeText(item.organizationDescription, 400)
        : undefined,
      salaryOrStipend: sanitizeText(item.salaryOrStipend || 'Not specified', 120) || 'Not specified',
      location: sanitizeText(item.location || 'India', 120) || 'India',
    };
  }

  /**
   * Process and upsert a batch of opportunities collected from an official source
   */
  public static async processCollectedItems(
    source: IOpportunitySourceDocument,
    items: RawOpportunityItem[]
  ): Promise<{ added: number; updated: number; skipped: number; invalidRejected: number }> {
    let added = 0;
    let updated = 0;
    let skipped = 0;
    let invalidRejected = 0;

    const now = new Date();

    for (const rawItem of items) {
      const item = this.validateAndSanitizeItem(rawItem);
      if (!item) {
        invalidRejected++;
        continue;
      }

      const hash = computeDeduplicationHash(item.title, item.organization, item.officialApplyUrl);
      const itemContentHash = computeItemContentHash(item);

      // Check if opportunity is already past deadline
      const isExpired = !item.unknownDeadline && new Date(item.applicationDeadline) < now;
      const initialVerificationStatus = isExpired
        ? 'Expired'
        : 'Verified from official source';

      const existing = await Opportunity.findOne({ deduplicationHash: hash });

      if (!existing) {
        // Create new opportunity
        const created = await Opportunity.create({
          ...item,
          eligibleCampuses: item.eligibleCampuses || ['ALL'],
          eligibleBranches: item.eligibleBranches || ['ALL'],
          eligibleYears: item.eligibleYears || ['ALL'],
          deduplicationHash: hash,
          contentHash: itemContentHash,
          lastCheckedDate: now,
          lastUpdatedDate: now,
          verificationStatus: initialVerificationStatus,
          trustTier: 'Officially Verified',
          isVerified: true,
        });

        // Record creation history
        await OpportunityChangeHistory.create({
          opportunityId: created._id,
          changeType: 'CREATED',
          newValues: { title: created.title, deadline: created.applicationDeadline },
          notes: `Discovered and verified from ${source.name}`,
        });

        added++;

        // Notify matching students asynchronously
        this.notifyMatchingStudents(created).catch((err) =>
          console.error('[Collector] Error sending student notifications:', err.message)
        );
      } else {
        // Check for updates (deadline extension, content hash change, or reactivation)
        const deadlineChanged =
          !item.unknownDeadline &&
          new Date(existing.applicationDeadline).getTime() !==
            new Date(item.applicationDeadline).getTime();
        const contentChanged = Boolean(existing.contentHash && existing.contentHash !== itemContentHash);

        const previousValues: Record<string, any> = {};
        const newValues: Record<string, any> = {};

        if (deadlineChanged) {
          previousValues.applicationDeadline = existing.applicationDeadline;
          newValues.applicationDeadline = item.applicationDeadline;
        }
        if (contentChanged) {
          previousValues.salaryOrStipend = existing.salaryOrStipend;
          newValues.salaryOrStipend = item.salaryOrStipend;
        }

        if (deadlineChanged || contentChanged || (existing.verificationStatus === 'Expired' && !isExpired)) {
          existing.applicationDeadline = item.applicationDeadline;
          existing.unknownDeadline = Boolean(item.unknownDeadline);
          existing.salaryOrStipend = item.salaryOrStipend || existing.salaryOrStipend;
          existing.contentHash = itemContentHash;
          existing.lastUpdatedDate = now;
          existing.lastCheckedDate = now;
          existing.verificationStatus = isExpired ? 'Expired' : 'Updated';
          await existing.save();

          await OpportunityChangeHistory.create({
            opportunityId: existing._id,
            changeType: deadlineChanged ? 'DEADLINE_EXTENDED' : 'UPDATED',
            previousValues,
            newValues,
            notes: `Auto-updated via periodic sync from ${source.name}`,
          });

          updated++;
        } else {
          // Just touch lastCheckedDate
          existing.lastCheckedDate = now;
          await existing.save();
          skipped++;
        }
      }
    }

    return { added, updated, skipped, invalidRejected };
  }

  /**
   * Scan all active opportunities and mark expired ones automatically
   */
  public static async checkAndExpireDeadlines(): Promise<number> {
    const now = new Date();
    const expiredOpportunities = await Opportunity.find({
      applicationDeadline: { $lt: now },
      verificationStatus: { $ne: 'Expired' },
    });

    let count = 0;
    for (const opp of expiredOpportunities) {
      opp.verificationStatus = 'Expired';
      opp.lastUpdatedDate = now;
      await opp.save();

      await OpportunityChangeHistory.create({
        opportunityId: opp._id,
        changeType: 'EXPIRED',
        notes: `Application deadline ${opp.applicationDeadline.toISOString()} has passed.`,
      });

      count++;
    }

    if (count > 0) {
      console.log(`[Collector] 🕒 Automatically flagged ${count} opportunities as Expired.`);
    }

    return count;
  }

  private static async fetchSourceItems(
    source: IOpportunitySourceDocument
  ): Promise<{ items: RawOpportunityItem[]; newContentHash?: string }> {
    const url = source.endpointUrl;
    if (url.includes('unstop.com/api/')) {
      return { items: await fetchUnstopOpportunities(source) };
    }
    if (url.includes('devfolio.co/hackathons')) {
      return { items: await fetchDevfolioHackathons(source) };
    }
    if (url.includes('internshala.com/')) {
      return { items: await fetchInternshalaInternships(source) };
    }
    if (url.includes('remotive.com/api/')) {
      return { items: await fetchRemotiveJobs(source) };
    }
    if (url.includes('arbeitnow.com/api/')) {
      return { items: await fetchArbeitnowJobs(source) };
    }
    if (source.sourceType === 'rss-feed') {
      return { items: await fetchRssFeedOpportunities(source) };
    }
    if (CENTRAL_GOV_SOURCES.has(source.name)) {
      return { items: await fetchCentralGovOpportunities(source.name) };
    }
    const res = await fetchPublicPortalOpportunities(source);
    return { items: res.items, newContentHash: res.rawPageHash };
  }

  /**
   * Run automated sync across all active configured official sources
   */
  public static async runCollectionCycle(force = false, onlyFailed = false): Promise<void> {
    if (this.isCycleRunning) {
      console.log('[Collector] ⏳ Collection cycle already running. Skipping duplicate invocation.');
      return;
    }

    this.isCycleRunning = true;
    console.log(`[Collector] 🔄 Initiating automated opportunity collection cycle (force=${force}, onlyFailed=${onlyFailed})...`);
    const startTime = Date.now();
    const now = new Date();

    try {
      const sourceFilter: any = { isActive: true, sourceType: { $ne: 'manual' } };
      if (onlyFailed) {
        sourceFilter.$or = [{ consecutiveFailures: { $gt: 0 } }, { isUnsupported: true }];
      }
      const sources = await OpportunitySource.find(sourceFilter);

      if (sources.length === 0) {
        console.log('[Collector] No matching active sources registered in database.');
        return;
      }

      let sourcesChecked = 0;
      let totalFound = 0;
      let totalAdded = 0;
      let totalUpdated = 0;
      let totalSkipped = 0;
      let totalInvalidRejected = 0;
      let sourcesSucceeded = 0;
      let sourcesFailed = 0;
      let sourcesUnsupported = 0;

      for (const source of sources) {
        if (!force && !onlyFailed && source.nextScheduledCheck && source.nextScheduledCheck > now) {
          continue;
        }

        sourcesChecked++;
        const sourceStart = Date.now();
        source.lastFetchAttemptAt = new Date();

        try {
          console.log(`[Collector] Syncing source: ${source.name} (${source.endpointUrl})`);
          const { items: fetchedItems, newContentHash } = await this.fetchSourceItems(source);

          const result = await this.processCollectedItems(source, fetchedItems);
          const duration = Date.now() - sourceStart;

          source.lastSuccessfulSync = new Date();
          source.nextScheduledCheck = new Date(Date.now() + (source.checkIntervalHours || 12) * 3600 * 1000);
          if (newContentHash) source.lastContentHash = newContentHash;
          source.totalCollected += result.added;
          source.consecutiveFailures = 0;
          source.isUnsupported = false;
          source.unsupportedReason = undefined;
          source.lastError = undefined;
          await source.save();

          await CollectionLog.create({
            sourceName: source.name,
            sourceUrl: source.endpointUrl,
            recordsFound: fetchedItems.length,
            recordsAdded: result.added,
            recordsUpdated: result.updated,
            recordsExpired: 0,
            invalidRejected: result.invalidRejected,
            status: 'SUCCESS',
            executionDurationMs: duration,
          });

          totalFound += fetchedItems.length;
          totalAdded += result.added;
          totalUpdated += result.updated;
          totalSkipped += result.skipped;
          totalInvalidRejected += result.invalidRejected;
          sourcesSucceeded++;
        } catch (err: any) {
          const duration = Date.now() - sourceStart;
          const isUnsupported = err instanceof SourceFetchError && err.code === 'UNSUPPORTED';

          source.lastError = err.message;
          source.nextScheduledCheck = new Date(Date.now() + (source.checkIntervalHours || 24) * 3600 * 1000);

          if (isUnsupported) {
            source.isUnsupported = true;
            source.unsupportedReason = err.message;
            sourcesUnsupported++;
          } else {
            source.consecutiveFailures = (source.consecutiveFailures || 0) + 1;
            sourcesFailed++;
          }
          await source.save();

          await CollectionLog.create({
            sourceName: source.name,
            sourceUrl: source.endpointUrl,
            recordsFound: 0,
            recordsAdded: 0,
            recordsUpdated: 0,
            recordsExpired: 0,
            isUnsupportedRun: isUnsupported,
            status: isUnsupported ? 'UNSUPPORTED' : 'FAILED',
            errorMessage: err.message,
            executionDurationMs: duration,
          });
          console.warn(`[Collector] ⚠️ Source ${isUnsupported ? 'unsupported' : 'failed'} (${source.name}): ${err.message}`);
        }
      }

      // Run expiration check
      const expiredCount = await this.checkAndExpireDeadlines();
      const durationMs = Date.now() - startTime;

      await CollectionLog.create({
        sourceName: 'CYCLE_SUMMARY',
        sourceUrl: 'internal://scheduler',
        recordsFound: totalFound,
        recordsAdded: totalAdded,
        recordsUpdated: totalUpdated,
        recordsExpired: expiredCount,
        invalidRejected: totalInvalidRejected,
        status: sourcesFailed > 0 && sourcesSucceeded === 0 ? 'FAILED' : 'SUCCESS',
        executionDurationMs: durationMs,
        cycleStats: {
          sourcesChecked,
          sourcesSucceeded,
          sourcesFailed,
          sourcesUnsupported,
          opportunitiesDiscovered: totalFound,
          newlyInserted: totalAdded,
          updated: totalUpdated,
          duplicatesSkipped: totalSkipped,
          invalidRejected: totalInvalidRejected,
          expiredMarked: expiredCount,
          durationMs,
        },
      });

      console.log(
        `[Collector] ✅ Collection cycle finished in ${durationMs}ms. Checked: ${sourcesChecked}, Succeeded: ${sourcesSucceeded}, Failed: ${sourcesFailed}, Unsupported: ${sourcesUnsupported}, Added: ${totalAdded}, Updated: ${totalUpdated}, DuplicatesSkipped: ${totalSkipped}, Expired: ${expiredCount}`
      );
    } finally {
      this.isCycleRunning = false;
    }
  }

  /**
   * Asynchronously notify students whose branch, eligibility & alert preferences match
   * the newly discovered opportunity (prevents duplicate alerts and sends optional email alerts).
   */
  public static async notifyMatchingStudents(opp: IOpportunityDocument): Promise<number> {
    const query: any = { isActive: true, emailVerified: true };

    if (!opp.eligibleBranches.includes('ALL')) {
      query.branch = { $in: opp.eligibleBranches };
    }

    const targetStudents = await Student.find(query).limit(100);
    if (!targetStudents.length) return 0;

    const studentIds = targetStudents.map((s) => s._id);
    const prefsDocs = await StudentAlertPreference.find({ studentId: { $in: studentIds } }).lean();
    const prefsMap = new Map(prefsDocs.map((p) => [p.studentId.toString(), p]));

    const linkUrl = `/opportunities/${opp._id}`;
    const existingNotifs = await Notification.find({
      studentId: { $in: studentIds },
      linkUrl,
    }).select('studentId').lean();
    const alreadyNotified = new Set(existingNotifs.map((n) => n.studentId.toString()));

    let createdCount = 0;

    for (const student of targetStudents) {
      const sid = student._id.toString();
      if (alreadyNotified.has(sid)) continue;

      const elig = evaluateOpportunityEligibility(student as any, opp as any);
      if (!elig.eligible) continue;

      const prefs = prefsMap.get(sid);
      if (prefs) {
        if (prefs.inAppAlertsEnabled === false && prefs.emailAlertsEnabled === false) continue;
        if (prefs.alertCategories?.length && !prefs.alertCategories.includes(opp.category)) continue;
        if (prefs.jobTypePreference === 'Government' && opp.category === 'private-job') continue;
        if (prefs.jobTypePreference === 'Private' && opp.category === 'government-job') continue;
        if (prefs.workModePreference && prefs.workModePreference !== 'All' && opp.workMode !== prefs.workModePreference) {
          continue;
        }
      }

      if (!prefs || prefs.inAppAlertsEnabled !== false) {
        const notif = await Notification.create({
          studentId: student._id,
          title: `New ${opp.category.replace('-', ' ')}: ${opp.title}`,
          message: `${opp.organization} (${opp.eligibleBranches.join(', ')}) • ${opp.salaryOrStipend}.`,
          type: 'opportunity',
          opportunityName: opp.title,
          deadlineDate: opp.unknownDeadline ? undefined : opp.applicationDeadline,
          linkUrl,
          isRead: false,
        });
        NotificationHub.pushToStudent(sid, {
          type: 'new_notification',
          notification: notif,
        });
        createdCount++;
      }

      if (prefs?.emailAlertsEnabled) {
        sendOpportunityAlertEmail(student.email, student.fullName, {
          title: opp.title,
          organization: opp.organization,
          category: opp.category,
          eligibleBranches: opp.eligibleBranches,
          applicationDeadline: opp.applicationDeadline,
          unknownDeadline: opp.unknownDeadline,
          officialApplyUrl: opp.officialApplyUrl,
        }).catch(() => {});
      }
    }

    return createdCount;
  }

  /**
   * Check saved opportunities with deadlines within 72 hours and send reminder notifications
   */
  public static async sendUpcomingDeadlineReminders(): Promise<number> {
    const now = new Date();
    const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    const upcoming = await Opportunity.find({
      verificationStatus: { $ne: 'Expired' },
      unknownDeadline: { $ne: true },
      applicationDeadline: { $gte: now, $lte: inThreeDays },
    }).lean();

    if (!upcoming.length) return 0;

    let sent = 0;
    for (const opp of upcoming) {
      const savedBy = await SavedOpportunity.find({ opportunityId: opp._id }).lean();
      for (const s of savedBy) {
        const exists = await Notification.findOne({
          studentId: s.studentId,
          type: 'deadline',
          linkUrl: `/opportunities/${opp._id}`,
        });
        if (!exists) {
          const notif = await Notification.create({
            studentId: s.studentId,
            title: `Deadline Approaching: ${opp.title}`,
            message: `${opp.organization} deadline is on ${new Date(opp.applicationDeadline).toLocaleDateString('en-IN')}.`,
            type: 'deadline',
            opportunityName: opp.title,
            deadlineDate: opp.applicationDeadline,
            linkUrl: `/opportunities/${opp._id}`,
            isRead: false,
          });
          NotificationHub.pushToStudent(s.studentId.toString(), {
            type: 'new_notification',
            notification: notif,
          });
          sent++;
        }
      }
    }
    return sent;
  }

  /**
   * Helper returning realistic verified items for registered official portals
   */
  public static getOfficialFeedTestItems(sourceName: string): RawOpportunityItem[] {
    const futureDate = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

    const items: Record<string, RawOpportunityItem[]> = {
      'BEL Recruitment Portal': [
        {
          title: 'Project Engineer - VLSI & Embedded Systems',
          organization: 'Bharat Electronics Limited (BEL)',
          organizationDescription: 'Navratna PSU under the Ministry of Defence, Government of India.',
          category: 'government-job',
          eligibleCampuses: ['ALL'],
          eligibleBranches: ['ECE', 'EEE', 'CSE'],
          eligibleYears: ['B.Tech-4'],
          qualificationRequirements: ['B.Tech in ECE / EEE / CSE with First Class', 'Aggregate >= 65%'],
          requiredSkills: ['Verilog', 'Digital Design', 'Embedded C', 'Microcontrollers'],
          salaryOrStipend: '₹40,000 - ₹55,000 / month',
          isPaid: true,
          workMode: 'On-site',
          location: 'Machilipatnam / Hyderabad',
          applicationDeadline: futureDate(25),
          selectionProcedure: 'Written Test followed by Technical Interview at BEL Unit.',
          requiredDocuments: ['B.Tech Marks Memos', 'Provisional Certificate', 'ID Proof', 'Caste Certificate (if applicable)'],
          officialNotificationUrl: 'https://bel-india.in/careers',
          officialApplyUrl: 'https://bel-india.in/job-notifications/',
          originalSourceUrl: 'https://bel-india.in/careers',
          sourceName: 'BEL Recruitment Portal',
        },
      ],
      'ISRO ICRB Centralized Recruitment': [
        {
          title: 'Scientist / Engineer SC (Electronics & Computer Science)',
          organization: 'Indian Space Research Organisation (ISRO)',
          organizationDescription: 'Department of Space, Government of India.',
          category: 'government-job',
          eligibleCampuses: ['ALL'],
          eligibleBranches: ['ECE', 'CSE', 'ME'],
          eligibleYears: ['B.Tech-4'],
          qualificationRequirements: ['B.Tech in relevant branch with minimum 68.4% or 6.84 CGPA on 10 scale'],
          requiredSkills: ['Signal Processing', 'Data Structures', 'Embedded Systems', 'Control Systems'],
          salaryOrStipend: 'Level 10 (₹56,100 - ₹1,77,500 + DA & HRA)',
          isPaid: true,
          workMode: 'On-site',
          location: 'Bengaluru / Sriharikota',
          applicationDeadline: futureDate(30),
          selectionProcedure: 'Screening by GATE score / Written Exam followed by Interview.',
          requiredDocuments: ['Graduation Certificates', 'GATE Score Card (if required)', 'Photo', 'Signature'],
          officialNotificationUrl: 'https://isro.gov.in/Careers.html',
          officialApplyUrl: 'https://apps.isac.gov.in',
          originalSourceUrl: 'https://isro.gov.in/Careers.html',
          sourceName: 'ISRO ICRB Centralized Recruitment',
        },
      ],
      'AICTE Internship Enterprise Portal': [
        {
          title: 'Smart City IoT & Embedded Systems Intern',
          organization: 'Andhra Pradesh Urban Infrastructure / AICTE',
          organizationDescription: 'Government of Andhra Pradesh in collaboration with AICTE Internship Program.',
          category: 'internship',
          eligibleCampuses: ['ALL'],
          eligibleBranches: ['ECE', 'CSE', 'EEE', 'CE'],
          eligibleYears: ['B.Tech-2', 'B.Tech-3', 'B.Tech-4'],
          qualificationRequirements: ['Enrolled full-time student at recognized University in AP (RGUKT)'],
          requiredSkills: ['Python', 'Arduino/ESP32', 'Sensors', 'Basics of IoT'],
          salaryOrStipend: '₹12,000 / month',
          isPaid: true,
          duration: '3 Months',
          workMode: 'Hybrid',
          location: 'Vijayawada / Remote',
          applicationDeadline: futureDate(18),
          selectionProcedure: 'Portfolio and Resume review by AICTE evaluation committee.',
          requiredDocuments: ['College NOC / ID Card', 'Latest Grade Sheet', 'Resume'],
          officialNotificationUrl: 'https://internship.aicte-india.org',
          officialApplyUrl: 'https://internship.aicte-india.org/internship-details.php?id=smartcity-rgukt',
          originalSourceUrl: 'https://internship.aicte-india.org',
          sourceName: 'AICTE Internship Enterprise Portal',
        },
      ],
      'National Scholarship Portal (NSP)': [
        {
          title: 'Post Matric Scholarship for Technical & Professional Courses',
          organization: 'Ministry of Electronics and Information Technology / NSP',
          organizationDescription: 'Government of India national scholarship scheme.',
          category: 'scholarship',
          eligibleCampuses: ['ALL'],
          eligibleBranches: ['ALL'],
          eligibleYears: ['ALL'],
          qualificationRequirements: ['Parental annual income less than ₹2.5 Lakhs', 'Regular full-time student of RGUKT'],
          requiredSkills: ['Academic Excellence'],
          salaryOrStipend: '₹50,000 per annum towards fees and maintenance allowance',
          isPaid: true,
          workMode: 'Remote',
          location: 'All RGUKT Campuses',
          applicationDeadline: futureDate(45),
          selectionProcedure: 'State and Institute level physical document verification.',
          requiredDocuments: ['Income Certificate', 'Aadhaar Card', 'Bonafide Certificate', 'Bank Passbook'],
          officialNotificationUrl: 'https://scholarships.gov.in',
          officialApplyUrl: 'https://scholarships.gov.in/fresh/newstdRegfrmInstruction',
          originalSourceUrl: 'https://scholarships.gov.in',
          sourceName: 'National Scholarship Portal (NSP)',
        },
      ],
    };

    return items[sourceName] || [];
  }
}

