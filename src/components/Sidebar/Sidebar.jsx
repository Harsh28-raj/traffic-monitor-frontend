import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Video, Map, BarChart3, Bell, ShieldAlert, FileText, MessageSquare, ShieldCheck, ScanLine } from 'lucide-react';
import './Sidebar.css';

const Sidebar = ({ isOpen, onMouseEnter, onMouseLeave }) => {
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
        <NavLink to="/" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <LayoutDashboard size={20} />
          <span>Overview</span>
        </NavLink>
        <NavLink to="/live" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <Video size={20} />
          <span>Live Cameras</span>
        </NavLink>
        <NavLink to="/vehicles" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <Map size={20} />
          <span>Vehicle Tracking</span>
        </NavLink>
        <NavLink to="/analytics" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <BarChart3 size={20} />
          <span>Traffic Analytics</span>
        </NavLink>
        <NavLink to="/alerts" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <Bell size={20} />
          <span>Alerts</span>
        </NavLink>
        <NavLink to="/cameras" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <ShieldAlert size={20} />
          <span>Camera Health</span>
        </NavLink>
        <NavLink to="/reports" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <FileText size={20} />
          <span>Reports</span>
        </NavLink>
        <NavLink to="/chat" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <MessageSquare size={20} />
          <span>AI Query</span>
        </NavLink>
        <NavLink to="/video" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <ScanLine size={20} />
          <span>Video Analysis</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div className="system-status">
          <div className="status-indicator pulse"></div>
          <span>All Systems Operational</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
