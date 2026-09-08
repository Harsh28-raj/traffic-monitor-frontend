import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, RefreshCw, MapPin, Wifi } from 'lucide-react';
import { getCameras } from '../../api/cameras';
import './Cameras.css';

const Cameras = () => {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCameras = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCameras();
      // Backend returns a plain array
      setCameras(Array.isArray(data) ? data : data?.cameras || []);
    } catch (err) {
      setError('Failed to load camera data from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCameras();
  }, []);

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
          <p>Network connectivity and hardware status</p>
        </div>
        <button className="secondary-btn" onClick={fetchCameras} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="health-dashboard">
        {/* Summary cards */}
        <div className="health-summary">
          <div className="summary-card">
            <div className="value">{cameras.length}</div>
            <div className="label">Total Nodes</div>
          </div>
          <div className="summary-card">
            <div className="value success">{onlineCount}</div>
            <div className="label">Online</div>
          </div>
          <div className="summary-card">
            <div className="value warning">{degradedCount}</div>
            <div className="label">Degraded</div>
          </div>
          <div className="summary-card">
            <div className="value danger">{offlineCount}</div>
            <div className="label">Offline</div>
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
                  <th>Status</th>
                  <th>Source</th>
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
