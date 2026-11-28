import { Router } from 'express';
import { getSystemStatus, getCampusesConfig, verifyEmailConnection } from '../controllers/systemController';
import { Announcement } from '../models/Announcement';

const router = Router();

router.get('/status', getSystemStatus);
router.get('/campuses', getCampusesConfig);
router.get('/verify-email', verifyEmailConnection);
router.get('/announcements', async (_req, res) => {
  try {
    const announcements = await Announcement.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
    res.json({ success: true, announcements });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;

