import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import MapControls from './MapControls';
import MapLegend from './MapLegend';
import { Route, Loader2 } from 'lucide-react';
import { CARTO_DARK } from '../../pages/Evidence/evidenceUtils';

// ── Custom marker icons ───────────────────────────────────────────────────────

const makeCameraIcon = (type) => {
  return new L.DivIcon({
    className: '',
    html: `<div class="traj-marker traj-marker--${type}"><span></span></div>`,
    iconSize:   [22, 22],
    iconAnchor: [11, 11],
    popupAnchor:[0, -12],
  });
};

const ICON_ONLY  = makeCameraIcon('only');
const ICON_FIRST = makeCameraIcon('first');
const ICON_LAST  = makeCameraIcon('last');
const ICON_MID   = makeCameraIcon('mid');

// ── Fit-bounds controller ─────────────────────────────────────────────────────
// Re-runs whenever `points` identity changes (new vehicle selected).

const BoundsController = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (!points || points.length === 0) return;
    // Build bounds from ONLY these trajectory points — no other coordinates
    const latLngs = points.map(p => [p.lat, p.lng]);
    const bounds  = L.latLngBounds(latLngs);
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true });
    }
  // points array identity changes on every new vehicle selection
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points]);
  return null;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const formatTs = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
};

const getIcon = (idx, total) => {
  if (total === 1) return ICON_ONLY;
  if (idx === 0)   return ICON_FIRST;
  if (idx === total - 1) return ICON_LAST;
  return ICON_MID;
};

const getSightingLabel = (idx, total) => {
  if (total === 1)       return 'Only Sighting';
  if (idx === 0)         return 'First Sighting';
  if (idx === total - 1) return 'Latest Sighting';
  return `Sighting #${idx + 1}`;
};

// ── VehicleMap ────────────────────────────────────────────────────────────────

const VehicleMap = ({
  selectedVehicleId,
  trajectoryPoints,     // [{lat,lng,camera_id,sequence,timestamp,dwell_time}]
  layers,
  setLayers,
  loading,
}) => {
  const mapRef = useRef(null);

  const hasTrajectory = Array.isArray(trajectoryPoints) && trajectoryPoints.length > 0;
  const polylinePath  = hasTrajectory ? trajectoryPoints.map(p => [p.lat, p.lng]) : [];

  return (
    <div className="vehicle-map-wrapper">
      <MapContainer
        center={[28.6139, 77.2090]}
        zoom={11}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
        ref={mapRef}
      >
        {hasTrajectory && <BoundsController points={trajectoryPoints} />}

        <TileLayer url={CARTO_DARK.url} attribution={CARTO_DARK.attribution} subdomains={CARTO_DARK.subdomains} className={CARTO_DARK.className} />

        {/* Trajectory polyline — only when ≥ 2 real points */}
        {layers.trajectory && polylinePath.length >= 2 && (
          <>
            <Polyline positions={polylinePath} pathOptions={{ color: '#38bdf8', weight: 12, opacity: 0.16 }} />
            <Polyline positions={polylinePath} pathOptions={{ color: '#38bdf8', weight: 3, opacity: 0.95, className: 'traj-line' }} />
          </>
        )}

        {/* Camera sighting markers — one per trajectory point */}
        {layers.trajectory && trajectoryPoints.map((pt, idx) => (
          <Marker
            key={`cam-${idx}`}
            position={[pt.lat, pt.lng]}
            icon={getIcon(idx, trajectoryPoints.length)}
          >
            <Popup className="traj-popup">
              <div className="traj-popup-title">{getSightingLabel(idx, trajectoryPoints.length)}</div>
              <div className="traj-popup-row">
                <span className="traj-popup-key">Camera</span>
                <span className="traj-popup-val">{pt.camera_id || '—'}</span>
              </div>
              <div className="traj-popup-row">
                <span className="traj-popup-key">Sequence</span>
                <span className="traj-popup-val">{pt.sequence ?? '—'}</span>
              </div>
              <div className="traj-popup-row">
                <span className="traj-popup-key">Time</span>
                <span className="traj-popup-val">{formatTs(pt.timestamp)}</span>
              </div>
              {pt.dwell_time != null && (
                <div className="traj-popup-row">
                  <span className="traj-popup-key">Dwell</span>
                  <span className="traj-popup-val">{pt.dwell_time}s</span>
                </div>
              )}
            </Popup>
          </Marker>
        ))}

      </MapContainer>

      {/* Overlay when a vehicle is selected but has no trajectory */}
      {selectedVehicleId && loading && (
        <div className="vt-map-hint" role="status">
          <Loader2 size={16} className="vt-spin" aria-hidden="true" /> Loading route…
        </div>
      )}

      {selectedVehicleId && !loading && !hasTrajectory && (
        <div className="vt-map-hint">
          No trajectory data available for this vehicle.
        </div>
      )}

      {/* No vehicle selected hint */}
      {!selectedVehicleId && (
        <div className="vt-map-hint">
          <Route size={16} aria-hidden="true" /> Select a vehicle from the list to view its trajectory.
        </div>
      )}

      <MapControls
        mapRef={mapRef}
        layers={layers}
        setLayers={setLayers}
      />
      <MapLegend />
    </div>
  );
};

export default VehicleMap;
