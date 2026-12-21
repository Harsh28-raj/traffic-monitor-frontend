import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  RefreshCw, Upload, Clock, Loader2, CheckCircle2, XCircle, Ban, Cpu, MemoryStick, HardDrive, Server,
  ListChecks, ChevronLeft, ChevronRight, RotateCcw, Trash2, Eye, Square, Workflow,
} from 'lucide-react';
import { describeApiError, request } from '../../api/client';
import { PageHeader, StatTile, Badge, Notice, EmptyState, SkeletonRows } from '../../components/ui';
import { fmtNumber } from '../../components/ui/format';
import MlUnavailableNotice from '../VideoAnalysis/MlUnavailableNotice';
import './Processing.css';

const STATE_META = {
  queued:     { label: 'Queued',     tone: 'info',    Icon: Clock },
  processing: { label: 'Processing', tone: 'accent',  Icon: Loader2 },
  completed:  { label: 'Completed',  tone: 'success', Icon: CheckCircle2 },
  failed:     { label: 'Failed',     tone: 'danger',  Icon: XCircle },
  cancelled:  { label: 'Cancelled',  tone: 'warning', Icon: Ban },
};
const STAT_TONES = { queued: 'info', processing: undefined, completed: 'success', failed: 'danger', cancelled: 'warning' };
const metaOf = (state) => STATE_META[state] || { label: state || 'unknown', tone: undefined, Icon: Clock };

function Meter({ icon: Icon, label, value, detail, ratio, index }) {
  const pct = ratio == null ? null : Math.max(0, Math.min(100, Math.round(ratio * 100)));
  const tone = pct == null ? '' : pct >= 90 ? 'proc-meter--danger' : pct >= 75 ? 'proc-meter--warning' : '';
  return (
    <div className={`proc-meter anim-in ${tone}`} style={{ '--i': index }}>
      <div className="proc-meter__head">
        <span className="proc-meter__icon" aria-hidden="true"><Icon size={16} /></span>
        <span className="proc-meter__label">{label}</span>
      </div>
      <div className="proc-meter__value mono">{value}</div>
      {pct != null && <div className="proc-meter__bar" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span style={{ width: `${pct}%` }} />
      </div>}
      <div className="proc-meter__detail">{detail}</div>
    </div>
  );
}

