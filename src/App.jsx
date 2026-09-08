import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar/Sidebar';
import Topbar from './components/Topbar/Topbar';
import Dashboard from './pages/Dashboard/Dashboard';
import LiveFeed from './pages/LiveFeed/LiveFeed';
import Trajectory from './pages/Trajectory/Trajectory';
import Analytics from './pages/Analytics/Analytics';
import Alerts from './pages/Alerts/Alerts';
import Cameras from './pages/Cameras/Cameras';
import Reports from './pages/Reports/Reports';
import Chat from './pages/Chat/Chat';
import VideoAnalysis from './pages/VideoAnalysis/VideoAnalysis';
import './App.css';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <Router>
      <div className="app-container">
        <Sidebar 
          isOpen={sidebarOpen} 
          onMouseEnter={() => setSidebarOpen(true)}
          onMouseLeave={() => setSidebarOpen(false)}
        />
        
        <main className="main-content">
          <Topbar toggleSidebar={toggleSidebar} />
          
          <div className="page-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/live" element={<LiveFeed />} />
              <Route path="/vehicles" element={<Trajectory />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/cameras" element={<Cameras />} />
              <Route path="/reports"  element={<Reports />} />
              <Route path="/chat"     element={<Chat />} />
              <Route path="/video"    element={<VideoAnalysis />} />
            </Routes>
          </div>
        </main>
      </div>
    </Router>
  );
}

export default App;
