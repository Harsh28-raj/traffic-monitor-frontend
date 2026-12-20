import { useCallback, useEffect, useState } from 'react';
import { request } from '../../api/client';
import { useSearchParams } from 'react-router-dom';
import './OcrReview.css';

const PAGE_SIZE = 20;
const errorMessage = error => typeof error.data?.detail === 'string'
  ? error.data.detail : 'Unable to complete this action. Check your input and connection.';

function ReviewCard({ item, canReview, onSaved }) {
  const [plate, setPlate] = useState(item.verified_plate || '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState(null);
  const evidence = item.plate_evidence || {};

  async function save(action) {
    setBusy(true); setError('');
    try {
      await request(`/api/v1/reviews/${encodeURIComponent(item.id)}`, {
        method: 'POST', body: { action, plate: action === 'verify' ? plate : null,
          note, expected_version: item.review_version },
      });
      onSaved();
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  async function showHistory() {
    setError('');
    try { setHistory(await request(`/api/v1/reviews/${encodeURIComponent(item.id)}/history`)); }
    catch (err) { setError(errorMessage(err)); }
  }

  return <article className="ocr-review-card">
    <div className="ocr-review-evidence">
      <h2>{item.camera_id || 'Unknown camera'}</h2>
      <p>{item.timestamp ? new Date(item.timestamp).toLocaleString() : 'Time unavailable'} · {item.source}</p>
      {evidence.crop_image
        ? <img src={evidence.crop_image} alt={`Source plate for ${item.camera_id}`} />
        : <p className="ocr-review-muted">No source crop saved for this older detection.</p>}
      <dl>
        <dt>Original OCR</dt><dd>{item.plate_text || 'No accepted reading'}</dd>
        <dt>Candidate</dt><dd>{evidence.candidate_text || 'None'}</dd>
        <dt>Review</dt><dd>{item.review_status}</dd>
        <dt>Verified plate</dt><dd>{item.verified_plate || 'Not verified'}</dd>
      </dl>
      <details><summary>Frame readings ({evidence.observations?.length || 0})</summary>
        <ul>{(evidence.observations || []).map((obs, index) => <li key={index}>
          Frame {obs.frame_number ?? '?'}: {obs.ocr_text || 'Unreadable'}
          {obs.ocr_confidence != null && ` · score ${(obs.ocr_confidence * 100).toFixed(1)}%`}
        </li>)}</ul>
      </details>
    </div>
    <div className="ocr-review-form">
      {canReview && <>
        <label>Verified plate<input aria-label={`Verified plate ${item.id}`} value={plate}
          onChange={event => setPlate(event.target.value.toUpperCase())} maxLength={20}
          placeholder="Read from the source image" /></label>
        <label>Review reason<textarea aria-label={`Review reason ${item.id}`} value={note}
          onChange={event => setNote(event.target.value)} maxLength={500}
          placeholder="Describe the evidence, or why it cannot be read" /></label>
        <div className="ocr-review-actions">
          <button disabled={busy || note.trim().length < 3 || !plate.trim()} onClick={() => save('verify')}>Save verified plate</button>
          <button disabled={busy || note.trim().length < 3} onClick={() => save('unreadable')}>Mark unreadable</button>
          {item.review_status !== 'pending' && <button disabled={busy || note.trim().length < 3} onClick={() => save('reopen')}>Reopen</button>}
        </div>
      </>}
      <button onClick={showHistory}>View audit history</button>
      {history && <ol className="ocr-review-history">{history.length === 0
        ? <li>No reviews yet.</li>
        : history.map(entry => <li key={entry.id}>
          <strong>{entry.reviewer}</strong> · {entry.action} · {new Date(entry.created_at).toLocaleString()}
          <p>{entry.previous_plate || 'Unverified'} → {entry.corrected_plate || 'No verified plate'}</p>
          <p>{entry.note}</p>
        </li>)}</ol>}
      {error && <p role="alert">{error}</p>}
    </div>
  </article>;
}

export default function OcrReview() {
  const [searchParams, setSearchParams] = useSearchParams();
  const camera = searchParams.get('camera') || '';
  const [status, setStatus] = useState('pending');
  const [skip, setSkip] = useState(0);
  const [data, setData] = useState({ items: [], total: 0 });
  const [user, setUser] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const reload = useCallback(() => setRefresh(value => value + 1), []);
  // Loading/error are derived from which query last settled, so changing any
  // query input shows the loading state without a synchronous reset in the effect.
  const queryKey = JSON.stringify([status, skip, refresh, camera]);
  const [settled, setSettled] = useState({ key: null, error: '' });
  const loading = settled.key !== queryKey;
  const error = loading ? '' : settled.error;

  useEffect(() => {
    let active = true;
    const key = JSON.stringify([status, skip, refresh, camera]);
    Promise.all([request(`/api/v1/reviews?status=${status}&skip=${skip}&limit=${PAGE_SIZE}${camera ? `&camera=${encodeURIComponent(camera)}` : ''}`),
      request('/api/v1/auth/me')])
      .then(([result, account]) => {
        if (active) { setData(result); setUser(account); setSettled({ key, error: '' }); }
      })
      .catch(err => { if (active) setSettled({ key, error: errorMessage(err) }); });
    return () => { active = false; };
  }, [status, skip, refresh, camera]);

  return <section className="ocr-review-page">
    <h1>OCR review</h1>
    <p>Compare each reading with the source plate. Verify only what you can read clearly.</p>
    <p className="ocr-review-muted">Corrections retain the original OCR and audit history. They do not automatically merge vehicle identities.</p>
    <div className="ocr-review-toolbar">
      {camera && <span>Camera: {camera} <button onClick={() => { setSearchParams({}); setSkip(0); }}>Clear camera filter</button></span>}
      <label>Review status <select aria-label="Review status" value={status} onChange={event => { setStatus(event.target.value); setSkip(0); }}>
        {['pending', 'verified', 'unreadable', 'all'].map(value => <option key={value} value={value}>{value}</option>)}
      </select></label>
      <button onClick={reload} disabled={loading}>Refresh</button>
      <span>{data.total} detections</span>
    </div>
    {error && <p role="alert">{error}</p>}
    {loading ? <p role="status">Loading reviews…</p> : <>
      {data.items.length === 0 && <p>No detections in this review queue.</p>}
      {data.items.map(item => <ReviewCard key={`${item.id}:${item.review_version}`} item={item}
        canReview={['admin', 'operator'].includes(user?.role)} onSaved={reload} />)}
      <div className="ocr-review-actions">
        <button disabled={skip === 0} onClick={() => setSkip(Math.max(0, skip - PAGE_SIZE))}>Previous</button>
        <span>Page {Math.floor(skip / PAGE_SIZE) + 1}</span>
        <button disabled={skip + PAGE_SIZE >= data.total} onClick={() => setSkip(skip + PAGE_SIZE)}>Next</button>
      </div>
    </>}
  </section>;
}
