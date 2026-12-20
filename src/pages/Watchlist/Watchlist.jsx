import { useEffect, useState } from 'react';
import { request } from '../../api/client';
import './Watchlist.css';

const localDateTime = value => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,23);
};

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
  useEffect(() => {
    let active = true;
    Promise.all([request(`/api/v1/watchlist?skip=${skip}&limit=30`), request('/api/v1/auth/me')])
      .then(([result, account]) => { if (active) { setData(result); setUser(account); } })
      .catch(() => { if (active) setError('Unable to load watchlist.'); });
    return () => { active = false; };
  }, [skip, refresh]);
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
  return <section className="watchlist-page">
    <h1>Plate watchlist</h1><p>Manage plates requiring attention. A match is a review prompt, not proof of identity or wrongdoing.</p>
    <p>Automatic consensus and human-reviewed matches are labeled separately in alert evidence. Expired entries do not generate new matches.</p>
    {error && <p role="alert">{error}</p>}
    {user?.role === 'admin' && <>
      <form onSubmit={save} className="watchlist-form">
        <label>Plate<input aria-label="Watchlist plate" value={plate} maxLength={20} onChange={e => setPlate(e.target.value.toUpperCase())} required /></label>
        <label>Reason<input aria-label="Watchlist reason" value={reason} maxLength={500} minLength={3} onChange={e => setReason(e.target.value)} required /></label>
        <label>Expires at (optional)<input aria-label="Watchlist expiry" type="datetime-local" step="0.001" value={expiry} onChange={e => setExpiry(e.target.value)} /></label>
        <button disabled={busy}>Add or update entry</button>
      </form>
      <label>Removal reason<input aria-label="Removal reason" value={removalReason} maxLength={500} onChange={e => setRemovalReason(e.target.value)} /></label>
    </>}
    <div className="watchlist-table"><table><thead><tr><th>Plate</th><th>Reason</th><th>Expiry</th><th>Actions</th></tr></thead>
      <tbody>{data.items.map(entry => <tr key={entry.plate_number}>
        <td><strong>{entry.plate_number}</strong></td><td>{entry.reason}</td>
        <td>{entry.expires_at ? `${new Date(entry.expires_at).toLocaleString()}${new Date(entry.expires_at) < new Date() ? ' (expired)' : ''}` : 'No expiry'}</td>
        <td><button onClick={() => showHistory(entry)}>History {entry.plate_number}</button>
          {user?.role === 'admin' && <>
            <button onClick={() => { setPlate(entry.plate_number); setReason(entry.reason); setExpiry(localDateTime(entry.expires_at)); }}>Edit {entry.plate_number}</button>
            <button disabled={busy || removalReason.trim().length < 3} onClick={() => remove(entry)}>Remove {entry.plate_number}</button>
          </>}
        </td></tr>)}</tbody></table></div>
    {!data.items.length && <p>No watchlist entries on this page.</p>}
    <div className="watchlist-actions"><button disabled={!skip} onClick={() => setSkip(Math.max(0,skip-30))}>Previous</button>
      <span>{data.total} entries</span><button disabled={skip+30 >= data.total} onClick={() => setSkip(skip+30)}>Next</button></div>
    {history && <section><h2>Watchlist history: {history.plate}</h2><ol>{history.rows.map(row => <li key={row.id}>
      {row.action} · {row.reviewer} · {new Date(row.created_at).toLocaleString()}<p>{row.reason}</p>
    </li>)}</ol>{!history.rows.length && <p>No recorded changes.</p>}</section>}
  </section>;
}
