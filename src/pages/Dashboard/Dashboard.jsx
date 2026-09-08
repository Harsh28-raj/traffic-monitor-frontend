import React, { useEffect, useState } from 'react';
import { Camera, Car, Bell, Activity, AlertTriangle } from 'lucide-react';
import StatCard from '../../components/StatCard/StatCard';
import CameraVideoPlaceholder from '../../components/CameraVideoPlaceholder/CameraVideoPlaceholder';
import { getVehicles } from '../../api/vehicles';
import { getCameras } from '../../api/cameras';
import { getAlerts } from '../../api/alerts';
import { getTrafficAnalytics, getCameraAnalytics } from '../../api/analytics';
import DEMO_CAMERAS from '../../config/demoCameras';
import './Dashboard.css';

const Dashboard = () => {
  const [vehicles, setVehicles] = useState([]);
  const [cameras, setCameras] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [trafficAnalytics, setTrafficAnalytics] = useState(null);
  const [cameraAnalytics, setCameraAnalytics] = useState(null);
  const [detections, setDetections] = useState({});
  const [vehicleState, setVehicleState] = useState({ loading: true, error: null });
  const [cameraState, setCameraState] = useState({ loading: true, error: null });
  const [alertState, setAlertState] = useState({ loading: true, error: null });
  const [trafficState, setTrafficState] = useState({ loading: true, error: null });
  const [cameraAnalyticsState, setCameraAnalyticsState] = useState({ loading: true, error: null });

  const buildDetectionMap = (cameraList) => {
    return cameraList.reduce((map, camera) => {
      const cameraDetections = Array.isArray(camera.detections) ? camera.detections : [];
      if (cameraDetections.length > 0) {
        map[camera.id] = cameraDetections;
      }
      return map;
    }, {});
  };

  useEffect(() => {
    const loadVehicles = async () => {
      try {
        const response = await getVehicles();
        const vehicleList = Array.isArray(response) ? response : response?.vehicles || [];
        setVehicles(vehicleList);
      } catch (error) {
        setVehicleState({ loading: false, error });
        return;
      }

      setVehicleState({ loading: false, error: null });
    };

    const loadCameras = async () => {
      try {
        const response = await getCameras();
        const cameraList = Array.isArray(response) ? response : response?.cameras || [];
        setCameras(cameraList);
        setDetections(buildDetectionMap(cameraList));
      } catch (error) {
        setCameraState({ loading: false, error });
        return;
      }

      setCameraState({ loading: false, error: null });
    };

    const loadAlerts = async () => {
      try {
        const response = await getAlerts();
        const alertList = Array.isArray(response) ? response : response?.alerts || [];
        setAlerts(alertList);
        setAlertState({ loading: false, error: null });
      } catch (error) {
        setAlerts([]);
        setAlertState({ loading: false, error });
      }
    };

    const loadTrafficAnalytics = async () => {
      try {
        const response = await getTrafficAnalytics();
        setTrafficAnalytics(response || null);
        setTrafficState({ loading: false, error: null });
      } catch (error) {
        setTrafficAnalytics(null);
        setTrafficState({ loading: false, error });
      }
    };

    const loadCameraAnalytics = async () => {
      try {
        const response = await getCameraAnalytics();
        setCameraAnalytics(response || null);
        setCameraAnalyticsState({ loading: false, error: null });
      } catch (error) {
        setCameraAnalytics(null);
        setCameraAnalyticsState({ loading: false, error });
      }
    };

    loadVehicles();
    loadCameras();
    loadAlerts();
    loadTrafficAnalytics();
    loadCameraAnalytics();
  }, []);

  const vehiclesLoading = vehicleState.loading;
  const camerasLoading = cameraState.loading;
  const alertsLoading = alertState.loading;
  const trafficLoading = trafficState.loading;
  const cameraAnalyticsLoading = cameraAnalyticsState.loading;

  if (vehiclesLoading && camerasLoading && alertsLoading && trafficLoading && cameraAnalyticsLoading) {
    return <div className="loading-state">Loading traffic intelligence...</div>;
  }

  const cameraCount = cameras.length;
  const vehicleCount = vehicles.length;
  const alertsUnavailable = !!alertState.error;
  const trafficUnavailable = !!trafficState.error;
  const cameraAnalyticsUnavailable = !!cameraAnalyticsState.error;
  const trafficVehicleTotal = trafficAnalytics?.total_vehicles;

  // Camera analytics derived values
  const camerasObj = cameraAnalytics?.cameras || {};
  const cameraAnalyticsGroups = Object.keys(camerasObj).length;
  const topCamera = Object.entries(camerasObj).reduce(
    (best, [id, count]) => (count > (best?.count ?? -1) ? { id, count } : best),
    null
  );

  const statConfig = [
    { title: 'Vehicles Returned', value: vehicleState.error ? 'Unavailable' : vehicleCount.toLocaleString(), icon: Car, colorClass: 'secondary', trend: 0, trendLabel: vehicleState.error ? 'backend error' : 'backend count' },
    { title: 'Cameras Returned', value: cameraCount.toLocaleString(), icon: Camera, colorClass: 'primary', trend: 0, trendLabel: 'backend count' },
    { title: 'Alerts', value: alertsUnavailable ? 'Unavailable' : alerts.length.toLocaleString(), icon: Bell, colorClass: 'danger', trend: 0, trendLabel: alertsUnavailable ? 'backend 500' : 'backend count' },
    { title: 'Total Vehicles Detected', value: trafficUnavailable ? 'Unavailable' : (trafficVehicleTotal != null ? trafficVehicleTotal.toLocaleString() : '—'), icon: Activity, colorClass: 'warning', trend: 0, trendLabel: trafficUnavailable ? 'analytics error' : 'from /analytics/traffic' },
    { title: 'Cameras Analyzed', value: cameraAnalyticsUnavailable ? 'Unavailable' : cameraAnalyticsGroups.toLocaleString(), icon: AlertTriangle, colorClass: 'warning', trend: 0, trendLabel: cameraAnalyticsUnavailable ? 'analytics error' : 'from /analytics/cameras' }
  ];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>Overview</h2>
        <p>Real-time city surveillance metrics and network status.</p>
      </div>

      <div className="stats-grid">
        {statConfig.map((config, idx) => (
          <StatCard key={idx} {...config} />
        ))}
      </div>

      <div className="dashboard-sections">
        <section className="dashboard-section main-section">
          <div className="section-header">
            <h3>Live Camera Network</h3>
            <span className="live-indicator"><span className="pulse-dot"></span> LIVE</span>
          </div>
          <div className="camera-grid">
            {DEMO_CAMERAS.map(cam => (
              <CameraVideoPlaceholder
                key={cam.cameraId}
                cameraId={cam.cameraId}
                location={cam.displayName}
                status="online"
                isDemo={true}
                videoSrc={cam.videoSrc}
                detections={[]}
              />
            ))}
          </div>
        </section>

        <section className="dashboard-section side-section">
          <div className="section-header">
            <h3>Recent Alerts</h3>
          </div>
          {alertsLoading ? (
            <div className="loading-state">Loading alerts...</div>
          ) : alertsUnavailable ? (
            <div className="empty-report">
              <Bell size={48} className="muted-icon" />
              <h3>Alerts Temporarily Unavailable</h3>
              <p>The alerts endpoint returned an error and the dashboard is waiting for backend recovery.</p>
            </div>
          ) : alerts.length === 0 ? (
            <div className="empty-report">
              <Bell size={48} className="muted-icon" />
              <h3>No Alerts Returned</h3>
              <p>The backend returned an empty alerts list.</p>
            </div>
          ) : (
            <div className="alert-mini-list">
              {alerts.slice(0, 2).map(alert => (
                <div key={alert.id} className={`alert-mini-card ${alert.severity?.toLowerCase() === 'high' || alert.severity?.toLowerCase() === 'critical' ? 'danger' : 'warning'}`}>
                  <div className="alert-mini-icon"><AlertTriangle size={16} /></div>
                  <div className="alert-mini-content">
                    <h4>{alert.vehicle_id || alert.id}</h4>
                    <p>{alert.type} • {alert.camera_id}</p>
                  </div>
                  <div className="alert-mini-time">
                    {alert.created_at ? new Date(alert.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—'}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="section-header" style={{marginTop: '24px'}}>
            <h3>Traffic Analytics</h3>
          </div>
          {trafficLoading ? (
            <div className="loading-state">Loading analytics...</div>
          ) : trafficUnavailable ? (
            <div className="empty-report">
              <Activity size={48} className="muted-icon" />
              <h3>Traffic Analytics Temporarily Unavailable</h3>
              <p>The traffic analytics endpoint returned an error.</p>
            </div>
          ) : (
            <div className="analytics-mini-card">
              <div className="analytics-mini-row">
                <span className="analytics-mini-label">Total Vehicles Detected</span>
                <span className="analytics-mini-value">{trafficVehicleTotal ?? 0}</span>
              </div>
            </div>
          )}

          <div className="section-header" style={{marginTop: '24px'}}>
            <h3>Camera Analytics</h3>
          </div>
          {cameraAnalyticsLoading ? (
            <div className="loading-state">Loading camera analytics...</div>
          ) : cameraAnalyticsUnavailable ? (
            <div className="empty-report">
              <AlertTriangle size={48} className="muted-icon" />
              <h3>Camera Analytics Temporarily Unavailable</h3>
              <p>The camera analytics endpoint returned an error.</p>
            </div>
          ) : (
            <div className="analytics-mini-card">
              <div className="analytics-mini-row">
                <span className="analytics-mini-label">Cameras Reporting</span>
                <span className="analytics-mini-value">{cameraAnalyticsGroups}</span>
              </div>
              {topCamera && (
                <div className="analytics-mini-row top-camera-row">
                  <span className="analytics-mini-label">Top Camera</span>
                  <span className="analytics-mini-value top-camera-value">
                    {topCamera.id}
                    <span className="top-camera-count">{topCamera.count} vehicles</span>
                  </span>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
