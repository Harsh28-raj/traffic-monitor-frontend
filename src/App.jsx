import { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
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

const COLLAPSE_KEY = 'anpr:sidebar-collapsed';

function PageFallback() {
  return (
    <div className="page-loading" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>Loading page…</span>
    </div>
  );
}

function Shell() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
  });
  const [navOpen, setNavOpen] = useState(false);

  // Close the off-canvas navigation after every route change.
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setNavOpen(false);
  }

  useEffect(() => {
    if (!navOpen) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setNavOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const toggleCollapsed = () => {
    setCollapsed(value => {
      const next = !value;
      try { localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch { /* storage unavailable */ }
      return next;
    });
  };

  return (
    <div className={`app-shell ${collapsed ? 'app-shell--collapsed' : ''}`}>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapsed} mobileOpen={navOpen} onClose={() => setNavOpen(false)} />

      <div className="app-main">
        <Topbar onOpenNav={() => setNavOpen(true)} navOpen={navOpen} />

        <main className="app-content" id="main-content" tabIndex={-1}>
          <Suspense fallback={<PageFallback />}>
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
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Shell />
    </Router>
  );
}

export default App;
