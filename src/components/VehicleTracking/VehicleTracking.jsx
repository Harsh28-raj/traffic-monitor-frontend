import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import VehicleSidebar from './VehicleSidebar';
import VehicleMap from './VehicleMap';
import VehicleDetails from './VehicleDetails';
import { getVehicles, getVehicle, getVehicleDetections, getVehicleTrajectory } from '../../api/vehicles';
import { Car, Activity, MapPin, Camera } from 'lucide-react';
import { PageHeader, StatTile, Badge, Notice } from '../ui';
import '../../pages/Evidence/EvidenceParts.css';
import './VehicleTracking.css';

/**
 * Parse trajectory response into normalized point objects.
 *
 * Real backend shape (confirmed from /api/v1/vehicles/{id}/trajectory):
 * {
 *   vehicle_id, plate_number, vehicle_type, total_sightings,
 *   trajectory: [{ id, sequence, camera_id, latitude, longitude, timestamp, dwell_time }],
 *   geojson: { type:"Feature", geometry:{ type:"LineString", coordinates:[[lng,lat],...] } }
 * }
 *
 * Rules:
 *  - Sort by `sequence` ascending (field is "sequence", not "sequence_number")
 *  - Filter out any point where lat/lng are not finite numbers
 *  - GeoJSON coords are [longitude, latitude] — must be reversed for Leaflet [lat, lng]
 *  - trajectoryPoints is the ONLY source for polyline, markers, fitBounds, counts
 */
