import { request } from './client';

const ALERTS_ENDPOINT = '/api/v1/alerts';

/**
 * GET /api/v1/alerts?skip=0&limit=50
 * Returns a plain array of alert objects.
 */
export async function getAlerts({ skip = 0, limit = 50 } = {}) {
  return request(`${ALERTS_ENDPOINT}?skip=${skip}&limit=${limit}`);
}

/**
 * GET /api/v1/alerts/{alert_id}
 * Returns one alert object, or throws with .status === 404 if not found.
 */
export async function getAlert(alertId) {
  return request(`${ALERTS_ENDPOINT}/${encodeURIComponent(alertId)}`);
}

/**
 * PATCH /api/v1/alerts/{alert_id}/resolve
 * Returns { status: "resolved" | "already_resolved", alert: {...} }
 */
export async function resolveAlert(alertId) {
  return request(`${ALERTS_ENDPOINT}/${encodeURIComponent(alertId)}/resolve`, {
    method: 'PATCH',
  });
}
