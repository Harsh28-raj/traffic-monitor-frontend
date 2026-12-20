import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ML_DISABLED_MESSAGE, describeApiError, isRetryableError, request, requestWithWakeRetry,
} from '../src/api/client.js';

globalThis.window = new EventTarget();
const events = [];
for (const name of ['anpr:session-expired', 'anpr:server-unreachable', 'anpr:server-reachable']) {
  window.addEventListener(name, () => events.push(name));
}

const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json' },
});
function mockFetch(handler) {
  const calls = [];
  globalThis.fetch = (url, opts) => { calls.push({ url, opts }); return handler(url, opts, calls.length); };
  return calls;
}

test('requests send cookies and JSON bodies', async () => {
  const calls = mockFetch(() => json(200, { ok: true }));
  assert.deepEqual(await request('/api/v1/auth/login', { method: 'POST', body: { username: 'a' } }), { ok: true });
  assert.equal(calls[0].opts.credentials, 'include');
  assert.equal(calls[0].opts.headers['Content-Type'], 'application/json');
  assert.equal(calls[0].opts.body, '{"username":"a"}');
  assert.ok(calls[0].url.endsWith('/api/v1/auth/login'));
});

test('a hanging request times out with a clear, retryable error', async () => {
  mockFetch((url, opts) => new Promise((resolve, reject) => {
    opts.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  }));
  events.length = 0;
  const error = await request('/api/v1/cameras', { timeoutMs: 20 }).catch(err => err);
  assert.equal(error.kind, 'timeout');
  assert.equal(isRetryableError(error), true);
  assert.match(error.message, /too long/);
  assert.deepEqual(events, ['anpr:server-unreachable']);
  mockFetch(() => json(200, []));
  await request('/api/v1/cameras');
  assert.deepEqual(events, ['anpr:server-unreachable', 'anpr:server-reachable']);
});

test('uploads are not cut off by the default timeout', async () => {
  const calls = mockFetch(() => json(200, { job_id: 'j' }));
  await request('/api/v1/ml/process-video', { method: 'POST', body: new FormData() });
  assert.equal(calls[0].opts.headers['Content-Type'], undefined);
});

test('a caller abort is passed through, not reported as a server problem', async () => {
  mockFetch((url, opts) => new Promise((resolve, reject) => {
    opts.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  }));
  const controller = new AbortController();
  const pending = request('/api/v1/cameras', { signal: controller.signal });
  controller.abort();
  const error = await pending.catch(err => err);
  assert.equal(error.name, 'AbortError');
  assert.equal(error.kind, undefined);
});

test('network failures and proxy 502/503/504 get friendly retryable messages', async () => {
  mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
  const network = await request('/api/v1/cameras').catch(err => err);
  assert.equal(network.kind, 'network');
  for (const status of [502, 503, 504]) {
    mockFetch(() => new Response('<html>Bad gateway</html>', { status, headers: { 'content-type': 'text/html' } }));
    const error = await request('/api/v1/cameras').catch(err => err);
    assert.equal(error.kind, 'unavailable');
    assert.equal(error.status, status);
    assert.equal(isRetryableError(error), true);
    assert.match(describeApiError(error), /temporarily unavailable/);
  }
});

test('ML-disabled 503s are recognised; other ML 503 details are shown as-is', async () => {
  mockFetch(() => json(503, { detail: 'Pipeline not initialized' }));
  const error = await request('/api/v1/ml/analyze-image', { method: 'POST' }).catch(err => err);
  assert.equal(error.kind, 'ml-disabled');
  assert.equal(isRetryableError(error), false);
  assert.equal(describeApiError(error), ML_DISABLED_MESSAGE);
  mockFetch(() => json(503, { detail: 'Video processing is disabled on this deployment' }));
  assert.equal((await request('/api/v1/ml/jobs/j/retry', { method: 'POST' }).catch(err => err)).kind, 'ml-disabled');
  mockFetch(() => json(503, { detail: 'Queue full; retry later' }));
  const busy = await request('/api/v1/ml/process-video', { method: 'POST' }).catch(err => err);
  assert.equal(busy.kind, 'http');
  assert.equal(describeApiError(busy), 'Queue full; retry later');
  mockFetch(() => new Response('', { status: 503 }));
  assert.equal((await request('/api/v1/ml/jobs').catch(err => err)).kind, 'unavailable');
});

test('401 outside auth endpoints signals session expiry; backend detail is surfaced', async () => {
  mockFetch(() => json(200, {}));
  await request('/api/v1/health-check'); // reset reachability left by earlier tests
  events.length = 0;
  mockFetch(() => json(401, { detail: 'Not authenticated' }));
  const error = await request('/api/v1/cameras').catch(err => err);
  assert.equal(error.status, 401);
  assert.equal(describeApiError(error, 'fallback'), 'Not authenticated');
  assert.deepEqual(events, ['anpr:session-expired']);
  await request('/api/v1/auth/me').catch(() => {});
  assert.deepEqual(events, ['anpr:session-expired']);
  mockFetch(() => json(422, { detail: [{ msg: 'bad' }] }));
  assert.equal(describeApiError(await request('/api/v1/x').catch(err => err), 'fallback'), 'fallback');
});

test('wake retry keeps trying through a cold start, then succeeds', async () => {
  mockFetch((url, opts, n) => (n < 3 ? new Response('', { status: 504 }) : json(200, { username: 'u' })));
  const waits = [];
  const user = await requestWithWakeRetry('/api/v1/auth/me', {}, {
    onWaiting: info => waits.push(info.attempt), delay: async () => {},
  });
  assert.deepEqual(user, { username: 'u' });
  assert.deepEqual(waits, [1, 2]);
});

test('wake retry gives up after its time budget and does not retry real errors', async () => {
  let clock = 0;
  const calls = mockFetch(() => new Response('', { status: 502 }));
  const error = await requestWithWakeRetry('/api/v1/auth/me', {}, {
    maxWaitMs: 10000, retryDelayMs: 3000, now: () => clock, delay: async ms => { clock += ms; },
  }).catch(err => err);
  assert.equal(error.kind, 'unavailable');
  assert.equal(calls.length, 4); // t=0, 3s, 6s, 9s; the next wait would pass 10s
  const once = mockFetch(() => json(401, { detail: 'no' }));
  const unauthorized = await requestWithWakeRetry('/api/v1/auth/me', {}, { delay: async () => {} }).catch(err => err);
  assert.equal(unauthorized.status, 401);
  assert.equal(once.length, 1);
});
