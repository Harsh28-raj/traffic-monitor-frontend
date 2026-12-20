import {useState} from 'react';
import {request} from '../../api/client';
import '../Watchlist/Watchlist.css';

export default function Retention(){
  const[policy,setPolicy]=useState({older_than_days:'',source:'demo',camera:'',include_verified:false});
  const[preview,setPreview]=useState(null);const[confirmed,setConfirmed]=useState(false);
  const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[result,setResult]=useState(null);
  function change(key,value){setPolicy({...policy,[key]:value});setPreview(null);setConfirmed(false);setResult(null);}
  async function inspect(event){
    event.preventDefault();setBusy(true);setError('');setResult(null);setConfirmed(false);setPreview(null);
    try{setPreview(await request('/api/v1/retention/preview',{method:'POST',body:policy}));}
    catch(err){setError(typeof err.data?.detail==='string'?err.data.detail:'Unable to preview cleanup. Administrator permission is required.');}
    finally{setBusy(false);}
  }
  async function apply(){
    setBusy(true);setError('');
    try{setResult(await request('/api/v1/retention/apply',{method:'POST',body:{token:preview.token}}));setPreview(null);setConfirmed(false);}
    catch(err){setError(typeof err.data?.detail==='string'?err.data.detail:'Cleanup failed. Generate a new preview.');setPreview(null);setConfirmed(false);}
    finally{setBusy(false);}
  }
  return <section className="watchlist-page"><h1>Evidence retention</h1>
    <p>Preview and explicitly remove old database detection evidence. No automatic database deletion is enabled.</p>
    <p>Verified records are excluded by default. This tool also removes linked review entries and embeddings. Job history, vehicle identities, alerts and trajectories have separate retention requirements.</p>
    <form onSubmit={inspect} className="watchlist-form">
      <label>Older than days<input aria-label="Retention days" type="number" min="1" max="3650" required value={policy.older_than_days} onChange={e=>change('older_than_days',e.target.value === '' ? '' : Number(e.target.value))}/></label>
      <label>Source<select aria-label="Retention source" value={policy.source} onChange={e=>change('source',e.target.value)}><option value="demo">demo</option><option value="real">real</option></select></label>
      <label>Camera (optional)<input aria-label="Retention camera" value={policy.camera} maxLength={100} onChange={e=>change('camera',e.target.value)}/></label>
      <label><input type="checkbox" checked={policy.include_verified} onChange={e=>change('include_verified',e.target.checked)}/> Include verified detections and their review history</label>
      <button disabled={busy}>Preview cleanup</button>
    </form>
    {error&&<p role="alert">{error}</p>}
    {preview&&<section><h2>Cleanup preview</h2><p>{preview.scope}</p>
      <p>Before {new Date(preview.cutoff).toLocaleString()} Â· {preview.counts.detections} detections Â· {preview.counts.review_entries} review entries Â· {preview.counts.embeddings} embeddings</p>
      {preview.limited&&<p>Limited to the oldest 500 matching detections. Additional records require another preview.</p>}
      {preview.token&&<><label><input aria-label="Confirm evidence deletion" type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I have reviewed this scope and want to permanently delete this evidence.</label>
        <button disabled={!confirmed||busy} onClick={apply}>Permanently delete previewed evidence</button><p>The preview expires after 10 minutes. Changed reviews require a fresh preview.</p></>}
    </section>}
    {result&&<p role="status">Cleanup completed: {result.counts.detections} detections, {result.counts.review_entries} reviews and {result.counts.embeddings} embeddings removed.</p>}
  </section>;
}
