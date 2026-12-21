import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  RefreshCw, Camera, Clock, Car, CheckCircle2, EyeOff, RotateCcw, History, ChevronLeft, ChevronRight,
  ImageOff, Inbox, X, ShieldCheck, Keyboard, Database,
} from 'lucide-react';
import { request } from '../../api/client';
import { PageHeader, Badge, Plate, EmptyState, Notice, Skeleton } from '../../components/ui';
import { fmtNumber, fmtTime, fmtAgo } from '../../components/ui/format';
import { ConfidenceMeter, ReviewBadge } from '../Evidence/EvidenceParts';
import './OcrReview.css';

const PAGE_SIZE = 20;
const STATUSES = ['pending', 'verified', 'unreadable', 'all'];
const errorMessage = error => typeof error.data?.detail === 'string'
  ? error.data.detail : 'Unable to complete this action. Check your input and connection.';

const ACTION_TONE = { verify: 'success', unreadable: 'danger', reopen: 'warning' };

function ReviewCard({ item, canReview, onSaved }) {
  const [plate, setPlate] = useState(item.verified_plate || '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState(null);
  const evidence = item.plate_evidence || {};
  const confidence = item.plate_confidence ?? evidence.confidence;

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

  const noteOk = note.trim().length >= 3;
  return (
    <article className="ocr-detail card anim-fade" aria-label={`Review ${item.id}`}>
      <header className="ocr-detail__head">
        <div>
          <div className="ocr-detail__eyebrow mono">{item.id}</div>
          <h2 className="ocr-detail__title"><Camera size={18} aria-hidden="true" />{item.camera_id || 'Unknown camera'}</h2>
        </div>
        <div className="row">
          <ReviewBadge status={item.review_status} />
          {item.source === 'demo' && <Badge tone="info"><Database size={12} aria-hidden="true" />DEMO</Badge>}
          <Badge>v{item.review_version}</Badge>
        </div>
      </header>

      <div className="ocr-stage">
        {evidence.crop_image
          ? <img src={evidence.crop_image} alt={`Source plate for ${item.camera_id}`} />
          : <div className="ocr-stage__empty"><ImageOff size={28} aria-hidden="true" /><span>No source crop saved for this older detection.</span></div>}
        <span className="ocr-stage__corner ocr-stage__corner--tl" aria-hidden="true" />
        <span className="ocr-stage__corner ocr-stage__corner--br" aria-hidden="true" />
      </div>

      <div className="ocr-readings">
        <div className="ocr-reading">
          <span className="ocr-label">Original OCR</span>
          {item.plate_text ? <Plate value={item.plate_text} muted /> : <span className="ocr-none">No accepted reading</span>}
        </div>
        <div className="ocr-reading">
          <span className="ocr-label">Candidate</span>
          {evidence.candidate_text ? <Plate value={evidence.candidate_text} muted /> : <span className="ocr-none">None</span>}
        </div>
        <div className="ocr-reading">
          <span className="ocr-label">Verified plate</span>
          {item.verified_plate ? <Plate value={item.verified_plate} /> : <span className="ocr-none">Not verified</span>}
        </div>
        <div className="ocr-reading ocr-reading--meter"><ConfidenceMeter value={confidence} /></div>
      </div>

      <ul className="ocr-facts">
        <li><Clock size={14} aria-hidden="true" />{item.timestamp ? new Date(item.timestamp).toLocaleString() : 'Time unavailable'}</li>
        <li><Car size={14} aria-hidden="true" /><span className="ocr-cap">{item.vehicle_type || 'Vehicle'}</span></li>
        <li><Database size={14} aria-hidden="true" />{item.source}</li>
      </ul>

      <details className="ocr-frames">
        <summary>Frame readings ({evidence.observations?.length || 0})</summary>
        {evidence.observations?.length ? (
          <table className="table">
            <thead><tr><th>Frame</th><th>Reading</th><th className="num">Score</th></tr></thead>
            <tbody>{evidence.observations.map((obs, index) => <tr key={index}>
              <td className="mono">{obs.frame_number ?? '?'}</td>
              <td className="mono">{obs.ocr_text || 'Unreadable'}</td>
              <td className="num">{obs.ocr_confidence != null ? `${(obs.ocr_confidence * 100).toFixed(1)}%` : '—'}</td>
            </tr>)}</tbody>
          </table>
        ) : <p className="muted ocr-frames__empty">No per-frame readings were stored for this detection.</p>}
      </details>

      {canReview ? (
        <form className="ocr-form" onSubmit={event => { event.preventDefault(); if (!busy && noteOk && plate.trim()) save('verify'); }}>
          <div className="ocr-form__grid">
            <div className="field">
              <label htmlFor={`plate-${item.id}`}>Verified plate</label>
              <input id={`plate-${item.id}`} className="input ocr-plate-input" aria-label={`Verified plate ${item.id}`} value={plate}
                onChange={event => setPlate(event.target.value.toUpperCase())} maxLength={20} autoComplete="off" spellCheck={false}
                placeholder="Read from the source image" />
              <span className="field__hint">6–12 letters and digits exactly as printed.</span>
            </div>
            <div className="field">
              <label htmlFor={`note-${item.id}`}>Review reason</label>
              <textarea id={`note-${item.id}`} className="textarea" rows={3} aria-label={`Review reason ${item.id}`} value={note}
                onChange={event => setNote(event.target.value)} maxLength={500}
                placeholder="Describe the evidence, or why it cannot be read" />
              <span className="field__hint">{noteOk ? `${note.length}/500` : 'At least 3 characters — required for every decision.'}</span>
            </div>
          </div>
          <div className="ocr-actions">
            <button type="submit" className="btn btn--primary" disabled={busy || !noteOk || !plate.trim()}>
              <CheckCircle2 size={16} aria-hidden="true" />Save verified plate
            </button>
            <button type="button" className="btn btn--danger" disabled={busy || !noteOk} onClick={() => save('unreadable')}>
              <EyeOff size={16} aria-hidden="true" />Mark unreadable
            </button>
            {item.review_status !== 'pending' && (
              <button type="button" className="btn" disabled={busy || !noteOk} onClick={() => save('reopen')}>
                <RotateCcw size={16} aria-hidden="true" />Reopen
              </button>
            )}
            {busy && <span className="spinner" role="status" aria-label="Saving" />}
          </div>
        </form>
      ) : (
        <Notice tone="info">Only operators and administrators can record review decisions.</Notice>
      )}

      {error && <Notice tone="danger">{error}</Notice>}

      <section className="ocr-history">
        <div className="ocr-history__head">
          <h3><History size={16} aria-hidden="true" />Review history</h3>
          <button type="button" className="btn btn--ghost btn--sm" onClick={showHistory}>View audit history</button>
        </div>
        {history && (history.length === 0
          ? <p className="muted">No reviews yet.</p>
          : <ol className="ocr-timeline">{history.map((entry, i) => (
            <li key={entry.id} className="anim-in" style={{ '--i': i }}>
              <span className={`ocr-timeline__dot ocr-timeline__dot--${ACTION_TONE[entry.action] || 'accent'}`} aria-hidden="true" />
              <div>
                <div className="ocr-timeline__head">
                  <strong>{entry.reviewer}</strong>
                  <Badge tone={ACTION_TONE[entry.action]}>{entry.action}</Badge>
                  <span className="muted">{new Date(entry.created_at).toLocaleString()}</span>
                </div>
                <p className="ocr-timeline__change mono">{entry.previous_plate || 'Unverified'} → {entry.corrected_plate || 'No verified plate'}</p>
                {entry.note && <p className="ocr-timeline__note">{entry.note}</p>}
              </div>
            </li>
          ))}</ol>)}
      </section>
    </article>
  );
}

function QueueItem({ item, selected, onSelect, index }) {
  const evidence = item.plate_evidence || {};
  const reading = item.verified_plate || item.plate_text || evidence.candidate_text;
  return (
    <li>
      <button type="button" role="option" aria-selected={selected} data-id={item.id}
        className={`ocr-queue__item anim-in ${selected ? 'is-selected' : ''}`} style={{ '--i': Math.min(index, 10) }}
        onClick={() => onSelect(item.id)}>
        <span className="ocr-queue__thumb">
          {evidence.crop_image ? <img src={evidence.crop_image} alt="" loading="lazy" /> : <ImageOff size={16} aria-hidden="true" />}
        </span>
        <span className="ocr-queue__text">
          <span className="ocr-queue__plate mono">{reading || 'No reading'}</span>
          <span className="ocr-queue__meta"><span className="mono">{item.camera_id || '—'}</span> · {fmtAgo(item.timestamp)}</span>
        </span>
        <ReviewBadge status={item.review_status} />
      </button>
    </li>
  );
}

export default function OcrReview() {
  const [searchParams, setSearchParams] = useSearchParams();
  const camera = searchParams.get('camera') || '';
  const [status, setStatus] = useState('pending');
  const [skip, setSkip] = useState(0);
  const [data, setData] = useState({ items: [], total: 0 });
  const [user, setUser] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const listRef = useRef(null);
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

  const items = data.items;
  const selected = items.find(item => item.id === selectedId) || items[0] || null;
  const selectedIndex = selected ? items.indexOf(selected) : -1;

  useEffect(() => {
    const move = delta => {
      if (!items.length) return;
      const next = items[Math.max(0, Math.min(items.length - 1, selectedIndex + delta))];
      setSelectedId(next.id);
      listRef.current?.querySelector(`[data-id="${CSS.escape(next.id)}"]`)?.scrollIntoView({ block: 'nearest' });
    };
    const onKey = event => {
      const tag = event.target?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'j' || event.key === 'ArrowDown') { event.preventDefault(); move(1); }
      if (event.key === 'k' || event.key === 'ArrowUp') { event.preventDefault(); move(-1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [items, selectedIndex]);

  const canReview = ['admin', 'operator'].includes(user?.role);
  const page = Math.floor(skip / PAGE_SIZE) + 1;
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  return (
    <div className="page ocr-page">
      <PageHeader eyebrow="Human in the loop" title="OCR review"
        description="Compare each reading with the source plate. Verify only what you can read clearly. Corrections keep the original OCR and full audit history, and never merge vehicle identities automatically."
        actions={<>
          <span className="ocr-kbd-hint" title="Keyboard shortcuts"><Keyboard size={14} aria-hidden="true" /><kbd>J</kbd>/<kbd>K</kbd> or <kbd>↑</kbd>/<kbd>↓</kbd> to move</span>
          <button type="button" className="btn" onClick={reload} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" className={loading ? 'ocr-spin' : ''} />Refresh
          </button>
        </>} />

      <div className="ocr-bar anim-fade">
        <div className="segmented" role="group" aria-label="Review status">
          {STATUSES.map(value => (
            <button key={value} type="button" aria-pressed={status === value}
              onClick={() => { setStatus(value); setSkip(0); setSelectedId(null); }}>
              {value[0].toUpperCase() + value.slice(1)}
            </button>
          ))}
        </div>
        {camera && (
          <span className="badge badge--accent ocr-camera-chip">
            <Camera size={12} aria-hidden="true" />Camera: {camera}
            <button type="button" aria-label="Clear camera filter" onClick={() => { setSearchParams({}); setSkip(0); setSelectedId(null); }}><X size={12} aria-hidden="true" /></button>
          </span>
        )}
        <span className="spacer" />
        <span className="text-2"><strong className="mono">{loading ? '…' : fmtNumber(data.total)}</strong> detections in queue</span>
      </div>

      {error && <Notice tone="danger">{error}</Notice>}

      <div className="ocr-workspace">
        <aside className="ocr-queue card card--flush" aria-label="Review queue">
          <div className="ocr-queue__head">
            <span className="ocr-label">Queue</span>
            <span className="muted mono">{loading ? '' : `${items.length ? skip + 1 : 0}–${skip + items.length}`}</span>
          </div>
          {loading ? (
            <div className="ocr-queue__loading">{Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="ocr-queue__skeleton"><Skeleton height={36} width={64} /><div style={{ flex: 1 }}><Skeleton height={14} width="70%" /><Skeleton height={10} width="45%" style={{ marginTop: 6 }} /></div></div>
            ))}</div>
          ) : items.length === 0 ? (
            <EmptyState icon={Inbox} title="Queue is clear">No detections in this review queue.</EmptyState>
          ) : (
            <ul ref={listRef} className="ocr-queue__list" role="listbox" aria-label="Detections to review">
              {items.map((item, i) => <QueueItem key={item.id} item={item} index={i} selected={item.id === selected?.id} onSelect={setSelectedId} />)}
            </ul>
          )}
          <div className="ocr-queue__pager">
            <button type="button" className="btn btn--sm btn--ghost" disabled={skip === 0 || loading} onClick={() => { setSkip(Math.max(0, skip - PAGE_SIZE)); setSelectedId(null); }}>
              <ChevronLeft size={14} aria-hidden="true" />Previous
            </button>
            <span className="mono muted">Page {page} / {pages}</span>
            <button type="button" className="btn btn--sm btn--ghost" disabled={skip + PAGE_SIZE >= data.total || loading} onClick={() => { setSkip(skip + PAGE_SIZE); setSelectedId(null); }}>
              Next<ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </aside>

        <div className="ocr-main">
          {loading ? (
            <div className="card ocr-detail"><Skeleton height={22} width="40%" /><Skeleton height={180} /><Skeleton height={60} /><Skeleton height={120} /></div>
          ) : selected ? (
            <ReviewCard key={`${selected.id}:${selected.review_version}`} item={selected} canReview={canReview} onSaved={reload} />
          ) : (
            <div className="card"><EmptyState icon={ShieldCheck} title="Nothing to review">Pick another status or clear the camera filter to see more detections.</EmptyState></div>
          )}
          {!loading && selected && (
            <p className="ocr-footnote muted">Detection {selectedIndex + 1} of {items.length} on this page · recorded {fmtTime(selected.timestamp)}</p>
          )}
        </div>
      </div>
    </div>
  );
}
