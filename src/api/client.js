// src/api/client.js

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

/**
 * Generic request helper using fetch.
 * @param {string} endpoint Path starting with '/api/...'
 * @param {object} options Fetch options (method, headers, body, etc.)
 * @returns {Promise<any>} Parsed JSON response or throws on error.
 */
export async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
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
  const opts = {
    ...options,
    headers,
    credentials: 'include',
  };

  if (hasJsonBody) {
    if (!Object.keys(headers).some(key => key.toLowerCase() === "content-type")) {
      headers["Content-Type"] = "application/json";
    }
    opts.body = JSON.stringify(options.body);
  }

  const response = await fetch(url, opts);
  const contentType = response.headers.get("content-type");
  let data;
  if (contentType && contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }
  if (!response.ok) {
    if (response.status === 401 && !endpoint.startsWith('/api/v1/auth/')) {
      window.dispatchEvent(new Event('anpr:session-expired'));
    }
    const error = new Error(`Request failed with status ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
