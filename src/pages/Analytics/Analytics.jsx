import { useEffect, useState } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { Activity, Cctv, Trophy, Clock, BarChart3, PieChart as PieIcon, Route as RouteIcon, Gauge } from 'lucide-react';
import { getCameraAnalytics, getTrafficAnalytics } from '../../api/analytics';
import StatCard from '../../components/StatCard/StatCard';
import { PageHeader, Card, Notice, EmptyState, Skeleton } from '../../components/ui';
import { fmtNumber } from '../../components/ui/format';
import ChartTooltip from './ChartTooltip';
import { AXIS_PROPS, GRID_PROPS, CURSOR_FILL, CHART_COLORS, fillHours } from './chartKit';
import './Analytics.css';

// cameras object → chart-ready array
const camerasToChartData = (cameras) =>
  Object.entries(cameras).map(([cameraId, vehicleCount]) => ({ cameraId, vehicleCount }));

// traffic_density object → chart-ready array
const densityToChartData = (density) =>
  Object.entries(density).map(([cameraId, count]) => ({ cameraId, count }));

function ChartState({ loading, error, empty, emptyTitle, emptyText, icon, height = 300, children }) {
  if (loading) return <Skeleton height={height} />;
  if (error) return <Notice tone="warning">{error}</Notice>;
  if (empty) return <EmptyState icon={icon} title={emptyTitle}>{emptyText}</EmptyState>;
  return children;
}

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
    ? densityToChartData(trafficData.traffic_density).sort((a, b) => b.count - a.count) : [];

  const cameraCount = cameraChartData.length;
  const topCamera   = cameraChartData.reduce(
    (best, cam) => (cam.vehicleCount > (best?.vehicleCount ?? -1) ? cam : best), null
  );
  const cameraSorted = [...cameraChartData].sort((a, b) => b.vehicleCount - a.vehicleCount);
  const cameraTotal = cameraChartData.reduce((sum, c) => sum + (Number(c.vehicleCount) || 0), 0);

  const hourly = fillHours(peakHours);
  const peak = peakHours.length ? peakHours.reduce((a, b) => (b.volume > a.volume ? b : a)) : null;
  const activeHours = hourly.filter(h => h.volume > 0);
  const hourlyAvg = activeHours.length ? activeHours.reduce((s, h) => s + h.volume, 0) / activeHours.length : 0;
  const routeData = popularRoutes.map(r => ({ route: `${r.from} → ${r.to}`, count: r.count }));
  const pad2 = (h) => String(h).padStart(2, '0');

  return (
    <div className="page analytics">
      <PageHeader
        eyebrow="Overview"
        title="Traffic analytics"
        description="Camera-wise vehicle volumes, hourly peaks and the busiest camera-to-camera routes."
      />

      {/* ── Summary KPIs ── */}
      <div className="grid grid-4">
        <StatCard index={0} tone="accent" icon={Activity} title="Total vehicles detected"
          loading={trafficLoading}
          value={trafficError ? '—' : fmtNumber(totalVehicles ?? 0)}
          spark={trafficError ? null : hourly.map(h => h.volume)}
          meta={trafficError ? 'Unavailable' : `Across ${activeHours.length} active hours`} />
        <StatCard index={1} tone="success" icon={Cctv} title="Cameras reporting"
          loading={cameraLoading}
          value={cameraError ? '—' : fmtNumber(cameraCount)}
          meta={cameraError ? 'Unavailable' : `${fmtNumber(cameraTotal)} vehicles recorded in total`} />
        <StatCard index={2} tone="info" icon={Trophy} title="Highest-volume camera"
          loading={cameraLoading}
          value={cameraError || !topCamera ? '—' : topCamera.cameraId}
          meta={cameraError || !topCamera ? 'Unavailable'
            : <><strong>{topCamera.vehicleCount}</strong> vehicles · {cameraTotal ? Math.round((topCamera.vehicleCount / cameraTotal) * 100) : 0}% of traffic</>} />
        <StatCard index={3} tone="warning" icon={Clock} title="Peak hour"
          loading={trafficLoading}
          value={trafficError || !peak ? '—' : `${pad2(peak.hour)}:00`}
          meta={trafficError || !peak ? 'No peak-hour data'
            : <><strong>{peak.volume}</strong> vehicles · avg {hourlyAvg.toFixed(1)}/h</>} />
      </div>

      {/* Isolated error banners */}
      {!trafficLoading && trafficError && <Notice tone="danger"><strong>Traffic analytics:</strong> {trafficError}</Notice>}
      {!cameraLoading && cameraError && <Notice tone="danger"><strong>Camera analytics:</strong> {cameraError}</Notice>}

      {/* Peak Hours Volume — from /analytics/traffic → peak_hours */}
      <Card index={4} title="Hourly traffic volume" icon={BarChart3}
        subtitle="Vehicles detected in each hour of the day. The dashed line is the average of active hours."
        actions={peak && <span className="badge badge--warning"><Clock size={12} aria-hidden="true" />Peak {pad2(peak.hour)}:00</span>}>
        <ChartState loading={trafficLoading} error={trafficError} empty={peakHours.length === 0}
          icon={BarChart3} emptyTitle="No peak-hour data" emptyText="Hourly volume appears once cameras report vehicles.">
          <div className="an-chart an-chart--tall">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourly} margin={{ top: 12, right: 8, left: -18, bottom: 0 }} barCategoryGap="18%">
                <CartesianGrid {...GRID_PROPS} />
                <XAxis dataKey="label" {...AXIS_PROPS} interval={1} />
                <YAxis {...AXIS_PROPS} allowDecimals={false} width={44} />
                <Tooltip content={<ChartTooltip />} cursor={CURSOR_FILL} />
                <ReferenceLine y={hourlyAvg} stroke="var(--text-3)" strokeDasharray="4 4"
                  label={{ value: `avg ${hourlyAvg.toFixed(1)}`, position: 'insideTopRight', fill: 'var(--text-3)', fontSize: 11 }} />
                <Bar dataKey="volume" name="Vehicles" radius={[4, 4, 0, 0]}>
                  {hourly.map(h => (
                    <Cell key={h.hour} fill={peak && h.hour === Number(peak.hour) ? 'var(--chart-3)' : 'var(--chart-1)'}
                      fillOpacity={peak && h.hour === Number(peak.hour) ? 1 : 0.75} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartState>
      </Card>

      <div className="an-row">
        {/* Vehicles by Camera — from /analytics/cameras → cameras */}
        <Card index={5} title="Vehicles detected by camera" icon={Cctv} subtitle="Sorted by volume">
          <ChartState loading={cameraLoading} error={cameraError} empty={cameraChartData.length === 0}
            icon={Cctv} emptyTitle="No camera analytics" emptyText="Counts appear once cameras report detections.">
            <div className="an-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cameraSorted} margin={{ top: 12, right: 8, left: -18, bottom: 0 }} barCategoryGap="24%">
                  <CartesianGrid {...GRID_PROPS} />
                  <XAxis dataKey="cameraId" {...AXIS_PROPS} />
                  <YAxis {...AXIS_PROPS} allowDecimals={false} width={44} />
                  <Tooltip content={<ChartTooltip />} cursor={CURSOR_FILL} />
                  <Bar dataKey="vehicleCount" name="Vehicles detected" radius={[5, 5, 0, 0]} maxBarSize={44}>
                    {cameraSorted.map((c, i) => <Cell key={c.cameraId} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartState>
        </Card>

        {/* Camera-wise Distribution — from /analytics/cameras */}
        <Card index={6} title="Camera-wise distribution" icon={PieIcon} subtitle="Share of all detections">
          <ChartState loading={cameraLoading} error={cameraError} empty={cameraChartData.length === 0}
            icon={PieIcon} emptyTitle="No camera analytics" emptyText="The distribution appears once cameras report detections.">
            <div className="an-donut">
              <div className="an-donut__chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={cameraSorted} cx="50%" cy="50%" innerRadius="64%" outerRadius="92%" paddingAngle={2}
                      dataKey="vehicleCount" nameKey="cameraId" stroke="var(--surface-2)" strokeWidth={2}>
                      {cameraSorted.map((c, idx) => <Cell key={c.cameraId} fill={CHART_COLORS[idx % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="an-donut__center" aria-hidden="true">
                  <strong className="mono">{fmtNumber(cameraTotal)}</strong>
                  <span>vehicles</span>
                </div>
              </div>
              <ul className="an-legend">
                {cameraSorted.map((c, idx) => (
                  <li key={c.cameraId}>
                    <span className="an-legend__swatch" style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }} aria-hidden="true" />
                    <span className="mono an-legend__name">{c.cameraId}</span>
                    <span className="mono an-legend__val">{c.vehicleCount}</span>
                    <span className="an-legend__pct">{cameraTotal ? Math.round((c.vehicleCount / cameraTotal) * 100) : 0}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </ChartState>
        </Card>
      </div>

      {!trafficLoading && !trafficError && (densityData.length > 0 || popularRoutes.length > 0) && (
        <div className="an-row">
          {/* Traffic Density — from /analytics/traffic → traffic_density */}
          {densityData.length > 0 && (
            <Card index={7} title="Traffic density by camera" icon={Gauge} subtitle="Vehicles counted at each camera">
              <div className="an-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={densityData} margin={{ top: 12, right: 8, left: -18, bottom: 0 }} barCategoryGap="24%">
                    <CartesianGrid {...GRID_PROPS} />
                    <XAxis dataKey="cameraId" {...AXIS_PROPS} />
                    <YAxis {...AXIS_PROPS} allowDecimals={false} width={44} />
                    <Tooltip content={<ChartTooltip />} cursor={CURSOR_FILL} />
                    <Bar dataKey="count" name="Traffic density" fill="var(--chart-2)" fillOpacity={0.85} radius={[5, 5, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Popular Routes — from /analytics/traffic → popular_routes */}
          {popularRoutes.length > 0 && (
            <Card index={8} title="Popular routes" icon={RouteIcon} subtitle="Most frequent camera-to-camera transitions">
              <div className="an-chart" style={{ height: Math.max(260, routeData.length * 30 + 20) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={routeData} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={6}>
                    <CartesianGrid {...GRID_PROPS} horizontal={false} vertical />
                    <XAxis type="number" {...AXIS_PROPS} allowDecimals={false} />
                    <YAxis type="category" dataKey="route" {...AXIS_PROPS} width={132} />
                    <Tooltip content={<ChartTooltip />} cursor={CURSOR_FILL} />
                    <Bar dataKey="count" name="Transitions" fill="var(--chart-4)" radius={[0, 5, 5, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

export default Analytics;
