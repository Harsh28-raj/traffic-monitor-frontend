import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import { request } from '../../api/client';
import StreamPreview from '../../components/StreamPreview';
import { cameraGeoJSON, clusterCameras, normalizeBounds } from './mapUtils';
import './CameraMap.css';

const WORLD = { south: -90, north: 90, west: -180, east: 180 };
const COLORS = { online: '#22c899', active: '#22c899', degraded: '#f5bf53', offline: '#f87171' };

function MapContents({ cameras, onBounds, onSelect, selectedArea }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useEffect(() => {
    const b = map.getBounds();
    onBounds(normalizeBounds({ south: b.getSouth(), north: b.getNorth(), west: b.getWest(), east: b.getEast() }));
  }, [map, onBounds]);
  useMapEvents({ moveend() {
    const b = map.getBounds();
    onBounds(normalizeBounds({ south: b.getSouth(), north: b.getNorth(), west: b.getWest(), east: b.getEast() }));
    setZoom(map.getZoom());
  } });
  useEffect(() => {
    if (selectedArea) map.fitBounds([[selectedArea.south, selectedArea.west],
      [selectedArea.north, selectedArea.east < selectedArea.west ? selectedArea.east + 360 : selectedArea.east]]);
  }, [map, selectedArea]);
  const clusters = clusterCameras(cameras, (lat, lng) => map.project([lat, lng], zoom));
  return clusters.map(cluster => <CircleMarker key={cluster.key} center={[cluster.latitude, cluster.longitude]}
    radius={cluster.items.length > 1 ? 15 : 8}
    pathOptions={{ color: cluster.items.length > 1 ? '#38bdf8' : COLORS[cluster.items[0].status] || '#94a3b8', fillOpacity: 0.85 }}>
    <Popup><div className="camera-map-popup">
      <strong>{cluster.items.length === 1 ? cluster.items[0].name : `${cluster.items.length} cameras`}</strong>
      {cluster.items.length > 1 && <button onClick={() => map.setView([cluster.latitude, cluster.longitude], Math.min(18, zoom + 2))}>Zoom into group</button>}
      {cluster.items.map(camera => <button key={camera.id} onClick={() => onSelect(camera)}>
        {camera.camera_id} · {camera.status || 'unknown'}
      </button>)}
    </div></Popup>
  </CircleMarker>);
}

function readAreas() {
  try {
    const value = JSON.parse(localStorage.getItem('anpr:map-areas') || '[]');
    return Array.isArray(value) ? value.filter(a => typeof a.name === 'string' &&
      ['south', 'north', 'west', 'east'].every(key => Number.isFinite(a[key]))).slice(0, 20) : [];
  } catch { return []; }
}

export default function CameraMap() {
  const [bounds, setBounds] = useState(WORLD);
  const [status, setStatus] = useState('');
  const [data, setData] = useState({ items: [], total: 0, missing_coordinates: 0 });
  const [selected, setSelected] = useState(null);
  const [areas, setAreas] = useState(readAreas);
  const [areaName, setAreaName] = useState('');
  const [selectedArea, setSelectedArea] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams({ ...bounds, limit: '1000' });
      if (status) params.set('status', status);
      request(`/api/v1/cameras/map?${params}`).then(result => {
        if (active) { setData(result); setError(''); setUpdatedAt(new Date()); }
      }).catch(() => { if (active) setError('Unable to refresh cameras. Previously loaded markers may be stale.'); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { clearTimeout(timer); active = false; };
  }, [bounds, status, refresh]);

  function persistAreas(next) {
    try { localStorage.setItem('anpr:map-areas', JSON.stringify(next)); setAreas(next); }
    catch { setError('Unable to save this area in browser storage.'); }
  }
  function saveArea() {
    if (!areaName.trim()) return;
    if (areas.length >= 20) { setError('Remove a saved area before adding another (maximum 20).'); return; }
    persistAreas([...areas, { ...bounds, name: areaName.trim(), id: crypto.randomUUID() }]);
    setAreaName('');
  }
  function exportVisible() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(cameraGeoJSON(data.items), null, 2)], { type: 'application/geo+json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'visible-cameras.geojson'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="camera-map-page">
    <h1>Camera map</h1>
    <p>Explore registered cameras and their configured status. Open a camera for evidence or an available stream.</p>
    <div className="camera-map-toolbar">
      <label>Camera status <select aria-label="Camera status" value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">All statuses</option>{['online', 'offline', 'degraded', 'active'].map(s => <option key={s}>{s}</option>)}
      </select></label>
      <button onClick={() => setRefresh(v => v + 1)}>Refresh cameras</button>
      <button onClick={() => setSelectedArea({ ...WORLD })}>View all cameras</button>
      <button onClick={exportVisible} disabled={!data.items.length}>Export visible cameras</button>
      <Link to="/cameras">Manage cameras</Link>
      <span>{loading ? 'Updating…' : `${data.items.length} shown · ${data.total} in view`}</span>
    </div>
    {error && <p role="alert">{error}</p>}
    {data.limited && <p role="status">Only the first 1,000 cameras are shown. Zoom in to load a smaller area.</p>}
    <p className="camera-map-muted">{data.missing_coordinates} cameras have missing or invalid coordinates.
      {updatedAt && ` Last refreshed ${updatedAt.toLocaleTimeString()}.`} Map tiles require internet access.</p>
    <div className="camera-map-layout">
      <MapContainer center={[28.6139, 77.209]} zoom={11} minZoom={2} maxZoom={18} className="camera-map-canvas">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapContents cameras={data.items} onBounds={setBounds} onSelect={setSelected} selectedArea={selectedArea} />
      </MapContainer>
      <aside className="camera-map-panel">
        <h2>Saved areas</h2>
        <label>Area name<input aria-label="Area name" value={areaName} maxLength={80} onChange={e => setAreaName(e.target.value)} /></label>
        <button onClick={saveArea} disabled={!areaName.trim()}>Save current area</button>
        <ul>{areas.map(area => <li key={area.id}>
          <button onClick={() => setSelectedArea({ ...area })}>{area.name}</button>
          <button aria-label={`Remove ${area.name}`} onClick={() => persistAreas(areas.filter(a => a.id !== area.id))}>Remove</button>
        </li>)}</ul>
        <h2>Selected camera</h2>
        {selected ? <>
          <h3>{selected.camera_id}</h3><p>{selected.name} · {selected.status || 'unknown'}</p>
          <p>{selected.location || 'No location description'}</p>
          <p>{selected.latitude}, {selected.longitude}</p>
          {selected.stream_enabled ? <StreamPreview key={selected.id} camera={selected} /> : <p>No stream configured.</p>}
          <Link to={`/ocr-review?camera=${encodeURIComponent(selected.camera_id)}`}>Review this camera’s detections</Link>
          <p><Link to={`/evidence?camera=${encodeURIComponent(selected.camera_id)}`}>Search camera evidence</Link></p>
          <p><Link to={`/calibration?camera=${encodeURIComponent(selected.camera_id)}`}>Configure regions and counting lines</Link></p>
        </> : <p>Select a marker, then a camera in its popup.</p>}
        <details><summary>Cameras currently loaded</summary><ul>{data.items.map(camera => <li key={camera.id}>
          <button onClick={() => setSelected(camera)}>{camera.camera_id} · {camera.status || 'unknown'}</button>
        </li>)}</ul></details>
      </aside>
    </div>
  </section>;
}
