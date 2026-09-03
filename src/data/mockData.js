export const mockCameras = [
  { id: 'CAM-01', name: 'Connaught Place Junction', status: 'online', location: 'CP', fps: 30, lastHeartbeat: 'Just now', uptime: '99.9%' },
  { id: 'CAM-02', name: 'Karol Bagh Market', status: 'online', location: 'Karol Bagh', fps: 28, lastHeartbeat: '2s ago', uptime: '98.5%' },
  { id: 'CAM-03', name: 'Saket Metro Station', status: 'offline', location: 'Saket', fps: 0, lastHeartbeat: '10m ago', uptime: '95.2%' },
  { id: 'CAM-04', name: 'Hauz Khas Village', status: 'online', location: 'Hauz Khas', fps: 29, lastHeartbeat: '1s ago', uptime: '99.1%' },
  { id: 'CAM-05', name: 'Lajpat Nagar Ring Road', status: 'degraded', location: 'Lajpat Nagar', fps: 12, lastHeartbeat: '1s ago', uptime: '97.8%' },
  { id: 'CAM-06', name: 'Chandni Chowk', status: 'online', location: 'Chandni Chowk', fps: 30, lastHeartbeat: 'Just now', uptime: '99.5%' },
];

export const mockDashboardStats = {
  activeCameras: 24,
  totalCameras: 28,
  vehiclesDetectedToday: 18492,
  activeAlerts: 7,
  avgSpeed: 38, // km/h
  congestedZones: 4
};

export const mockAlerts = [
  {
    id: 1,
    plate_no: "HR26BB1234",
    type: "blacklisted",
    camera_id: "CAM-05",
    timestamp: "17:20:00",
    severity: "high",
    status: "active"
  },
  {
    id: 2,
    plate_no: "DL1CA9876",
    type: "speeding",
    camera_id: "CAM-02",
    timestamp: "17:25:30",
    severity: "medium",
    status: "active"
  }
];

export const mockAnalyticsDensity = [
  { zone: "Connaught Place", count: 340 },
  { zone: "Karol Bagh", count: 210 },
  { zone: "Saket", count: 180 },
  { zone: "Hauz Khas", count: 260 },
  { zone: "Lajpat Nagar", count: 310 }
];

export const mockAnalyticsPeakHours = [
  { hour: "8-9AM", count: 520 },
  { hour: "9-10AM", count: 680 },
  { hour: "10-11AM", count: 450 },
  { hour: "5-6PM", count: 610 },
  { hour: "6-7PM", count: 720 },
  { hour: "7-8PM", count: 490 }
];

export const mockTrajectoryData = {
  "DL8CAF5031": {
    plate_no: "DL8CAF5031",
    path: [
      { camera_id: "CAM-12", lat: 28.6139, lng: 77.2090, timestamp: "17:32:10" },
      { camera_id: "CAM-07", lat: 28.6219, lng: 77.2100, timestamp: "17:41:05" },
      { camera_id: "CAM-03", lat: 28.6300, lng: 77.2150, timestamp: "17:52:40" }
    ]
  }
};
