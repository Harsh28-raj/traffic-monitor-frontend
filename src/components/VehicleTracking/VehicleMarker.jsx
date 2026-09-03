import React from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import './VehicleMarker.css';

const VehicleMarker = ({ vehicle, isSelected, onClick }) => {
  // Use DivIcon to create custom HTML/CSS marker
  const iconHtml = `
    <div class="v-marker-wrapper ${isSelected ? 'selected' : ''} ${vehicle.status.toLowerCase()}">
      <div class="v-marker-direction" style="transform: rotate(${vehicle.direction}deg)">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
          <path d="M12 2L4 20l1.5 1.5L12 17l6.5 4.5L20 20 12 2z"/>
        </svg>
      </div>
      <div class="v-marker-label">${vehicle.id}</div>
    </div>
  `;

  const customIcon = new L.DivIcon({
    html: iconHtml,
    className: 'custom-vehicle-div-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });

  return (
    <Marker 
      position={[vehicle.lat, vehicle.lng]} 
      icon={customIcon}
      eventHandlers={{ click: onClick }}
      zIndexOffset={isSelected ? 1000 : 0}
    />
  );
};

export default VehicleMarker;
