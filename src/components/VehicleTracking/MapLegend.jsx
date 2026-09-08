import React from 'react';
import './MapLegend.css';

const MapLegend = () => (
  <div className="vt-map-legend">
    <div className="legend-section">
      <h4>TRAJECTORY</h4>
      <div className="legend-item">
        <span className="legend-dot" style={{ backgroundColor: '#34D399' }} />
        First Sighting
      </div>
      <div className="legend-item">
        <span className="legend-dot" style={{ backgroundColor: '#38BDF8' }} />
        Intermediate
      </div>
      <div className="legend-item">
        <span className="legend-dot" style={{ backgroundColor: '#FB7185' }} />
        Latest Sighting
      </div>
      <div className="legend-item">
        <span className="legend-dot" style={{ backgroundColor: '#FBBF24' }} />
        Only Sighting
      </div>
    </div>
  </div>
);

export default MapLegend;
