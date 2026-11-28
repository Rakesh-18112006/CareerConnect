/**
 * httpFetcher.ts
 * Shared HTTP utility for all opportunity source fetchers.
 * - 10-second hard timeout
 * - 3-attempt exponential back-off retry (2s → 4s → 8s)
 * - Realistic browser-like headers
 * - Throws SourceFetchError on final failure
 * - Never prints credentials or private data
 */

import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';

export class SourceFetchError extends Error {
  public readonly code: string;
  public readonly status: number | null;
  public readonly url: string;

  constructor(url: string, message: string, code = 'FETCH_ERROR', status: number | null = null) {
    super(message);
    this.name = 'SourceFetchError';
    this.code = code;
    this.status = status;
    this.url = url;
  }
}

const DEFAULT_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-IN,en;q=0.9,hi;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br',
  Connection: 'keep-alive',
  'Cache-Control': 'no-cache',
};

const TIMEOUT_MS = 10_000;
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 2_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Fetch a URL with retry and timeout. Returns the raw AxiosResponse.
 * On final failure throws SourceFetchError.
 */
export async function fetchUrl(
  url: string,
  config: AxiosRequestConfig = {}
): Promise<AxiosResponse> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const abortTimer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await axios.get(url, {
        timeout: TIMEOUT_MS,
        signal: controller.signal,
        headers: { ...DEFAULT_HEADERS, ...(config.headers || {}) },
        maxRedirects: 5,
        validateStatus: (status) => status < 500,
        ...config,
      });
      clearTimeout(abortTimer);

      if (response.status === 200) {
        return response;
      }

      if (response.status === 403 || response.status === 401) {
        throw new SourceFetchError(
          url,
          `Access denied (HTTP ${response.status}) — site requires authentication or blocks bots`,
          'ACCESS_DENIED',
          response.status
        );
      }

      if (response.status === 404) {
        throw new SourceFetchError(url, `Page not found (HTTP 404)`, 'NOT_FOUND', 404);
      }

      // 4xx other: treat as unsupported
      if (response.status >= 400 && response.status < 500) {
        throw new SourceFetchError(
          url,
          `Client error HTTP ${response.status}`,
          'CLIENT_ERROR',
          response.status
        );
      }

      lastError = new SourceFetchError(
        url,
        `HTTP ${response.status} on attempt ${attempt}`,
        'BAD_STATUS',
        response.status
      );
    } catch (err: any) {
      clearTimeout(abortTimer);
      if (err instanceof SourceFetchError) throw err; // non-retryable

      // Do not retry deterministic TLS/DNS failures
      const code = err?.code || '';
      if (
        code === 'ENOTFOUND' ||
        code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
        code === 'ERR_TLS_CERT_ALTNAME_INVALID' ||
        code === 'CERT_HAS_EXPIRED' ||
        code === 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY'
      ) {
        throw new SourceFetchError(url, `${code}: ${err.message}`, code, null);
      }

      lastError = err;
      const delay = BASE_DELAY_MS * Math.pow(2, attempt - 1);
      console.warn(
        `[httpFetcher] ⚠️  Attempt ${attempt}/${MAX_RETRIES} failed for ${url}: ${err.message}. Retrying in ${delay}ms…`
      );
      if (attempt < MAX_RETRIES) await sleep(delay);
    }
  }

  throw new SourceFetchError(
    url,
    `All ${MAX_RETRIES} fetch attempts failed: ${lastError?.message}`,
    lastError instanceof SourceFetchError ? lastError.code : 'NETWORK_ERROR',
    null
  );
}

/**
 * Fetch JSON from a URL (POST or GET).
 */
export async function fetchJson<T = unknown>(
  url: string,
  config: AxiosRequestConfig = {}
): Promise<T> {
  const response = await fetchUrl(url, {
    ...config,
    headers: {
      ...DEFAULT_HEADERS,
      Accept: 'application/json',
      'Content-Type': config.method === 'POST' ? 'application/json' : undefined,
      ...(config.headers || {}),
    },
  });
  return response.data as T;
}

/**
 * Minimum inter-request delay (ms) to be respectful to source servers.
 */
export const INTER_REQUEST_DELAY_MS = 1_500;

export async function politeDelay(): Promise<void> {
  await sleep(INTER_REQUEST_DELAY_MS);
}

