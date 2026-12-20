import CameraSetup from '../../components/CameraSetup';
import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, RefreshCw, MapPin, Wifi } from 'lucide-react';
import { getCameras, probeCamera } from '../../api/cameras';
import { request } from '../../api/client';
import './Cameras.css';

const Cameras = () => {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [probes, setProbes] = useState({});
  const [checking, setChecking] = useState({});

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
  const probeLabels = {reachable: 'Frame received', unavailable: 'Stream unavailable',
    not_configured: 'No stream configured', host_not_allowed: 'Stream host not allowed',
    check_failed: 'Check failed; try again'};

  const getStatusIcon = (status) => {
    switch (status) {
      case 'online':   return <CheckCircle2 size={18} className="status-icon online" />;
      case 'degraded': return <AlertTriangle size={18} className="status-icon degraded" />;
      case 'offline':  return <XCircle size={18} className="status-icon offline" />;
      default:         return <AlertTriangle size={18} className="status-icon degraded" />;
    }
  };

  const onlineCount   = cameras.filter(c => c.status === 'online').length;
  const degradedCount = cameras.filter(c => c.status === 'degraded').length;
  const offlineCount  = cameras.filter(c => c.status === 'offline').length;

  return (
    <div className="cameras-page">
      <div className="page-header">
        <div>
          <h2>Camera Health Monitoring</h2>
          <p>Configured status is camera metadata. A connection check reads one frame on demand.</p>
        </div>
        <button className="secondary-btn" onClick={fetchCameras} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      <CameraSetup cameras={cameras} onSaved={fetchCameras} />
      <div className="health-dashboard">
        {/* Summary cards */}
        <div className="health-summary">
          <div className="summary-card">
            <div className="value">{cameras.length}</div>
            <div className="label">Total Nodes</div>
          </div>
          <div className="summary-card">
            <div className="value success">{onlineCount}</div>
            <div className="label">Configured online</div>
          </div>
          <div className="summary-card">
            <div className="value warning">{degradedCount}</div>
            <div className="label">Configured degraded</div>
          </div>
          <div className="summary-card">
            <div className="value danger">{offlineCount}</div>
            <div className="label">Configured offline</div>
          </div>
        </div>

        {/* Table */}
        <div className="table-container">
          {loading ? (
            <div className="loading-state">Loading camera diagnostics…</div>
          ) : error ? (
            <div className="error-state">{error}</div>
          ) : cameras.length === 0 ? (
            <div className="empty-state">No cameras returned by backend.</div>
          ) : (
            <table className="health-table">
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
                {cameras.map(cam => (
                  <tr key={cam.id}>
                    {/* camera_id is the human-readable ID (e.g. CAM_01) */}
                    <td className="fw-600">{cam.camera_id || cam.id}</td>
                    <td>{cam.name || '—'}</td>
                    <td>
                      <span className="location-cell">
                        <MapPin size={13} />
                        {cam.location || '—'}
                      </span>
                    </td>
                    <td className="text-muted coord-cell">
                      {cam.latitude != null && cam.longitude != null
                        ? `${Number(cam.latitude).toFixed(4)}, ${Number(cam.longitude).toFixed(4)}`
                        : '—'}
                    </td>
                    <td>
                      <div className={`status-badge ${cam.status || 'offline'}`}>
                        {getStatusIcon(cam.status)}
                        {(cam.status || 'unknown').toUpperCase()}
                      </div>
                    </td>
                    <td>
                      <span className={`source-tag ${cam.source === 'real' ? 'real' : 'demo'}`}>
                        <Wifi size={11} />
                        {cam.source || 'unknown'}
                      </span>
                    </td>
                    <td>
                      {admin && <button disabled={checking[cam.camera_id]} onClick={() => checkCamera(cam.camera_id)}>
                        {checking[cam.camera_id] ? 'Checking…' : 'Check stream'}
                      </button>}
                      {probes[cam.camera_id] && <div role="status">
                        {probeLabels[probes[cam.camera_id].status] || 'Unknown result'}
                        {probes[cam.camera_id].checked_at && ` · ${new Date(probes[cam.camera_id].checked_at).toLocaleString()}`}
                      </div>}
                      {!admin && 'Administrator can check'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Cameras;
