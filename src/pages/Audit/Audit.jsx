import { useEffect, useState } from 'react';
import { RefreshCw, ScrollText, ChevronLeft, ChevronRight, ShieldCheck, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { request } from '../../api/client';
import { PageHeader, Card, Badge, EmptyState, Notice, SkeletonRows } from '../../components/ui';
import './Audit.css';

function StatusCode({ status, completed }) {
  if (!completed) return <Badge tone="warning"><AlertTriangle size={12} aria-hidden="true" />{status} (incomplete)</Badge>;
  if (status >= 500) return <Badge tone="danger"><XCircle size={12} aria-hidden="true" />{status}</Badge>;
  if (status >= 400) return <Badge tone="warning"><AlertTriangle size={12} aria-hidden="true" />{status}</Badge>;
  return <Badge tone="success"><CheckCircle2 size={12} aria-hidden="true" />{status}</Badge>;
}

export default function Audit() {
  const [data, setData] = useState({ items: [], more: false });
  const [skip, setSkip] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let active = true;
    request(`/api/v1/audit?skip=${skip}&limit=50`).then(result => { if (active) { setData(result); setError(''); } })
      .catch(err => { if (active) setError(err.status === 403 ? 'Administrator permission required.' : 'Unable to load access audit.'); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [skip, refresh]);
  const page = Math.floor(skip / 50) + 1;
  return (
    <div className="page audit-page">
      <PageHeader eyebrow="Administration" title="Access audit"
        description="Recent authenticated API requests. Route patterns are recorded without request bodies, search queries, tokens or raw record IDs."
        actions={<button className="btn" onClick={() => { setSkip(0); setRefresh(value => value + 1); }}><RefreshCw size={16} aria-hidden="true" />Refresh audit</button>} />
      <Notice tone="info">Logs rotate by size. This local audit is not tamper-proof and is separate from review and watchlist change history.</Notice>
      {error && <Notice tone="danger">{error}</Notice>}
      <Card flush index={0} title="Request log" icon={ScrollText} subtitle={`Page ${page} · 50 requests per page`}
        actions={<Badge tone="accent" dot live>Recording</Badge>}>
        {!loaded ? <div style={{ padding: 20 }}><SkeletonRows rows={10} /></div> : data.items.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="No requests recorded">Audit entries appear as soon as users call the API.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table au-table">
              <thead><tr><th>Time</th><th>User</th><th>Role</th><th>Method</th><th>Route</th><th>Status</th><th className="num">Duration</th></tr></thead>
              <tbody>{data.items.map((row, index) => (
                <tr key={index}>
                  <td className="mono">{new Date(row.timestamp).toLocaleString()}</td>
                  <td><span className="au-user"><span className="au-avatar" aria-hidden="true">{(row.username || '?').slice(0, 1)}</span>{row.username}</span></td>
                  <td><Badge tone={row.role === 'admin' ? 'info' : undefined}>{row.role}</Badge></td>
                  <td><span className={`au-method au-method--${(row.method || '').toLowerCase()}`}>{row.method}</span></td>
                  <td><div className="au-route" title={row.route}>{row.route}</div></td>
                  <td><StatusCode status={row.status} completed={row.completed} /></td>
                  <td className={`num au-ms ${row.elapsed_ms > 1000 ? 'au-ms--slow' : ''}`}>{row.elapsed_ms} ms</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <div className="au-pager">
          <button className="btn btn--sm" disabled={!skip} onClick={() => setSkip(Math.max(0, skip - 50))}><ChevronLeft size={14} aria-hidden="true" />Previous</button>
          <span className="mono muted">Page {page}</span>
          <button className="btn btn--sm" disabled={!data.more || skip >= 10000} onClick={() => setSkip(skip + 50)}>Next<ChevronRight size={14} aria-hidden="true" /></button>
        </div>
      </Card>
    </div>
  );
}
