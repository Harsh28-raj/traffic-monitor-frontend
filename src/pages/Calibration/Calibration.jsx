import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import {
  Crosshair, ImageUp, Undo2, Plus, Save, Trash2, RefreshCw, Map as MapIcon, Spline, Hexagon, Ban, ArrowLeftRight, Layers,
} from 'lucide-react';
import { request } from '../../api/client';
import { PageHeader, Badge, Notice, EmptyState } from '../../components/ui';
import { fmtNumber } from '../../components/ui/format';
import './Calibration.css';

const KIND_META = {
  include: { label: 'Inclusion region', tone: 'success', Icon: Hexagon },
  exclude: { label: 'Exclusion region', tone: 'danger', Icon: Ban },
  line:    { label: 'Counting line', tone: 'warning', Icon: Spline },
};
const prettyDirection = (d) => String(d || '').replace(/_to_/g, ' → ').replace(/_/g, ' ');
const shortDirection = (d) => String(d || '').replace(/positive/g, '+').replace(/negative/g, '−').replace(/_to_/g, ' → ').replace(/_/g, ' ');
const SERIES = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)'];

const EMPTY = { enabled: false, reference_width: 1920, reference_height: 1080, regions: [], lines: [] };

export default function Calibration() {
  const [search] = useSearchParams();
  const [camera, setCamera] = useState(search.get('camera') || '');
  const [cameras, setCameras] = useState([]);
  const [calibration, setCalibration] = useState(EMPTY);
  const [version, setVersion] = useState(0);
  const [kind, setKind] = useState('include');
  const [name, setName] = useState('');
  const [points, setPoints] = useState([]);
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [user, setUser] = useState(null);
  const [counts, setCounts] = useState([]);
  const [loadedCamera, setLoadedCamera] = useState(null);
  const [limitedCounts, setLimitedCounts] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([request('/api/v1/cameras'), request('/api/v1/auth/me')]).then(([rows, account]) => {
      if (!active) return;
      const sorted = [...rows].sort((a, b) => String(a.camera_id).localeCompare(String(b.camera_id)));
      setCameras(sorted); setUser(account); if (sorted.length) setCamera(current => current || sorted[0].camera_id);
    }).catch(() => { if (active) setError('Unable to load cameras.'); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!camera) return;
    let active = true;
    Promise.all([request(`/api/v1/cameras/${encodeURIComponent(camera)}/calibration`),
      request(`/api/v1/analytics/line-crossings?camera=${encodeURIComponent(camera)}`)])
      .then(([saved, traffic]) => {
        if (active) { setCalibration(saved.calibration); setVersion(saved.version); setCounts(traffic.items); setLimitedCounts(traffic.limited); setLoadedCamera(camera); }
      }).catch(() => { if (active) setError('Unable to load camera calibration.'); });
    return () => { active = false; };
  }, [camera]);
  // Switching camera discards the previous camera's working state; done in the
  // event handler rather than the load effect to avoid an extra render pass.
  function selectCamera(next) {
    setLoadedCamera(null); setImage(null); setPoints([]); setMessage(''); setError('');
    setCamera(next);
  }
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

  function chooseImage(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      setError('Choose an image smaller than 10 MB.'); return;
    }
    setImage(URL.createObjectURL(file)); setPoints([]);
  }
  function addPoint(event) {
    if (user?.role !== 'admin' || loadedCamera !== camera) return;
    if (points.length >= (kind === 'line' ? 2 : 16)) return;
    const box = event.currentTarget.getBoundingClientRect();
    setPoints([...points, { x: Math.max(0, Math.min(1, (event.clientX-box.left)/box.width)),
      y: Math.max(0, Math.min(1, (event.clientY-box.top)/box.height)) }]);
  }
  function finishShape() {
    const shape = { id: crypto.randomUUID(), name: name.trim() || `${kind} ${calibration.regions.length + calibration.lines.length + 1}`, points };
    setCalibration(kind === 'line' ? { ...calibration, lines: [...calibration.lines, shape] }
      : { ...calibration, regions: [...calibration.regions, { ...shape, kind }] });
    setPoints([]); setName('');
  }
  async function save() {
    if (loadedCamera !== camera) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await request(`/api/v1/cameras/${encodeURIComponent(camera)}/calibration`, {
        method: 'POST', body: { expected_version: version, calibration },
      });
      setVersion(result.version); setCalibration(result.calibration);
      setMessage(`Saved calibration version ${result.version}. New uploads use this version; existing jobs keep their snapshot.`);
    } catch (err) {
      setError(typeof err.data?.detail === 'string' ? err.data.detail
        : 'Invalid geometry. Check point order, non-intersecting regions, distinct line endpoints and shape limits.');
    } finally { setBusy(false); }
  }
  const shapes = [...calibration.regions, ...calibration.lines.map(line => ({ ...line, kind: 'line' }))];
  const isAdmin = user?.role === 'admin';
  const ready = !!camera && loadedCamera === camera;
  const totalCrossings = counts.reduce((sum, row) => sum + (Number(row.count) || 0), 0);
  const chartData = counts.map(row => ({ name: `${row.line_name} ${shortDirection(row.direction)}`, count: Number(row.count) || 0 }));
  const refreshCounts = () => request(`/api/v1/analytics/line-crossings?camera=${encodeURIComponent(camera)}`)
    .then(result => { setCounts(result.items); setLimitedCounts(result.limited); }).catch(() => setError('Unable to refresh counts.'));
  const pointsNeeded = kind === 'line' ? 2 : 3;

  const drawing = <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-label="Calibration drawing canvas" onClick={image ? addPoint : undefined}
    className={image && isAdmin ? 'calib-svg calib-svg--draw' : 'calib-svg'}>
    {shapes.map(shape => shape.kind === 'line'
      ? <polyline key={shape.id} points={shape.points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#f59e0b" strokeWidth=".005" strokeLinecap="round" />
      : <polygon key={shape.id} points={shape.points.map(p => `${p.x},${p.y}`).join(' ')}
          fill={shape.kind === 'include' ? '#22c55e33' : '#ef444444'} stroke={shape.kind === 'include' ? '#22c55e' : '#ef4444'} strokeWidth=".003" />)}
    <polyline points={points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#38bdf8" strokeWidth=".004" strokeDasharray=".01 .006" />
    {points.map((p,index) => <circle key={index} cx={p.x} cy={p.y} r=".007" fill="#38bdf8" />)}
  </svg>;

  return <div className="page calibration-page">
    <PageHeader
      eyebrow="Camera network"
      title="Camera calibration"
      description="Use a still frame from this camera with the same crop and orientation as its videos. Reference images stay in this browser."
      actions={<Link to="/camera-map" className="btn"><MapIcon size={16} aria-hidden="true" /> Back to camera map</Link>}
    />

    <div className="toolbar calib-toolbar anim-in" style={{ '--i': 0 }}>
      <div className="field calib-field-camera">
        <label htmlFor="calib-camera">Camera</label>
        <select id="calib-camera" className="select" aria-label="Calibration camera" value={camera} disabled={busy} onChange={e => selectCamera(e.target.value)}>
          <option value="">Select camera</option>{cameras.map(row => <option key={row.id} value={row.camera_id}>{row.camera_id} · {row.name}</option>)}
        </select>
      </div>
      <div className="field">
        <span className="label" id="calib-ref-label">Reference frame</span>
        <label className={`btn calib-file ${loadedCamera !== camera ? 'calib-file--disabled' : ''}`}>
          <ImageUp size={16} aria-hidden="true" /> {image ? 'Replace image' : 'Choose image'}
          <input key={camera} className="sr-only" aria-label="Reference frame" type="file" accept="image/*" disabled={loadedCamera !== camera} onChange={chooseImage} />
        </label>
      </div>
      <label className="calib-switch">
        <input type="checkbox" checked={calibration.enabled} disabled={!isAdmin}
          onChange={e => setCalibration({ ...calibration, enabled: e.target.checked })} />
        <span className="calib-switch__track" aria-hidden="true"><span /></span>
        <span>Enable regions and counting lines</span>
      </label>
      <div className="spacer" />
      <div className="calib-meta">
        <Badge tone={calibration.enabled ? 'success' : undefined} dot>{calibration.enabled ? 'Enabled' : 'Disabled'}</Badge>
        <Badge tone="accent">Version {version}</Badge>
        <span className="mono muted">{calibration.reference_width} × {calibration.reference_height}</span>
      </div>
    </div>

    {error && <Notice tone="danger">{error}</Notice>}{message && <Notice tone="success">{message}</Notice>}

    <div className="calib-layout">
      <section className="card card--flush anim-in" style={{ '--i': 1 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title"><Crosshair size={18} aria-hidden="true" /> Geometry editor</h2>
            <div className="card-subtitle">Regions filter vehicle centers. Counting lines record finite-line crossings with jitter suppression; they do not measure speed.</div>
          </div>
        </div>

        {isAdmin && <div className="calib-tools">
          <div className="field">
            <label htmlFor="calib-kind">Shape type</label>
            <select id="calib-kind" className="select" aria-label="Shape type" value={kind} onChange={e => { setKind(e.target.value); setPoints([]); }}>
              <option value="include">Road inclusion region</option><option value="exclude">Exclusion region</option><option value="line">Counting line</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="calib-name">Shape name</label>
            <input id="calib-name" className="input" aria-label="Shape name" value={name} maxLength={60} placeholder="e.g. Stop line" onChange={e => setName(e.target.value)} />
          </div>
          <div className="calib-tools__btns">
            <button type="button" className="btn" disabled={!points.length} onClick={() => setPoints(points.slice(0,-1))}><Undo2 size={16} aria-hidden="true" /> Undo point</button>
            <button type="button" className="btn" disabled={points.length < pointsNeeded} onClick={finishShape}><Plus size={16} aria-hidden="true" /> Add shape</button>
            <button type="button" className="btn btn--primary" disabled={!camera || loadedCamera !== camera || busy || points.length > 0} onClick={save}>
              {busy ? <span className="spinner calib-spinner" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />} Save calibration
            </button>
          </div>
        </div>}

        <div className="calib-stage">
          {image ? <div className="calibration-frame">
            <img src={image} alt="Camera calibration reference" onLoad={event => {
              const width = event.target.naturalWidth, height = event.target.naturalHeight;
              if (width > 8192 || height > 8192) { setError('Reference dimensions must be at most 8192 pixels.'); setImage(null); return; }
              setCalibration(value => ({ ...value, reference_width: width, reference_height: height }));
            }} />
            {drawing}
          </div> : <div className="calibration-frame calibration-frame--empty" style={{ aspectRatio: `${calibration.reference_width} / ${calibration.reference_height}` }}>
            {!ready ? <div className="calib-loading"><span className="spinner" aria-hidden="true" /></div> : drawing}
            <div className="calib-empty-hint">
              <ImageUp size={18} aria-hidden="true" />
              <span>Load a reference image to draw or inspect saved shapes.{shapes.length > 0 && ' Saved shapes are previewed on a blank frame.'}</span>
            </div>
          </div>}
          {image && isAdmin && <p className="calib-drawhint">
            Click the frame to place points · {points.length}/{kind === 'line' ? 2 : 16} points · at least {pointsNeeded} needed
          </p>}
        </div>
      </section>

      <div className="calib-side">
        <section className="card anim-in" style={{ '--i': 2 }}>
          <div className="card-header">
            <h2 className="card-title"><Layers size={18} aria-hidden="true" /> Shapes</h2>
            <span className="muted mono">{shapes.length}</span>
          </div>
          {shapes.length ? <ul className="calibration-shapes">{shapes.map(shape => {
            const meta = KIND_META[shape.kind] || KIND_META.include;
            return <li key={shape.id}>
              <span className={`calib-shape-icon calib-shape-icon--${meta.tone}`} aria-hidden="true"><meta.Icon size={15} /></span>
              <span className="calib-shape-text">
                <strong>{shape.name}</strong>
                <span>{meta.label} · {shape.points.length} points</span>
              </span>
              {isAdmin && <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label={`Remove ${shape.name}`} onClick={() => setCalibration({ ...calibration,
                regions: calibration.regions.filter(r => r.id !== shape.id), lines: calibration.lines.filter(line => line.id !== shape.id) })}><Trash2 size={15} /></button>}
            </li>;
          })}</ul> : <EmptyState icon={Spline} title="No shapes yet">Add an inclusion region or a counting line on a reference frame.</EmptyState>}
        </section>

        <section className="card anim-in" style={{ '--i': 3 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title"><ArrowLeftRight size={18} aria-hidden="true" /> Recorded analysis crossings</h2>
              <div className="card-subtitle">Directions follow the line’s endpoint order. Counts are separated by data source and calibration version.</div>
            </div>
            <button type="button" className="btn btn--sm btn--icon" aria-label="Refresh line counts" title="Refresh line counts" onClick={refreshCounts}><RefreshCw size={15} /></button>
          </div>
          {limitedCounts && <Notice tone="warning">Only the first 1,000 count groups are shown.</Notice>}
          {counts.length ? <>
            <div className="calib-total">
              <span className="calib-total__value mono">{fmtNumber(totalCrossings)}</span>
              <span className="muted">crossings recorded for {camera}</span>
            </div>
            <div className="calib-chart" role="img" aria-label={`Line crossings by direction for ${camera}`}>
              <ResponsiveContainer width="100%" height={Math.max(120, chartData.length * 44)}>
                <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }}>
                  <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis type="number" stroke="var(--text-3)" tick={{ fontSize: 11 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={110} stroke="var(--text-3)" tick={{ fontSize: 11, fill: 'var(--text-2)' }} />
                  <Tooltip cursor={{ fill: 'rgba(56,189,248,0.06)' }}
                    contentStyle={{ background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text)' }} />
                  <Bar dataKey="count" name="Crossings" radius={[0, 6, 6, 0]} barSize={18}>
                    {chartData.map((row, index) => <Cell key={row.name} fill={SERIES[index % SERIES.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="table-wrap">
              <table className="table calib-table">
                <thead><tr><th>Line · direction</th><th className="num">Crossings</th><th>Source</th><th className="num">Ver.</th></tr></thead>
                <tbody>{counts.map((row, index) => <tr key={index}>
                  <td><strong className="calib-line">{row.line_name}</strong><span className="calib-dir">{prettyDirection(row.direction)}</span></td>
                  <td className="num">{fmtNumber(row.count)}</td>
                  <td><Badge tone={row.source === 'real' ? 'success' : 'info'}>{row.source}</Badge></td>
                  <td className="num">v{row.calibration_version}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </> : <EmptyState icon={ArrowLeftRight} title="No crossings recorded">
            {camera ? `No counting-line crossings have been recorded for ${camera} yet.` : 'Select a camera to see its counts.'}
          </EmptyState>}
        </section>
      </div>
    </div>
  </div>;
}
