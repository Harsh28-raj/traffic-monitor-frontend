import { request } from './client';

const ANALYTICS_ENDPOINT = '/api/v1/analytics';

/**
 * GET /api/v1/analytics/traffic
 * Response: {
 *   total_vehicles: number,
 *   peak_hours: [{ hour: number, volume: number }],
 *   popular_routes: [{ from: string, to: string, count: number }],
 *   traffic_density: { [camera_id]: number }
 * }
 */
export async function getTrafficAnalytics() {
  return request(`${ANALYTICS_ENDPOINT}/traffic`);
}

/**
 * GET /api/v1/analytics/cameras
 * Response: { cameras: { [camera_id]: number } }
 */
export async function getCameraAnalytics() {
  return request(`${ANALYTICS_ENDPOINT}/cameras`);
}
