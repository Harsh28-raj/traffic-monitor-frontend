import { useEffect, useState } from 'react';
import { API_BASE_URL } from '../api/client';

export default function StreamPreview({ camera }) {
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active || !failed || attempt >= 3) return;
    const timer = setTimeout(() => { setAttempt(value => value + 1); setFailed(false); }, 2000 * (2 ** attempt));
    return () => clearTimeout(timer);
  }, [active, failed, attempt]);
  return <section style={{padding:16, border:'1px solid #334155', marginBottom:16}}>
    <h3>{camera.name} · {camera.camera_id}</h3>
    <button onClick={() => {setActive(!active); setFailed(false); setAttempt(0);}}>{active ? 'Stop preview' : 'Open live preview'}</button>
    {active && !failed && <img style={{display:'block',maxWidth:'100%'}}
      key={attempt}
      src={`${API_BASE_URL}/api/v1/cameras/${encodeURIComponent(camera.camera_id)}/stream?attempt=${attempt}`}
      alt={`Live camera ${camera.name}`} onError={() => setFailed(true)} />}
    {failed && <p role="alert">Stream unavailable. {attempt < 3
      ? `Retrying in ${2 * (2 ** attempt)} seconds (${attempt + 1}/3).`
      : 'Automatic retries stopped. Check camera connectivity and allowed hosts.'}</p>}
    {active && failed && attempt >= 3 && <button onClick={() => { setAttempt(0); setFailed(false); }}>Retry preview</button>}
  </section>;
}
