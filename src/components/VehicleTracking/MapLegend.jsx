import React from 'react';
import './MapLegend.css';

const MapLegend = () => {
  return (
    <div className="vt-map-legend">
      <div className="legend-section">
        <h4>TRAFFIC</h4>
        <div className="legend-item"><span className="legend-color" style={{backgroundColor: '#34D399'}}></span> LOW</div>
        <div className="legend-item"><span className="legend-color" style={{backgroundColor: '#FBBF24'}}></span> MEDIUM</div>
        <div className="legend-item"><span className="legend-color" style={{backgroundColor: '#FB7185'}}></span> HIGH</div>
        <div className="legend-item"><span className="legend-color" style={{backgroundColor: '#9f1239'}}></span> VERY HIGH</div>
      </div>
      
      <div className="legend-section">
        <h4>VEHICLES</h4>
        <div className="legend-item"><span className="legend-dot" style={{backgroundColor: 'var(--color-primary)'}}></span> MOVING</div>
        <div className="legend-item"><span className="legend-dot" style={{backgroundColor: 'var(--color-warning)'}}></span> SLOW</div>
        <div className="legend-item"><span className="legend-dot" style={{backgroundColor: 'var(--text-muted)'}}></span> STOPPED</div>
      </div>
    </div>
  );
};

export default MapLegend;
