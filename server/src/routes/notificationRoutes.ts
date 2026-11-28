import { Router } from 'express';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  streamNotifications,
  getAlertPreferences,
  updateAlertPreferences,
} from '../controllers/notificationController';
import { authenticateStudent } from '../middleware/authMiddleware';

const router = Router();

// Allow token via query param for EventSource SSE connections
router.use((req, _res, next) => {
  if (!req.headers.authorization && typeof req.query.token === 'string') {
    req.headers.authorization = `Bearer ${req.query.token}`;
  }
  next();
});

router.use(authenticateStudent);

router.get('/', getNotifications);
router.get('/preferences', getAlertPreferences);
router.put('/preferences', updateAlertPreferences);
router.get('/stream', streamNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', markNotificationRead);
router.delete('/:id', deleteNotification);

export default router;

