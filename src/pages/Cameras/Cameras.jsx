import React, { useEffect, useState } from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle, XCircle, RefreshCw } from 'lucide-react';
import { getCameraHealth } from '../../services/mockApi';
import './Cameras.css';

const Cameras = () => {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const data = await getCameraHealth();
      setCameras(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const getStatusIcon = (status) => {
    switch(status) {
      case 'online': return <CheckCircle2 size={18} className="status-icon online" />;
      case 'degraded': return <AlertTriangle size={18} className="status-icon degraded" />;
      case 'offline': return <XCircle size={18} className="status-icon offline" />;
      default: return null;
    }
  };

  return (
    <div className="cameras-page">
      <div className="page-header">
        <div>
          <h2>Camera Health Monitoring</h2>
          <p>Network connectivity and hardware status</p>
        </div>
        <button className="secondary-btn" onClick={fetchHealth} disabled={loading}>
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="health-dashboard">
        <div className="health-summary">
          <div className="summary-card">
            <div className="value">{cameras.length}</div>
            <div className="label">Total Nodes</div>
          </div>
          <div className="summary-card">
            <div className="value success">{cameras.filter(c => c.status === 'online').length}</div>
            <div className="label">Online</div>
          </div>
          <div className="summary-card">
            <div className="value warning">{cameras.filter(c => c.status === 'degraded').length}</div>
            <div className="label">Degraded</div>
          </div>
          <div className="summary-card">
            <div className="value danger">{cameras.filter(c => c.status === 'offline').length}</div>
            <div className="label">Offline</div>
          </div>
        </div>

        <div className="table-container">
          {loading && cameras.length === 0 ? (
            <div className="loading-state">Loading camera diagnostics...</div>
          ) : (
            <table className="health-table">
              <thead>
                <tr>
                  <th>Camera ID</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>FPS</th>
                  <th>Uptime</th>
                  <th>Last Heartbeat</th>
                </tr>
              </thead>
              <tbody>
                {cameras.map(cam => (
                  <tr key={cam.id}>
                    <td className="fw-600">{cam.id}</td>
                    <td>{cam.name}</td>
                    <td>
                      <div className={`status-badge ${cam.status}`}>
                        {getStatusIcon(cam.status)}
                        {cam.status.toUpperCase()}
                      </div>
                    </td>
                    <td>{cam.fps > 0 ? `${cam.fps} fps` : '--'}</td>
                    <td>{cam.uptime}</td>
                    <td className="text-muted">{cam.lastHeartbeat}</td>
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
