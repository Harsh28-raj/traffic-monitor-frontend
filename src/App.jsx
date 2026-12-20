import React, { useState, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar/Sidebar';
import Topbar from './components/Topbar/Topbar';
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const LiveFeed = lazy(() => import('./pages/LiveFeed/LiveFeed'));
const Trajectory = lazy(() => import('./pages/Trajectory/Trajectory'));
const Analytics = lazy(() => import('./pages/Analytics/Analytics'));
const Alerts = lazy(() => import('./pages/Alerts/Alerts'));
const Cameras = lazy(() => import('./pages/Cameras/Cameras'));
const Reports = lazy(() => import('./pages/Reports/Reports'));
const Chat = lazy(() => import('./pages/Chat/Chat'));
const VideoAnalysis = lazy(() => import('./pages/VideoAnalysis/VideoAnalysis'));
const OcrReview = lazy(() => import('./pages/OcrReview/OcrReview'));
const CameraMap = lazy(() => import('./pages/CameraMap/CameraMap'));
const Processing = lazy(() => import('./pages/Processing/Processing'));
const Evidence = lazy(() => import('./pages/Evidence/Evidence'));
const Calibration = lazy(() => import('./pages/Calibration/Calibration'));
const Watchlist = lazy(() => import('./pages/Watchlist/Watchlist'));
const Audit = lazy(() => import('./pages/Audit/Audit'));
const Retention = lazy(() => import('./pages/Retention/Retention'));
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
            <Suspense fallback={<p role="status">Loading page…</p>}>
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
              <Route path="/ocr-review" element={<OcrReview />} />
              <Route path="/camera-map" element={<CameraMap />} />
              <Route path="/processing" element={<Processing />} />
              <Route path="/evidence" element={<Evidence />} />
              <Route path="/calibration" element={<Calibration />} />
              <Route path="/watchlist" element={<Watchlist />} />
              <Route path="/audit" element={<Audit />} />
              <Route path="/retention" element={<Retention />} />
            </Routes>
            </Suspense>
          </div>
        </main>
      </div>
    </Router>
  );
}

export default App;
