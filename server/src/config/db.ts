import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoMemoryServer: MongoMemoryServer | null = null;

/**
 * Safely masks a MongoDB URI for logging (never exposes username or password)
 */
export const maskMongoUri = (rawUri?: string | null): string => {
  if (!rawUri) return '(not set)';
  // Replaces mongodb://user:pass@host or mongodb+srv://user:pass@host with masked credentials
  return rawUri.replace(/\/\/(.*?)@/, '//***:***@');
};

/**
 * Internal helper: Starts isolated in-memory MongoDB ONLY for automated test suites (NODE_ENV=test)
 */
const startTestMemoryServer = async (): Promise<string> => {
  if (mongoMemoryServer) {
    return mongoMemoryServer.getUri();
  }

  console.log('🧪 [DB] Starting isolated in-memory MongoDB instance for automated test execution...');
  try {
    mongoMemoryServer = await MongoMemoryServer.create({
      binary: {
        version: '5.0.22',
      },
      instance: {
        dbName: 'rgukt_career_connect_test',
        launchTimeout: 30000, // 30-second window to prevent Windows timeout errors
      },
    });

    const memoryUri = mongoMemoryServer.getUri();
    console.log(`✅ [DB] Test in-memory database running at: ${maskMongoUri(memoryUri)}`);
    return memoryUri;
  } catch (err: any) {
    console.error('❌ [DB] Failed to launch test in-memory database:', err.message);
    throw err;
  }
};

/**
 * Connects to MongoDB Atlas / persistent database.
 * NOTE: Automatic in-memory fallback is disabled for development and production
 * to guarantee that all student accounts, registrations, and application data persist.
 */
export const connectDatabase = async (): Promise<void> => {
  const uri = process.env.MONGODB_URI?.trim();
  const isTestEnv = process.env.NODE_ENV === 'test';

  // 1. In automated unit test mode, use isolated in-memory database unless an explicit TEST_MONGODB_URI is provided
  if (isTestEnv && !process.env.TEST_MONGODB_URI) {
    const memoryUri = await startTestMemoryServer();
    await mongoose.connect(memoryUri);
    return;
  }

  // 2. Production & Normal Development: MONGODB_URI is mandatory
  if (!uri) {
    const errorMsg = '❌ [DB] Fatal Configuration Error: MONGODB_URI is not set in .env. A persistent MongoDB Atlas connection is required to preserve student accounts.';
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  console.log(`[DB] Connecting to persistent MongoDB at: ${maskMongoUri(uri)}`);

  try {
    // Disable command buffering so queries fail immediately if disconnected rather than hanging 30s
    mongoose.set('bufferCommands', false);

    await mongoose.connect(uri, {
      serverSelectionTimeoutMS:15000,
      connectTimeoutMS:15000,
    });
    console.log(`✅ [DB] Successfully connected to persistent MongoDB database [${mongoose.connection.name || 'rgukt_career_connect'}]`);
  } catch (err: any) {
    const fullErrStr = `${err.message || ''} ${err.cause ? String(err.cause) : ''}`;
    const isTlsAlert80 =
      fullErrStr.includes('SSL alert number 80') ||
      fullErrStr.includes('ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR') ||
      fullErrStr.includes('tlsv1 alert internal error') ||
      fullErrStr.includes("IP that isn't whitelisted");

    if (isTlsAlert80) {
      console.error('\n================================================================');
      console.error('❌ [DB] MONGODB ATLAS TLS CONNECTION REJECTED (SSL Alert Number 80)');
      console.error('================================================================');
      console.error('📌 ROOT CAUSE: MongoDB Atlas rejected the TLS connection because your client IP');
      console.error('   is NOT whitelisted in the MongoDB Atlas Network Access list.');
      console.error('👉 HOW TO FIX IN 1 MINUTE:');
      console.error('   1. Open https://cloud.mongodb.com/ and select your cluster.');
      console.error('   2. In the left navigation, click "Network Access" under "Security".');
      console.error('   3. Click the "+ ADD IP ADDRESS" button.');
      console.error('   4. Click "ADD CURRENT IP ADDRESS" (or enter 0.0.0.0/0 for dev testing).');
      console.error('   5. Click "Confirm". Atlas takes ~30-60 seconds to deploy the rule.');
      console.error('================================================================\n');
    } else {
      console.error(`❌ [DB] Persistent MongoDB connection failed (${maskMongoUri(uri)}): ${err.message}`);
    }
    console.error('🚫 [DB] In-memory fallback is disabled to prevent student data loss. Halting startup.');
    throw new Error(
      isTlsAlert80
        ? 'MongoDB Atlas TLS Alert 80: IP Address not whitelisted. Please whitelist your IP in Atlas Network Access.'
        : `Database connection failed: ${err.message}. Please verify MONGODB_URI in your .env file.`
    );
  }
};

/**
 * Gracefully closes Mongoose and any test database instances
 */
export const disconnectDatabase = async (): Promise<void> => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('✅ [DB] Mongoose connection cleanly closed.');
    }
    if (mongoMemoryServer) {
      await mongoMemoryServer.stop();
      mongoMemoryServer = null;
      console.log('✅ [DB] Test in-memory database stopped.');
    }
  } catch (err: any) {
    console.error('❌ [DB] Error during database disconnect:', err.message);
  }
};

