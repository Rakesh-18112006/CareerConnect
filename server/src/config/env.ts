import path from 'path';
import dotenv from 'dotenv';

/**
 * Robust Environment Variable Loader for RGUKT Career Connect
 * Ensures .env is loaded regardless of whether the process is started
 * from project root, server directory, or a nested script.
 */
let isLoaded = false;
let resolvedEnvPath: string | null = null;

export const loadEnv = (): { loaded: boolean; path: string | null } => {
  if (isLoaded) {
    return { loaded: true, path: resolvedEnvPath };
  }

  const candidatePaths = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), 'server', '.env'),
    path.resolve(__dirname, '../../../.env'),
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '.env'),
  ];

  for (const p of candidatePaths) {
    const result = dotenv.config({ path: p });
    if (!result.error && !resolvedEnvPath) {
      resolvedEnvPath = p;
    }
  }

  isLoaded = true;
  return { loaded: Boolean(resolvedEnvPath), path: resolvedEnvPath };
};

// Immediate invocation upon import
loadEnv();

const DEV_FALLBACK_JWT_SECRET = 'super_secret_rgukt_jwt_key_change_in_production_min_32_chars';

/**
 * Resolves JWT signing secret dynamically.
 * Enforces an explicit JWT_SECRET in production to prevent weak default signing keys.
 */
export const getJwtSecret = (): string => {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Fatal Configuration Error: JWT_SECRET environment variable must be set in production.');
  }
  return DEV_FALLBACK_JWT_SECRET;
};

