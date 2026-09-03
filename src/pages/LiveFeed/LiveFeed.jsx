import React, { useEffect, useState } from 'react';
import CameraVideoPlaceholder from '../../components/CameraVideoPlaceholder/CameraVideoPlaceholder';
import { getCameras, getLiveDetections } from '../../services/mockApi';
import { MockWebSocket } from '../../services/websocket';
import { LayoutGrid, Maximize, Filter } from 'lucide-react';
import './LiveFeed.css';

const LiveFeed = () => {
  const [cameras, setCameras] = useState([]);
  const [detections, setDetections] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [camerasData, initDetections] = await Promise.all([
          getCameras(),
          getLiveDetections()
        ]);
        setCameras(camerasData);

        const detMap = {};
        initDetections.forEach(d => { detMap[d.cameraId] = [d]; });
        setDetections(detMap);
      } catch (err) {
        console.error("Failed to load live feed", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();

    const ws = new MockWebSocket('ws://backend/v1/realtime');
    ws.on('message', (event) => {
      setDetections(prev => ({
        ...prev,
        [event.cameraId]: [event] // Latest detection
      }));
    });

    return () => ws.close();
  }, []);

  if (loading) {
    return <div className="loading-state">Connecting to camera network...</div>;
  }

  return (
    <div className="live-feed-page">
      <div className="page-header">
        <div>
          <h2>Live Camera Network</h2>
          <p>Real-time video feeds with AI overlays</p>
        </div>
        <div className="header-actions">
          <button className="secondary-btn"><Filter size={16} /> Filter</button>
          <button className="secondary-btn"><LayoutGrid size={16} /> Layout</button>
          <button className="secondary-btn"><Maximize size={16} /> Fullscreen</button>
        </div>
      </div>

      <div className="live-camera-grid">
        {cameras.map(cam => (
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
    </div>
  );
};

export default LiveFeed;
