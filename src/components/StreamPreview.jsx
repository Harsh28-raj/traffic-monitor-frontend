import { useEffect, useState } from 'react';
import { Play, Square, RotateCcw, VideoOff } from 'lucide-react';
import { API_BASE_URL } from '../api/client';
import { Badge } from './ui';
import './StreamPreview.css';

export default function StreamPreview({ camera }) {
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active || !failed || attempt >= 3) return;
    const timer = setTimeout(() => { setAttempt(value => value + 1); setFailed(false); }, 2000 * (2 ** attempt));
    return () => clearTimeout(timer);
  }, [active, failed, attempt]);
  return <section className="stream-preview" aria-label={`Stream preview ${camera.camera_id}`}>
    <header className="stream-preview__head">
      <div className="stream-preview__title">
        <span className="mono stream-preview__id">{camera.camera_id}</span>
        <h3>{camera.name}</h3>
      </div>
      {active && !failed && <Badge tone="danger" dot live>Live</Badge>}
    </header>
    <div className="stream-preview__frame">
      {active && !failed && <img
        key={attempt}
        src={`${API_BASE_URL}/api/v1/cameras/${encodeURIComponent(camera.camera_id)}/stream?attempt=${attempt}`}
        alt={`Live camera ${camera.name}`} onError={() => setFailed(true)} />}
      {!active && <div className="stream-preview__idle"><Play size={22} aria-hidden="true" /><span>Preview is off</span></div>}
      {active && failed && <div className="stream-preview__idle stream-preview__idle--error" role="alert">
        <VideoOff size={22} aria-hidden="true" />
        <span>Stream unavailable. {attempt < 3
          ? `Retrying in ${2 * (2 ** attempt)} seconds (${attempt + 1}/3).`
          : 'Automatic retries stopped. Check camera connectivity and allowed hosts.'}</span>
      </div>}
    </div>
    <div className="stream-preview__actions">
      <button type="button" className={`btn btn--sm ${active ? '' : 'btn--primary'}`} onClick={() => {setActive(!active); setFailed(false); setAttempt(0);}}>
        {active ? <Square size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
        {active ? 'Stop preview' : 'Open live preview'}
      </button>
      {active && failed && attempt >= 3 && <button type="button" className="btn btn--sm" onClick={() => { setAttempt(0); setFailed(false); }}>
        <RotateCcw size={14} aria-hidden="true" /> Retry preview
      </button>}
    </div>
  </section>;
}
