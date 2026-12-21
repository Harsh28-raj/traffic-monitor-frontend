import React from 'react';
import { Search, AlertTriangle, Car, Truck, Bike, Bus, SearchX } from 'lucide-react';
import { EmptyState, Skeleton } from '../ui';
import { fmtAgo } from '../ui/format';

const TYPE_ICON = { car: Car, truck: Truck, motorcycle: Bike, bike: Bike, bus: Bus };

const VehicleSidebar = ({
  vehicles,
  total,
  loading,
  error,
  selectedVehicleId,
  onSelectVehicle,
  searchTerm,
  setSearchTerm,
}) => {
  return (
    <aside className="vt-sidebar card card--flush anim-in" style={{ '--i': 4 }} aria-label="Vehicles">
      <div className="vt-sidebar__head">
        <div className="vt-sidebar__title">
          <span>Vehicles</span>
          {!loading && <span className="mono muted">{vehicles.length}{total !== undefined && vehicles.length !== total ? ` / ${total}` : ''}</span>}
        </div>
        <div className="vt-search">
          <Search size={15} className="vt-search__icon" aria-hidden="true" />
          <input
            className="input"
            type="search"
            aria-label="Search plate or vehicle ID"
            placeholder="Search plate or ID…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      <div className="vt-list" role="listbox" aria-label="Vehicle list">
        {loading ? (
          Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="vt-item vt-item--skeleton" aria-hidden="true">
              <Skeleton height={34} width={34} style={{ borderRadius: 8 }} />
              <div style={{ flex: 1 }}><Skeleton height={14} width="60%" /><Skeleton height={10} width="40%" style={{ marginTop: 6 }} /></div>
            </div>
          ))
        ) : error ? (
          <div className="vt-list__error" role="alert"><AlertTriangle size={16} aria-hidden="true" />{error}</div>
        ) : vehicles.length === 0 ? (
          <EmptyState icon={SearchX} title="No vehicles">
            {searchTerm ? `No vehicles found matching "${searchTerm}".` : 'No vehicles returned by backend.'}
          </EmptyState>
        ) : (
          vehicles.map((v, i) => {
            const Icon = TYPE_ICON[(v.vehicle_type || '').toLowerCase()] || Car;
            const status = (v.status || 'unknown').toLowerCase();
            const selected = selectedVehicleId === v.id;
            return (
              <button
                type="button"
                role="option"
                aria-selected={selected}
                key={v.id}
                className={`vt-item anim-in ${selected ? 'is-selected' : ''}`}
                style={{ '--i': Math.min(i, 12) }}
                onClick={() => onSelectVehicle(v.id)}
              >
                <span className="vt-item__icon" aria-hidden="true"><Icon size={17} /></span>
                <span className="vt-item__info">
                  <span className="vt-item__plate mono">{v.plate_number || v.id}</span>
                  <span className="vt-item__sub">
                    {[v.vehicle_type, [v.make, v.model].filter(Boolean).join(' ')].filter(Boolean).join(' · ') || 'Vehicle'}
                  </span>
                </span>
                <span className="vt-item__right">
                  <span className={`vt-status vt-status--${status}`}><span className="dot" aria-hidden="true" />{status}</span>
                  {v.last_seen_at && <span className="vt-item__ago">{fmtAgo(v.last_seen_at)}</span>}
                </span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};

export default VehicleSidebar;
