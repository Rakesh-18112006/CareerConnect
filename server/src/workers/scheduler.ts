import cron from 'node-cron';
import { OpportunityCollectorService } from '../services/opportunityCollector';
import { OpportunitySource } from '../models/OpportunitySource';

export const startBackgroundWorkers = (): void => {
  const syncSchedule = process.env.SYNC_CRON_SCHEDULE || '0 */2 * * *'; // Check due sources every 2 hours
  const isEnabled = process.env.ENABLE_BACKGROUND_SYNC !== 'false';

  if (!isEnabled) {
    console.log('[Scheduler] Background sync worker disabled via environment variables.');
    return;
  }

  console.log(`[Scheduler] ⏰ Initializing automated opportunity collector on schedule: ${syncSchedule}`);

  // Periodic collection job (OpportunityCollectorService enforces its own mutex lock)
  cron.schedule(syncSchedule, async () => {
    if (OpportunityCollectorService.isSyncRunning()) {
      console.log('[Scheduler] Previous collection job is still running. Skipping iteration.');
      return;
    }

    try {
      console.log('[Scheduler] ⏰ Triggering scheduled opportunity collection cycle...');
      await OpportunityCollectorService.runCollectionCycle(false);
    } catch (err: any) {
      console.error('[Scheduler] Error during scheduled sync:', err.message);
    }
  });

  // Daily midnight job to automatically check and expire deadlines & send deadline reminders
  cron.schedule('0 0 * * *', async () => {
    try {
      console.log('[Scheduler] 🌙 Midnight deadline check executing...');
      await OpportunityCollectorService.checkAndExpireDeadlines();
      await OpportunityCollectorService.sendUpcomingDeadlineReminders();
    } catch (err: any) {
      console.error('[Scheduler] Error checking deadlines:', err.message);
    }
  });

  // Startup catch-up: if any active non-manual sources have never been checked or are overdue, sync once after 12s
  setTimeout(async () => {
    try {
      const now = new Date();
      const dueCount = await OpportunitySource.countDocuments({
        isActive: true,
        sourceType: { $ne: 'manual' },
        $or: [
          { lastFetchAttemptAt: { $exists: false } },
          { lastFetchAttemptAt: null },
          { nextScheduledCheck: { $lte: now } },
        ],
      });
      if (dueCount > 0 && !OpportunityCollectorService.isSyncRunning()) {
        console.log(`[Scheduler] 🚀 Startup catch-up: ${dueCount} active sources due for collection. Running initial sync...`);
        await OpportunityCollectorService.runCollectionCycle(false);
      }
    } catch (err: any) {
      console.error('[Scheduler] Startup catch-up check failed:', err.message);
    }
  }, 12_000).unref();

  console.log('✅ [Scheduler] Background cron workers successfully armed.');
};

