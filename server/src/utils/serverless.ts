/**
 * Registers background work with Vercel's request context waitUntil when running
 * inside Vercel Serverless Functions, preventing premature termination after response.
 */
export const runInBackground = (task: Promise<unknown>, label = 'BackgroundTask'): void => {
  const safeTask = task.catch((err) => {
    console.error(`[${label}] Error:`, err);
  });

  try {
    const symbol = Symbol.for('@vercel/request-context');
    const requestContext = (globalThis as any)[symbol]?.get?.();
    if (typeof requestContext?.waitUntil === 'function') {
      requestContext.waitUntil(safeTask);
    }
  } catch {
    // Non-Vercel runtime: promise already executes normally
  }
};
