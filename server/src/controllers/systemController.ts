import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Opportunity } from '../models/Opportunity';
import { OpportunitySource } from '../models/OpportunitySource';
import { CollectionLog } from '../models/CollectionLog';
import { CAMPUS_CONFIGS } from '../../../shared/types';
import { getTransporterStatus, verifyTransporter } from '../services/emailService';

export const getSystemStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const [totalActiveOpps, totalExpiredOpps, totalSources, recentLogs] = await Promise.all([
      Opportunity.countDocuments({ verificationStatus: { $ne: 'Expired' } }),
      Opportunity.countDocuments({ verificationStatus: 'Expired' }),
      OpportunitySource.countDocuments({ isActive: true }),
      CollectionLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    ]);

    const sources = await OpportunitySource.find().lean();

    const isAIKeySet = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== '');
    const emailStatus = getTransporterStatus();

    res.status(200).json({
      success: true,
      system: {
        platform: 'RGUKT Career Connect Full-Stack Engine',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString(),
        aiIntegration: {
          provider: 'Google Gemini (gemini-1.5-flash)',
          status: isAIKeySet ? 'Configured & Active' : 'Awaiting credentials (fallback active)',
        },
        emailIntegration: {
          provider: emailStatus.configured ? `SMTP Gateway (${emailStatus.host}:${emailStatus.port})` : 'Development Simulated Transport',
          status: emailStatus.configured
            ? (emailStatus.verified ? 'Configured & Verified' : 'Configured (Awaiting verification)')
            : 'Development Simulated (Logged to server session)',
          host: emailStatus.host,
          port: emailStatus.port,
          secure: emailStatus.secure,
          authUser: emailStatus.authUserMasked,
          fromAddress: emailStatus.fromAddress,
          isSimulated: emailStatus.isSimulated,
        },
        database: {
          engine: 'MongoDB',
          status: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        },
        campusesSupported: Object.keys(CAMPUS_CONFIGS),
        metrics: {
          activeOpportunities: totalActiveOpps,
          expiredOpportunities: totalExpiredOpps,
          activeOfficialSources: totalSources,
        },
        sources,
        recentCollectionLogs: recentLogs,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to retrieve system status' });
  }
};

export const verifyEmailConnection = async (req: Request, res: Response): Promise<void> => {
  try {
    const status = await verifyTransporter();
    res.status(status.verified || status.isSimulated ? 200 : 502).json({
      success: status.verified,
      emailStatus: status,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error executing SMTP transporter verification',
      error: error.message,
    });
  }
};

export const getCampusesConfig = async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    campuses: CAMPUS_CONFIGS,
  });
};

