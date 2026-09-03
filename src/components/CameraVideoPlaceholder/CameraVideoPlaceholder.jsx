import React from 'react';
import { VideoOff, Radio } from 'lucide-react';
import './CameraVideoPlaceholder.css';

const CameraVideoPlaceholder = ({ cameraId, status, location, detections = [], isLive = false, hideDetails = false }) => {
  const isOnline = status === 'online' || status === 'degraded';
  
  return (
    <div className={`camera-placeholder-card ${status}`}>
      <div className="video-container">
        {/* Placeholder background, later replace this container content with actual <video> */}
        {!isOnline ? (
          <div className="video-offline-state">
            <VideoOff size={48} />
            <p>NO SIGNAL</p>
            <span className="sub-status">Video Feed Unavailable</span>
          </div>
        ) : (
          <div className="video-online-placeholder">
            {/* The empty black video area */}
          </div>
        )}

        {/* Overlays */}
        {isLive && isOnline && (
          <div className="live-badge">
            <Radio size={14} className="pulse-icon" />
            <span>LIVE</span>
          </div>
        )}

        {/* Detection Boxes */}
        {isOnline && detections.map((det, idx) => (
          <div 
            key={idx} 
            className="detection-overlay"
            style={{
              left: `${det.bbox?.x || 10}%`,
              top: `${det.bbox?.y || 10}%`,
              width: `${det.bbox?.w || 20}%`,
              height: `${det.bbox?.h || 20}%`
            }}
          >
            <div className="detection-label">
              <span className="plate-text">{det.plate_no}</span>
              <span className="conf">{det.confidence}%</span>
            </div>
          </div>
        ))}
      </div>

      {!hideDetails && (
        <div className="camera-details">
          <div className="camera-header">
            <h4>{cameraId}</h4>
            <span className={`status-badge ${status}`}>
              <span className="status-dot"></span>
              {status.toUpperCase()}
            </span>
          </div>
          <div className="camera-meta">
            <p>{location}</p>
            {detections.length > 0 ? (
              <p className="last-detection">Last: {detections[0].plate_no}</p>
            ) : (
              <p className="last-detection text-muted">No recent detections</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CameraVideoPlaceholder;
