import React, { useState } from 'react';
import { Plus, Minus, Crosshair, Layers } from 'lucide-react';

const MapControls = ({ mapRef, layers, setLayers }) => {
  const [showLayers, setShowLayers] = useState(false);

  const handleZoomIn  = () => mapRef.current?.setZoom((mapRef.current.getZoom() || 11) + 1);
  const handleZoomOut = () => mapRef.current?.setZoom((mapRef.current.getZoom() || 11) - 1);
  const handleRecenter = () =>
    mapRef.current?.setView([28.6139, 77.2090], 11, { animate: true });

  const toggleLayer = (key) =>
    setLayers(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="vt-controls">
      <div className="vt-controls__group">
        <button type="button" className="vt-controls__btn" onClick={handleZoomIn} aria-label="Zoom in" title="Zoom in"><Plus size={16} aria-hidden="true" /></button>
        <button type="button" className="vt-controls__btn" onClick={handleZoomOut} aria-label="Zoom out" title="Zoom out"><Minus size={16} aria-hidden="true" /></button>
      </div>
      <div className="vt-controls__group">
        <button type="button" className="vt-controls__btn" onClick={handleRecenter} aria-label="Recenter map" title="Recenter map">
          <Crosshair size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="vt-controls__group vt-controls__layers">
        <button
          type="button"
          className={`vt-controls__btn ${showLayers ? 'is-active' : ''}`}
          onClick={() => setShowLayers(s => !s)}
          aria-label="Toggle layers menu"
          aria-expanded={showLayers}
          title="Layers"
        >
          <Layers size={16} aria-hidden="true" />
        </button>
        {showLayers && (
          <div className="vt-layers anim-fade">
            <div className="vt-layers__title">Map layers</div>
            <label className="vt-layers__item">
              <input type="checkbox" checked={layers.trajectory ?? true} onChange={() => toggleLayer('trajectory')} />
              Trajectory
            </label>
            <label className="vt-layers__item">
              <input type="checkbox" checked={layers.vehicles ?? true} onChange={() => toggleLayer('vehicles')} />
              Vehicles
            </label>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapControls;
