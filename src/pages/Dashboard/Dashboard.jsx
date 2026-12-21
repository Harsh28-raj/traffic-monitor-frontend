import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Car, Cctv, Bell, Activity, AlertTriangle, AlertOctagon, Info, ArrowUpRight, TrendingUp,
  Route as RouteIcon, MonitorPlay, CircleCheck, CircleSlash, Clock,
} from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import StatCard from '../../components/StatCard/StatCard';
import CameraVideoPlaceholder from '../../components/CameraVideoPlaceholder/CameraVideoPlaceholder';
import { PageHeader, Card, Badge, Plate, EmptyState, Notice, SkeletonRows, Skeleton } from '../../components/ui';
import { fmtNumber, fmtAgo } from '../../components/ui/format';
import ChartTooltip from '../Analytics/ChartTooltip';
import { AXIS_PROPS, GRID_PROPS, CURSOR_FILL, fillHours, humanize, severityTone } from '../Analytics/chartKit';
import { getVehicles } from '../../api/vehicles';
import { getCameras } from '../../api/cameras';
import { getAlerts } from '../../api/alerts';
import { getTrafficAnalytics, getCameraAnalytics } from '../../api/analytics';
import DEMO_CAMERAS from '../../config/demoCameras';
import './Dashboard.css';

const SEVERITY_ICON = { danger: AlertOctagon, warning: AlertTriangle, info: Info };
const ts = (value) => { const t = new Date(value).getTime(); return Number.isNaN(t) ? 0 : t; };

