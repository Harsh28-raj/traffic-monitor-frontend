import { useEffect, useState } from 'react';
import {
  ShieldAlert, Plus, History, Pencil, Trash2, X, Clock, Infinity as InfinityIcon, AlertTriangle, ChevronLeft, ChevronRight, ListChecks,
} from 'lucide-react';
import { request } from '../../api/client';
import { PageHeader, Card, Badge, Plate, EmptyState, Notice, StatTile } from '../../components/ui';
import './Watchlist.css';

const localDateTime = value => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,23);
};

const msUntil = value => new Date(value).getTime() - Date.now();

function ExpiryBadge({ value }) {
  if (!value) return <Badge><InfinityIcon size={12} aria-hidden="true" />No expiry</Badge>;
  const ms = msUntil(value);
  if (ms <= 0) return <Badge tone="danger"><AlertTriangle size={12} aria-hidden="true" />Expired</Badge>;
  const hours = ms / 3600000;
  const label = hours < 1 ? `${Math.max(1, Math.round(ms / 60000))}m left` : hours < 48 ? `${Math.round(hours)}h left` : `${Math.round(hours / 24)}d left`;
  return <Badge tone={hours < 72 ? 'warning' : 'success'}><Clock size={12} aria-hidden="true" />{label}</Badge>;
}

const ACTION_TONE = { add: 'success', create: 'success', update: 'accent', remove: 'danger' };