const parseTrajectory = (raw) => {
  if (!raw) return [];

  // Primary: trajectory array from backend
  const arr = raw.trajectory;
  if (Array.isArray(arr) && arr.length > 0) {
    const normalized = [...arr]
      .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
      .map(pt => {
        const lat = Number(pt.latitude);
        const lng = Number(pt.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        return {
          lat,
          lng,
          camera_id:  pt.camera_id  ?? null,
          sequence:   pt.sequence   ?? null,
          timestamp:  pt.timestamp  ?? null,
          dwell_time: pt.dwell_time ?? null,
        };
      })
      .filter(Boolean);
    return normalized;
  }

  // Fallback: GeoJSON LineString — coordinates are [lng, lat], reverse for Leaflet
  const coords = raw.geojson?.geometry?.coordinates;
  if (Array.isArray(coords) && coords.length > 0) {
    return coords
      .map((c, i) => {
        const lng = Number(c[0]); // GeoJSON: first element is longitude
        const lat = Number(c[1]); // GeoJSON: second element is latitude
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        return {
          lat,
          lng,
          camera_id:  null,
          sequence:   i + 1,
          timestamp:  null,
          dwell_time: null,
        };
      })
      .filter(Boolean);
  }

  return [];
};

const VehicleTracking = () => {
  const [searchParams] = useSearchParams();

  // ── Vehicle list ──
  const [vehicles, setVehicles]           = useState([]);
  const [listLoading, setListLoading]     = useState(true);
  const [listError, setListError]         = useState(null);

  // ── Plate-from-URL state ──
  const [plateNotFound, setPlateNotFound] = useState(false);

  // ── Search / selection ──
  const [searchTerm, setSearchTerm]             = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);

  // ── Per-vehicle detail state ──
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError]     = useState(null);
  const [vehicleDetail, setVehicleDetail] = useState(null);   // from getVehicle()
  const [detections, setDetections]       = useState([]);     // from getVehicleDetections()
  const [trajectoryRaw, setTrajectoryRaw] = useState(null);   // raw response from getVehicleTrajectory()
  const [trajectoryPoints, setTrajectoryPoints] = useState([]); // parsed [{lat,lng,camera_id,...}]

  // ── Map ──
  const [layers, setLayers] = useState({
    vehicles:  true,
    trajectory: true,
    incidents: true,
  });

  // Load vehicle list once on mount
  useEffect(() => {
    const load = async () => {
      setListLoading(true);
      setListError(null);
      try {
        const res = await getVehicles();
        setVehicles(Array.isArray(res) ? res : res?.vehicles || []);
      } catch {
        setListError('Failed to load vehicle list.');
      } finally {
        setListLoading(false);
      }
    };
    load();
  }, []);

  // Auto-select vehicle when ?plate= query param is present
  // Runs after the vehicle list is loaded (vehicles changes)
  useEffect(() => {
    const plateParam = searchParams.get('plate');
    if (!plateParam || listLoading || vehicles.length === 0) return;

    const term = plateParam.toLowerCase();
    const match = vehicles.find(
      v => (v.plate_number || '').toLowerCase() === term
    );

    if (match) {
      setPlateNotFound(false);
      setSearchTerm(plateParam);          // pre-fill the search box
      handleSelectVehicle(match.id);      // auto-select → fetches detail + trajectory
    } else {
      setPlateNotFound(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicles, listLoading]);

  // When a vehicle is selected, fetch detail + detections + trajectory.
  // Each selection clears ALL previous trajectory/detail state first so
  // stale points from a prior vehicle can never appear on the map.
  const handleSelectVehicle = useCallback(async (vehicleId) => {
    if (!vehicleId) {
      setSelectedVehicleId(null);
      setVehicleDetail(null);
      setDetections([]);
      setTrajectoryRaw(null);
      setTrajectoryPoints([]);   // ← clear map immediately
      setDetailError(null);
      return;
    }

    // Clear stale state for the previous vehicle before any async work
    setTrajectoryPoints([]);     // ← map goes blank, no old route shown
    setTrajectoryRaw(null);
    setVehicleDetail(null);
    setDetections([]);
    setDetailError(null);
    setSelectedVehicleId(vehicleId);
    setDetailLoading(true);

    try {
      const [detail, dets, traj] = await Promise.allSettled([
        getVehicle(vehicleId),
        getVehicleDetections(vehicleId),
        getVehicleTrajectory(vehicleId),
      ]);

      if (detail.status === 'fulfilled') {
        setVehicleDetail(detail.value);
      } else if (detail.reason?.status === 404) {
        setDetailError('Vehicle not found.');
        setDetailLoading(false);
        return;
      } else {
        setDetailError('Failed to load vehicle details.');
      }

      if (dets.status === 'fulfilled') {
        const d = dets.value;
        setDetections(Array.isArray(d) ? d : d?.detections || []);
      }

      if (traj.status === 'fulfilled') {
        const raw = traj.value;
        setTrajectoryRaw(raw);
        // Parse ONLY this vehicle's trajectory — single source of truth for map
        const points = parseTrajectory(raw);
        setTrajectoryPoints(points);
      }
    } catch {
      setDetailError('Failed to load vehicle details.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // Filter vehicles by plate_number or id (case-insensitive)
  const filteredVehicles = vehicles.filter(v => {
    const term = searchTerm.toLowerCase();
    return (
      (v.plate_number || '').toLowerCase().includes(term) ||
      (v.id || '').toLowerCase().includes(term)
    );
  });

  const stats = {
    total:  vehicles.length,
    active: vehicles.filter(v => (v.status || '').toLowerCase() === 'active').length,
  };

  const selectedPlate = vehicleDetail?.plate_number || vehicles.find(v => v.id === selectedVehicleId)?.plate_number;
  const cameraCount = new Set(trajectoryPoints.map(p => p.camera_id).filter(Boolean)).size;

  return (
    <div className="page vt-page">
      <PageHeader
        eyebrow="Multi-camera tracking"
        title="Vehicle trajectories"
        description="Search a plate, then follow its recorded route across camera sites. Lines connect recorded camera locations in time order."
        actions={<Badge tone="success" dot live>Live index</Badge>}
      />

      <div className="grid grid-4">
        <StatTile index={0} loading={listLoading} icon={Car} label="Tracked vehicles" value={stats.total} meta="Distinct plate identities" />
        <StatTile index={1} loading={listLoading} icon={Activity} tone="success" label="Active" value={stats.active} meta="Status reported by the backend" />
        <StatTile index={2} icon={MapPin} tone="info" label="Sightings on route"
          value={selectedVehicleId && !detailLoading ? trajectoryPoints.length : '—'}
          meta={selectedPlate ? `For ${selectedPlate}` : 'Select a vehicle'} />
        <StatTile index={3} icon={Camera} tone="warning" label="Cameras on route"
          value={selectedVehicleId && !detailLoading ? cameraCount : '—'}
          meta={selectedPlate ? 'Distinct camera sites' : 'Select a vehicle'} />
      </div>

      {/* Plate-not-found banner */}
      {plateNotFound && searchParams.get('plate') && (
        <Notice tone="warning">
          Vehicle record not available for trajectory: <strong className="mono">{searchParams.get('plate')}</strong>
        </Notice>
      )}

      <div className={`vt-shell ${selectedVehicleId ? 'has-selection' : ''}`}>
        <VehicleSidebar
          vehicles={filteredVehicles}
          total={vehicles.length}
          loading={listLoading}
          error={listError}
          selectedVehicleId={selectedVehicleId}
          onSelectVehicle={handleSelectVehicle}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
        />

        <div className="vt-map-area card card--flush anim-in" style={{ '--i': 5 }}>
          <VehicleMap
            vehicles={filteredVehicles}
            selectedVehicleId={selectedVehicleId}
            trajectoryPoints={trajectoryPoints}
            layers={layers}
            setLayers={setLayers}
            onSelectVehicle={handleSelectVehicle}
            loading={detailLoading}
          />
        </div>

        <VehicleDetails
          vehicleId={selectedVehicleId}
          vehicleDetail={vehicleDetail}
          detections={detections}
          trajectoryRaw={trajectoryRaw}
          trajectoryPoints={trajectoryPoints}
          loading={detailLoading}
          error={detailError}
          onClose={() => handleSelectVehicle(null)}
        />
      </div>
    </div>
  );
};

export default VehicleTracking;
