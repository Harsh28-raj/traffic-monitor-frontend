import { useState } from 'react';
import { Archive, Eye, Trash2, ShieldAlert, CheckCircle2, Timer } from 'lucide-react';
import { request } from '../../api/client';
import { PageHeader, Card, Notice, Field } from '../../components/ui';
import { fmtNumber } from '../../components/ui/format';
import './Retention.css';

export default function Retention() {
  const [policy, setPolicy] = useState({ older_than_days: '', source: 'demo', camera: '', include_verified: false });
  const [preview, setPreview] = useState(null); const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [result, setResult] = useState(null);
  function change(key, value) { setPolicy({ ...policy, [key]: value }); setPreview(null); setConfirmed(false); setResult(null); }
  async function inspect(event) {
    event.preventDefault(); setBusy(true); setError(''); setResult(null); setConfirmed(false); setPreview(null);
    try { setPreview(await request('/api/v1/retention/preview', { method: 'POST', body: policy })); }
    catch (err) { setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Unable to preview cleanup. Administrator permission is required.'); }
    finally { setBusy(false); }
  }
  async function apply() {
    setBusy(true); setError('');
    try { setResult(await request('/api/v1/retention/apply', { method: 'POST', body: { token: preview.token } })); setPreview(null); setConfirmed(false); }
    catch (err) { setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Cleanup failed. Generate a new preview.'); setPreview(null); setConfirmed(false); }
    finally { setBusy(false); }
  }
  const step = result ? 4 : preview ? (confirmed ? 3 : 2) : 1;
  const steps = [['Define scope', 'Age, source and optional camera.'], ['Preview', 'Count exactly what would be removed.'], ['Confirm', 'Tick the confirmation after reviewing the scope.'], ['Delete', 'Permanently remove the previewed evidence.']];

  return (
    <div className="page retention-page">
      <PageHeader eyebrow="Administration" title="Evidence retention"
        description="Preview and explicitly remove old database detection evidence. No automatic database deletion is enabled." />
      <Notice tone="warning">Verified records are excluded by default. This tool also removes linked review entries and embeddings. Job history, vehicle identities, alerts and trajectories have separate retention requirements.</Notice>

      <div className="rt-layout">
        <div className="rt-stack">
          <Card index={0} title="Cleanup scope" icon={Archive} subtitle="Nothing is deleted at this step.">
            <form onSubmit={inspect} className="rt-form">
              <Field label="Older than days" htmlFor="rt-days" hint="Detections recorded before this many days ago.">
                <input id="rt-days" className="input" aria-label="Retention days" type="number" min="1" max="3650" required placeholder="e.g. 90"
                  value={policy.older_than_days} onChange={e => change('older_than_days', e.target.value === '' ? '' : Number(e.target.value))} />
              </Field>
              <Field label="Source" htmlFor="rt-source">
                <select id="rt-source" className="select" aria-label="Retention source" value={policy.source} onChange={e => change('source', e.target.value)}>
                  <option value="demo">demo</option><option value="real">real</option>
                </select>
              </Field>
              <Field label="Camera (optional)" htmlFor="rt-camera">
                <input id="rt-camera" className="input" aria-label="Retention camera" value={policy.camera} maxLength={100} placeholder="All cameras" onChange={e => change('camera', e.target.value)} />
              </Field>
              <label className={`rt-check ${policy.include_verified ? 'rt-check--danger' : ''}`}>
                <input type="checkbox" checked={policy.include_verified} onChange={e => change('include_verified', e.target.checked)} />
                <span>Include verified detections and their review history</span>
              </label>
              <button className="btn btn--primary" disabled={busy}><Eye size={16} aria-hidden="true" />Preview cleanup</button>
            </form>
          </Card>
          <Card index={1} title="How cleanup works" icon={Timer}>
            <ol className="rt-steps">
              {steps.map(([title, text], i) => (
                <li key={title} className={i + 1 < step ? 'is-done' : i + 1 === step ? 'is-current' : ''}>
                  <span className="rt-steps__n" aria-hidden="true">{i + 1 < step ? <CheckCircle2 size={14} /> : i + 1}</span>
                  <div><strong>{title}</strong>{text}</div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="rt-stack">
          {error && <Notice tone="danger">{error}</Notice>}
          {result && (
            <Notice tone="success" role="status">
              Cleanup completed: {result.counts.detections} detections, {result.counts.review_entries} reviews and {result.counts.embeddings} embeddings removed.
            </Notice>
          )}
          {preview ? (
            <section className="card rt-danger anim-in" aria-label="Cleanup preview">
              <div className="card-header">
                <div>
                  <h2 className="card-title"><ShieldAlert size={18} aria-hidden="true" />Cleanup preview</h2>
                  <div className="card-subtitle">{preview.scope}</div>
                </div>
              </div>
              <p className="text-2">Records before <strong className="mono">{new Date(preview.cutoff).toLocaleString()}</strong></p>
              <div className="rt-counts">
                <div className="rt-count"><div className="rt-count__value">{fmtNumber(preview.counts.detections)}</div><div className="rt-count__label">Detections</div></div>
                <div className="rt-count"><div className="rt-count__value">{fmtNumber(preview.counts.review_entries)}</div><div className="rt-count__label">Review entries</div></div>
                <div className="rt-count"><div className="rt-count__value">{fmtNumber(preview.counts.embeddings)}</div><div className="rt-count__label">Embeddings</div></div>
              </div>
              {preview.limited && <Notice tone="warning">Limited to the oldest 500 matching detections. Additional records require another preview.</Notice>}
              {preview.token ? (
                <div className="rt-stack" style={{ marginTop: 16 }}>
                  <label className="rt-check rt-check--danger">
                    <input aria-label="Confirm evidence deletion" type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
                    <span>I have reviewed this scope and want to permanently delete this evidence.</span>
                  </label>
                  <button className="btn btn--danger" disabled={!confirmed || busy} onClick={apply}>
                    <Trash2 size={16} aria-hidden="true" />Permanently delete previewed evidence
                  </button>
                  <p className="muted" style={{ fontSize: 13 }}>The preview expires after 10 minutes. Changed reviews require a fresh preview.</p>
                </div>
              ) : <Notice tone="success">Nothing matches this scope — there is nothing to delete.</Notice>}
            </section>
          ) : !result && (
            <Card index={2}>
              <div className="empty-state">
                <Eye size={40} aria-hidden="true" />
                <strong>Preview before anything is removed</strong>
                <div>Set a scope and select <em>Preview cleanup</em>. You will see exact counts and must confirm before any deletion.</div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
