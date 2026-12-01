import './config/env';
import express, { Application, NextFunction, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes';
import studentRoutes from './routes/studentRoutes';
import opportunityRoutes from './routes/opportunityRoutes';
import roadmapRoutes from './routes/roadmapRoutes';
import resumeRoutes from './routes/resumeRoutes';
import aiRoutes from './routes/aiRoutes';
import notificationRoutes from './routes/notificationRoutes';
import systemRoutes from './routes/systemRoutes';
import adminRoutes from './routes/adminRoutes';
import certificateRoutes from './routes/certificateRoutes';
import cronRoutes from './routes/cronRoutes';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import { connectDatabase } from './config/db';
import { ensureSeeded } from './seed/seed';

const app: Application = express();

// Trust Vercel / reverse proxy headers for accurate client IP & rate limiting
app.set('trust proxy', 1);

// Security Middleware
app.use(helmet({
  crossOriginResourcePolicy: false,
}));

const normalizeOrigin = (url?: string): string | null => {
  if (!url) return null;
  return url.trim().replace(/\/+$/, '');
};

const getAllowedOrigins = (): Set<string> => {
  const origins = new Set<string>([
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
  ]);

  if (process.env.CLIENT_URL) {
    for (const raw of process.env.CLIENT_URL.split(',')) {
      const normalized = normalizeOrigin(raw);
      if (normalized) origins.add(normalized);
    }
  }

  for (const vercelHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    const cleanHost = vercelHost?.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (cleanHost) origins.add(`https://${cleanHost}`);
  }

  return origins;
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }
      const allowedOrigins = getAllowedOrigins();
      const normalizedOrigin = normalizeOrigin(origin);
      if (normalizedOrigin && allowedOrigins.has(normalizedOrigin)) {
        return callback(null, true);
      }
      if (process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));

// Health check endpoints (both /health and /api/health)
const healthHandler = (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'UP',
    service: 'RGUKT Career Connect Backend',
    environment: process.env.NODE_ENV || 'development',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
};
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

// Ensure persistent DB connection (and cold-start auto-seed) before handling /api routes
app.use('/api', async (req: Request, res: Response, next: NextFunction) => {
  if (req.path === '/health') {
    return next();
  }
  try {
    await connectDatabase();
    if (process.env.NODE_ENV !== 'test' && process.env.AUTO_SEED_ON_BOOT !== 'false') {
      await ensureSeeded();
    }
    next();
  } catch (err: any) {
    console.error('[App] Database initialization error:', err?.message || err);
    res.status(503).json({
      success: false,
      message: err?.message || 'Database service is temporarily unavailable.',
    });
  }
});

// Apply rate limiter to /api
app.use('/api', apiLimiter);

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/roadmaps', roadmapRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/cron', cronRoutes);

// 404 Catch-All
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `API endpoint '${req.method} ${req.originalUrl}' not found.`,
  });
});

// Centralized Error Handling
app.use(errorHandler);

export default app;

