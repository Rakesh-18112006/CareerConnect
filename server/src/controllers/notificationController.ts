import { Response } from 'express';
import { Notification } from '../models/Notification';
import { StudentAlertPreference } from '../models/StudentAlertPreference';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { NotificationHub } from '../services/notificationHub';

export const streamNotifications = (req: AuthenticatedRequest, res: Response): void => {
  const studentId = req.student!._id.toString();

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  // Serverless functions on Vercel cannot hold long-lived SSE sockets; close cleanly after handshake
  if (process.env.VERCEL === '1') {
    res.write(`retry: 60000\ndata: ${JSON.stringify({ type: 'connected', mode: 'polling', timestamp: new Date().toISOString() })}\n\n`);
    res.end();
    return;
  }

  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`);
  NotificationHub.addClient(studentId, res);

  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    NotificationHub.removeClient(studentId, res);
  });
};

export const getNotifications = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const student = req.student!;
    const notifications = await Notification.find({ studentId: student._id })
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = await Notification.countDocuments({
      studentId: student._id,
      isRead: false,
    });

    res.status(200).json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve notifications' });
  }
};

export const markNotificationRead = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;

    await Notification.findOneAndUpdate(
      { _id: id, studentId: student._id },
      { isRead: true }
    );

    res.status(200).json({ success: true, message: 'Notification marked as read' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to mark notification as read' });
  }
};

export const markAllNotificationsRead = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    await Notification.updateMany({ studentId: student._id, isRead: false }, { isRead: true });

    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to mark notifications read' });
  }
};

export const deleteNotification = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const student = req.student!;
    const { id } = req.params;

    await Notification.findOneAndDelete({ _id: id, studentId: student._id });
    res.status(200).json({ success: true, message: 'Notification dismissed' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to dismiss notification' });
  }
};

export const getAlertPreferences = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    let prefs: any = await StudentAlertPreference.findOne({ studentId: req.student!._id }).lean();
    if (!prefs) {
      prefs = await StudentAlertPreference.create({ studentId: req.student!._id });
    }
    res.status(200).json({ success: true, preferences: prefs });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to load alert preferences' });
  }
};

export const updateAlertPreferences = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const {
      emailAlertsEnabled,
      inAppAlertsEnabled,
      preferredDomains,
      preferredLocations,
      jobTypePreference,
      workModePreference,
      alertCategories,
      graduationYear,
    } = req.body;

    const prefs = await StudentAlertPreference.findOneAndUpdate(
      { studentId: req.student!._id },
      {
        $set: {
          ...(typeof emailAlertsEnabled === 'boolean' ? { emailAlertsEnabled } : {}),
          ...(typeof inAppAlertsEnabled === 'boolean' ? { inAppAlertsEnabled } : {}),
          ...(Array.isArray(preferredDomains) ? { preferredDomains } : {}),
          ...(Array.isArray(preferredLocations) ? { preferredLocations } : {}),
          ...(jobTypePreference ? { jobTypePreference } : {}),
          ...(workModePreference ? { workModePreference } : {}),
          ...(Array.isArray(alertCategories) ? { alertCategories } : {}),
          ...(graduationYear !== undefined ? { graduationYear: Number(graduationYear) || undefined } : {}),
        },
      },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, preferences: prefs });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message || 'Failed to update alert preferences' });
  }
};

