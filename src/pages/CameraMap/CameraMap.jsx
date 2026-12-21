import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import 'leaflet/dist/leaflet.css';
import {
  RefreshCw, Globe2, Download, Settings2, Search, Cctv, MapPin, Bookmark, Trash2, X,
  ScanSearch, FolderSearch, Crosshair, Layers,
} from 'lucide-react';
import { request } from '../../api/client';
import StreamPreview from '../../components/StreamPreview';
import { PageHeader, Badge, Notice, EmptyState } from '../../components/ui';
import { cameraGeoJSON, clusterCameras, normalizeBounds } from './mapUtils';
import './CameraMap.css';

const WORLD = { south: -90, north: 90, west: -180, east: 180 };
const TONES = { online: 'success', active: 'success', degraded: 'warning', offline: 'danger' };
const toneOf = status => TONES[status] || 'neutral';

const cameraIcon = (camera, selected) => L.divIcon({
  className: 'cmap-icon',
  html: `<span class="cmap-marker cmap-marker--${toneOf(camera.status)}${selected ? ' is-selected' : ''}"><span class="cmap-marker__core"></span></span>`,
  iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12], tooltipAnchor: [12, 0],
});
const clusterIcon = count => L.divIcon({
  className: 'cmap-icon',
  html: `<span class="cmap-cluster"><span>${count}</span></span>`,
  iconSize: [42, 42], iconAnchor: [21, 21], popupAnchor: [0, -18],
});

