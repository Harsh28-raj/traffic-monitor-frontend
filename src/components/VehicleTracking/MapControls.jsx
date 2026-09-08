import React, { useState } from 'react';
import { Plus, Minus, Crosshair, Layers } from 'lucide-react';
import './MapControls.css';

const MapControls = ({ mapRef, layers, setLayers }) => {
  const [showLayers, setShowLayers] = useState(false);

  const handleZoomIn  = () => mapRef.current?.setZoom((mapRef.current.getZoom() || 11) + 1);
  const handleZoomOut = () => mapRef.current?.setZoom((mapRef.current.getZoom() || 11) - 1);
  const handleRecenter = () =>
    mapRef.current?.setView([28.6139, 77.2090], 11, { animate: true });

  const toggleLayer = (key) =>
    setLayers(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="vt-map-controls">
      <div className="control-group">
        <button className="control-btn" onClick={handleZoomIn}  title="Zoom In"><Plus  size={18} /></button>
        <button className="control-btn" onClick={handleZoomOut} title="Zoom Out"><Minus size={18} /></button>
      </div>

      <div className="control-group">
        <button className="control-btn" onClick={handleRecenter} title="Recenter Map">
          <Crosshair size={18} />
        </button>
      </div>

      <div className="control-group layers-group">
        <button
          className={`control-btn ${showLayers ? 'active' : ''}`}
          onClick={() => setShowLayers(s => !s)}
          title="Toggle Layers"
        >
          <Layers size={18} />
        </button>

        {showLayers && (
          <div className="layers-menu">
            <h4>MAP LAYERS</h4>
            <label className="layer-toggle">
              <input type="checkbox" checked={layers.trajectory ?? true} onChange={() => toggleLayer('trajectory')} />
              <span className="checkmark" />
              Trajectory
            </label>
            <label className="layer-toggle">
              <input type="checkbox" checked={layers.vehicles ?? true} onChange={() => toggleLayer('vehicles')} />
              <span className="checkmark" />
              Vehicles
            </label>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapControls;
