import { Router } from 'express';
import { runSyncCron, runDeadlinesCron } from '../controllers/cronController';

const router = Router();

// Vercel Cron invokes endpoints via HTTP GET
router.get('/sync', runSyncCron);
router.post('/sync', runSyncCron);
router.get('/deadlines', runDeadlinesCron);
router.post('/deadlines', runDeadlinesCron);

export default router;
