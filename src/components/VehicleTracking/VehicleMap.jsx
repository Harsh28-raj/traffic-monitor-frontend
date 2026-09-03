import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import VehicleMarker from './VehicleMarker';
import MapControls from './MapControls';
import MapLegend from './MapLegend';
import './VehicleMap.css';

// Incident Custom Icon
const incidentIcon = new L.DivIcon({
  className: 'custom-incident-icon',
  html: `<div class="incident-marker">
           <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" class="css-i6dzq1"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
         </div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

// Map Controller for following vehicle
const MapController = ({ selectedVehicle, isFollowing }) => {
  const map = useMap();
  useEffect(() => {
    if (selectedVehicle && isFollowing) {
      map.setView([selectedVehicle.lat, selectedVehicle.lng], map.getZoom(), {
        animate: true,
        duration: 0.5
      });
    }
  }, [selectedVehicle, isFollowing, map]);
  return null;
};

const VehicleMap = ({ vehicles, routes, traffic, incidents, layers, setLayers, selectedVehicle, isFollowing, setIsFollowing, onSelectVehicle }) => {
  const mapRef = useRef(null);
  
  const getTrafficColor = (level) => {
    switch(level) {
      case 'LOW': return '#34D399';
      case 'MEDIUM': return '#FBBF24';
      case 'HIGH': return '#FB7185';
      case 'VERY_HIGH': return '#9f1239';
      default: return '#34D399';
    }
  };

  return (
    <div className="vehicle-map-wrapper">
      <MapContainer 
        center={[28.6139, 77.2090]} 
        zoom={11} 
        style={{ height: '100%', width: '100%' }}
        zoomControl={false} // Using custom controls
        ref={mapRef}
      >
        <MapController selectedVehicle={selectedVehicle} isFollowing={isFollowing} />
        
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          className="dark-map-tiles"
        />

        {layers.traffic && traffic.map(t => (
          <Polyline 
            key={t.id} 
            positions={t.path} 
            color={getTrafficColor(t.level)} 
            weight={4}
            opacity={0.8}
          />
        ))}

        {layers.incidents && incidents.map(inc => (
          <Marker key={inc.id} position={[inc.lat, inc.lng]} icon={incidentIcon}>
            <Popup className="incident-popup">
              <h4>INCIDENT</h4>
              <p className="type">{inc.type}</p>
              <div className="meta">
                <span>Severity: {inc.severity}</span>
                <span>Time: {inc.time}</span>
              </div>
              <p className="desc">{inc.description}</p>
            </Popup>
          </Marker>
        ))}

        {layers.routes && selectedVehicle && routes[selectedVehicle.id] && (
          <Polyline 
            positions={routes[selectedVehicle.id]} 
            color="rgba(56, 189, 248, 0.4)" 
            weight={3} 
            dashArray="5, 10" 
          />
        )}

        {layers.trails && vehicles.map(v => {
          // Subtle trail based on previous route points (simulated)
          const vRoute = routes[v.id];
          if (!vRoute) return null;
          const isSelected = selectedVehicle?.id === v.id;
          const trailColor = isSelected ? '#38BDF8' : 'rgba(148, 163, 184, 0.3)';
          const weight = isSelected ? 3 : 2;
          
          const pastPoints = vRoute.slice(0, v.routeIndex + 1);
          pastPoints.push([v.lat, v.lng]);
          
          return <Polyline key={`trail-${v.id}`} positions={pastPoints} color={trailColor} weight={weight} />;
        })}

        {layers.vehicles && vehicles.map(v => (
          <VehicleMarker 
            key={v.id} 
            vehicle={v} 
            isSelected={selectedVehicle?.id === v.id}
            onClick={() => onSelectVehicle(v.id)}
          />
        ))}

      </MapContainer>

      <MapControls 
        mapRef={mapRef} 
        layers={layers} 
        setLayers={setLayers} 
        isFollowing={isFollowing}
        setIsFollowing={setIsFollowing}
        hasSelectedVehicle={!!selectedVehicle}
      />
      <MapLegend />
    </div>
  );
};

export default VehicleMap;
