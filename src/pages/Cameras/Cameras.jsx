import CameraSetup from '../../components/CameraSetup';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, AlertTriangle, XCircle, RefreshCw, MapPin, Cctv, Radio, LayoutGrid,
  List, Map as MapIcon, Crosshair, Search, Activity, Video, VideoOff,
} from 'lucide-react';
import { getCameras, probeCamera } from '../../api/cameras';
import { request } from '../../api/client';
import { PageHeader, StatTile, Badge, EmptyState, Notice, Skeleton } from '../../components/ui';
import './Cameras.css';

const STATUS = {
  online:   { tone: 'success', label: 'Online',   Icon: CheckCircle2 },
  active:   { tone: 'success', label: 'Active',   Icon: CheckCircle2 },
  degraded: { tone: 'warning', label: 'Degraded', Icon: AlertTriangle },
  offline:  { tone: 'danger',  label: 'Offline',  Icon: XCircle },
};
const statusOf = (status) => STATUS[status] || { tone: undefined, label: status ? status : 'Unknown', Icon: AlertTriangle };

const PROBE_LABELS = {reachable: 'Frame received', unavailable: 'Stream unavailable',
  not_configured: 'No stream configured', host_not_allowed: 'Stream host not allowed',
  check_failed: 'Check failed; try again'};
const PROBE_TONES = { reachable: 'success', unavailable: 'danger', host_not_allowed: 'warning', check_failed: 'danger' };

const fmtCoord = (cam) => (cam.latitude != null && cam.longitude != null
  ? `${Number(cam.latitude).toFixed(4)}, ${Number(cam.longitude).toFixed(4)}`
  : '—');

function StatusBadge({ status }) {
  const s = statusOf(status);
  return (
    <Badge tone={s.tone} dot live={s.tone === 'success'}>
      {s.label}
    </Badge>
  );
}

function ProbeResult({ probe }) {
  if (!probe) return null;
  return (
    <div className="cam-probe" role="status">
      <Badge tone={PROBE_TONES[probe.status]}>{PROBE_LABELS[probe.status] || 'Unknown result'}</Badge>
      {probe.checked_at && <span className="muted">{new Date(probe.checked_at).toLocaleString()}</span>}
    </div>
  );
}

