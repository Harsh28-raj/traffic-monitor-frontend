import React, { useState, useEffect } from 'react';
import VehicleSidebar from './VehicleSidebar';
import VehicleMap from './VehicleMap';
import VehicleDetails from './VehicleDetails';
import { vehicles as initialVehicles } from '../../data/vehicles';
import { routes } from '../../data/routes';
import { traffic } from '../../data/traffic';
import { incidents } from '../../data/incidents';
import './VehicleTracking.css';

const VehicleTracking = () => {
  const [vehicles, setVehicles] = useState(initialVehicles.map(v => ({
    ...v,
    lat: routes[v.id]?.[0]?.[0] || 28.6139,
    lng: routes[v.id]?.[0]?.[1] || 77.2090,
    routeIndex: 0,
    progress: 0
  })));
  
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Layer states
  const [layers, setLayers] = useState({
    vehicles: true,
    trails: true,
    traffic: true,
    incidents: true,
    routes: true
  });

  // Animation Loop
  useEffect(() => {
    let animationFrame;
    let lastTime = performance.now();
    
    const animate = (time) => {
      const deltaTime = time - lastTime;
      lastTime = time;
      
      setVehicles(prevVehicles => prevVehicles.map(v => {
        if (v.status !== 'MOVING') return v;
        const vRoute = routes[v.id];
        if (!vRoute || vRoute.length < 2) return v;
        
        let newProgress = v.progress + (deltaTime * 0.0001); // adjust speed
        let newRouteIndex = v.routeIndex;
        
        if (newProgress >= 1) {
          newRouteIndex++;
          newProgress = 0;
          if (newRouteIndex >= vRoute.length - 1) {
            newRouteIndex = 0; // loop route for demo
          }
        }
        
        const currentPoint = vRoute[newRouteIndex];
        const nextPoint = vRoute[newRouteIndex + 1];
        
        const lat = currentPoint[0] + (nextPoint[0] - currentPoint[0]) * newProgress;
        const lng = currentPoint[1] + (nextPoint[1] - currentPoint[1]) * newProgress;
        
        // Calculate bearing/direction roughly
        const dy = nextPoint[0] - currentPoint[0];
        const dx = Math.cos(Math.PI / 180 * currentPoint[0]) * (nextPoint[1] - currentPoint[1]);
        let direction = Math.atan2(dy, dx) * 180 / Math.PI;
        
        return { ...v, lat, lng, routeIndex: newRouteIndex, progress: newProgress, direction: 90 - direction };
      }));
      
      animationFrame = requestAnimationFrame(animate);
    };
    
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
  const filteredVehicles = vehicles.filter(v => v.id.toLowerCase().includes(searchTerm.toLowerCase()));
  
  const stats = {
    active: vehicles.filter(v => v.status === 'MOVING').length,
    slow: vehicles.filter(v => v.status === 'SLOW').length,
    stopped: vehicles.filter(v => v.status === 'STOPPED').length,
    incidents: incidents.length
  };

  return (
    <div className="vt-container">
      <div className="vt-header">
        <div className="vt-header-title">
          <h2>AI VEHICLE INTELLIGENCE</h2>
          <span className="live-badge"><span className="live-dot"></span> LIVE</span>
        </div>
        <div className="vt-header-stats">
          <span><strong>{stats.active}</strong> ACTIVE</span>
          <span><strong>{stats.slow}</strong> SLOW</span>
          <span><strong>{stats.stopped}</strong> STOPPED</span>
          <span><strong>{stats.incidents}</strong> INCIDENTS</span>
        </div>
      </div>
      
      <div className="vt-main">
        <VehicleSidebar 
          vehicles={filteredVehicles} 
          selectedVehicleId={selectedVehicleId}
          onSelectVehicle={setSelectedVehicleId}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
        />
        
        <div className="vt-map-area">
          <VehicleMap 
            vehicles={vehicles}
            routes={routes}
            traffic={traffic}
            incidents={incidents}
            layers={layers}
            setLayers={setLayers}
            selectedVehicle={selectedVehicle}
            isFollowing={isFollowing}
            setIsFollowing={setIsFollowing}
            onSelectVehicle={setSelectedVehicleId}
          />
        </div>
        
        {selectedVehicle && (
          <VehicleDetails 
            vehicle={selectedVehicle}
            isFollowing={isFollowing}
            setIsFollowing={setIsFollowing}
            onClose={() => {
              setSelectedVehicleId(null);
              setIsFollowing(false);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default VehicleTracking;
