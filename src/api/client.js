// src/api/client.js

// An empty VITE_API_BASE_URL (the Vercel build) keeps requests relative, so
// /api/* and /health go through the same-origin proxy and cookies just work.
// `?.` keeps this module importable outside Vite (node --test).
export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

/** Per-request timeout. Free-tier hosting can take 30–90 s to wake up; callers
 * that expect that (sign-in, session check) use requestWithWakeRetry instead. */
export const DEFAULT_TIMEOUT_MS = 30000;

const GATEWAY_STATUSES = new Set([502, 503, 504]);
const ML_ENDPOINT_PREFIX = "/api/v1/ml/";

export const ML_DISABLED_MESSAGE =
  "Video and image analysis is not available on this deployment (the ML models are disabled or still loading). " +
  "Dashboard, search, evidence and reports still work.";

const MESSAGES = {
  timeout: "The server took too long to respond. It may be waking up; please try again in a moment.",
  network: "Cannot reach the server. Check your connection; if the server was idle it may be waking up.",
  unavailable: "The server is temporarily unavailable (it may be starting up). Please try again in a moment.",
  "ml-disabled": ML_DISABLED_MESSAGE,
};

// The backend answers ML endpoints with 503 "Pipeline not initialized" (or
// "... disabled on this deployment") when started with ML_ENABLED=false. Other
// 503 details there (queue full, database not ready) are shown as-is.
const ML_DISABLED_DETAIL = /pipeline not initialized|disabled/i;

function classifyStatus(status, endpoint, data) {
  if (status === 503 && endpoint.startsWith(ML_ENDPOINT_PREFIX)) {
    const detail = typeof data?.detail === "string" ? data.detail : "";
    if (ML_DISABLED_DETAIL.test(detail)) return "ml-disabled";
    if (detail) return "http";
  }
  if (GATEWAY_STATUSES.has(status)) return "unavailable";
  return "http";
}

function makeError(kind, { status = 0, data = null, endpoint = "", cause } = {}) {
  const error = new Error(MESSAGES[kind] || `Request failed with status ${status}`, cause ? { cause } : undefined);
  error.kind = kind;
  error.status = status;
  error.data = data;
  error.endpoint = endpoint;
  return error;
}

// Notify the UI (AuthGate banner) only when reachability actually changes.
let serverReachable = true;
function setServerReachable(reachable) {
  if (reachable === serverReachable || typeof window === "undefined") return;
  serverReachable = reachable;
  window.dispatchEvent(new Event(reachable ? "anpr:server-reachable" : "anpr:server-unreachable"));
}

/** True when the failure looks like a sleeping/restarting server rather than a
 * real API error, i.e. retrying shortly is likely to succeed. */
export function isRetryableError(error) {
  return ["timeout", "network", "unavailable"].includes(error?.kind);
}

/** User-facing message for an API error: a string `detail` from the backend
 * when it is meaningful, otherwise a message for the failure kind. */
export function describeApiError(error, fallback = "Request failed. Please try again.") {
  if (!error) return fallback;
  if (error.kind && error.kind !== "http") return error.message;
  const detail = error.data?.detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  return fallback;
}

/**
 * Generic request helper using fetch.
 * @param {string} endpoint Path starting with '/api/...'
 * @param {object} options Fetch options (method, headers, body, signal, etc.)
 *   plus `timeoutMs` (default DEFAULT_TIMEOUT_MS; 0 disables it — used for uploads).
 * @returns {Promise<any>} Parsed JSON response or throws on error.
 *   Errors carry `status`, `data` and `kind`: 'timeout' | 'network' |
 *   'unavailable' (502/503/504) | 'ml-disabled' (ML disabled on the backend) | 'http'.
 */
export async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const { timeoutMs: requestedTimeout, signal: callerSignal, ...fetchOptions } = options;
  const isUpload = typeof FormData !== "undefined" && options.body instanceof FormData;
  const timeoutMs = requestedTimeout ?? (isUpload ? 0 : DEFAULT_TIMEOUT_MS);
  const defaultHeaders = {
    "Accept": "application/json",
    "X-Requested-With": "anpr-ui",
  };
  const headers = {
    ...defaultHeaders,
    ...(options.headers || {}),
  };
  const hasJsonBody = options.body && typeof options.body === "object" &&
    !(options.body instanceof FormData) &&
    !(options.body instanceof Blob) &&
    !(options.body instanceof ArrayBuffer) &&
    !(options.body instanceof URLSearchParams);
  const controller = new AbortController();
  const opts = {
    ...fetchOptions,
    headers,
    credentials: 'include',
    signal: controller.signal,
  };

  if (hasJsonBody) {
    if (!Object.keys(headers).some(key => key.toLowerCase() === "content-type")) {
      headers["Content-Type"] = "application/json";
    }
    opts.body = JSON.stringify(options.body);
  }

  let timedOut = false;
  const timer = timeoutMs > 0 ? setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs) : null;
  const forwardAbort = () => controller.abort(callerSignal.reason);
  if (callerSignal) {
    if (callerSignal.aborted) forwardAbort();
    else callerSignal.addEventListener("abort", forwardAbort, { once: true });
  }

  let response;
  let data;
  try {
    response = await fetch(url, opts);
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      data = await response.text();
    }
  } catch (cause) {
    if (timedOut) {
      setServerReachable(false);
      throw makeError("timeout", { endpoint, cause });
    }
    if (callerSignal?.aborted) throw cause; // caller cancelled: not a server problem
    if (response) throw cause; // body parse error from a reachable server
    setServerReachable(false);
    throw makeError("network", { endpoint, cause });
  } finally {
    if (timer) clearTimeout(timer);
    callerSignal?.removeEventListener("abort", forwardAbort);
  }

  if (!response.ok) {
    const kind = classifyStatus(response.status, endpoint, data);
    setServerReachable(kind !== "unavailable");
    if (response.status === 401 && !endpoint.startsWith('/api/v1/auth/')) {
      window.dispatchEvent(new Event('anpr:session-expired'));
    }
    throw makeError(kind, { status: response.status, data, endpoint });
  }
  setServerReachable(true);
  return data;
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * request() that keeps retrying while the server looks asleep (timeout,
 * network error, 502/503/504), for up to `maxWaitMs` in total. Use it for the
 * first calls a visitor makes (session check, sign-in) so a cold start shows a
 * "waking up" state instead of an error.
 * @param {(info: {attempt: number, elapsedMs: number, error: Error}) => void} [wait.onWaiting]
 *   called before each retry.
 */
export async function requestWithWakeRetry(endpoint, options = {}, {
  maxWaitMs = 120000, retryDelayMs = 3000, onWaiting, now = Date.now, delay = sleep,
} = {}) {
  const started = now();
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await request(endpoint, { timeoutMs: 25000, ...options });
    } catch (error) {
      const elapsedMs = now() - started;
      if (!isRetryableError(error) || elapsedMs + retryDelayMs >= maxWaitMs) throw error;
      onWaiting?.({ attempt, elapsedMs, error });
      await delay(retryDelayMs);
    }
  }
}
