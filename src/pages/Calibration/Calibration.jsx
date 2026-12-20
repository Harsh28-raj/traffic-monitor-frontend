import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { request } from '../../api/client';
import './Calibration.css';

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
      setCameras(rows); setUser(account); if (rows.length) setCamera(current => current || rows[0].camera_id);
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
  return <section className="calibration-page">
    <h1>Camera calibration</h1>
    <p>Use a still frame from this camera with the same crop and orientation as its videos. Reference images stay in this browser.</p>
    <p>Regions filter vehicle centers. Counting lines record finite-line crossings with jitter suppression; they do not measure speed.</p>
    <div className="calibration-controls">
      <label>Camera<select aria-label="Calibration camera" value={camera} disabled={busy} onChange={e => selectCamera(e.target.value)}>
        <option value="">Select camera</option>{cameras.map(row => <option key={row.id} value={row.camera_id}>{row.camera_id} · {row.name}</option>)}
      </select></label>
      <label>Reference frame<input key={camera} aria-label="Reference frame" type="file" accept="image/*" disabled={loadedCamera !== camera} onChange={chooseImage} /></label>
      <label><input type="checkbox" checked={calibration.enabled} disabled={user?.role !== 'admin'}
        onChange={e => setCalibration({ ...calibration, enabled: e.target.checked })} /> Enable regions and counting lines</label>
      <span>Saved version {version} · reference {calibration.reference_width} × {calibration.reference_height}</span>
    </div>
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    {user?.role === 'admin' && <div className="calibration-controls">
      <label>Shape type<select aria-label="Shape type" value={kind} onChange={e => { setKind(e.target.value); setPoints([]); }}>
        <option value="include">Road inclusion region</option><option value="exclude">Exclusion region</option><option value="line">Counting line</option>
      </select></label>
      <label>Shape name<input aria-label="Shape name" value={name} maxLength={60} onChange={e => setName(e.target.value)} /></label>
      <button disabled={!points.length} onClick={() => setPoints(points.slice(0,-1))}>Undo point</button>
      <button disabled={points.length < (kind === 'line' ? 2 : 3)} onClick={finishShape}>Add shape</button>
      <button disabled={!camera || loadedCamera !== camera || busy || points.length > 0} onClick={save}>Save calibration</button>
    </div>}
    {image ? <div className="calibration-frame">
      <img src={image} alt="Camera calibration reference" onLoad={event => {
        const width = event.target.naturalWidth, height = event.target.naturalHeight;
        if (width > 8192 || height > 8192) { setError('Reference dimensions must be at most 8192 pixels.'); setImage(null); return; }
        setCalibration(value => ({ ...value, reference_width: width, reference_height: height }));
      }} />
      <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-label="Calibration drawing canvas" onClick={addPoint}>
        {shapes.map(shape => shape.kind === 'line'
          ? <polyline key={shape.id} points={shape.points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#ffbd44" strokeWidth=".005" />
          : <polygon key={shape.id} points={shape.points.map(p => `${p.x},${p.y}`).join(' ')}
              fill={shape.kind === 'include' ? '#22c89933' : '#f8717144'} stroke={shape.kind === 'include' ? '#22c899' : '#f87171'} strokeWidth=".003" />)}
        <polyline points={points.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#38bdf8" strokeWidth=".004" />
        {points.map((p,index) => <circle key={index} cx={p.x} cy={p.y} r=".007" fill="#38bdf8" />)}
      </svg>
    </div> : <p>Load a reference image to draw or inspect saved shapes.</p>}
    <ul className="calibration-shapes">{shapes.map(shape => <li key={shape.id}>{shape.name} · {shape.kind} · {shape.points.length} points
      {user?.role === 'admin' && <button onClick={() => setCalibration({ ...calibration,
        regions: calibration.regions.filter(r => r.id !== shape.id), lines: calibration.lines.filter(line => line.id !== shape.id) })}>Remove {shape.name}</button>}
    </li>)}</ul>
    <h2>Recorded analysis crossings</h2><p>Directions follow the line’s endpoint order. Counts are separated by data source and calibration version.</p>
    <button onClick={() => request(`/api/v1/analytics/line-crossings?camera=${encodeURIComponent(camera)}`)
      .then(result => { setCounts(result.items); setLimitedCounts(result.limited); }).catch(() => setError('Unable to refresh counts.'))}>Refresh line counts</button>
    {limitedCounts && <p role="status">Only the first 1,000 count groups are shown.</p>}
    <ul>{counts.map((row, index) => <li key={index}>{row.line_name} · {row.direction} · {row.count} crossings · {row.source} · version {row.calibration_version}</li>)}</ul>
    <Link to="/camera-map">Back to camera map</Link>
  </section>;
}
