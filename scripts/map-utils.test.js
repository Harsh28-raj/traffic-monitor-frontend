import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraGeoJSON, clusterCameras, hasCoordinates, normalizeBounds } from '../src/pages/CameraMap/mapUtils.js';

test('coordinates accept zero and reject missing or out-of-range values', () => {
  assert.equal(hasCoordinates({ latitude: 0, longitude: 0 }), true);
  for (const camera of [{ latitude: null, longitude: 0 }, { latitude: 91, longitude: 0 },
    { latitude: 0, longitude: NaN }, { latitude: '0', longitude: 0 }]) assert.equal(hasCoordinates(camera), false);
});
test('nearby markers group while distinct groups and their camera lists survive', () => {
  const cameras = [{ camera_id: 'A', latitude: 0, longitude: 0 },
    { camera_id: 'B', latitude: 1, longitude: 1 }, { camera_id: 'C', latitude: 100, longitude: 100 },
    { camera_id: 'D', latitude: 20, longitude: 20 }];
  const grouped = clusterCameras(cameras, (lat, lng) => ({ x: lng * 10, y: lat * 10 }));
  assert.equal(grouped.length, 2);
  assert.deepEqual(grouped[0].items.map(c => c.camera_id), ['A', 'B']);
  assert.equal(grouped[0].latitude, .5);
});
test('GeoJSON uses longitude-first coordinates and does not export stream credentials', () => {
  const json = cameraGeoJSON([{ camera_id: 'A', latitude: 28, longitude: 77, stream_url: 'secret',
    status: 'offline' }]);
  assert.deepEqual(json.features[0].geometry.coordinates, [77, 28]);
  assert.equal(JSON.stringify(json).includes('secret'), false);
});
test('view bounds support antimeridian crossing and whole-world zoom', () => {
  assert.deepEqual(normalizeBounds({ south: -100, north: 100, west: 170, east: 190 }),
    { south: -90, north: 90, west: 170, east: -170 });
  assert.deepEqual(normalizeBounds({ south: -90, north: 90, west: -220, east: 220 }),
    { south: -90, north: 90, west: -180, east: 180 });
});
