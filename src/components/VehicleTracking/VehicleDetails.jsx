import React from 'react';
import { X, Info, Clock, Camera, Palette, Car, Hash, AlertTriangle } from 'lucide-react';
import './VehicleDetails.css';

const formatTs = (iso) => {
  if (!iso) return 'N/A';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
};

const VehicleDetails = ({
  vehicleId,
  vehicleDetail,
  detections,
  trajectoryRaw,
  trajectoryPoints,
  loading,
  error,
  onClose,
}) => {
  return (
    <div className="vt-details-panel">
      <div className="vt-details-header">
        <h3>
          {loading
            ? 'Loading…'
            : error
              ? 'Error'
              : vehicleDetail?.plate_number || vehicleId}
        </h3>
        <button className="close-btn" onClick={onClose}><X size={18} /></button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="vt-details-loading">
          <div className="vt-details-spinner" />
          <p>Fetching vehicle data…</p>
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div className="vt-details-error">
          <AlertTriangle size={32} />
          <p>{error}</p>
        </div>
      )}

      {/* Content — only when loaded successfully */}
      {!loading && !error && vehicleDetail && (
        <>
          {/* Status badge */}
          <div className="vt-details-status">
            <span className={`status-badge ${(vehicleDetail.status || 'unknown').toLowerCase()}`}>
              {(vehicleDetail.status || 'UNKNOWN').toUpperCase()}
            </span>
            {trajectoryRaw?.total_sightings != null && (
              <span className="sightings-badge">
                {trajectoryRaw.total_sightings} sighting{trajectoryRaw.total_sightings !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* Details grid */}
          <div className="vt-details-grid">

            <div className="vt-detail-item">
              <Hash className="detail-icon" size={15} />
              <div>
                <div className="label">VEHICLE ID</div>
                <div className="value mono">{vehicleDetail.id}</div>
              </div>
            </div>

            <div className="vt-detail-item">
              <Info className="detail-icon" size={15} />
              <div>
                <div className="label">TYPE</div>
                <div className="value">{vehicleDetail.vehicle_type || '—'}</div>
              </div>
            </div>

            <div className="vt-detail-item">
              <Car className="detail-icon" size={15} />
              <div>
                <div className="label">MAKE / MODEL</div>
                <div className="value">
                  {[vehicleDetail.make, vehicleDetail.model].filter(Boolean).join(' ') || '—'}
                </div>
              </div>
            </div>

            <div className="vt-detail-item">
              <Palette className="detail-icon" size={15} />
              <div>
                <div className="label">COLOR</div>
                <div className="value">{vehicleDetail.color || '—'}</div>
              </div>
            </div>

            <div className="vt-detail-item">
              <Camera className="detail-icon" size={15} />
              <div>
                <div className="label">LAST CAMERA</div>
                <div className="value">{vehicleDetail.last_camera_id || '—'}</div>
              </div>
            </div>

            <div className="vt-detail-item full-width">
              <Clock className="detail-icon" size={15} />
              <div>
                <div className="label">FIRST SEEN</div>
                <div className="value">{formatTs(vehicleDetail.first_seen_at)}</div>
              </div>
            </div>

            <div className="vt-detail-item full-width">
              <Clock className="detail-icon" size={15} />
              <div>
                <div className="label">LAST SEEN</div>
                <div className="value">{formatTs(vehicleDetail.last_seen_at)}</div>
              </div>
            </div>

          </div>

          {/* Trajectory summary — sole source: trajectoryPoints (parsed from trajectory API) */}
          <div className="vt-details-trajectory">
            <h4>TRAJECTORY</h4>
            {trajectoryPoints.length === 0 ? (
              <p className="traj-empty">No trajectory data available.</p>
            ) : (
              <>
                <div className="traj-summary-row">
                  <span className="traj-summary-label">Camera sightings</span>
                  <span className="traj-summary-val">{trajectoryPoints.length}</span>
                </div>

                <div className="traj-summary-row">
                  <span className="traj-summary-label">First camera</span>
                  <span className="traj-summary-val">
                    {trajectoryPoints[0].camera_id || '—'}
                  </span>
                </div>

                {trajectoryPoints.length > 1 && (
                  <div className="traj-summary-row">
                    <span className="traj-summary-label">Last camera</span>
                    <span className="traj-summary-val">
                      {trajectoryPoints[trajectoryPoints.length - 1].camera_id || '—'}
                    </span>
                  </div>
                )}

                {trajectoryPoints[0].timestamp && (
                  <div className="traj-summary-row">
                    <span className="traj-summary-label">First seen</span>
                    <span className="traj-summary-val">
                      {formatTs(trajectoryPoints[0].timestamp)}
                    </span>
                  </div>
                )}

                {trajectoryPoints.length > 1 &&
                  trajectoryPoints[trajectoryPoints.length - 1].timestamp && (
                  <div className="traj-summary-row">
                    <span className="traj-summary-label">Last seen</span>
                    <span className="traj-summary-val">
                      {formatTs(trajectoryPoints[trajectoryPoints.length - 1].timestamp)}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default VehicleDetails;
