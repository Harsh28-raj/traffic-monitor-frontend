import React from 'react';

const ITEMS = [['first', 'First sighting'], ['mid', 'Intermediate'], ['last', 'Latest sighting'], ['only', 'Only sighting']];

const MapLegend = () => (
  <div className="vt-legend" aria-label="Map legend">
    <div className="vt-legend__title">Trajectory</div>
    {ITEMS.map(([key, label]) => (
      <div className="vt-legend__item" key={key}>
        <span className={`vt-legend__dot vt-legend__dot--${key}`} aria-hidden="true" />
        {label}
      </div>
    ))}
  </div>
);

export default MapLegend;
