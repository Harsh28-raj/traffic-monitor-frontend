import React, { useEffect, useState } from 'react';
import { request } from '../../api/client';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Video, Map, BarChart3, Bell, ShieldAlert, FileText, MessageSquare, ShieldCheck, ScanLine } from 'lucide-react';
import './Sidebar.css';

const Sidebar = ({ isOpen, onMouseEnter, onMouseLeave }) => {
  const [readiness, setReadiness] = useState('Checking API');
  useEffect(() => {
    let active = true, inFlight = false, controller;
    async function check() {
      if (inFlight) return;
      inFlight = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        await request('/ready', { signal: controller.signal });
        if (active) setReadiness('API ready');
      } catch { if (active) setReadiness('API unavailable'); }
      finally { clearTimeout(timeout); inFlight = false; }
    }
    check(); const timer = setInterval(check, 30000);
    return () => { active = false; clearInterval(timer); controller?.abort(); };
  }, []);
  return (
    <aside 
      className={`sidebar ${isOpen ? 'open' : ''}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="sidebar-header">
        <ShieldCheck className="sidebar-logo" size={28} />
        <div className="sidebar-brand">
          <h2>Urban AI</h2>
          <p>Command Center</p>
        </div>
      </div>
      
      <nav className="sidebar-nav">
        <NavLink aria-label="Evidence Retention" title="Evidence Retention" to="/retention" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <FileText size={20}/><span>Evidence Retention</span>
        </NavLink>
        <NavLink aria-label="Access Audit" title="Access Audit" to="/audit" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <ShieldCheck size={20} /><span>Access Audit</span>
        </NavLink>
        <NavLink aria-label="Watchlist" title="Watchlist" to="/watchlist" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <ShieldAlert size={20} /><span>Watchlist</span>
        </NavLink>
        <NavLink aria-label="Calibration" title="Calibration" to="/calibration" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <ScanLine size={20} /><span>Calibration</span>
        </NavLink>
        <NavLink aria-label="Evidence Search" title="Evidence Search" to="/evidence" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <FileText size={20} /><span>Evidence Search</span>
        </NavLink>
        <NavLink aria-label="Processing" title="Processing" to="/processing" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <BarChart3 size={20} /><span>Processing</span>
        </NavLink>
        <NavLink aria-label="Camera Map" title="Camera Map" to="/camera-map" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <Map size={20} /><span>Camera Map</span>
        </NavLink>
        <NavLink aria-label="OCR Review" title="OCR Review" to="/ocr-review" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <ScanLine size={20} />
          <span>OCR Review</span>
        </NavLink>
        <NavLink aria-label="Overview" title="Overview" to="/" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <LayoutDashboard size={20} />
          <span>Overview</span>
        </NavLink>
        <NavLink aria-label="Live Cameras" title="Live Cameras" to="/live" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <Video size={20} />
          <span>Live Cameras</span>
        </NavLink>
        <NavLink aria-label="Vehicle Tracking" title="Vehicle Tracking" to="/vehicles" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <Map size={20} />
          <span>Vehicle Tracking</span>
        </NavLink>
        <NavLink aria-label="Traffic Analytics" title="Traffic Analytics" to="/analytics" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <BarChart3 size={20} />
          <span>Traffic Analytics</span>
        </NavLink>
        <NavLink aria-label="Alerts" title="Alerts" to="/alerts" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <Bell size={20} />
          <span>Alerts</span>
        </NavLink>
        <NavLink aria-label="Camera Health" title="Camera Health" to="/cameras" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <ShieldAlert size={20} />
          <span>Camera Health</span>
        </NavLink>
        <NavLink aria-label="Reports" title="Reports" to="/reports" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <FileText size={20} />
          <span>Reports</span>
        </NavLink>
        <NavLink aria-label="AI Query" title="AI Query" to="/chat" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <MessageSquare size={20} />
          <span>AI Query</span>
        </NavLink>
        <NavLink aria-label="Video Analysis" title="Video Analysis" to="/video" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <ScanLine size={20} />
          <span>Video Analysis</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div className="system-status" title={readiness}>
          <div className={`status-indicator ${readiness === 'API ready' ? 'pulse' : 'api-unavailable'}`}></div>
          <span>{readiness}</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
