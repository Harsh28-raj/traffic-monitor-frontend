import { useEffect, useState } from 'react';
import { request } from '../api/client';

export default function CameraSetup({ cameras, onSaved }) {
  const [admin, setAdmin] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { request('/api/v1/auth/me').then(user => setAdmin(user.role === 'admin')).catch(() => {}); }, []);
  if (!admin) return null;
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    const form = new FormData(event.currentTarget);
    const id = form.get('camera_id').trim();
    const exists = cameras.some(camera => camera.camera_id === id);
    const data = {name: form.get('name').trim(), stream_url: form.get('stream_url').trim() || null};
    if (!exists) data.camera_id = id;
    try {
      await request(`/api/v1/cameras${exists ? '/' + encodeURIComponent(id) : ''}`, {
        method: exists ? 'PATCH' : 'POST', body: data,
      });
      setMessage('Camera saved. Open Live Feed to preview the configured stream.');
      onSaved();
    } catch (error) { setMessage(error.data?.detail || 'Could not save camera.'); }
    finally { setBusy(false); }
  }
  return <details style={{padding:16,marginBottom:24,border:'1px solid #334155'}}>
    <summary>Add or update camera</summary>
    <form onSubmit={save} style={{display:'grid',gap:12,marginTop:16}}>
      <label>Camera ID<input name="camera_id" required maxLength={80} /></label>
      <label>Name<input name="name" required maxLength={160} /></label>
      <label>RTSP or HTTP stream URL<input name="stream_url" placeholder="rtsp://camera-host/stream" autoComplete="off" /></label>
      <p>Use an existing camera ID to update it. The server must allow the camera hostname before previewing.</p>
      <button disabled={busy}>{busy ? 'Saving…' : 'Save camera'}</button>
      {message && <p role="status">{message}</p>}
    </form>
  </details>;
}
