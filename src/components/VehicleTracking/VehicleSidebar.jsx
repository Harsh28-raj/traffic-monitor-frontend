import React from 'react';
import { Search, Car } from 'lucide-react';
import './VehicleSidebar.css';

const VehicleSidebar = ({ vehicles, selectedVehicleId, onSelectVehicle, searchTerm, setSearchTerm }) => {
  return (
    <div className="vt-sidebar">
      <div className="vt-sidebar-header">
        <h3>VEHICLES</h3>
        <div className="vt-search-box">
          <Search size={16} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search vehicle..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      
      <div className="vt-vehicle-list">
        {vehicles.length === 0 ? (
          <div className="no-results">No vehicles found.</div>
        ) : (
          vehicles.map(v => (
            <div 
              key={v.id} 
              className={`vt-vehicle-item ${selectedVehicleId === v.id ? 'selected' : ''}`}
              onClick={() => onSelectVehicle(v.id)}
            >
              <div className={`status-indicator ${v.status.toLowerCase()}`}></div>
              <div className="v-item-info">
                <h4>{v.id}</h4>
                <span className="v-status-text">{v.status.charAt(0) + v.status.slice(1).toLowerCase()}</span>
              </div>
              <div className="v-item-speed">
                {v.status === 'STOPPED' ? '0' : Math.round(v.status === 'SLOW' ? 15 + Math.random()*10 : 35 + Math.random()*20)} km/h
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default VehicleSidebar;
