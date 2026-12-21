import {
  LayoutDashboard, BarChart3, Cctv, MapPinned, MonitorPlay, Crosshair, FolderSearch, ScanText,
  CarFront, Bell, ShieldAlert, FileVideo, ListChecks, FileText, ScrollText, Archive, MessageSquareText,
} from 'lucide-react';

/** Grouped navigation shared by the sidebar (links) and topbar (title + breadcrumb). */
export const NAV_GROUPS = [
  { label: 'Overview', items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, description: 'Network-wide traffic, cameras and alerts at a glance' },
    { to: '/analytics', label: 'Analytics', icon: BarChart3, description: 'Volumes, peak hours and routes across cameras' },
  ] },
  { label: 'Cameras', items: [
    { to: '/cameras', label: 'Cameras', icon: Cctv, description: 'Camera registry, health and stream status' },
    { to: '/camera-map', label: 'Camera map', icon: MapPinned, description: 'Camera locations across the city' },
    { to: '/live', label: 'Live feed', icon: MonitorPlay, description: 'Live and demo camera feeds' },
    { to: '/calibration', label: 'Calibration', icon: Crosshair, description: 'Camera geometry and distance calibration' },
  ] },
  { label: 'Investigation', items: [
    { to: '/evidence', label: 'Evidence', icon: FolderSearch, description: 'Search sightings and export evidence' },
    { to: '/ocr-review', label: 'OCR review', icon: ScanText, description: 'Confirm or correct low-confidence plate reads' },
    { to: '/vehicles', label: 'Vehicles', icon: CarFront, description: 'Vehicle trajectories across the network' },
    { to: '/alerts', label: 'Alerts', icon: Bell, description: 'Anomalies and watchlist hits' },
    { to: '/watchlist', label: 'Watchlist', icon: ShieldAlert, description: 'Plates of interest' },
    { to: '/chat', label: 'Plate assistant', icon: MessageSquareText, description: 'Ask for vehicles by plate number' },
  ] },
  { label: 'Processing', items: [
    { to: '/video', label: 'Video analysis', icon: FileVideo, description: 'Upload footage for ANPR analysis' },
    { to: '/processing', label: 'Processing queue', icon: ListChecks, description: 'Background analysis jobs' },
  ] },
  { label: 'Admin', items: [
    { to: '/reports', label: 'Reports', icon: FileText, description: 'Operational reports and CSV exports' },
    { to: '/audit', label: 'Audit', icon: ScrollText, description: 'Who accessed what, and when' },
    { to: '/retention', label: 'Retention', icon: Archive, description: 'Evidence retention policy and purges' },
  ] },
];

export function findNavItem(pathname) {
  for (const group of NAV_GROUPS) {
    const item = group.items.find(entry => (entry.to === '/' ? pathname === '/' : pathname.startsWith(entry.to)));
    if (item) return { group: group.label, ...item };
  }
  return null;
}
