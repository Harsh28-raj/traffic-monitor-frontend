export const hasCoordinates = camera => Number.isFinite(camera.latitude) &&
  Number.isFinite(camera.longitude) && Math.abs(camera.latitude) <= 90 && Math.abs(camera.longitude) <= 180;

export function clusterCameras(cameras, project, cellSize = 60) {
  const cells = new Map();
  for (const camera of cameras.filter(hasCoordinates)) {
    const point = project(camera.latitude, camera.longitude);
    const key = `${Math.floor(point.x / cellSize)}:${Math.floor(point.y / cellSize)}`;
    const cell = cells.get(key) || [];
    cell.push(camera); cells.set(key, cell);
  }
  return [...cells.entries()].map(([key, items]) => ({ key, items,
    latitude: items.reduce((sum, c) => sum + c.latitude, 0) / items.length,
    longitude: items.reduce((sum, c) => sum + c.longitude, 0) / items.length,
  }));
}

export function cameraGeoJSON(cameras) {
  return { type: 'FeatureCollection', features: cameras.filter(hasCoordinates).map(camera => ({
    type: 'Feature', geometry: { type: 'Point', coordinates: [camera.longitude, camera.latitude] },
    properties: { camera_id: camera.camera_id, name: camera.name, status: camera.status,
      location: camera.location, source: camera.source },
  })) };
}

export function normalizeBounds(bounds) {
  const wrap = value => ((value + 180) % 360 + 360) % 360 - 180;
  return { south: Math.max(-90, bounds.south), north: Math.min(90, bounds.north),
    west: bounds.east - bounds.west >= 360 ? -180 : wrap(bounds.west),
    east: bounds.east - bounds.west >= 360 ? 180 : wrap(bounds.east) };
}
