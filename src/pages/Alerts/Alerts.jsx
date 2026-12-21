import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ShieldAlert, Search, X, RefreshCw, CheckCircle2, Clock, ChevronRight, Loader2, Bell, BellRing,
  AlertOctagon, AlertTriangle, Info, Eye, History, FileSearch, Camera, Car, Database,
} from 'lucide-react';
import { getAlerts, getAlert, resolveAlert } from '../../api/alerts';
import { request } from '../../api/client';
import { Link } from 'react-router-dom';
import { PageHeader, StatTile, Badge, EmptyState, Notice, Skeleton } from '../../components/ui';
import { fmtAgo } from '../../components/ui/format';
import './Alerts.css';

// ─── Constants ────────────────────────────────────────────────────────────────

const PAGE_LIMIT = 50;

const TYPE_LABELS = {
  IMPOSSIBLE_TRANSITION: 'Impossible Transition',
  SPEEDING:              'Speeding',
  BLACKLISTED:           'Blacklisted Vehicle',
  WRONG_WAY:             'Wrong Way',
  LOITERING:             'Loitering',
};

const humanType = (t) => TYPE_LABELS[t] || t?.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).replace(/\bOcr\b/g, 'OCR') || '—';

const normSev = (raw = '') => (raw || '').toUpperCase();

const SEVERITY_ORDER = ['CRITICAL', 'HIGH', 'WARNING', 'MEDIUM', 'LOW', 'INFO'];
const SEV_META = {
  CRITICAL: { tone: 'critical', icon: AlertOctagon },
  HIGH:     { tone: 'high', icon: AlertTriangle },
  WARNING:  { tone: 'warning', icon: AlertTriangle },
  MEDIUM:   { tone: 'warning', icon: AlertTriangle },
  LOW:      { tone: 'low', icon: Info },
  INFO:     { tone: 'low', icon: Info },
};
const sevMeta = (s) => SEV_META[normSev(s)] || { tone: 'low', icon: Info };

// ─── Time helpers ─────────────────────────────────────────────────────────────

const fullTime = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
  } catch { return iso; }
};

// ─── Metadata rendering ───────────────────────────────────────────────────────

const META_LABELS = {
  plate_number:        'Plate Number',
  speed:               'Speed (km/h)',
  from:                'From Camera',
  to:                  'To Camera',
  dwell_time_seconds:  'Dwell Time',
};

const metaValue = (v) => (typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(2) : String(v));

