import React from 'react';
import { Search, AlertTriangle } from 'lucide-react';
import './VehicleSidebar.css';

const VehicleSidebar = ({
  vehicles,
  loading,
  error,
  selectedVehicleId,
  onSelectVehicle,
  searchTerm,
  setSearchTerm,
}) => {
  return (
    <div className="vt-sidebar">
      <div className="vt-sidebar-header">
        <h3>VEHICLES</h3>
        <div className="vt-search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search plate or ID…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      <div className="vt-vehicle-list">
        {loading ? (
          <div className="no-results">Loading vehicles…</div>
        ) : error ? (
          <div className="list-error">
            <AlertTriangle size={16} />
            {error}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="no-results">
            {searchTerm
              ? `No vehicles found matching "${searchTerm}".`
              : 'No vehicles returned by backend.'}
          </div>
        ) : (
          vehicles.map(v => (
            <div
              key={v.id}
              className={`vt-vehicle-item ${selectedVehicleId === v.id ? 'selected' : ''}`}
              onClick={() => onSelectVehicle(v.id)}
            >
              <div className={`status-indicator ${(v.status || 'unknown').toLowerCase()}`} />
              <div className="v-item-info">
                <h4>{v.plate_number || v.id}</h4>
                {(v.vehicle_type || v.make) && (
                  <span className="v-sub">
                    {[v.vehicle_type, v.make].filter(Boolean).join(' · ')}
                  </span>
                )}
                <span className="v-status-text">{(v.status || 'unknown').toLowerCase()}</span>
              </div>
              {/* No fake speed — we don't have real speed from the backend */}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default VehicleSidebar;