const Cameras = () => {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [probes, setProbes] = useState({});
  const [checking, setChecking] = useState({});
  const [view, setView] = useState('grid');
  const [query, setQuery] = useState('');

  // Loads cameras without touching loading state synchronously, so it can run
  // from the mount effect; the initial state already starts in loading mode.
  const loadCameras = () => getCameras()
    // Backend returns a plain array
    .then(data => { setCameras(Array.isArray(data) ? data : data?.cameras || []); setError(null); })
    .catch(() => setError('Failed to load camera data from backend.'))
    .finally(() => setLoading(false));

  const fetchCameras = () => {
    setLoading(true);
    setError(null);
    return loadCameras();
  };

  useEffect(() => {
    loadCameras();
    request('/api/v1/auth/me').then(user => setAdmin(user.role === 'admin')).catch(() => {});
  }, []);

  const checkCamera = async (id) => {
    setChecking(previous => ({...previous, [id]: true}));
    try {
      const result = await probeCamera(id);
      setProbes(previous => ({...previous, [id]: result}));
    } catch {
      setProbes(previous => ({...previous, [id]: {status: 'check_failed'}}));
    } finally {
      setChecking(previous => ({...previous, [id]: false}));
    }
  };

  const onlineCount   = cameras.filter(c => c.status === 'online' || c.status === 'active').length;
  const degradedCount = cameras.filter(c => c.status === 'degraded').length;
  const offlineCount  = cameras.filter(c => c.status === 'offline').length;
  const streamCount   = cameras.filter(c => c.stream_enabled).length;

  const sorted = [...cameras].sort((a, b) => String(a.camera_id || a.id).localeCompare(String(b.camera_id || b.id)));
  const q = query.trim().toLowerCase();
  const visible = q
    ? sorted.filter(c => [c.camera_id, c.id, c.name, c.location].some(v => String(v || '').toLowerCase().includes(q)))
    : sorted;

  const probeButton = (cam) => admin ? (
    <button type="button" className="btn btn--sm" disabled={checking[cam.camera_id]} onClick={() => checkCamera(cam.camera_id)}>
      {checking[cam.camera_id] ? <span className="spinner cam-spinner" aria-hidden="true" /> : <Radio size={14} aria-hidden="true" />}
      {checking[cam.camera_id] ? 'Checking…' : 'Check stream'}
    </button>
  ) : <span className="muted cam-admin-note">Administrator can check</span>;

  return (
    <div className="page cameras-page">
      <PageHeader
        eyebrow="Camera network"
        title="Camera health"
        description="Configured status is camera metadata. A connection check reads one frame from the stream on demand."
        actions={<>
          <Link to="/camera-map" className="btn"><MapIcon size={16} aria-hidden="true" /> Open map</Link>
          <button type="button" className="btn" onClick={fetchCameras} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'cam-rotating' : ''} aria-hidden="true" />
            Refresh
          </button>
        </>}
      />

      <div className="grid grid-4">
        <StatTile index={0} icon={Cctv} label="Registered cameras" value={cameras.length} loading={loading} meta="In the backend registry" />
        <StatTile index={1} icon={CheckCircle2} tone="success" label="Configured online" value={onlineCount} loading={loading}
          meta={cameras.length ? `${Math.round((onlineCount / cameras.length) * 100)}% of network` : 'No cameras yet'} />
        <StatTile index={2} icon={AlertTriangle} tone="warning" label="Degraded / offline" value={`${degradedCount} / ${offlineCount}`} loading={loading} meta="Needs attention" />
        <StatTile index={3} icon={Video} tone="info" label="Streams configured" value={streamCount} loading={loading} meta="RTSP / HTTP sources" />
      </div>

      <CameraSetup cameras={cameras} onSaved={fetchCameras} />

      <section className="card card--flush anim-in" style={{ '--i': 4 }} aria-label="Registered cameras">
        <div className="card-header cam-toolbar">
          <div>
            <h2 className="card-title"><Activity size={18} aria-hidden="true" /> Registered cameras</h2>
            <div className="card-subtitle">{loading ? 'Loading…' : `${visible.length} of ${cameras.length} shown`}</div>
          </div>
          <div className="row">
            <label className="cam-search">
              <Search size={15} aria-hidden="true" />
              <span className="sr-only">Filter cameras</span>
              <input className="input" type="search" placeholder="Filter by ID, name or area" value={query} onChange={e => setQuery(e.target.value)} />
            </label>
            <div className="segmented" role="group" aria-label="Layout">
              <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid size={14} aria-hidden="true" /> Cards</button>
              <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}><List size={14} aria-hidden="true" /> Table</button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="cam-grid">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="cam-card cam-card--skeleton" aria-hidden="true">
                <Skeleton height={18} width="40%" /><Skeleton height={14} width="70%" /><Skeleton height={60} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="cam-pad"><Notice tone="danger">{error} <button type="button" className="btn btn--sm cam-inline-btn" onClick={fetchCameras}>Try again</button></Notice></div>
        ) : cameras.length === 0 ? (
          <EmptyState icon={VideoOff} title="No cameras registered">No cameras returned by backend. Add one with the form above.</EmptyState>
        ) : visible.length === 0 ? (
          <EmptyState icon={Search} title="No matching cameras">Try a different camera ID, name or area.</EmptyState>
        ) : view === 'grid' ? (
          <div className="cam-grid">
            {visible.map((cam, i) => {
              const s = statusOf(cam.status);
              const id = cam.camera_id || cam.id;
              return (
                <article key={cam.id} className={`cam-card cam-card--${s.tone || 'neutral'} anim-in`} style={{ '--i': i }}>
                  <header className="cam-card__head">
                    <div className="cam-card__icon" aria-hidden="true"><Cctv size={18} /></div>
                    <div className="cam-card__title">
                      <span className="mono cam-card__id">{id}</span>
                      <h3>{cam.name || '—'}</h3>
                    </div>
                    <StatusBadge status={cam.status} />
                  </header>
                  <dl className="kv cam-card__kv">
                    <dt>Location</dt><dd><MapPin size={13} aria-hidden="true" className="cam-pin" />{cam.location || '—'}</dd>
                    <dt>Coordinates</dt><dd className="mono">{fmtCoord(cam)}</dd>
                    <dt>Stream</dt><dd>{cam.stream_enabled ? <Badge tone="accent">Configured</Badge> : <span className="muted">Not configured</span>}</dd>
                    <dt>Source</dt><dd><Badge tone={cam.source === 'real' ? 'success' : 'info'}>{cam.source || 'unknown'}</Badge></dd>
                  </dl>
                  <ProbeResult probe={probes[cam.camera_id]} />
                  <footer className="cam-card__foot">
                    {probeButton(cam)}
                    <div className="cam-card__links">
                      <Link className="btn btn--ghost btn--sm btn--icon" to={`/calibration?camera=${encodeURIComponent(id)}`} aria-label={`Calibrate ${id}`} title="Regions and counting lines"><Crosshair size={15} /></Link>
                      <Link className="btn btn--ghost btn--sm btn--icon" to={`/evidence?camera=${encodeURIComponent(id)}`} aria-label={`Evidence for ${id}`} title="Search evidence"><Search size={15} /></Link>
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Camera ID</th>
                  <th>Name</th>
                  <th>Location</th>
                  <th>Coordinates</th>
                  <th>Configured status</th>
                  <th>Source</th>
                  <th>Connection check</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(cam => (
                  <tr key={cam.id}>
                    {/* camera_id is the human-readable ID (e.g. CAM_01) */}
                    <td className="mono cam-strong">{cam.camera_id || cam.id}</td>
                    <td>{cam.name || '—'}</td>
                    <td><span className="cam-loc"><MapPin size={13} aria-hidden="true" />{cam.location || '—'}</span></td>
                    <td className="mono muted">{fmtCoord(cam)}</td>
                    <td><StatusBadge status={cam.status} /></td>
                    <td><Badge tone={cam.source === 'real' ? 'success' : 'info'}>{cam.source || 'unknown'}</Badge></td>
                    <td>
                      <div className="cam-probe-cell">
                        {probeButton(cam)}
                        <ProbeResult probe={probes[cam.camera_id]} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Cameras;
