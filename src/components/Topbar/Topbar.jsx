import React, { useState, useEffect } from 'react';
import { Menu, Search, User, Bell } from 'lucide-react';
import './Topbar.css';

const Topbar = ({ toggleSidebar }) => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="menu-btn" onClick={toggleSidebar}>
          <Menu size={24} />
        </button>
        <div className="topbar-title">
          <h1>Urban Traffic Intelligence</h1>
          <p>City-wide real-time vehicle monitoring and movement analytics</p>
        </div>
      </div>
      
      <div className="topbar-right">
        <div className="datetime-display">
          {time.toLocaleDateString()} &nbsp; {time.toLocaleTimeString()}
        </div>
        
        <div className="topbar-actions">
          <button className="action-btn">
            <Search size={20} />
          </button>
          <button className="action-btn badge-container">
            <Bell size={20} />
            <span className="badge">3</span>
          </button>
          <button className="action-btn profile-btn">
            <User size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
