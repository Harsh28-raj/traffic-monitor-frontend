import React from 'react';
import { Link } from 'react-router-dom';
import { X, Clock, Camera, Palette, Car, Hash, AlertTriangle, MousePointerClick, FileSearch, Route as RouteIcon } from 'lucide-react';
import { Badge, Plate, EmptyState, Skeleton } from '../ui';

const formatTs = (iso) => {
  if (!iso) return 'N/A';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
};

const shortTs = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return iso; }
};

const gapLabel = (a, b) => {
  if (!a || !b) return null;
  const s = (new Date(b) - new Date(a)) / 1000;
  if (!Number.isFinite(s) || s < 0) return null;
  if (s < 60) return `+${Math.round(s)} s`;
  if (s < 3600) return `+${Math.round(s / 60)} min`;
  return `+${(s / 3600).toFixed(1)} h`;
};

const VehicleDetails = ({
  vehicleId,
  vehicleDetail,
  trajectoryRaw,
  trajectoryPoints,
  loading,
  error,
  onClose,
}) => {
  if (!vehicleId) {
    return (
      <aside className="vt-details card anim-in" style={{ '--i': 6 }} aria-label="Vehicle details">
        <EmptyState icon={MousePointerClick} title="No vehicle selected">
          Pick a plate from the list to see its profile, route on the map and a time-ordered sighting timeline.
        </EmptyState>
      </aside>
    );
  }

  const status = (vehicleDetail?.status || 'unknown').toLowerCase();
  const fields = vehicleDetail ? [
    [Hash, 'Vehicle ID', vehicleDetail.id, true],
    [Car, 'Type', vehicleDetail.vehicle_type || '—'],
    [Car, 'Make / model', [vehicleDetail.make, vehicleDetail.model].filter(Boolean).join(' ') || '—'],
    [Palette, 'Color', vehicleDetail.color || '—'],
    [Camera, 'Last camera', vehicleDetail.last_camera_id || trajectoryPoints[trajectoryPoints.length - 1]?.camera_id || '—', true],
    [Clock, 'First seen', formatTs(vehicleDetail.first_seen_at)],
    [Clock, 'Last seen', formatTs(vehicleDetail.last_seen_at)],
  ] : [];

  return (
    <aside className="vt-details card card--flush anim-fade" aria-label="Vehicle details">
      <div className="vt-details__head">
        <div className="vt-details__id">
          {loading ? <Skeleton height={28} width={150} /> : error ? <strong>Error</strong> : <Plate value={vehicleDetail?.plate_number || vehicleId} />}
          {!loading && !error && vehicleDetail && (
            <div className="row">
              <span className={`vt-status vt-status--${status}`}><span className="dot" aria-hidden="true" />{status}</span>
              {trajectoryRaw?.total_sightings != null && (
                <Badge tone="accent">{trajectoryRaw.total_sightings} sighting{trajectoryRaw.total_sightings !== 1 ? 's' : ''}</Badge>
              )}
              {vehicleDetail.source === 'demo' && <Badge tone="info">DEMO</Badge>}
            </div>
          )}
        </div>
        <button type="button" className="btn btn--ghost btn--icon btn--sm" onClick={onClose} aria-label="Close vehicle details"><X size={16} aria-hidden="true" /></button>
      </div>

      <div className="vt-details__body">
        {loading && (
          <div className="vt-details__loading" role="status" aria-label="Fetching vehicle data">
            {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height={16} width={`${85 - (i % 3) * 15}%`} />)}
          </div>
        )}

        {!loading && error && (
          <EmptyState icon={AlertTriangle} title="Unable to load vehicle">{error}</EmptyState>
        )}

        {!loading && !error && vehicleDetail && (
          <>
            <dl className="vt-facts">
              {fields.map(([Icon, label, value, mono]) => (
                <div key={label} className="vt-fact">
                  <dt><Icon size={13} aria-hidden="true" />{label}</dt>
                  <dd className={mono ? 'mono' : 'vt-cap'}>{value}</dd>
                </div>
              ))}
            </dl>

            <section className="vt-timeline-wrap">
              <h3 className="vt-section-title"><RouteIcon size={15} aria-hidden="true" />Sighting timeline</h3>
              {trajectoryPoints.length === 0 ? (
                <p className="muted vt-empty-line">No trajectory data available.</p>
              ) : (
                <ol className="vt-timeline">
                  {trajectoryPoints.map((pt, i) => {
                    const kind = trajectoryPoints.length === 1 ? 'only' : i === 0 ? 'first' : i === trajectoryPoints.length - 1 ? 'last' : 'mid';
                    const gap = i > 0 ? gapLabel(trajectoryPoints[i - 1].timestamp, pt.timestamp) : null;
                    return (
                      <li key={`${pt.sequence}-${i}`} className="vt-timeline__item anim-in" style={{ '--i': i }}>
                        <span className={`vt-timeline__dot vt-timeline__dot--${kind}`} aria-hidden="true">{i + 1}</span>
                        <div className="vt-timeline__body">
                          <div className="vt-timeline__head">
                            <strong className="mono">{pt.camera_id || 'Unknown camera'}</strong>
                            {gap && <span className="vt-timeline__gap mono">{gap}</span>}
                          </div>
                          <div className="vt-timeline__meta">
                            {shortTs(pt.timestamp)}
                            {pt.dwell_time != null && <> · dwell {pt.dwell_time}s</>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            {vehicleDetail.plate_number && (
              <Link className="btn btn--sm vt-evidence-link" to={`/evidence?plate=${encodeURIComponent(vehicleDetail.plate_number)}`}>
                <FileSearch size={14} aria-hidden="true" />Open plate evidence
              </Link>
            )}
          </>
        )}
      </div>
    </aside>
  );
};

export default VehicleDetails;
