import { 
  mockCameras, 
  mockDashboardStats, 
  mockAlerts, 
  mockAnalyticsDensity, 
  mockAnalyticsPeakHours,
  mockTrajectoryData
} from '../data/mockData';

// Simulate network delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export async function getDashboardStats() {
  await delay(400);
  return mockDashboardStats;
}

export async function getCameras() {
  await delay(500);
  return mockCameras;
}

export async function getLiveDetections() {
  await delay(300);
  // Return some dummy detection overlays for the first 4 cameras
  return [
    { cameraId: 'CAM-01', plate_no: 'DL8CAF5031', confidence: 94, bbox: { x: 10, y: 10, w: 30, h: 20 } },
    { cameraId: 'CAM-02', plate_no: 'HR26BB1234', confidence: 88, bbox: { x: 50, y: 20, w: 25, h: 15 } }
  ];
}

export async function getVehicleTrajectory(plateNo) {
  await delay(600);
  if (mockTrajectoryData[plateNo]) {
    return mockTrajectoryData[plateNo];
  }
  return { plate_no: plateNo, path: [] }; // Empty if not found
}

export async function getDensityAnalytics() {
  await delay(400);
  return { zone_density: mockAnalyticsDensity };
}

export async function getPeakHourAnalytics() {
  await delay(400);
  return { peak_hours: mockAnalyticsPeakHours };
}

export async function getAlerts(status = 'active') {
  await delay(300);
  return { alerts: mockAlerts.filter(a => a.status === status) };
}

export async function updateAlert(id, status) {
  await delay(200);
  const alertIndex = mockAlerts.findIndex(a => a.id === id);
  if (alertIndex > -1) {
    mockAlerts[alertIndex].status = status;
    return mockAlerts[alertIndex];
  }
  throw new Error("Alert not found");
}

export async function getCameraHealth() {
  await delay(400);
  return mockCameras; // using same data structure for now
}

export async function queryTraffic(query) {
  await delay(800);
  return {
    answer_summary: `Based on your query "${query}", we found 12 vehicles matching the criteria.`,
    results: [
      { plate_no: "DL8CAF5031", timestamp: "17:32:10", camera_id: "CAM-12" },
      { plate_no: "HR26BB1234", timestamp: "17:41:05", camera_id: "CAM-07" }
    ]
  };
}