const Dashboard = () => {
  const [vehicles, setVehicles] = useState([]);
  const [cameras, setCameras] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [trafficAnalytics, setTrafficAnalytics] = useState(null);
  const [cameraAnalytics, setCameraAnalytics] = useState(null);
  const [, setDetections] = useState({});
  const [vehicleState, setVehicleState] = useState({ loading: true, error: null });
  const [cameraState, setCameraState] = useState({ loading: true, error: null });
  const [alertState, setAlertState] = useState({ loading: true, error: null });
  const [trafficState, setTrafficState] = useState({ loading: true, error: null });
  const [cameraAnalyticsState, setCameraAnalyticsState] = useState({ loading: true, error: null });
  const [loadedAt, setLoadedAt] = useState(null);

  const buildDetectionMap = (cameraList) => {
    return cameraList.reduce((map, camera) => {
      const cameraDetections = Array.isArray(camera.detections) ? camera.detections : [];
      if (cameraDetections.length > 0) {
        map[camera.id] = cameraDetections;
      }
      return map;
    }, {});
  };

  useEffect(() => {
    const loadVehicles = async () => {
      try {
        const response = await getVehicles();
        const vehicleList = Array.isArray(response) ? response : response?.vehicles || [];
        setVehicles(vehicleList);
      } catch (error) {
        setVehicleState({ loading: false, error });
        return;
      }

      setVehicleState({ loading: false, error: null });
    };

    const loadCameras = async () => {
      try {
        const response = await getCameras();
        const cameraList = Array.isArray(response) ? response : response?.cameras || [];
        setCameras(cameraList);
        setDetections(buildDetectionMap(cameraList));
      } catch (error) {
        setCameraState({ loading: false, error });
        return;
      }

      setCameraState({ loading: false, error: null });
    };

    const loadAlerts = async () => {
      try {
        const response = await getAlerts();
        const alertList = Array.isArray(response) ? response : response?.alerts || [];
        setAlerts(alertList);
        setAlertState({ loading: false, error: null });
      } catch (error) {
        setAlerts([]);
        setAlertState({ loading: false, error });
      }
    };

    const loadTrafficAnalytics = async () => {
      try {
        const response = await getTrafficAnalytics();
        setTrafficAnalytics(response || null);
        setTrafficState({ loading: false, error: null });
      } catch (error) {
        setTrafficAnalytics(null);
        setTrafficState({ loading: false, error });
      }
    };

    const loadCameraAnalytics = async () => {
      try {
        const response = await getCameraAnalytics();
        setCameraAnalytics(response || null);
        setCameraAnalyticsState({ loading: false, error: null });
      } catch (error) {
        setCameraAnalytics(null);
        setCameraAnalyticsState({ loading: false, error });
      }
    };

    Promise.allSettled([loadVehicles(), loadCameras(), loadAlerts(), loadTrafficAnalytics(), loadCameraAnalytics()])
      .then(() => setLoadedAt(new Date()));
  }, []);

  // ── Derived values ─────────────────────────────────────────────────────────
  const cameraNames = Object.fromEntries(cameras.map(c => [c.id ?? c.camera_id, c.name || c.id]));
  const camName = (id) => (id && cameraNames[id]) || id || '—';

  const hourly = fillHours(trafficAnalytics?.peak_hours);
  const peak = hourly.reduce((best, h) => (h.volume > best.volume ? h : best), { volume: -1 });
  const trafficTotal = trafficAnalytics?.total_vehicles;
  const hourlyTotal = hourly.reduce((sum, h) => sum + h.volume, 0);

  const camerasOnline = cameras.filter(c => String(c.status || '').toLowerCase() === 'online').length;
  const camerasObj = cameraAnalytics?.cameras || {};
  const perCamera = Object.entries(camerasObj)
    .map(([id, count]) => ({ id, name: camName(id), count: Number(count) || 0 }))
    .sort((a, b) => b.count - a.count);
  const maxPerCamera = Math.max(1, ...perCamera.map(c => c.count));

  const openAlerts = alerts.filter(a => !a.resolved_at);
  const criticalOpen = openAlerts.filter(a => String(a.severity || '').toLowerCase() === 'critical').length;
  const unacknowledged = openAlerts.filter(a => !a.acknowledged_at).length;
  const recentAlerts = [...alerts].sort((a, b) => ts(b.created_at) - ts(a.created_at)).slice(0, 6);

  const typeCounts = vehicles.reduce((acc, v) => { const k = v.vehicle_type || 'other'; acc[k] = (acc[k] || 0) + 1; return acc; }, {});
  const typeSummary = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([type, n]) => `${n} ${type}${n === 1 ? '' : 's'}`).join(' · ');
  const recentVehicles = [...vehicles].sort((a, b) => ts(b.last_seen_at) - ts(a.last_seen_at)).slice(0, 8);
  const topRoutes = (Array.isArray(trafficAnalytics?.popular_routes) ? trafficAnalytics.popular_routes : []).slice(0, 5);
  const maxRoute = Math.max(1, ...topRoutes.map(r => Number(r.count) || 0));

  const unavailable = (label) => <span className="dash-unavailable"><CircleSlash size={14} aria-hidden="true" /> {label} unavailable</span>;

  return (
    <div className="page dashboard">
      <PageHeader
        eyebrow="Command center"
        title="Traffic operations overview"
        description="Network-wide vehicle detections, camera health and open alerts across the monitored corridor."
        actions={(
          <>
            <Badge tone="success" dot live>Monitoring</Badge>
            <span className="dash-updated">
              <Clock size={14} aria-hidden="true" />
              {loadedAt ? `Updated ${loadedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : 'Loading data…'}
            </span>
          </>
        )}
      />

      {/* ── KPI tiles ── */}
      <div className="grid grid-4">
        <StatCard
          index={0} tone="accent" icon={Car} title="Vehicles tracked"
          loading={vehicleState.loading}
          value={vehicleState.error ? '—' : fmtNumber(vehicles.length)}
          meta={vehicleState.error ? unavailable('Vehicle list') : (typeSummary || 'No vehicles recorded yet')}
        />
        <StatCard
          index={1} tone="info" icon={Activity} title="Detections by hour"
          loading={trafficState.loading}
          value={trafficState.error ? '—' : fmtNumber(hourlyTotal)}
          spark={trafficState.error ? null : hourly.map(h => h.volume)}
          meta={trafficState.error ? unavailable('Traffic analytics')
            : peak.volume > 0 ? <><strong>{fmtNumber(trafficTotal ?? 0)}</strong> unique vehicles · peak <strong className="mono">{peak.label}</strong></> : 'No hourly volume yet'}
        />
        <StatCard
          index={2} tone="success" icon={Cctv} title="Cameras online"
          loading={cameraState.loading}
          value={cameraState.error ? '—' : <>{camerasOnline}<small>/ {cameras.length}</small></>}
          progress={cameras.length ? camerasOnline / cameras.length : null}
          progressLabel="Share of cameras online"
          meta={cameraState.error ? unavailable('Camera list')
            : camerasOnline === cameras.length && cameras.length > 0
              ? <><CircleCheck size={14} aria-hidden="true" className="dash-ok" /> All cameras reporting</>
              : `${cameras.length - camerasOnline} offline or degraded`}
        />
        <StatCard
          index={3} tone={criticalOpen > 0 ? 'danger' : 'warning'} icon={Bell} title="Open alerts"
          loading={alertState.loading}
          value={alertState.error ? '—' : fmtNumber(openAlerts.length)}
          meta={alertState.error ? unavailable('Alerts')
            : <><strong>{criticalOpen}</strong> critical · <strong>{unacknowledged}</strong> unacknowledged</>}
        />
      </div>

      {/* ── Trend + alerts ── */}
      <div className="dash-row dash-row--wide">
        <Card index={4} title="Traffic volume by hour" icon={TrendingUp}
          subtitle="Vehicle detections per hour across all cameras"
          actions={peak.volume > 0 && <Badge tone="accent">Peak {peak.label}</Badge>}>
          {trafficState.loading ? <Skeleton height={260} />
            : trafficState.error ? <Notice tone="warning">Traffic analytics are temporarily unavailable.</Notice>
            : hourly.every(h => h.volume === 0) ? <EmptyState icon={Activity} title="No detections yet">Hourly volume appears once cameras report vehicles.</EmptyState>
            : (
              <div className="dash-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashVolume" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid {...GRID_PROPS} />
                    <XAxis dataKey="label" {...AXIS_PROPS} minTickGap={24} />
                    <YAxis {...AXIS_PROPS} allowDecimals={false} width={36} />
                    <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '3 3' }} />
                    <Area type="monotone" dataKey="volume" name="Vehicles" stroke="var(--chart-1)" strokeWidth={2.25}
                      fill="url(#dashVolume)" activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--surface-0)' }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
        </Card>

        <Card index={5} flush title="Recent alerts" icon={Bell}
          actions={<Link to="/alerts" className="btn btn--ghost btn--sm">View all <ArrowUpRight size={14} aria-hidden="true" /></Link>}>
          {alertState.loading ? <div className="dash-pad"><SkeletonRows rows={5} height={40} /></div>
            : alertState.error ? <div className="dash-pad"><Notice tone="warning">Alerts are temporarily unavailable. The list will return when the backend recovers.</Notice></div>
            : recentAlerts.length === 0 ? <EmptyState icon={CircleCheck} title="No alerts">Nothing needs attention right now.</EmptyState>
            : (
              <ul className="dash-alerts">
                {recentAlerts.map(alert => {
                  const tone = severityTone(alert.severity);
                  const Icon = SEVERITY_ICON[tone];
                  return (
                    <li key={alert.id} className={`dash-alert dash-alert--${tone}`}>
                      <span className="dash-alert__icon"><Icon size={16} aria-hidden="true" /></span>
                      <div className="dash-alert__body">
                        <div className="dash-alert__top">
                          <strong>{humanize(alert.type)}</strong>
                          <time className="mono" dateTime={alert.created_at}>{fmtAgo(alert.created_at)}</time>
                        </div>
                        <p>{alert.message || alert.vehicle_id || alert.id}</p>
                        <div className="dash-alert__meta">
                          <Badge tone={tone}>{alert.severity || 'info'}</Badge>
                          <span className="dash-alert__cam"><span className="mono">{alert.camera_id || '—'}</span>{cameraNames[alert.camera_id] ? ` · ${cameraNames[alert.camera_id]}` : ''}</span>
                          {alert.resolved_at ? <Badge tone="success">Resolved</Badge> : alert.acknowledged_at ? <Badge>Acknowledged</Badge> : <Badge tone="accent">New</Badge>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
        </Card>
      </div>

      {/* ── Per-camera volume + camera status ── */}
      <div className="dash-row">
        <Card index={6} title="Detections by camera" icon={Cctv} subtitle="Vehicles recorded per camera">
          {cameraAnalyticsState.loading ? <Skeleton height={280} />
            : cameraAnalyticsState.error ? <Notice tone="warning">Camera analytics are temporarily unavailable.</Notice>
            : perCamera.length === 0 ? <EmptyState icon={Cctv} title="No camera analytics">Counts appear once cameras report detections.</EmptyState>
            : (
              <div className="dash-chart dash-chart--bars" style={{ height: Math.max(220, perCamera.length * 36 + 24) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={perCamera} layout="vertical" margin={{ top: 0, right: 24, left: 0, bottom: 0 }} barCategoryGap={8}>
                    <CartesianGrid {...GRID_PROPS} horizontal={false} vertical />
                    <XAxis type="number" {...AXIS_PROPS} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" {...AXIS_PROPS} tick={{ ...AXIS_PROPS.tick, fontFamily: 'var(--font-sans)', fill: 'var(--text-2)' }} width={130} />
                    <Tooltip content={<ChartTooltip labelFormatter={(label, payload) => `${label} · ${payload?.[0]?.payload?.id ?? ''}`} />} cursor={CURSOR_FILL} />
                    <Bar dataKey="count" name="Vehicles" radius={[0, 6, 6, 0]} maxBarSize={22}>
                      {perCamera.map((c, i) => <Cell key={c.id} fill={i === 0 ? 'var(--chart-1)' : 'rgba(56, 189, 248, 0.45)'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
        </Card>

        <Card index={7} flush title="Camera status" icon={MonitorPlay}
          actions={<Link to="/cameras" className="btn btn--ghost btn--sm">Manage <ArrowUpRight size={14} aria-hidden="true" /></Link>}>
          {cameraState.loading ? <div className="dash-pad"><SkeletonRows rows={6} height={28} /></div>
            : cameraState.error ? <div className="dash-pad"><Notice tone="warning">The camera list is temporarily unavailable.</Notice></div>
            : cameras.length === 0 ? <EmptyState icon={Cctv} title="No cameras registered">Add a camera to start monitoring.</EmptyState>
            : (
              <ul className="dash-cams">
                {cameras.map(cam => {
                  const id = cam.id ?? cam.camera_id;
                  const status = String(cam.status || 'offline').toLowerCase();
                  const online = status === 'online';
                  const tone = online ? 'success' : status === 'degraded' ? 'warning' : 'danger';
                  const count = Number(camerasObj[id]) || 0;
                  return (
                    <li key={id} className="dash-cam">
                      <span className={`dash-cam__state dash-cam__state--${tone}`} aria-hidden="true"><Cctv size={16} /></span>
                      <div className="dash-cam__id">
                        <strong>{cam.name || id}</strong>
                        <span className="mono">{id}{cam.location ? ` · ${cam.location}` : ''}</span>
                      </div>
                      <div className="dash-cam__load" title={`${count} vehicles`}>
                        <span className="dash-cam__bar"><span style={{ width: `${(count / maxPerCamera) * 100}%` }} /></span>
                        <span className="mono">{count}</span>
                      </div>
                      <Badge tone={tone} dot live={online}>{humanize(status)}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
        </Card>
      </div>

      {/* ── Recent vehicles + top routes ── */}
      <div className="dash-row dash-row--wide">
        <Card index={8} flush title="Recently seen vehicles" icon={Car}
          actions={<Link to="/evidence" className="btn btn--ghost btn--sm">Search evidence <ArrowUpRight size={14} aria-hidden="true" /></Link>}>
          {vehicleState.loading ? <div className="dash-pad"><SkeletonRows rows={6} height={28} /></div>
            : vehicleState.error ? <div className="dash-pad"><Notice tone="warning">The vehicle list is temporarily unavailable.</Notice></div>
            : recentVehicles.length === 0 ? <EmptyState icon={Car} title="No vehicles yet">Vehicles appear here as plates are read.</EmptyState>
            : (
              <div className="table-wrap">
                <table className="table dash-table">
                  <thead>
                    <tr>
                      <th scope="col">Plate</th>
                      <th scope="col">Vehicle</th>
                      <th scope="col" className="dash-hide-sm">Last camera</th>
                      <th scope="col" className="num">Last seen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentVehicles.map(v => (
                      <tr key={v.id}>
                        <td><Plate value={v.plate_number} /></td>
                        <td>
                          <div className="dash-veh">
                            {v.color && <span className="dash-swatch" style={{ '--swatch': v.color }} title={v.color} aria-hidden="true" />}
                            <span className="dash-veh__text">
                              <span className="dash-veh__name">{[v.make, v.model].filter(Boolean).join(' ') || '—'}</span>
                              <span className="dash-type">{v.vehicle_type || '—'}</span>
                            </span>
                          </div>
                        </td>
                        <td className="dash-hide-sm">{v.last_camera_id ? <span className="dash-lastcam"><span>{camName(v.last_camera_id)}</span><span className="mono muted">{v.last_camera_id}</span></span> : <span className="muted">—</span>}</td>
                        <td className="num muted">{fmtAgo(v.last_seen_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </Card>

        <Card index={9} title="Busiest routes" icon={RouteIcon} subtitle="Camera-to-camera transitions"
          actions={<Link to="/analytics" className="btn btn--ghost btn--sm">Analytics <ArrowUpRight size={14} aria-hidden="true" /></Link>}>
          {trafficState.loading ? <SkeletonRows rows={5} height={32} />
            : trafficState.error ? <Notice tone="warning">Route analytics are temporarily unavailable.</Notice>
            : topRoutes.length === 0 ? <EmptyState icon={RouteIcon} title="No routes yet">Routes appear once vehicles pass two cameras.</EmptyState>
            : (
              <ol className="dash-routes">
                {topRoutes.map((r, i) => (
                  <li key={`${r.from}-${r.to}`}>
                    <span className="dash-routes__rank mono">{i + 1}</span>
                    <div className="dash-routes__body">
                      <div className="dash-routes__names">
                        <span>{camName(r.from)}</span>
                        <ArrowUpRight size={14} aria-hidden="true" className="dash-routes__arrow" />
                        <span>{camName(r.to)}</span>
                      </div>
                      <div className="dash-routes__bar"><span style={{ width: `${(Number(r.count) / maxRoute) * 100}%` }} /></div>
                    </div>
                    <span className="dash-routes__count mono">{r.count}</span>
                  </li>
                ))}
              </ol>
            )}
        </Card>
      </div>

      {/* ── Demo feeds ── */}
      <Card index={10} title="Camera feeds" icon={MonitorPlay}
        subtitle="Recorded footage from the demo cameras, available for on-demand ANPR analysis"
        actions={<><Badge tone="warning">Demo footage</Badge><Link to="/live" className="btn btn--ghost btn--sm">Open live feed <ArrowUpRight size={14} aria-hidden="true" /></Link></>}>
        <div className="dash-feeds">
          {DEMO_CAMERAS.map(cam => (
            <CameraVideoPlaceholder
              key={cam.cameraId}
              cameraId={cam.cameraId}
              location={cam.displayName}
              status="online"
              isDemo={true}
              videoSrc={cam.videoSrc}
              detections={[]}
            />
          ))}
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;