function MapContents({ cameras, onBounds, onSelect, selectedArea, selected, focus }) {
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
  useEffect(() => {
    if (focus && Number.isFinite(focus.latitude) && Number.isFinite(focus.longitude)) {
      map.flyTo([focus.latitude, focus.longitude], Math.max(map.getZoom(), 14), { duration: 0.6 });
    }
  }, [map, focus]);
  const clusters = clusterCameras(cameras, (lat, lng) => map.project([lat, lng], zoom));
  return clusters.map(cluster => {
    const single = cluster.items.length === 1 ? cluster.items[0] : null;
    return <Marker key={cluster.key} position={[cluster.latitude, cluster.longitude]}
      icon={single ? cameraIcon(single, selected?.id === single.id) : clusterIcon(cluster.items.length)}
      keyboard
      title={single ? `${single.camera_id} ${single.name || ''}` : `${cluster.items.length} cameras`}
      eventHandlers={single ? { click: () => onSelect(single) } : undefined}>
      {single && <Tooltip direction="right" offset={[6, 0]} className="cmap-tooltip">
        <strong>{single.camera_id}</strong> {single.name}
      </Tooltip>}
      <Popup><div className="cmap-popup">
        <strong>{single ? single.name : `${cluster.items.length} cameras`}</strong>
        {cluster.items.length > 1 && <button type="button" className="btn btn--sm btn--primary" onClick={() => map.setView([cluster.latitude, cluster.longitude], Math.min(18, zoom + 2))}>Zoom into group</button>}
        {cluster.items.map(camera => <button type="button" className="cmap-popup__item" key={camera.id} onClick={() => onSelect(camera)}>
          <span className={`cmap-dot cmap-dot--${toneOf(camera.status)}`} aria-hidden="true" />
          <span className="mono">{camera.camera_id}</span> · {camera.status || 'unknown'}
        </button>)}
      </div></Popup>
    </Marker>;
  });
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
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState(null);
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
  function pickCamera(camera) { setSelected(camera); setFocus({ ...camera }); }

  const items = [...data.items].sort((a, b) => String(a.camera_id).localeCompare(String(b.camera_id)));
  const q = query.trim().toLowerCase();
  const listed = q ? items.filter(c => [c.camera_id, c.name, c.location].some(v => String(v || '').toLowerCase().includes(q))) : items;
  const counts = items.reduce((acc, c) => { const t = toneOf(c.status); acc[t] = (acc[t] || 0) + 1; return acc; }, {});

  return <div className="page cmap-page">
    <PageHeader
      eyebrow="Camera network"
      title="Camera map"
      description="Explore registered cameras and their configured status. Open a camera for evidence or an available stream."
      actions={<>
        <button type="button" className="btn" onClick={() => setRefresh(v => v + 1)} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'cmap-rotating' : ''} aria-hidden="true" /> Refresh
        </button>
        <button type="button" className="btn" onClick={() => setSelectedArea({ ...WORLD })}><Globe2 size={16} aria-hidden="true" /> View all</button>
        <button type="button" className="btn" onClick={exportVisible} disabled={!data.items.length}><Download size={16} aria-hidden="true" /> Export GeoJSON</button>
        <Link to="/cameras" className="btn btn--primary"><Settings2 size={16} aria-hidden="true" /> Manage cameras</Link>
      </>}
    />

    {error && <Notice tone="danger">{error}</Notice>}
    {data.limited && <Notice tone="warning">Only the first 1,000 cameras are shown. Zoom in to load a smaller area.</Notice>}

    <div className="cmap-layout">
      <div className="cmap-stage anim-fade">
        <MapContainer center={[28.68, 77.14]} zoom={12} minZoom={2} maxZoom={18} className="cmap-canvas">
          {/* Esri dark-gray canvas: keyless dark basemap (base + labels). */}
          <TileLayer className="cmap-tiles-base"
            attribution='Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
            maxNativeZoom={16} maxZoom={18} />
          <TileLayer className="cmap-tiles-labels"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
            maxNativeZoom={16} maxZoom={18} />
          <MapContents cameras={data.items} onBounds={setBounds} onSelect={setSelected} selectedArea={selectedArea} selected={selected} focus={focus} />
        </MapContainer>
        <div className="cmap-hud" aria-live="polite">
          <span className="cmap-hud__chip">
            {loading ? <span className="spinner cmap-spin" aria-hidden="true" /> : <Layers size={14} aria-hidden="true" />}
            {loading ? 'Updating…' : `${data.items.length} shown · ${data.total} in view`}
          </span>
          {updatedAt && <span className="cmap-hud__chip cmap-hud__chip--muted">Refreshed {updatedAt.toLocaleTimeString()}</span>}
        </div>
        <div className="cmap-legend" aria-label="Legend">
          <span><i className="cmap-dot cmap-dot--success" aria-hidden="true" />Online</span>
          <span><i className="cmap-dot cmap-dot--warning" aria-hidden="true" />Degraded</span>
          <span><i className="cmap-dot cmap-dot--danger" aria-hidden="true" />Offline</span>
          <span><i className="cmap-dot cmap-dot--cluster" aria-hidden="true" />Group</span>
        </div>
      </div>

      <aside className="cmap-panel card card--flush anim-in" style={{ '--i': 1 }} aria-label="Camera panel">
        {selected && <section className="cmap-section cmap-selected">
          <div className="cmap-section__head">
            <h2 className="card-title"><Cctv size={18} aria-hidden="true" /> Selected camera</h2>
            <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label="Clear selection" onClick={() => setSelected(null)}><X size={16} /></button>
          </div>
          <div className="cmap-selected__title">
            <span className="mono cmap-selected__id">{selected.camera_id}</span>
            <Badge tone={TONES[selected.status]} dot live={toneOf(selected.status) === 'success'}>{selected.status || 'unknown'}</Badge>
          </div>
          <h3 className="cmap-selected__name">{selected.name}</h3>
          <dl className="kv cmap-kv">
            <dt>Location</dt><dd>{selected.location || 'No location description'}</dd>
            <dt>Coordinates</dt><dd className="mono">{selected.latitude}, {selected.longitude}</dd>
            <dt>Source</dt><dd>{selected.source || '—'}</dd>
          </dl>
          {selected.stream_enabled ? <StreamPreview key={selected.id} camera={selected} /> : <p className="cmap-note">No stream configured.</p>}
          <div className="cmap-links">
            <Link className="btn btn--sm" to={`/ocr-review?camera=${encodeURIComponent(selected.camera_id)}`}><ScanSearch size={14} aria-hidden="true" /> Review this camera’s detections</Link>
            <Link className="btn btn--sm" to={`/evidence?camera=${encodeURIComponent(selected.camera_id)}`}><FolderSearch size={14} aria-hidden="true" /> Search camera evidence</Link>
            <Link className="btn btn--sm" to={`/calibration?camera=${encodeURIComponent(selected.camera_id)}`}><Crosshair size={14} aria-hidden="true" /> Configure regions and counting lines</Link>
          </div>
        </section>}

        <section className="cmap-section">
          <div className="cmap-section__head">
            <h2 className="card-title"><Cctv size={18} aria-hidden="true" /> Cameras in view</h2>
            <span className="muted cmap-count">{listed.length}</span>
          </div>
          <div className="cmap-filters">
            <div className="field">
              <label htmlFor="cmap-status">Camera status</label>
              <select id="cmap-status" className="select" aria-label="Camera status" value={status} onChange={event => setStatus(event.target.value)}>
                <option value="">All statuses</option>{['online', 'offline', 'degraded', 'active'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="cmap-search">Search</label>
              <div className="cmap-search">
                <Search size={14} aria-hidden="true" />
                <input id="cmap-search" className="input" type="search" placeholder="ID or name" value={query} onChange={e => setQuery(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="cmap-summary">
            <Badge tone="success">{counts.success || 0} online</Badge>
            <Badge tone="warning">{counts.warning || 0} degraded</Badge>
            <Badge tone="danger">{counts.danger || 0} offline</Badge>
          </div>
          {listed.length ? <ul className="cmap-list">{listed.map(camera => <li key={camera.id}>
            <button type="button" className={`cmap-list__item${selected?.id === camera.id ? ' is-active' : ''}`} onClick={() => pickCamera(camera)} aria-pressed={selected?.id === camera.id}>
              <span className={`cmap-dot cmap-dot--${toneOf(camera.status)}`} aria-hidden="true" />
              <span className="cmap-list__text">
                <span className="mono cmap-list__id">{camera.camera_id}</span>
                <span className="cmap-list__name">{camera.name}</span>
              </span>
              <span className="cmap-list__status">{camera.status || 'unknown'}</span>
            </button>
          </li>)}</ul> : <EmptyState icon={MapPin} title={loading ? 'Loading cameras…' : 'No cameras here'}>
            {loading ? null : 'Pan or zoom the map, or clear the filters.'}
          </EmptyState>}
          {!selected && listed.length > 0 && <p className="cmap-note">Select a camera here or click a marker on the map.</p>}
          <p className="cmap-note">{data.missing_coordinates} cameras have missing or invalid coordinates. Map tiles require internet access.</p>
        </section>

        <section className="cmap-section">
          <div className="cmap-section__head">
            <h2 className="card-title"><Bookmark size={18} aria-hidden="true" /> Saved areas</h2>
            <span className="muted cmap-count">{areas.length}/20</span>
          </div>
          <div className="cmap-area-form">
            <div className="field">
              <label htmlFor="cmap-area">Area name</label>
              <input id="cmap-area" className="input" aria-label="Area name" value={areaName} maxLength={80} placeholder="e.g. North-west corridor"
                onChange={e => setAreaName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') saveArea(); }} />
            </div>
            <button type="button" className="btn" onClick={saveArea} disabled={!areaName.trim()}>Save current area</button>
          </div>
          {areas.length > 0 && <ul className="cmap-areas">{areas.map(area => <li key={area.id}>
            <button type="button" className="cmap-areas__go" onClick={() => setSelectedArea({ ...area })}><MapPin size={14} aria-hidden="true" />{area.name}</button>
            <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label={`Remove ${area.name}`} onClick={() => persistAreas(areas.filter(a => a.id !== area.id))}><Trash2 size={14} /></button>
          </li>)}</ul>}
        </section>
      </aside>
    </div>
  </div>;
}
