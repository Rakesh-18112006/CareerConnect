import crypto from 'crypto';
import { Request, Response } from 'express';
import { OpportunityCollectorService } from '../services/opportunityCollector';

const isAuthorizedCronRequest = (req: Request): boolean => {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    // Allow unauthenticated cron triggers only in non-production local environments
    return process.env.NODE_ENV !== 'production';
  }

  const authHeader = req.headers.authorization || '';
  const expected = `Bearer ${cronSecret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

export const runSyncCron = async (req: Request, res: Response): Promise<void> => {
  if (!isAuthorizedCronRequest(req)) {
    res.status(401).json({ success: false, message: 'Unauthorized cron invocation' });
    return;
  }

  if (OpportunityCollectorService.isSyncRunning()) {
    res.status(200).json({ success: true, skipped: true, message: 'Collection cycle already in progress' });
    return;
  }

  try {
    await OpportunityCollectorService.runCollectionCycle(false);
    res.status(200).json({ success: true, message: 'Scheduled opportunity collection cycle completed' });
  } catch (err: any) {
    console.error('[CronSync] Error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Cron sync failed' });
  }
};

export const runDeadlinesCron = async (req: Request, res: Response): Promise<void> => {
  if (!isAuthorizedCronRequest(req)) {
    res.status(401).json({ success: false, message: 'Unauthorized cron invocation' });
    return;
  }

  try {
    await OpportunityCollectorService.checkAndExpireDeadlines();
    await OpportunityCollectorService.sendUpcomingDeadlineReminders();
    res.status(200).json({ success: true, message: 'Scheduled deadline check and reminders completed' });
  } catch (err: any) {
    console.error('[CronDeadlines] Error:', err);
    res.status(500).json({ success: false, message: err?.message || 'Cron deadline check failed' });
  }
};
