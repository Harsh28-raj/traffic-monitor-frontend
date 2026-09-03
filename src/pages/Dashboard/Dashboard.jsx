import React, { useEffect, useState } from 'react';
import { Camera, Car, Bell, Activity, AlertTriangle } from 'lucide-react';
import StatCard from '../../components/StatCard/StatCard';
import CameraVideoPlaceholder from '../../components/CameraVideoPlaceholder/CameraVideoPlaceholder';
import { getDashboardStats, getCameras, getLiveDetections } from '../../services/mockApi';
import { MockWebSocket } from '../../services/websocket';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [cameras, setCameras] = useState([]);
  const [detections, setDetections] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [statsData, camerasData, initDetections] = await Promise.all([
          getDashboardStats(),
          getCameras(),
          getLiveDetections()
        ]);
        setStats(statsData);
        setCameras(camerasData);

        const detMap = {};
        initDetections.forEach(d => { detMap[d.cameraId] = [d]; });
        setDetections(detMap);
      } catch (err) {
        console.error("Failed to load dashboard data", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();

    // Setup websocket
    const ws = new MockWebSocket('ws://backend/v1/realtime');
    ws.on('message', (event) => {
      setDetections(prev => ({
        ...prev,
        [event.cameraId]: [event] // Keep only latest for simplicity on dashboard
      }));
    });

    return () => ws.close();
  }, []);

  if (loading) {
    return <div className="loading-state">Loading traffic intelligence...</div>;
  }

  const statConfig = [
    { title: "Active Cameras", value: `${stats.activeCameras} / ${stats.totalCameras}`, icon: Camera, colorClass: "primary", trend: 2, trendLabel: "vs yesterday" },
    { title: "Vehicles Detected", value: stats.vehiclesDetectedToday.toLocaleString(), icon: Car, colorClass: "secondary", trend: 12, trendLabel: "vs average" },
    { title: "Active Alerts", value: stats.activeAlerts < 10 ? `0${stats.activeAlerts}` : stats.activeAlerts, icon: Bell, colorClass: "danger", trend: -1, trendLabel: "resolved" },
    { title: "Avg Speed (km/h)", value: stats.avgSpeed, icon: Activity, colorClass: "success", trend: -4, trendLabel: "traffic flow" },
    { title: "Congested Zones", value: stats.congestedZones < 10 ? `0${stats.congestedZones}` : stats.congestedZones, icon: AlertTriangle, colorClass: "warning", trend: 0, trendLabel: "stable" }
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
            {cameras.slice(0, 4).map(cam => (
              <CameraVideoPlaceholder 
                key={cam.id}
                cameraId={cam.id}
                status={cam.status}
                location={cam.name}
                detections={detections[cam.id] || []}
                isLive={cam.status === 'online'}
              />
            ))}
          </div>
        </section>

        <section className="dashboard-section side-section">
          <div className="section-header">
            <h3>Recent Alerts</h3>
          </div>
          <div className="alert-mini-list">
             {/* We can fetch alerts later, using a simple placeholder list for now to match layout */}
             <div className="alert-mini-card danger">
               <div className="alert-mini-icon"><AlertTriangle size={16} /></div>
               <div className="alert-mini-content">
                 <h4>HR26BB1234</h4>
                 <p>Blacklisted Vehicle • CAM-05</p>
               </div>
               <div className="alert-mini-time">2m ago</div>
             </div>
             <div className="alert-mini-card warning">
               <div className="alert-mini-icon"><Bell size={16} /></div>
               <div className="alert-mini-content">
                 <h4>DL1CA9876</h4>
                 <p>Speeding • CAM-02</p>
               </div>
               <div className="alert-mini-time">5m ago</div>
             </div>
          </div>

          <div className="section-header" style={{marginTop: '24px'}}>
            <h3>Traffic Density</h3>
          </div>
          <div className="density-mini-chart">
            {/* Simple CSS bars to simulate a chart in the sidebar before Recharts is used in Analytics page */}
            <div className="density-bar-row">
              <span>Connaught Place</span>
              <div className="bar-track"><div className="bar-fill" style={{width: '85%'}}></div></div>
            </div>
            <div className="density-bar-row">
              <span>Lajpat Nagar</span>
              <div className="bar-track"><div className="bar-fill" style={{width: '70%'}}></div></div>
            </div>
            <div className="density-bar-row">
              <span>Hauz Khas</span>
              <div className="bar-track"><div className="bar-fill" style={{width: '50%'}}></div></div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
