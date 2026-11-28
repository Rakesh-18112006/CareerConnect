import './config/env';
import http from 'http';
import app from './app';
import { connectDatabase, disconnectDatabase } from './config/db';
import { startBackgroundWorkers } from './workers/scheduler';
import { seedDatabaseIfEmpty } from './seed/seed';
import { verifyTransporter } from './services/emailService';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    console.log('------------------------------------------------------------');
    console.log('   🚀 RGUKT CAREER CONNECT - SERVER INITIALIZATION');
    console.log('------------------------------------------------------------');

    // 1. Connect Database (MongoDB Atlas / persistent MongoDB)
    await connectDatabase();

    // 2. Auto-seed realistic RGUKT opportunities and roadmaps if empty
    await seedDatabaseIfEmpty();

    // 3. Launch automated background workers (cron jobs for collector & expiration)
    startBackgroundWorkers();

    // 4. Verify email transport configuration
    await verifyTransporter();

    // 5. Start HTTP Server
    const server = http.createServer(app);
    server.listen(PORT, () => {
      console.log(`\n✅ RGUKT Career Connect Server running on: http://localhost:${PORT}`);
      console.log(`📊 Health Endpoint: http://localhost:${PORT}/health`);
      console.log(`🌐 System Status: http://localhost:${PORT}/api/system/status\n`);
    });

    let isShuttingDown = false;
    const shutdown = async (signal: string) => {
      if (isShuttingDown) return;
      isShuttingDown = true;
      console.log(`\n[Process] Received ${signal}. Gracefully shutting down...`);

      const forceExitTimer = setTimeout(() => {
        console.warn('[Process] Shutdown timed out after 5000ms. Forcing process exit.');
        process.exit(1);
      }, 5000);
      forceExitTimer.unref();

      server.close(async () => {
        console.log('[Process] HTTP server closed.');
        try {
          await disconnectDatabase();
          console.log('[Process] Graceful shutdown complete.');
          process.exit(0);
        } catch (dbErr: any) {
          console.error('[Process] Error closing database connection:', dbErr.message);
          process.exit(1);
        }
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error: any) {
    console.error('❌ [Server] Fatal error during startup:', error.message);
    process.exit(1);
  }
};

startServer();

