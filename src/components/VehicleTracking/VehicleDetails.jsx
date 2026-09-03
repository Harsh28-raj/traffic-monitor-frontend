import React from 'react';
import { X, Navigation, Info, User, Clock, Compass } from 'lucide-react';
import './VehicleDetails.css';

const VehicleDetails = ({ vehicle, isFollowing, setIsFollowing, onClose }) => {
  return (
    <div className="vt-details-panel">
      <div className="vt-details-header">
        <h3>{vehicle.id}</h3>
        <button className="close-btn" onClick={onClose}><X size={18} /></button>
      </div>

      <div className="vt-details-status">
        <span className={`status-badge ${vehicle.status.toLowerCase()}`}>
          {vehicle.status}
        </span>
        <span className="speed">{Math.round(vehicle.status === 'STOPPED' ? 0 : (vehicle.status === 'SLOW' ? 20 : 45))} km/h</span>
      </div>

      <div className="vt-details-grid">
        <div className="vt-detail-item">
          <Compass className="detail-icon" size={16} />
          <div>
            <div className="label">DIRECTION</div>
            <div className="value">{vehicle.direction ? `${Math.round(vehicle.direction)}°` : 'N/A'}</div>
          </div>
        </div>
        
        <div className="vt-detail-item">
          <Navigation className="detail-icon" size={16} />
          <div>
            <div className="label">DISTANCE</div>
            <div className="value">12.4 km</div>
          </div>
        </div>

        <div className="vt-detail-item">
          <Info className="detail-icon" size={16} />
          <div>
            <div className="label">TYPE</div>
            <div className="value">{vehicle.type}</div>
          </div>
        </div>

        <div className="vt-detail-item">
          <User className="detail-icon" size={16} />
          <div>
            <div className="label">DRIVER</div>
            <div className="value">{vehicle.driver}</div>
          </div>
        </div>

        <div className="vt-detail-item full-width">
          <Clock className="detail-icon" size={16} />
          <div>
            <div className="label">LAST UPDATED</div>
            <div className="value">Just now</div>
          </div>
        </div>
      </div>

      <div className="vt-details-actions">
        <button 
          className={`follow-btn ${isFollowing ? 'active' : ''}`}
          onClick={() => setIsFollowing(!isFollowing)}
        >
          {isFollowing ? 'STOP FOLLOWING' : 'FOLLOW VEHICLE'}
        </button>
      </div>
    </div>
  );
};

export default VehicleDetails;
