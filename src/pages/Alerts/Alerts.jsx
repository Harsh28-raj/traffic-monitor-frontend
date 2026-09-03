import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, Check, X, ShieldAlert } from 'lucide-react';
import { getAlerts, updateAlert } from '../../services/mockApi';
import './Alerts.css';

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlerts();
  }, []);

  const loadAlerts = async () => {
    try {
      const data = await getAlerts('active');
      setAlerts(data.alerts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, newStatus) => {
    try {
      // Optimistic update
      setAlerts(prev => prev.filter(a => a.id !== id));
      await updateAlert(id, newStatus);
    } catch (err) {
      console.error(err);
      // Reload on error to restore state
      loadAlerts();
    }
  };

  if (loading) {
    return <div className="loading-state">Loading active alerts...</div>;
  }

  return (
    <div className="alerts-page">
      <div className="page-header">
        <h2>System Alerts</h2>
        <p>Review and act upon high-priority incidents</p>
      </div>

      {alerts.length === 0 ? (
        <div className="empty-alerts">
          <ShieldAlert size={64} className="success-icon" />
          <h3>No Active Alerts</h3>
          <p>The city network is clear.</p>
        </div>
      ) : (
        <div className="alerts-list">
          {alerts.map(alert => (
            <div key={alert.id} className={`alert-card ${alert.severity}`}>
              <div className="alert-icon-wrapper">
                <AlertTriangle size={24} />
              </div>
              <div className="alert-content">
                <div className="alert-header">
                  <h3>{alert.plate_no}</h3>
                  <span className={`severity-badge ${alert.severity}`}>
                    {alert.severity.toUpperCase()}
                  </span>
                </div>
                <div className="alert-meta">
                  <span>Type: {alert.type.charAt(0).toUpperCase() + alert.type.slice(1)}</span>
                  <span className="dot">•</span>
                  <span>Camera: {alert.camera_id}</span>
                  <span className="dot">•</span>
                  <span className="time"><Clock size={12}/> {alert.timestamp}</span>
                </div>
              </div>
              <div className="alert-actions">
                <button 
                  className="action-btn confirm"
                  onClick={() => handleAction(alert.id, 'confirmed')}
                  title="Confirm Incident"
                >
                  <Check size={18} /> Confirm
                </button>
                <button 
                  className="action-btn dismiss"
                  onClick={() => handleAction(alert.id, 'dismissed')}
                  title="Dismiss False Alarm"
                >
                  <X size={18} /> Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Alerts;
