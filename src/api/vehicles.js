import { request } from './client';

const VEHICLES_ENDPOINT = '/api/v1/vehicles';
const SEARCH_ENDPOINT = '/api/v1/search/vehicles';

export async function getVehicles() {
  return request(VEHICLES_ENDPOINT);
}

export async function getVehicle(vehicleId) {
  return request(`${VEHICLES_ENDPOINT}/${encodeURIComponent(vehicleId)}`);
}

export async function searchVehicles(plate) {
  return request(`${SEARCH_ENDPOINT}?plate=${encodeURIComponent(plate)}`);
}

export async function getVehicleDetections(vehicleId) {
  return request(`${VEHICLES_ENDPOINT}/${encodeURIComponent(vehicleId)}/detections`);
}

/**
 * Returns an array of trajectory points:
 * [{ id, vehicle_id, camera_id, timestamp, latitude, longitude, sequence_number, dwell_time }]
 */
export async function getVehicleTrajectory(vehicleId) {
  return request(`${VEHICLES_ENDPOINT}/${encodeURIComponent(vehicleId)}/trajectory`);
}

/**
 * Returns an array of transition history entries:
 * [{ id, vehicle_id, from_camera_id, to_camera_id, entered_at, exited_at,
 *    travel_time, distance, estimated_speed, confidence }]
 */
export async function getVehicleHistory(vehicleId) {
  return request(`${VEHICLES_ENDPOINT}/${encodeURIComponent(vehicleId)}/history`);
}
