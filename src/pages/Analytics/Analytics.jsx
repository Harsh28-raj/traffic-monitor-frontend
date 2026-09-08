import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { getCameraAnalytics, getTrafficAnalytics } from '../../api/analytics';
import './Analytics.css';

const COLORS = ['#38BDF8', '#22D3EE', '#34D399', '#FBBF24', '#FB7185', '#A78BFA', '#F472B6'];

// cameras object → chart-ready array
const camerasToChartData = (cameras) =>
  Object.entries(cameras).map(([cameraId, vehicleCount]) => ({ cameraId, vehicleCount }));

// traffic_density object → chart-ready array
const densityToChartData = (density) =>
  Object.entries(density).map(([cameraId, count]) => ({ cameraId, count }));

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        <p className="label">{label}</p>
        {payload.map((entry, idx) => (
          <p key={idx} className="desc" style={{ color: entry.color }}>
            {`${entry.name}: ${entry.value}`}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const Analytics = () => {
  // Traffic endpoint state
  const [trafficData, setTrafficData]   = useState(null);
  const [trafficLoading, setTrafficLoading] = useState(true);
  const [trafficError, setTrafficError] = useState(null);

  // Camera analytics endpoint state
  const [cameraChartData, setCameraChartData] = useState([]);
  const [cameraLoading, setCameraLoading]     = useState(true);
  const [cameraError, setCameraError]         = useState(null);

  useEffect(() => {
    const loadTraffic = async () => {
      try {
        const data = await getTrafficAnalytics();
        setTrafficData(data);
        setTrafficError(null);
      } catch {
        setTrafficError('Traffic analytics endpoint returned an error.');
      } finally {
        setTrafficLoading(false);
      }
    };

    const loadCameraAnalytics = async () => {
      try {
        const data = await getCameraAnalytics();
        setCameraChartData(camerasToChartData(data?.cameras ?? {}));
        setCameraError(null);
      } catch {
        setCameraError('Camera analytics endpoint returned an error.');
      } finally {
        setCameraLoading(false);
      }
    };

    loadTraffic();
    loadCameraAnalytics();
  }, []);

  // Derived values
  const totalVehicles = trafficData?.total_vehicles ?? null;
  const peakHours     = Array.isArray(trafficData?.peak_hours)     ? trafficData.peak_hours     : [];
  const popularRoutes = Array.isArray(trafficData?.popular_routes) ? trafficData.popular_routes : [];
  const densityData   = trafficData?.traffic_density
    ? densityToChartData(trafficData.traffic_density) : [];

  const cameraCount = cameraChartData.length;
  const topCamera   = cameraChartData.reduce(
    (best, cam) => (cam.vehicleCount > (best?.vehicleCount ?? -1) ? cam : best), null
  );

  return (
    <div className="analytics-page">
      <div className="page-header">
        <h2>Traffic Analytics</h2>
        <p>Camera-wise vehicle detection from live backend data</p>
      </div>

      {/* ── Summary strip ── */}
      <div className="analytics-summary-strip">
        <div className="summary-item">
          <span className="summary-label">Total Vehicles Detected</span>
          {trafficLoading
            ? <span className="summary-value loading-inline">Loading…</span>
            : trafficError
              ? <span className="summary-value error-inline">Unavailable</span>
              : <span className="summary-value">{totalVehicles ?? 0}</span>}
        </div>

        <div className="summary-item">
          <span className="summary-label">Cameras Reporting</span>
          {cameraLoading
            ? <span className="summary-value loading-inline">Loading…</span>
            : cameraError
              ? <span className="summary-value error-inline">Unavailable</span>
              : <span className="summary-value">{cameraCount}</span>}
        </div>

        <div className="summary-item">
          <span className="summary-label">Highest-Volume Camera</span>
          {cameraLoading
            ? <span className="summary-value loading-inline">Loading…</span>
            : (cameraError || !topCamera)
              ? <span className="summary-value error-inline">Unavailable</span>
              : <span className="summary-value">{topCamera.cameraId} — {topCamera.vehicleCount} vehicles</span>}
        </div>

        <div className="summary-item">
          <span className="summary-label">Peak Hour (highest)</span>
          {trafficLoading
            ? <span className="summary-value loading-inline">Loading…</span>
            : trafficError || peakHours.length === 0
              ? <span className="summary-value error-inline">—</span>
              : (() => {
                  const peak = peakHours.reduce((a, b) => b.volume > a.volume ? b : a);
                  return <span className="summary-value">{peak.hour}:00 — {peak.volume} vehicles</span>;
                })()}
        </div>
      </div>

      {/* Isolated error banners */}
      {!trafficLoading && trafficError && (
        <div className="analytics-error-banner">
          <strong>Traffic Analytics:</strong> {trafficError}
        </div>
      )}
      {!cameraLoading && cameraError && (
        <div className="analytics-error-banner">
          <strong>Camera Analytics:</strong> {cameraError}
        </div>
      )}

      <div className="charts-grid">

        {/* Peak Hours Volume — from /analytics/traffic → peak_hours */}
        <div className="chart-card wide">
          <h3>Peak Hours Volume</h3>
          {trafficLoading ? (
            <div className="chart-loading">Loading…</div>
          ) : trafficError ? (
            <div className="chart-error">{trafficError}</div>
          ) : peakHours.length === 0 ? (
            <div className="chart-empty">No peak-hour data available.</div>
          ) : (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={peakHours} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                  <XAxis dataKey="hour" stroke="#94A3B8" tick={{ fill: '#94A3B8' }}
                    tickFormatter={h => `${h}:00`} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#94A3B8' }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ color: '#F8FAFC' }} />
                  <Line type="monotone" dataKey="volume" name="Vehicles"
                    stroke="#38BDF8" strokeWidth={3} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Vehicles by Camera — from /analytics/cameras → cameras */}
        <div className="chart-card wide">
          <h3>Vehicles Detected by Camera</h3>
          {cameraLoading ? (
            <div className="chart-loading">Loading…</div>
          ) : cameraError ? (
            <div className="chart-error">{cameraError}</div>
          ) : cameraChartData.length === 0 ? (
            <div className="chart-empty">No camera analytics available.</div>
          ) : (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cameraChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }} barSize={36}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                  <XAxis dataKey="cameraId" stroke="#94A3B8" tick={{ fill: '#94A3B8' }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#94A3B8' }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(56, 189, 248, 0.1)' }} />
                  <Legend wrapperStyle={{ color: '#F8FAFC' }} />
                  <Bar dataKey="vehicleCount" name="Vehicles Detected" fill="#22D3EE" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Traffic Density — from /analytics/traffic → traffic_density */}
        {!trafficLoading && !trafficError && densityData.length > 0 && (
          <div className="chart-card wide">
            <h3>Traffic Density by Camera</h3>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={densityData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }} barSize={36}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                  <XAxis dataKey="cameraId" stroke="#94A3B8" tick={{ fill: '#94A3B8' }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#94A3B8' }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(56, 189, 248, 0.1)' }} />
                  <Legend wrapperStyle={{ color: '#F8FAFC' }} />
                  <Bar dataKey="count" name="Traffic Density" fill="#34D399" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Camera-wise Distribution Pie — from /analytics/cameras */}
        <div className="chart-card wide">
          <h3>Camera-wise Vehicle Distribution</h3>
          {cameraLoading ? (
            <div className="chart-loading">Loading…</div>
          ) : cameraError ? (
            <div className="chart-error">{cameraError}</div>
          ) : cameraChartData.length === 0 ? (
            <div className="chart-empty">No camera analytics available.</div>
          ) : (
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={cameraChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={4}
                    dataKey="vehicleCount"
                    nameKey="cameraId"
                  >
                    {cameraChartData.map((_, idx) => (
                      <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v) => [v, 'Vehicles']}
                    contentStyle={{
                      backgroundColor: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Legend wrapperStyle={{ color: '#F8FAFC' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Popular Routes — from /analytics/traffic → popular_routes */}
        {!trafficLoading && !trafficError && popularRoutes.length > 0 && (
          <div className="chart-card wide">
            <h3>Popular Routes</h3>
            <div className="chart-wrapper">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={popularRoutes.map(r => ({ route: `${r.from} → ${r.to}`, count: r.count }))}
                  margin={{ top: 10, right: 30, left: 0, bottom: 40 }}
                  barSize={32}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
                  <XAxis dataKey="route" stroke="#94A3B8" tick={{ fill: '#94A3B8', fontSize: 12 }}
                    angle={-25} textAnchor="end" interval={0} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#94A3B8' }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(56, 189, 248, 0.1)' }} />
                  <Legend wrapperStyle={{ color: '#F8FAFC' }} />
                  <Bar dataKey="count" name="Transitions" fill="#FBBF24" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Analytics;
