import { request } from './client';

const CAMERAS_ENDPOINT = '/api/v1/cameras';

export async function getCameras() {
  return request(CAMERAS_ENDPOINT);
}

export async function getCamera(cameraId) {
  return request(`${CAMERAS_ENDPOINT}/${encodeURIComponent(cameraId)}`);
}

export async function probeCamera(cameraId) {
  return request(`${CAMERAS_ENDPOINT}/${encodeURIComponent(cameraId)}/probe`, { method: 'POST' });
}
