import React, { useState } from 'react';
import { Plus, Minus, Crosshair, Layers, Navigation } from 'lucide-react';
import './MapControls.css';

const MapControls = ({ mapRef, layers, setLayers, isFollowing, setIsFollowing, hasSelectedVehicle }) => {
  const [showLayers, setShowLayers] = useState(false);

  const handleZoomIn = () => {
    mapRef.current?.setZoom(mapRef.current.getZoom() + 1);
  };

  const handleZoomOut = () => {
    mapRef.current?.setZoom(mapRef.current.getZoom() - 1);
  };

  const handleRecenter = () => {
    setIsFollowing(false);
    mapRef.current?.setView([28.6139, 77.2090], 11, { animate: true });
  };

  const toggleLayer = (layer) => {
    setLayers(prev => ({ ...prev, [layer]: !prev[layer] }));
  };

  return (
    <div className="vt-map-controls">
      <div className="control-group">
        <button className="control-btn" onClick={handleZoomIn} title="Zoom In"><Plus size={18} /></button>
        <button className="control-btn" onClick={handleZoomOut} title="Zoom Out"><Minus size={18} /></button>
      </div>

      <div className="control-group">
        <button className="control-btn" onClick={handleRecenter} title="Recenter Map"><Crosshair size={18} /></button>
        {hasSelectedVehicle && (
          <button 
            className={`control-btn ${isFollowing ? 'active' : ''}`} 
            onClick={() => setIsFollowing(!isFollowing)}
            title="Follow Vehicle"
          >
            <Navigation size={18} />
          </button>
        )}
      </div>

      <div className="control-group layers-group">
        <button 
          className={`control-btn ${showLayers ? 'active' : ''}`}
          onClick={() => setShowLayers(!showLayers)}
          title="Toggle Layers"
        >
          <Layers size={18} />
        </button>

        {showLayers && (
          <div className="layers-menu">
            <h4>GIS LAYERS</h4>
            <label className="layer-toggle">
              <input type="checkbox" checked={layers.vehicles} onChange={() => toggleLayer('vehicles')} />
              <span className="checkmark"></span>
              Vehicles
            </label>
            <label className="layer-toggle">
              <input type="checkbox" checked={layers.trails} onChange={() => toggleLayer('trails')} />
              <span className="checkmark"></span>
              Vehicle Trails
            </label>
            <label className="layer-toggle">
              <input type="checkbox" checked={layers.traffic} onChange={() => toggleLayer('traffic')} />
              <span className="checkmark"></span>
              Traffic Levels
            </label>
            <label className="layer-toggle">
              <input type="checkbox" checked={layers.incidents} onChange={() => toggleLayer('incidents')} />
              <span className="checkmark"></span>
              Incidents
            </label>
            <label className="layer-toggle">
              <input type="checkbox" checked={layers.routes} onChange={() => toggleLayer('routes')} />
              <span className="checkmark"></span>
              Selected Route
            </label>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapControls;