export default function Processing() {
  const [data, setData] = useState({ items: [], counts: {}, total: 0 });
  const [error, setError] = useState('');
  const [skip, setSkip] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState('');
  const [updated, setUpdated] = useState(null);
  const [metrics,setMetrics]=useState(null);
  const [mlDisabled, setMlDisabled] = useState(false);
  useEffect(() => {
    let active = true, inFlight = false;
    async function load() {
      if (inFlight) return;
      inFlight = true;
      try {
        const [jobs, account, resources] = await Promise.all([request(`/api/v1/ml/jobs?skip=${skip}&limit=20`), request('/api/v1/auth/me'),request('/api/v1/system/metrics')]);
        if (active) { setData(jobs); setUser(account); setMetrics(resources); setError(''); setMlDisabled(false); setUpdated(new Date()); }
      } catch (err) {
        if (!active) return;
        if (err?.kind === 'ml-disabled') { setMlDisabled(true); setError(''); }
        else setError('Unable to update jobs. Displayed information may be stale.');
      }
      finally { inFlight = false; }
    }
    load(); const timer = setInterval(load, 3000);
    return () => { active = false; clearInterval(timer); };
  }, [skip, refresh]);
  async function cancel(job) {
    setBusy(job.job_id);
    try {
      await request(`/api/v1/ml/jobs/${encodeURIComponent(job.job_id)}/cancel`, { method: 'POST' });
      setRefresh(value => value + 1);
    } catch (err) { setError(describeApiError(err, 'Cancellation failed. Refresh to check the job.')); }
    finally { setBusy(''); }
  }
  async function retry(job) {
    setBusy(job.job_id);
    try {
      await request(`/api/v1/ml/jobs/${encodeURIComponent(job.job_id)}/retry`, { method: 'POST' });
      setRefresh(value => value + 1);
    } catch (err) { setError(describeApiError(err, 'Retry failed.')); }
    finally { setBusy(''); }
  }
  async function discardInput(job) {
    setBusy(job.job_id);
    try {
      await request(`/api/v1/ml/jobs/${encodeURIComponent(job.job_id)}/discard-input`, { method: 'POST' });
      setRefresh(value => value + 1);
    } catch (err) { setError(describeApiError(err, 'Input removal failed.')); }
    finally { setBusy(''); }
  }
  const canOperate = ['admin', 'operator'].includes(user?.role);
  const loaded = updated !== null;
  const states = Object.keys(data.counts).length ? Object.entries(data.counts) : Object.keys(STATE_META).map(k => [k, null]);
  const gb = (b) => (b / 1024 ** 3).toFixed(1);

  return <div className="page processing-page">
    <PageHeader
      eyebrow="Analysis pipeline"
      title="Processing queue"
      description="Background analysis queue, processing stages and recent outcomes."
      actions={<>
        {updated && <span className="proc-live"><span className="dot dot--live" aria-hidden="true" /> Updated {updated.toLocaleTimeString()}</span>}
        <button type="button" className="btn" onClick={() => setRefresh(v => v + 1)}><RefreshCw size={16} aria-hidden="true" /> Refresh jobs</button>
        <Link to="/video" className="btn btn--primary"><Upload size={16} aria-hidden="true" /> Upload a video</Link>
      </>}
    />

    {mlDisabled && <MlUnavailableNotice />}
    {error && <Notice tone="danger">{error}</Notice>}

    <div className="proc-states">
      {states.map(([state, count], i) => {
        const m = metaOf(state);
        return <StatTile key={state} index={i} icon={m.Icon} tone={STAT_TONES[state]} label={m.label}
          value={count == null ? '—' : fmtNumber(count)} loading={!loaded && !mlDisabled} />;
      })}
    </div>

    <div className="proc-grid">
      <section className="card anim-in" style={{ '--i': 5 }} aria-label="Resource measurements">
        <div className="card-header">
          <div>
            <h2 className="card-title"><Server size={18} aria-hidden="true" /> API host resources</h2>
            <div className="card-subtitle">{metrics?.basis || 'Live snapshot of the API process and host.'}</div>
          </div>
        </div>
        {metrics ? <div className="proc-meters">
          <Meter index={0} icon={MemoryStick} label="API process memory" value={`${(metrics.process_rss_bytes/1024**2).toFixed(0)} MB`}
            ratio={metrics.host_total_memory_bytes ? metrics.process_rss_bytes / metrics.host_total_memory_bytes : null}
            detail={metrics.host_total_memory_bytes ? `Resident set · share of ${gb(metrics.host_total_memory_bytes)} GB host` : 'Resident set size'} />
          <Meter index={1} icon={Cpu} label="API CPU" value={metrics.process_cpu_percent==null?'Sampling':`${metrics.process_cpu_percent.toFixed(1)}%`}
            ratio={metrics.process_cpu_percent == null ? null : metrics.process_cpu_percent / 100}
            detail={`Across ${metrics.logical_cpus} logical CPUs`} />
          <Meter index={2} icon={MemoryStick} label="Host memory available" value={`${gb(metrics.host_available_memory_bytes)} GB`}
            ratio={metrics.host_total_memory_bytes ? 1 - metrics.host_available_memory_bytes / metrics.host_total_memory_bytes : null}
            detail={metrics.host_total_memory_bytes ? `of ${gb(metrics.host_total_memory_bytes)} GB · bar shows used` : 'Host memory'} />
          <Meter index={3} icon={HardDrive} label="Workspace disk free" value={`${gb(metrics.disk_free_bytes)} GB`}
            ratio={metrics.disk_total_bytes ? 1 - metrics.disk_free_bytes / metrics.disk_total_bytes : null}
            detail={metrics.disk_total_bytes ? `of ${gb(metrics.disk_total_bytes)} GB · bar shows used` : 'Workspace disk'} />
        </div> : <SkeletonRows rows={4} height={28} />}
      </section>

      <section className="card anim-in" style={{ '--i': 6 }}>
        <div className="card-header"><h2 className="card-title"><Workflow size={18} aria-hidden="true" /> Worker pool</h2></div>
        <dl className="kv proc-kv">
          <dt>Workers</dt><dd className="mono">{data.workers ?? '?'}</dd>
          <dt>Queue capacity</dt><dd className="mono">{data.queue_capacity ?? '?'}</dd>
          <dt>Jobs recorded</dt><dd className="mono">{fmtNumber(data.total)}</dd>
        </dl>
        <ul className="proc-rules">
          <li>Cancellation takes effect after an in-flight operation returns. Earlier finalized detections may remain stored.</li>
          <li>Failed inputs can be retried for up to 24 hours after upload. Completed and cancelled inputs are removed.</li>
        </ul>
      </section>
    </div>

    <section className="card card--flush anim-in" style={{ '--i': 7 }}>
      <div className="card-header">
        <div>
          <h2 className="card-title"><ListChecks size={18} aria-hidden="true" /> Jobs</h2>
          <div className="card-subtitle">Refreshes every 3 seconds</div>
        </div>
      </div>
      {!loaded && !mlDisabled && !error ? <div className="proc-pad"><SkeletonRows rows={5} /></div>
        : data.items.length ? <div className="table-wrap"><table className="table proc-table"><thead><tr>
        <th>Job / camera</th><th>Status / stage</th><th>Progress</th><th>Timing</th><th>Outcome / action</th>
      </tr></thead><tbody>{data.items.map(job => {
        const m = metaOf(job.status);
        const pct = Math.round((job.progress || 0) * 100);
        return <tr key={job.job_id}>
          <td><code className="mono proc-id">{job.job_id}</code><p className="proc-sub">{job.camera_id || 'Unknown camera'} · {job.source || 'unknown'} · attempt {job.attempt || 1}</p></td>
          <td><Badge tone={m.tone} dot live={job.status === 'processing'}>{m.label}</Badge><p className="proc-sub">{job.cancel_requested ? 'Cancellation requested' : job.phase}</p></td>
          <td>
            <div className="proc-progress">
              <div className={`proc-progress__track proc-progress__track--${m.tone || 'neutral'}`}>
                <progress value={job.progress || 0} max="1" aria-label={`Progress ${job.job_id}`} />
                <span style={{ width: `${pct}%` }} aria-hidden="true" />
              </div>
              <span className="mono proc-progress__pct">{pct}%</span>
            </div>
          </td>
          <td className="proc-time">{job.created_at ? new Date(job.created_at).toLocaleString() : 'Historical timing unavailable'}
            {job.total_processing_ms != null && <p className="proc-sub">{(job.total_processing_ms / 1000).toFixed(1)} seconds · {job.frames_processed} frames</p>}</td>
          <td>
            {job.error && <p className="processing-error">{job.error}</p>}
            <div className="proc-actions">
              {canOperate && ['queued', 'processing'].includes(job.status) &&
                <button type="button" className="btn btn--sm btn--danger" disabled={busy === job.job_id || job.cancel_requested} onClick={() => cancel(job)}><Square size={13} aria-hidden="true" /> Cancel job</button>}
              {job.status === 'completed' && <Link className="btn btn--sm" to={`/video?job=${encodeURIComponent(job.job_id)}`}><Eye size={13} aria-hidden="true" /> View result</Link>}
              {canOperate && job.retry_available &&
                <button type="button" className="btn btn--sm" disabled={busy === job.job_id} onClick={() => retry(job)}><RotateCcw size={13} aria-hidden="true" /> Retry job</button>}
              {canOperate && job.can_discard_input &&
                <button type="button" className="btn btn--sm btn--ghost" disabled={busy === job.job_id} onClick={() => discardInput(job)}><Trash2 size={13} aria-hidden="true" /> Delete retained input</button>}
              {['failed', 'cancelled'].includes(job.status) && <Link className="btn btn--sm btn--ghost" to="/video"><Upload size={13} aria-hidden="true" /> Upload again</Link>}
            </div>
          </td>
        </tr>;
      })}</tbody></table></div>
        : <EmptyState icon={ListChecks} title="No jobs on this page"
            action={<Link to="/video" className="btn btn--primary btn--sm"><Upload size={14} aria-hidden="true" /> Upload a video</Link>}>
            Uploaded videos appear here with their stage, progress and outcome.
          </EmptyState>}
      {data.total > 0 && <div className="proc-pager">
        <button type="button" className="btn btn--sm" disabled={skip === 0} onClick={() => setSkip(Math.max(0, skip - 20))}><ChevronLeft size={14} aria-hidden="true" /> Previous</button>
        <span className="muted">{data.total} jobs · page {Math.floor(skip / 20) + 1}</span>
        <button type="button" className="btn btn--sm" disabled={skip + 20 >= data.total} onClick={() => setSkip(skip + 20)}>Next <ChevronRight size={14} aria-hidden="true" /></button>
      </div>}
    </section>
  </div>;
}