const MetadataRows = ({ meta }) => {
  if (!meta || typeof meta !== 'object' || Object.keys(meta).length === 0) {
    return <p className="muted">No additional metadata.</p>;
  }
  return (
    <dl className="kv">
      {Object.entries(meta).map(([k, v]) => (
        <React.Fragment key={k}>
          <dt>{META_LABELS[k] || k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</dt>
          <dd className="mono">{metaValue(v)}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
};

// ─── Badges ───────────────────────────────────────────────────────────────────

const SevBadge = ({ severity }) => {
  const { tone, icon: Icon } = sevMeta(severity);
  return (
    <span className={`al-sev al-sev--${tone}`} aria-label={`Severity: ${severity}`}>
      <Icon size={12} aria-hidden="true" />
      {(severity || '—').toUpperCase()}
    </span>
  );
};

const StatusBadge = ({ alert }) => {
  if (alert?.resolved_at) return <Badge tone="success"><CheckCircle2 size={12} aria-hidden="true" />Resolved</Badge>;
  if (alert?.acknowledged_at) return <Badge tone="accent"><Eye size={12} aria-hidden="true" />Acknowledged</Badge>;
  return <Badge tone="danger" dot live>Open</Badge>;
};

// ─── Details Drawer ───────────────────────────────────────────────────────────

const DetailsDrawer = ({ alertId, listAlert, onClose, onResolved }) => {
  const [detail, setDetail]       = useState(listAlert);
  // The drawer is keyed by alertId, so each alert gets fresh state and the
  // fetch below starts in the loading state without a synchronous reset.
  const [fetching, setFetching]   = useState(Boolean(alertId));
  const [notFound, setNotFound]   = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolveMsg, setResolveMsg] = useState(null);
  const [user, setUser] = useState(null);
  const [history, setHistory] = useState(null);
  const closeRef = useRef(null);

  // Focus close button on open
  useEffect(() => { closeRef.current?.focus(); }, []);

  // Escape key closes drawer
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Fetch fresh detail after opening
  useEffect(() => {
    if (!alertId) return;
    Promise.all([getAlert(alertId), request('/api/v1/auth/me')])
      .then(([d, account]) => { setDetail(d); setUser(account); })
      .catch(err => { if (err?.status === 404) setNotFound(true); })
      .finally(() => setFetching(false));
  }, [alertId]);

  const handleResolve = async () => {
    setResolving(true);
    setResolveMsg(null);
    try {
      const res = await resolveAlert(alertId);
      if (res.status === 'already_resolved') {
        setResolveMsg({ type: 'info', text: 'This alert was already resolved.' });
      }
      setDetail(res.alert);
      onResolved(res.alert);
    } catch {
      setResolveMsg({ type: 'danger', text: 'Failed to resolve alert. Please try again.' });
    } finally {
      setResolving(false);
    }
  };

  const a = detail;
  const canReview = ['admin', 'operator'].includes(user?.role);
  const handleAcknowledge = async () => {
    setResolving(true); setResolveMsg(null);
    try {
      const response = await request(`/api/v1/alerts/${encodeURIComponent(alertId)}/acknowledge`, { method:'PATCH' });
      setDetail(response.alert); onResolved(response.alert);
    } catch { setResolveMsg({type:'danger', text:'Unable to acknowledge this alert.'}); }
    finally { setResolving(false); }
  };
  const loadHistory = async () => {
    try { setHistory(await request(`/api/v1/alerts/${encodeURIComponent(alertId)}/history`)); }
    catch { setResolveMsg({type:'danger', text:'Unable to load alert history.'}); }
  };
  const plate = a?.metadata_json?.plate;
  const tone = sevMeta(a?.severity).tone;

  return (
    <>
      <div className="overlay" onClick={onClose} aria-hidden="true" />

      <aside className={`drawer al-drawer al-drawer--${tone}`} role="dialog" aria-modal="true" aria-label="Alert details">
        <div className="drawer__header">
          <div className="al-drawer__title">
            <SevBadge severity={a?.severity} />
            <h2>{a ? humanType(a.type) : 'Alert details'}</h2>
          </div>
          <button ref={closeRef} className="btn btn--ghost btn--icon" onClick={onClose} aria-label="Close details">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer__body">
          {fetching && (
            <div className="al-drawer__fetching" role="status">
              <Loader2 size={14} className="al-spin" aria-hidden="true" /> Refreshing alert…
            </div>
          )}

          {notFound && !fetching && (
            <EmptyState icon={ShieldAlert} title="Alert unavailable">This alert is no longer available.</EmptyState>
          )}

          {!notFound && a && (
            <>
              {resolveMsg && <Notice tone={resolveMsg.type}>{resolveMsg.text}</Notice>}

              <div className="al-drawer__hero">
                <p className="al-drawer__message">{a.message || '—'}</p>
                <div className="row">
                  <StatusBadge alert={a} />
                  {a.source === 'demo' && <Badge tone="info"><Database size={12} aria-hidden="true" />DEMO</Badge>}
                  <span className="muted al-drawer__ago"><Clock size={12} aria-hidden="true" />{fmtAgo(a.created_at)}</span>
                </div>
              </div>

              {canReview && !a.resolved_at && (
                <div className="al-drawer__actions">
                  {!a.acknowledged_at && (
                    <button className="btn" onClick={handleAcknowledge} disabled={resolving}>
                      <Eye size={16} aria-hidden="true" />Acknowledge alert
                    </button>
                  )}
                  <button className="btn btn--primary" onClick={handleResolve} disabled={resolving} aria-busy={resolving}>
                    {resolving
                      ? <><Loader2 size={16} className="al-spin" aria-hidden="true" /> Resolving…</>
                      : <><CheckCircle2 size={16} aria-hidden="true" /> Resolve</>}
                  </button>
                </div>
              )}

              {a.acknowledged_at && (
                <Notice tone="info">Acknowledged by <strong>{a.acknowledged_by}</strong> · {fullTime(a.acknowledged_at)}</Notice>
              )}

              {plate && (
                <Link className="btn btn--ghost al-drawer__link" to={`/evidence?plate=${encodeURIComponent(plate)}&camera=${encodeURIComponent(a.camera_id || '')}`}>
                  <FileSearch size={16} aria-hidden="true" />View matching plate evidence
                </Link>
              )}

              <section className="al-drawer__section">
                <h3>Alert information</h3>
                <dl className="kv">
                  <dt>Alert ID</dt><dd className="mono">{a.id}</dd>
                  <dt>Severity</dt><dd><SevBadge severity={a.severity} /></dd>
                  <dt>Type</dt><dd>{humanType(a.type)}</dd>
                  <dt>Source</dt><dd>{a.source || '—'}</dd>
                  <dt>Vehicle ID</dt><dd className="mono">{a.vehicle_id || <span className="muted">Unlinked vehicle</span>}</dd>
                  <dt>Camera ID</dt><dd className="mono">{a.camera_id || '—'}</dd>
                  <dt>Created</dt><dd>{fullTime(a.created_at)}</dd>
                  <dt>Resolved</dt><dd>{a.resolved_at ? fullTime(a.resolved_at) : <span className="muted">Not resolved</span>}</dd>
                </dl>
              </section>

              <section className="al-drawer__section">
                <h3>Metadata</h3>
                <MetadataRows meta={a.metadata_json} />
              </section>

              <section className="al-drawer__section">
                <div className="al-drawer__section-head">
                  <h3>History</h3>
                  <button className="btn btn--ghost btn--sm" onClick={loadHistory}><History size={14} aria-hidden="true" />View alert history</button>
                </div>
                {history && (history.length === 0
                  ? <p className="muted">No recorded actions yet.</p>
                  : <ol className="al-history">{history.map(row => (
                    <li key={row.id}>
                      <span className="al-history__dot" aria-hidden="true" />
                      <div><strong>{row.action}</strong> · {row.reviewer}<div className="muted">{fullTime(row.created_at)}</div></div>
                    </li>
                  ))}</ol>)}
              </section>
            </>
          )}
        </div>
      </aside>
    </>
  );
};

// ─── Summary tiles ────────────────────────────────────────────────────────────

const SummaryTiles = ({ alerts, loading }) => {
  const open     = alerts.filter(a => !a.resolved_at).length;
  const acked    = alerts.filter(a => !a.resolved_at && a.acknowledged_at).length;
  const resolved = alerts.filter(a =>  a.resolved_at).length;
  const critical = alerts.filter(a => normSev(a.severity) === 'CRITICAL' && !a.resolved_at).length;
  return (
    <div className="grid grid-4" role="status" aria-live="polite">
      <StatTile index={0} loading={loading} icon={Bell} label="Alerts loaded" value={alerts.length} meta="Newest first" />
      <StatTile index={1} loading={loading} icon={BellRing} tone="warning" label="Open" value={open} meta={`${acked} acknowledged, awaiting resolution`} />
      <StatTile index={2} loading={loading} icon={AlertOctagon} tone="danger" label="Open critical" value={critical} meta="Needs immediate attention" />
      <StatTile index={3} loading={loading} icon={CheckCircle2} tone="success" label="Resolved" value={resolved}
        meta={alerts.length ? `${Math.round((resolved / alerts.length) * 100)}% of loaded alerts` : '—'} />
    </div>
  );
};

// ─── Alert row ────────────────────────────────────────────────────────────────

const AlertRow = ({ alert, isSelected, onView, index }) => {
  const tone = sevMeta(alert.severity).tone;
  return (
    <div
      className={`al-row al-row--${tone} anim-in ${alert.resolved_at ? 'is-resolved' : ''} ${isSelected ? 'is-selected' : ''}`}
      style={{ '--i': Math.min(index, 12) }}
      onClick={onView}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onView(); } }}
      aria-label={`View alert ${alert.id}`}
    >
      <div className="al-row__sev"><SevBadge severity={alert.severity} /></div>
      <div className="al-row__main">
        <div className="al-row__type">{humanType(alert.type)}</div>
        <p className="al-row__msg">{alert.message || '—'}</p>
      </div>
      <div className="al-row__refs">
        <span><Camera size={13} aria-hidden="true" /><span className="mono">{alert.camera_id || '—'}</span></span>
        <span><Car size={13} aria-hidden="true" />{alert.vehicle_id ? <span className="mono">{alert.vehicle_id}</span> : <span className="muted">Unlinked</span>}</span>
      </div>
      <div className="al-row__status"><StatusBadge alert={alert} /></div>
      <div className="al-row__time" title={fullTime(alert.created_at)}>
        <Clock size={12} aria-hidden="true" />{fmtAgo(alert.created_at)}
      </div>
      <ChevronRight size={16} className="al-row__chev" aria-hidden="true" />
    </div>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────

const Alerts = () => {
  const [alerts, setAlerts]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [apiError, setApiError]       = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore]         = useState(true);
  const skipRef = useRef(0);

  // Filters
  const [search, setSearch]         = useState('');
  const [sevFilter, setSevFilter]   = useState('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [camFilter, setCamFilter]   = useState('ALL');

  // Drawer
  const [drawerAlertId, setDrawerAlertId]     = useState(null);
  const [drawerListAlert, setDrawerListAlert] = useState(null);

  // Fetch only: state updates happen in promise callbacks, so the mount effect
  // can call it directly (loading already starts as true).
  const fetchInitial = useCallback(() => {
    skipRef.current = 0;
    return getAlerts({ skip: 0, limit: PAGE_LIMIT })
      .then(data => {
        const arr  = Array.isArray(data) ? data : [];
        arr.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setAlerts(arr);
        setHasMore(arr.length === PAGE_LIMIT);
        setApiError(null);
        skipRef.current = arr.length;
      })
      .catch(() => setApiError('Failed to load alerts. Check backend connectivity.'))
      .finally(() => setLoading(false));
  }, []);

  const loadInitial = useCallback(() => {
    setLoading(true);
    setApiError(null);
    return fetchInitial();
  }, [fetchInitial]);

  useEffect(() => { fetchInitial(); }, [fetchInitial]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const data = await getAlerts({ skip: skipRef.current, limit: PAGE_LIMIT });
      const arr  = Array.isArray(data) ? data : [];
      arr.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setAlerts(prev => {
        const existingIds = new Set(prev.map(a => a.id));
        const newOnes = arr.filter(a => !existingIds.has(a.id));
        return [...prev, ...newOnes].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      });
      setHasMore(arr.length === PAGE_LIMIT);
      skipRef.current += arr.length;
    } catch {
      // silent — already have data
    } finally {
      setLoadingMore(false);
    }
  };

  const handleResolved = useCallback((updatedAlert) => {
    setAlerts(prev => prev.map(a => a.id === updatedAlert.id ? updatedAlert : a));
    setDrawerListAlert(updatedAlert);
  }, []);

  const closeDrawer = useCallback(() => { setDrawerAlertId(null); setDrawerListAlert(null); }, []);

  // ── Derived filter values ────────────────────────────────────────────────

  const cameras = ['ALL', ...Array.from(new Set(alerts.map(a => a.camera_id).filter(Boolean))).sort()];
  const present = new Set(alerts.map(a => normSev(a.severity)).filter(Boolean));
  const severities = [...SEVERITY_ORDER.filter(s => present.has(s) || ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(s)),
    ...[...present].filter(s => !SEVERITY_ORDER.includes(s))];

  const filtered = alerts.filter(a => {
    const term = search.toLowerCase();
    if (term && !(
      a.id.toLowerCase().includes(term) ||
      (a.vehicle_id || '').toLowerCase().includes(term) ||
      (a.camera_id  || '').toLowerCase().includes(term) ||
      (a.type       || '').toLowerCase().includes(term) ||
      (a.message    || '').toLowerCase().includes(term)
    )) return false;

    if (sevFilter   !== 'ALL' && normSev(a.severity) !== sevFilter)    return false;
    if (camFilter   !== 'ALL' && a.camera_id !== camFilter)             return false;
    if (stateFilter === 'OPEN'     && a.resolved_at)                    return false;
    if (stateFilter === 'RESOLVED' && !a.resolved_at)                   return false;
    return true;
  });

  const hasActiveFilters = search || sevFilter !== 'ALL' || stateFilter !== 'ALL' || camFilter !== 'ALL';

  const resetFilters = () => {
    setSearch(''); setSevFilter('ALL'); setStateFilter('ALL'); setCamFilter('ALL');
  };

  return (
    <div className="page al-page">
      <PageHeader eyebrow="Incident response" title="System alerts"
        description="Triage rule-based traffic alerts: impossible transitions, watchlist matches and low-confidence reads. Acknowledge to claim, resolve when handled."
        actions={
          <button className="btn" onClick={loadInitial} disabled={loading} aria-label="Refresh alerts">
            <RefreshCw size={16} className={loading ? 'al-spin' : ''} aria-hidden="true" />Refresh
          </button>
        } />

      {!apiError && <SummaryTiles alerts={alerts} loading={loading} />}

      {!loading && !apiError && (
        <div className="toolbar al-toolbar anim-fade" role="search">
          <div className="field al-toolbar__search">
            <label htmlFor="al-search">Search</label>
            <div className="al-search">
              <Search size={15} className="al-search__icon" aria-hidden="true" />
              <input id="al-search" className="input" type="search" placeholder="ID, vehicle, camera, type, message…"
                value={search} onChange={e => setSearch(e.target.value)} aria-label="Search alerts" />
              {search && (
                <button className="al-search__clear" onClick={() => setSearch('')} aria-label="Clear search"><X size={14} aria-hidden="true" /></button>
              )}
            </div>
          </div>
          <div className="field">
            <label htmlFor="al-sev">Severity</label>
            <select id="al-sev" className="select" value={sevFilter} onChange={e => setSevFilter(e.target.value)} aria-label="Filter by severity">
              <option value="ALL">All severities</option>
              {severities.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="al-state">State</label>
            <select id="al-state" className="select" value={stateFilter} onChange={e => setStateFilter(e.target.value)} aria-label="Filter by state">
              <option value="ALL">All states</option>
              <option value="OPEN">Open</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="al-cam">Camera</label>
            <select id="al-cam" className="select" value={camFilter} onChange={e => setCamFilter(e.target.value)} aria-label="Filter by camera">
              {cameras.map(c => <option key={c} value={c}>{c === 'ALL' ? 'All cameras' : c}</option>)}
            </select>
          </div>
          {hasActiveFilters && (
            <button className="btn btn--ghost" onClick={resetFilters} aria-label="Reset all filters"><X size={14} aria-hidden="true" />Reset</button>
          )}
          <span className="al-count mono" aria-live="polite">{filtered.length} / {alerts.length}</span>
        </div>
      )}

      {loading && (
        <div className="card card--flush al-list" aria-busy="true" aria-label="Loading alerts">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="al-row al-row--skeleton" aria-hidden="true">
              <Skeleton height={22} width={90} /><div><Skeleton height={14} width="40%" /><Skeleton height={12} width="75%" style={{ marginTop: 6 }} /></div>
              <Skeleton height={14} width="70%" /><Skeleton height={22} width={80} /><Skeleton height={12} width={50} />
            </div>
          ))}
        </div>
      )}

      {!loading && apiError && (
        <div className="card">
          <EmptyState icon={ShieldAlert} title="Unable to load alerts"
            action={<button className="btn btn--primary" onClick={loadInitial}><RefreshCw size={16} aria-hidden="true" />Retry</button>}>
            {apiError}
          </EmptyState>
        </div>
      )}

      {!loading && !apiError && alerts.length === 0 && (
        <div className="card"><EmptyState icon={CheckCircle2} title="No alerts">The city network is clear.</EmptyState></div>
      )}

      {!loading && !apiError && alerts.length > 0 && filtered.length === 0 && (
        <div className="card">
          <EmptyState icon={Search} title="No matching alerts"
            action={<button className="btn" onClick={resetFilters}><X size={16} aria-hidden="true" />Clear filters</button>}>
            Try adjusting your filters.
          </EmptyState>
        </div>
      )}

      {!loading && !apiError && filtered.length > 0 && (
        <div className="card card--flush al-list">
          <div className="al-list__head" aria-hidden="true">
            <span>Severity</span><span>Alert</span><span>Camera / vehicle</span><span>Status</span><span>Raised</span><span />
          </div>
          <div>
            {filtered.map((alert, i) => (
              <AlertRow key={alert.id} alert={alert} index={i} isSelected={drawerAlertId === alert.id}
                onView={() => { setDrawerAlertId(alert.id); setDrawerListAlert(alert); }} />
            ))}
          </div>
          {hasMore && (
            <div className="al-list__more">
              <button className="btn" onClick={loadMore} disabled={loadingMore} aria-busy={loadingMore}>
                {loadingMore ? <><Loader2 size={16} className="al-spin" aria-hidden="true" /> Loading…</> : 'Load more'}
              </button>
            </div>
          )}
        </div>
      )}

      {drawerAlertId && (
        <DetailsDrawer key={drawerAlertId} alertId={drawerAlertId} listAlert={drawerListAlert}
          onClose={closeDrawer} onResolved={handleResolved} />
      )}
    </div>
  );
};

export default Alerts;
