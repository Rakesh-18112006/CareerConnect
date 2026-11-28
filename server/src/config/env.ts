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

