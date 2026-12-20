import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { request } from '../../api/client';
import './Processing.css';

export default function Processing() {
  const [data, setData] = useState({ items: [], counts: {}, total: 0 });
  const [error, setError] = useState('');
  const [skip, setSkip] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState('');
  const [updated, setUpdated] = useState(null);
  const [metrics,setMetrics]=useState(null);
  useEffect(() => {
    let active = true, inFlight = false;
    async function load() {
      if (inFlight) return;
      inFlight = true;
      try {
        const [jobs, account, resources] = await Promise.all([request(`/api/v1/ml/jobs?skip=${skip}&limit=20`), request('/api/v1/auth/me'),request('/api/v1/system/metrics')]);
        if (active) { setData(jobs); setUser(account); setMetrics(resources); setError(''); setUpdated(new Date()); }
      } catch { if (active) setError('Unable to update jobs. Displayed information may be stale.'); }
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
    } catch (err) { setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Cancellation failed. Refresh to check the job.'); }
    finally { setBusy(''); }
  }
  async function retry(job) {
    setBusy(job.job_id);
    try {
      await request(`/api/v1/ml/jobs/${encodeURIComponent(job.job_id)}/retry`, { method: 'POST' });
      setRefresh(value => value + 1);
    } catch (err) { setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Retry failed.'); }
    finally { setBusy(''); }
  }
  async function discardInput(job) {
    setBusy(job.job_id);
    try {
      await request(`/api/v1/ml/jobs/${encodeURIComponent(job.job_id)}/discard-input`, { method: 'POST' });
      setRefresh(value => value + 1);
    } catch (err) { setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Input removal failed.'); }
    finally { setBusy(''); }
  }
  return <section className="processing-page">
    <h1>Processing dashboard</h1>
    <p>Background analysis queue, processing stages and recent outcomes.</p>
    <p>Cancellation takes effect after an in-flight operation returns. Earlier finalized detections may remain stored.</p>
    <p>Failed inputs can be retried for up to 24 hours after upload. Completed and cancelled inputs are removed.</p>
    <div className="processing-summary">{Object.entries(data.counts).map(([state, count]) => <div key={state}>
      <strong>{count}</strong><span>{state}</span>
    </div>)}</div>
    {metrics&&<div className="processing-summary" aria-label="Resource measurements">
      <div><strong>{(metrics.process_rss_bytes/1024**2).toFixed(0)} MB</strong><span>API process memory</span></div>
      <div><strong>{metrics.process_cpu_percent==null?'Sampling':`${metrics.process_cpu_percent.toFixed(1)}%`}</strong><span>API CPU across {metrics.logical_cpus} logical CPUs</span></div>
      <div><strong>{(metrics.host_available_memory_bytes/1024**3).toFixed(1)} GB</strong><span>Host memory available</span></div>
      <div><strong>{(metrics.disk_free_bytes/1024**3).toFixed(1)} GB</strong><span>Workspace disk free</span></div>
    </div>}
    <div className="processing-actions"><button onClick={() => setRefresh(v => v + 1)}>Refresh jobs</button>
      <Link to="/video">Upload a video</Link><span>{data.workers ?? '?'} workers · queue capacity {data.queue_capacity ?? '?'}</span>
      {updated && <span>Updated {updated.toLocaleTimeString()}</span>}
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="processing-table-wrap"><table><thead><tr>
      <th>Job / camera</th><th>Status / stage</th><th>Progress</th><th>Timing</th><th>Outcome / action</th>
    </tr></thead><tbody>{data.items.map(job => <tr key={job.job_id}>
      <td><code>{job.job_id}</code><p>{job.camera_id || 'Unknown camera'} · {job.source || 'unknown'} · attempt {job.attempt || 1}</p></td>
      <td>{job.status}<p>{job.cancel_requested ? 'Cancellation requested' : job.phase}</p></td>
      <td><progress value={job.progress || 0} max="1" aria-label={`Progress ${job.job_id}`} /> {Math.round((job.progress || 0) * 100)}%</td>
      <td>{job.created_at ? new Date(job.created_at).toLocaleString() : 'Historical timing unavailable'}
        {job.total_processing_ms != null && <p>{(job.total_processing_ms / 1000).toFixed(1)} seconds · {job.frames_processed} frames</p>}</td>
      <td>{job.error && <p className="processing-error">{job.error}</p>}
        {['admin', 'operator'].includes(user?.role) && ['queued', 'processing'].includes(job.status) &&
          <button disabled={busy === job.job_id || job.cancel_requested} onClick={() => cancel(job)}>Cancel job</button>}
        {job.status === 'completed' && <Link to={`/video?job=${encodeURIComponent(job.job_id)}`}>View result</Link>}
        {['admin', 'operator'].includes(user?.role) && job.retry_available &&
          <button disabled={busy === job.job_id} onClick={() => retry(job)}>Retry job</button>}
        {['admin', 'operator'].includes(user?.role) && job.can_discard_input &&
          <button disabled={busy === job.job_id} onClick={() => discardInput(job)}>Delete retained input</button>}
        {['failed', 'cancelled'].includes(job.status) && <Link to="/video">Upload again</Link>}
      </td>
    </tr>)}</tbody></table></div>
    {!data.items.length && <p>No jobs on this page.</p>}
    <div className="processing-actions"><button disabled={skip === 0} onClick={() => setSkip(Math.max(0, skip - 20))}>Previous</button>
      <span>{data.total} jobs · page {Math.floor(skip / 20) + 1}</span>
      <button disabled={skip + 20 >= data.total} onClick={() => setSkip(skip + 20)}>Next</button>
    </div>
  </section>;
}