export default function Watchlist() {
  const [data, setData] = useState({ items: [], total: 0 });
  const [user, setUser] = useState(null);
  const [plate, setPlate] = useState('');
  const [reason, setReason] = useState('');
  const [expiry, setExpiry] = useState('');
  const [removalReason, setRemovalReason] = useState('');
  const [skip, setSkip] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([request(`/api/v1/watchlist?skip=${skip}&limit=30`), request('/api/v1/auth/me')])
      .then(([result, account]) => { if (active) { setData(result); setUser(account); } })
      .catch(() => { if (active) setError('Unable to load watchlist.'); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [skip, refresh]);
  useEffect(() => {
    if (!history) return undefined;
    const onKey = e => { if (e.key === 'Escape') setHistory(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [history]);
  async function save(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      await request('/api/v1/watchlist', { method:'POST', body: {
        plate_number: plate, reason, expires_at: expiry ? new Date(expiry).toISOString() : null,
      }});
      setPlate(''); setReason(''); setExpiry(''); setRefresh(value => value + 1);
    } catch (err) { setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Check the plate, reason and future expiry.'); }
    finally { setBusy(false); }
  }
  async function remove(entry) {
    setBusy(true); setError('');
    try {
      await request(`/api/v1/watchlist/${encodeURIComponent(entry.plate_number)}/remove`, {
        method:'POST', body:{reason:removalReason},
      }); setRefresh(value => value + 1);
    } catch (err) { setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Removal failed.'); }
    finally { setBusy(false); }
  }
  async function showHistory(entry) {
    try { setHistory({ plate:entry.plate_number, rows: await request(`/api/v1/watchlist/${encodeURIComponent(entry.plate_number)}/history`) }); }
    catch { setError('Unable to load audit history.'); }
  }
  const isAdmin = user?.role === 'admin';
  const expired = data.items.filter(e => e.expires_at && msUntil(e.expires_at) <= 0).length;
  const permanent = data.items.filter(e => !e.expires_at).length;
  const editing = data.items.some(e => e.plate_number === plate);

  return (
    <div className="page watchlist-page">
      <PageHeader eyebrow="Plate intelligence" title="Plate watchlist"
        description="Plates that need attention when seen by any camera. A match is a review prompt, not proof of identity or wrongdoing." />

      <Notice tone="info">Automatic consensus and human-reviewed matches are labelled separately in alert evidence. Expired entries do not generate new matches.</Notice>

      <div className="grid grid-3">
        <StatTile index={0} loading={!loaded} icon={ListChecks} label="Watched plates" value={data.total} meta="Across all pages" />
        <StatTile index={1} loading={!loaded} icon={InfinityIcon} tone="info" label="Without expiry" value={permanent} meta="On this page" />
        <StatTile index={2} loading={!loaded} icon={Clock} tone={expired ? 'danger' : 'success'} label="Expired" value={expired} meta="No longer matching" />
      </div>

      {error && <Notice tone="danger">{error}</Notice>}

      <div className={`wl-layout ${isAdmin ? '' : 'wl-layout--single'}`}>
        {isAdmin && (
          <div className="wl-side">
            <Card index={3} title={editing ? 'Update entry' : 'Add plate'} icon={editing ? Pencil : Plus}
              subtitle={editing ? `Editing ${plate}` : 'Adding an existing plate updates it.'}>
              <form onSubmit={save} className="wl-form">
                <div className="field">
                  <label htmlFor="wl-plate">Plate</label>
                  <input id="wl-plate" className="input wl-plate-input" aria-label="Watchlist plate" value={plate} maxLength={20} placeholder="e.g. HR26MN4421"
                    onChange={e => setPlate(e.target.value.toUpperCase())} required autoComplete="off" spellCheck={false} />
                </div>
                <div className="field">
                  <label htmlFor="wl-reason">Reason</label>
                  <input id="wl-reason" className="input" aria-label="Watchlist reason" value={reason} maxLength={500} minLength={3} placeholder="Why this plate is watched"
                    onChange={e => setReason(e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="wl-expiry">Expires at (optional)</label>
                  <input id="wl-expiry" className="input" aria-label="Watchlist expiry" type="datetime-local" step="0.001" value={expiry} onChange={e => setExpiry(e.target.value)} />
                  <span className="field__hint">Leave empty to keep watching until removed.</span>
                </div>
                <div className="row">
                  <button className="btn btn--primary" disabled={busy}><Plus size={16} aria-hidden="true" />Add or update entry</button>
                  {(plate || reason || expiry) && (
                    <button type="button" className="btn btn--ghost" onClick={() => { setPlate(''); setReason(''); setExpiry(''); }}>Clear</button>
                  )}
                </div>
              </form>
            </Card>
            <Card index={4} title="Remove entries" icon={Trash2} className="wl-danger">
              <div className="field">
                <label htmlFor="wl-removal">Removal reason</label>
                <input id="wl-removal" className="input" aria-label="Removal reason" value={removalReason} maxLength={500} placeholder="Required before removing"
                  onChange={e => setRemovalReason(e.target.value)} />
                <span className="field__hint">{removalReason.trim().length < 3 ? 'Enter at least 3 characters to enable the remove buttons.' : 'Remove buttons are enabled. Each removal is recorded in history.'}</span>
              </div>
            </Card>
          </div>
        )}

        <Card index={5} flush title="Watched plates" icon={ShieldAlert}
          actions={<Badge tone="accent">{data.total} entries</Badge>} className="wl-table-card">
          {!loaded ? (
            <div className="wl-loading"><span className="spinner" aria-hidden="true" />Loading watchlist…</div>
          ) : data.items.length === 0 ? (
            <EmptyState icon={ShieldAlert} title="No watchlist entries">No watchlist entries on this page.</EmptyState>
          ) : (
            <div className="table-wrap">
              <table className="table wl-table">
                <thead><tr><th>Plate</th><th>Reason</th><th>Expiry</th><th className="wl-actions-col">Actions</th></tr></thead>
                <tbody>{data.items.map((entry, i) => {
                  const isExpired = entry.expires_at && new Date(entry.expires_at) < new Date();
                  return (
                    <tr key={entry.plate_number} className={`anim-in ${isExpired ? 'is-expired' : ''}`} style={{ '--i': i }}>
                      <td><Plate value={entry.plate_number} muted={Boolean(isExpired)} /></td>
                      <td className="wl-reason">{entry.reason}</td>
                      <td>
                        <div className="wl-expiry">
                          <ExpiryBadge value={entry.expires_at} />
                          {entry.expires_at && <span className="muted mono">{new Date(entry.expires_at).toLocaleString()}</span>}
                        </div>
                      </td>
                      <td>
                        <div className="wl-actions">
                          <button type="button" className="btn btn--ghost btn--icon btn--sm" aria-label={`History ${entry.plate_number}`} title="History" onClick={() => showHistory(entry)}>
                            <History size={16} aria-hidden="true" />
                          </button>
                          {isAdmin && <>
                            <button type="button" className="btn btn--ghost btn--icon btn--sm" aria-label={`Edit ${entry.plate_number}`} title="Edit"
                              onClick={() => { setPlate(entry.plate_number); setReason(entry.reason); setExpiry(localDateTime(entry.expires_at)); }}>
                              <Pencil size={16} aria-hidden="true" />
                            </button>
                            <button type="button" className="btn btn--danger btn--icon btn--sm" aria-label={`Remove ${entry.plate_number}`}
                              title={removalReason.trim().length < 3 ? 'Enter a removal reason first' : 'Remove'}
                              disabled={busy || removalReason.trim().length < 3} onClick={() => remove(entry)}>
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </>}
                        </div>
                      </td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          )}
          {data.total > 30 && (
            <div className="wl-pager">
              <button type="button" className="btn btn--sm" disabled={!skip} onClick={() => setSkip(Math.max(0,skip-30))}><ChevronLeft size={14} aria-hidden="true" />Previous</button>
              <span className="muted mono">{data.total} entries</span>
              <button type="button" className="btn btn--sm" disabled={skip+30 >= data.total} onClick={() => setSkip(skip+30)}>Next<ChevronRight size={14} aria-hidden="true" /></button>
            </div>
          )}
        </Card>
      </div>

      {history && <>
        <div className="overlay" onClick={() => setHistory(null)} aria-hidden="true" />
        <aside className="drawer" role="dialog" aria-modal="true" aria-label={`Watchlist history: ${history.plate}`}>
          <div className="drawer__header">
            <div className="row"><History size={18} aria-hidden="true" className="wl-accent" /><h2 className="wl-drawer-title">Watchlist history</h2><Plate value={history.plate} /></div>
            <button type="button" className="btn btn--ghost btn--icon" aria-label="Close history" onClick={() => setHistory(null)} autoFocus><X size={18} aria-hidden="true" /></button>
          </div>
          <div className="drawer__body">
            {!history.rows.length ? <EmptyState icon={History} title="No recorded changes" /> : (
              <ol className="wl-timeline">{history.rows.map((row, i) => (
                <li key={row.id} className="anim-in" style={{ '--i': i }}>
                  <span className={`wl-timeline__dot wl-timeline__dot--${ACTION_TONE[row.action] || 'accent'}`} aria-hidden="true" />
                  <div>
                    <div className="row"><Badge tone={ACTION_TONE[row.action] || 'accent'}>{row.action}</Badge><strong>{row.reviewer}</strong></div>
                    <div className="muted wl-timeline__time">{new Date(row.created_at).toLocaleString()}</div>
                    {row.reason && <p className="wl-timeline__reason">{row.reason}</p>}
                  </div>
                </li>
              ))}</ol>
            )}
          </div>
        </aside>
      </>}
    </div>
  );
}
