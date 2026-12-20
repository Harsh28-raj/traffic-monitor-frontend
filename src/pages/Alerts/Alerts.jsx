import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ShieldAlert, Search, Filter, X,
  ChevronDown, RefreshCw, CheckCircle2, Clock,
  ChevronRight, Loader2,
} from 'lucide-react';
import { getAlerts, getAlert, resolveAlert } from '../../api/alerts';
import { request } from '../../api/client';
import { Link } from 'react-router-dom';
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

const humanType = (t) => TYPE_LABELS[t] || t?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || '—';

const normSev = (raw = '') => raw.toUpperCase();

// ─── Time helpers ─────────────────────────────────────────────────────────────

const relativeTime = (iso) => {
  if (!iso) return '—';
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const s = Math.floor(diff / 1000);
    if (s < 60)   return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60)   return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24)   return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  } catch { return '—'; }
};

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

const MetadataRows = ({ meta }) => {
  if (!meta || typeof meta !== 'object' || Object.keys(meta).length === 0) {
    return <p className="al-meta-empty">No additional metadata.</p>;
  }
  return (
    <dl className="al-meta-grid">
      {Object.entries(meta).map(([k, v]) => (
        <React.Fragment key={k}>
          <dt>{META_LABELS[k] || k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</dt>
          <dd>{String(v)}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
};

// ─── Severity badge ───────────────────────────────────────────────────────────

const SevBadge = ({ severity }) => (
  <span
    className={`al-sev-badge al-sev-${(severity || 'low').toLowerCase()}`}
    aria-label={`Severity: ${severity}`}
  >
    {(severity || '—').toUpperCase()}
  </span>
);

// ─── Status badge ─────────────────────────────────────────────────────────────

const StatusBadge = ({ resolvedAt }) =>
  resolvedAt
    ? <span className="al-status-badge al-status-resolved">Resolved</span>
    : <span className="al-status-badge al-status-open">Open</span>;

// ─── Skeleton row ─────────────────────────────────────────────────────────────

const SkeletonRow = () => (
  <div className="al-skeleton-row" aria-hidden="true">
    <div className="al-sk al-sk-badge" />
    <div className="al-sk al-sk-text" />
    <div className="al-sk al-sk-short" />
    <div className="al-sk al-sk-short" />
    <div className="al-sk al-sk-tiny" />
  </div>
);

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
      setResolveMsg({ type: 'error', text: 'Failed to resolve alert. Please try again.' });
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
    } catch { setResolveMsg({type:'error', text:'Unable to acknowledge this alert.'}); }
    finally { setResolving(false); }
  };
  const loadHistory = async () => {
    try { setHistory(await request(`/api/v1/alerts/${encodeURIComponent(alertId)}/history`)); }
    catch { setResolveMsg({type:'error', text:'Unable to load alert history.'}); }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="al-drawer-backdrop" onClick={onClose} aria-hidden="true" />

      <aside className="al-drawer" role="complementary" aria-label="Alert details">
        {/* Header */}
        <div className="al-drawer-header">
          <div className="al-drawer-title">
            <SevBadge severity={a?.severity} />
            <h2>Alert Details</h2>
          </div>
          <button
            ref={closeRef}
            className="al-drawer-close"
            onClick={onClose}
            aria-label="Close details"
          >
            <X size={18} />
          </button>
        </div>

        {/* Fetching overlay */}
        {fetching && (
          <div className="al-drawer-fetching">
            <Loader2 size={20} className="al-spin" />
            <span>Refreshing alert…</span>
          </div>
        )}

        {/* 404 */}
        {notFound && !fetching && (
          <div className="al-drawer-404">
            <ShieldAlert size={40} />
            <p>This alert is no longer available.</p>
          </div>
        )}

        {/* Content */}
        {!notFound && a && (
          <div className="al-drawer-body">

            {/* Resolve message */}
            {resolveMsg && (
              <div className={`al-resolve-msg al-resolve-msg--${resolveMsg.type}`}>
                {resolveMsg.text}
              </div>
            )}

            {/* Status + action */}
            <div className="al-drawer-status-row">
              <StatusBadge resolvedAt={a.resolved_at} />
              {canReview && !a.resolved_at && !a.acknowledged_at && <button onClick={handleAcknowledge} disabled={resolving}>Acknowledge alert</button>}
              {canReview && !a.resolved_at && (
                <button
                  className="al-resolve-btn"
                  onClick={handleResolve}
                  disabled={resolving}
                  aria-busy={resolving}
                >
                  {resolving
                    ? <><Loader2 size={14} className="al-spin" /> Resolving…</>
                    : <><CheckCircle2 size={14} /> Resolve</>}
                </button>
              )}
            </div>
            {a.acknowledged_at && <p>Acknowledged by {a.acknowledged_by} · {fullTime(a.acknowledged_at)}</p>}
            <button onClick={loadHistory}>View alert history</button>
            {history && <ol>{history.map(row => <li key={row.id}>{row.action} · {row.reviewer} · {fullTime(row.created_at)}</li>)}</ol>}
            {a.metadata_json?.plate && <p><Link to={`/evidence?plate=${encodeURIComponent(a.metadata_json.plate)}&camera=${encodeURIComponent(a.camera_id || '')}`}>View matching plate evidence</Link></p>}

            {/* Core fields */}
            <section className="al-drawer-section">
              <h3>Alert Information</h3>
              <dl className="al-detail-grid">
                <dt>Alert ID</dt>
                <dd className="al-mono">{a.id}</dd>

                <dt>Severity</dt>
                <dd><SevBadge severity={a.severity} /></dd>

                <dt>Type</dt>
                <dd>{humanType(a.type)}</dd>

                <dt>Source</dt>
                <dd>{a.source || '—'}</dd>

                <dt>Vehicle ID</dt>
                <dd>{a.vehicle_id || <span className="al-muted">Unlinked vehicle</span>}</dd>

                <dt>Camera ID</dt>
                <dd>{a.camera_id || '—'}</dd>

                <dt>Created</dt>
                <dd title={fullTime(a.created_at)}>{fullTime(a.created_at)}</dd>

                <dt>Resolved</dt>
                <dd>
                  {a.resolved_at
                    ? fullTime(a.resolved_at)
                    : <span className="al-muted">Not resolved</span>}
                </dd>
              </dl>
            </section>

            {/* Message */}
            <section className="al-drawer-section">
              <h3>Message</h3>
              <p className="al-drawer-message">{a.message || '—'}</p>
            </section>

            {/* Metadata */}
            <section className="al-drawer-section">
              <h3>Metadata</h3>
              <MetadataRows meta={a.metadata_json} />
            </section>

          </div>
        )}
      </aside>
    </>
  );
};

// ─── Summary strip ────────────────────────────────────────────────────────────

const SummaryStrip = ({ alerts }) => {
  const total    = alerts.length;
  const open     = alerts.filter(a => !a.resolved_at).length;
  const resolved = alerts.filter(a =>  a.resolved_at).length;
  const critical = alerts.filter(a => normSev(a.severity) === 'CRITICAL').length;
  const high     = alerts.filter(a => normSev(a.severity) === 'HIGH').length;

  return (
    <div className="al-summary" role="status" aria-live="polite">
      <div className="al-summary-item">
        <span className="al-sum-num">{total}</span>
        <span className="al-sum-lbl">Total Loaded</span>
      </div>
      <div className="al-summary-divider" />
      <div className="al-summary-item">
        <span className="al-sum-num al-sum-open">{open}</span>
        <span className="al-sum-lbl">Open</span>
      </div>
      <div className="al-summary-item">
        <span className="al-sum-num al-sum-resolved">{resolved}</span>
        <span className="al-sum-lbl">Resolved</span>
      </div>
      <div className="al-summary-divider" />
      <div className="al-summary-item">
        <span className="al-sum-num al-sum-critical">{critical}</span>
        <span className="al-sum-lbl">Critical</span>
      </div>
      <div className="al-summary-item">
        <span className="al-sum-num al-sum-high">{high}</span>
        <span className="al-sum-lbl">High</span>
      </div>
    </div>
  );
};

// ─── Alert row ────────────────────────────────────────────────────────────────

const AlertRow = ({ alert, isSelected, onView }) => {
  const isResolved = !!alert.resolved_at;
  const sev = (alert.severity || 'low').toLowerCase();

  return (
    <div
      className={`al-row al-row--${sev} ${isResolved ? 'al-row--resolved' : ''} ${isSelected ? 'al-row--selected' : ''}`}
      onClick={onView}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onView()}
      aria-label={`View alert ${alert.id}`}
    >
      {/* Severity stripe */}
      <div className="al-row-stripe" aria-hidden="true" />

      {/* Severity badge */}
      <div className="al-row-sev">
        <SevBadge severity={alert.severity} />
      </div>

      {/* Main content */}
      <div className="al-row-body">
        <div className="al-row-top">
          <span className="al-row-type">{humanType(alert.type)}</span>
          <span className="al-row-camera">{alert.camera_id || '—'}</span>
        </div>
        <p className="al-row-msg">{alert.message || '—'}</p>
        <div className="al-row-bottom">
          <span className="al-row-vehicle">
            {alert.vehicle_id || <span className="al-muted">Unlinked vehicle</span>}
          </span>
        </div>
      </div>

      {/* Right column */}
      <div className="al-row-right">
        <StatusBadge resolvedAt={alert.resolved_at} />
        <span
          className="al-row-time"
          title={fullTime(alert.created_at)}
          aria-label={`Created ${fullTime(alert.created_at)}`}
        >
          <Clock size={11} aria-hidden="true" />
          {relativeTime(alert.created_at)}
        </span>
        <button
          className="al-row-view"
          onClick={(e) => { e.stopPropagation(); onView(); }}
          aria-label="View alert details"
        >
          <ChevronRight size={16} />
        </button>
      </div>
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

  // ── Load first page ──────────────────────────────────────────────────────

  // Fetch only: state updates happen in promise callbacks, so the mount effect
  // can call it directly (loading already starts as true).
  const fetchInitial = useCallback(() => {
    skipRef.current = 0;
    return getAlerts({ skip: 0, limit: PAGE_LIMIT })
      .then(data => {
        const arr  = Array.isArray(data) ? data : [];
        // Sort newest first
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

  // ── Load more ────────────────────────────────────────────────────────────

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

  // ── After resolve: replace in list ──────────────────────────────────────

  const handleResolved = useCallback((updatedAlert) => {
    setAlerts(prev => prev.map(a => a.id === updatedAlert.id ? updatedAlert : a));
    setDrawerListAlert(updatedAlert);
  }, []);

  // ── Derived filter values ────────────────────────────────────────────────

  const cameras = ['ALL', ...Array.from(new Set(alerts.map(a => a.camera_id).filter(Boolean))).sort()];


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

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="al-page">
      {/* Page header */}
      <div className="al-page-header">
        <div>
          <h1 className="al-page-title">System Alerts</h1>
          <p className="al-page-sub">Manage and resolve high-priority traffic incidents</p>
        </div>
        <button className="al-refresh-btn" onClick={loadInitial} disabled={loading} aria-label="Refresh alerts">
          <RefreshCw size={15} className={loading ? 'al-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Summary strip */}
      {!loading && !apiError && <SummaryStrip alerts={alerts} />}

      {/* Filter toolbar */}
      {!loading && !apiError && (
        <div className="al-toolbar" role="search">
          {/* Search */}
          <div className="al-search-wrap">
            <Search size={15} className="al-search-icon" aria-hidden="true" />
            <input
              className="al-search"
              type="search"
              placeholder="Search ID, vehicle, camera, type, message…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Search alerts"
            />
            {search && (
              <button className="al-search-clear" onClick={() => setSearch('')} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Severity */}
          <div className="al-select-wrap">
            <Filter size={13} aria-hidden="true" />
            <select
              className="al-select"
              value={sevFilter}
              onChange={e => setSevFilter(e.target.value)}
              aria-label="Filter by severity"
            >
              <option value="ALL">All Severities</option>
              {['CRITICAL','HIGH','MEDIUM','LOW'].map(s => (
                <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>
              ))}
            </select>
            <ChevronDown size={13} aria-hidden="true" />
          </div>

          {/* State */}
          <div className="al-select-wrap">
            <select
              className="al-select"
              value={stateFilter}
              onChange={e => setStateFilter(e.target.value)}
              aria-label="Filter by state"
            >
              <option value="ALL">All States</option>
              <option value="OPEN">Open</option>
              <option value="RESOLVED">Resolved</option>
            </select>
            <ChevronDown size={13} aria-hidden="true" />
          </div>

          {/* Camera */}
          <div className="al-select-wrap">
            <select
              className="al-select"
              value={camFilter}
              onChange={e => setCamFilter(e.target.value)}
              aria-label="Filter by camera"
            >
              {cameras.map(c => (
                <option key={c} value={c}>{c === 'ALL' ? 'All Cameras' : c}</option>
              ))}
            </select>
            <ChevronDown size={13} aria-hidden="true" />
          </div>

          {/* Reset */}
          {hasActiveFilters && (
            <button className="al-reset-btn" onClick={resetFilters} aria-label="Reset all filters">
              <X size={13} /> Reset
            </button>
          )}

          {/* Result count */}
          <span className="al-result-count" aria-live="polite">
            {filtered.length} / {alerts.length}
          </span>
        </div>
      )}

      {/* ── States ── */}

      {/* Loading skeleton */}
      {loading && (
        <div className="al-feed" aria-busy="true" aria-label="Loading alerts">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}
        </div>
      )}

      {/* API error */}
      {!loading && apiError && (
        <div className="al-error-state">
          <ShieldAlert size={48} aria-hidden="true" />
          <h3>Unable to Load Alerts</h3>
          <p>{apiError}</p>
          <button className="al-retry-btn" onClick={loadInitial}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      )}

      {/* Empty — no alerts at all */}
      {!loading && !apiError && alerts.length === 0 && (
        <div className="al-empty-state">
          <CheckCircle2 size={48} aria-hidden="true" />
          <h3>No Alerts</h3>
          <p>The city network is clear.</p>
        </div>
      )}

      {/* No filter matches */}
      {!loading && !apiError && alerts.length > 0 && filtered.length === 0 && (
        <div className="al-empty-state">
          <Search size={48} aria-hidden="true" />
          <h3>No Matching Alerts</h3>
          <p>Try adjusting your filters.</p>
          <button className="al-retry-btn" onClick={resetFilters}>
            <X size={15} /> Clear Filters
          </button>
        </div>
      )}

      {/* Alert feed */}
      {!loading && !apiError && filtered.length > 0 && (
        <>
          {/* Column headers */}
          <div className="al-feed-header" aria-hidden="true">
            <span className="al-fh-sev">SEV</span>
            <span className="al-fh-body">TYPE / MESSAGE / VEHICLE</span>
            <span className="al-fh-right">STATUS / TIME</span>
          </div>

          <div className="al-feed" role="list">
            {filtered.map(alert => (
              <AlertRow
                key={alert.id}
                alert={alert}
                isSelected={drawerAlertId === alert.id}
                onView={() => {
                  setDrawerAlertId(alert.id);
                  setDrawerListAlert(alert);
                }}
              />
            ))}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="al-load-more-wrap">
              <button
                className="al-load-more-btn"
                onClick={loadMore}
                disabled={loadingMore}
                aria-busy={loadingMore}
              >
                {loadingMore
                  ? <><Loader2 size={15} className="al-spin" /> Loading…</>
                  : 'Load More'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Details drawer */}
      {drawerAlertId && (
        <DetailsDrawer
          key={drawerAlertId}
          alertId={drawerAlertId}
          listAlert={drawerListAlert}
          onClose={() => { setDrawerAlertId(null); setDrawerListAlert(null); }}
          onResolved={handleResolved}
        />
      )}
    </div>
  );
};

export default Alerts;
