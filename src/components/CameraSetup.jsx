import { useEffect, useState } from 'react';
import { ChevronDown, Plus, Save } from 'lucide-react';
import { request } from '../api/client';
import { Notice } from './ui';

export default function CameraSetup({ cameras, onSaved }) {
  const [admin, setAdmin] = useState(false);
  const [message, setMessage] = useState('');
  const [ok, setOk] = useState(false);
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
      setOk(true);
      setMessage('Camera saved. Open Live Feed to preview the configured stream.');
      onSaved();
    } catch (error) { setOk(false); setMessage(error.data?.detail || 'Could not save camera.'); }
    finally { setBusy(false); }
  }
  return <details className="card cam-setup anim-in" style={{ '--i': 4 }}>
    <summary>
      <span className="cam-setup__icon" aria-hidden="true"><Plus size={18} /></span>
      <span className="cam-setup__title">
        <strong>Add or update camera</strong>
        <span>Use an existing camera ID to update it. The server must allow the camera hostname before previewing.</span>
      </span>
      <ChevronDown size={18} className="cam-setup__chev" aria-hidden="true" />
    </summary>
    <form onSubmit={save} className="cam-setup__form">
      <div className="field">
        <label htmlFor="cam-setup-id">Camera ID</label>
        <input id="cam-setup-id" className="input mono" name="camera_id" required maxLength={80} placeholder="CAM_09" list="cam-setup-ids" />
        <datalist id="cam-setup-ids">{cameras.map(c => <option key={c.id} value={c.camera_id}>{c.name}</option>)}</datalist>
      </div>
      <div className="field">
        <label htmlFor="cam-setup-name">Name</label>
        <input id="cam-setup-name" className="input" name="name" required maxLength={160} placeholder="Junction or landmark" />
      </div>
      <div className="field">
        <label htmlFor="cam-setup-url">RTSP or HTTP stream URL</label>
        <input id="cam-setup-url" className="input mono" name="stream_url" placeholder="rtsp://camera-host/stream" autoComplete="off" />
        <span className="field__hint">Optional. Leave empty for cameras that only receive uploaded footage.</span>
      </div>
      <div className="cam-setup__foot">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? <span className="spinner cam-spinner" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
          {busy ? 'Saving…' : 'Save camera'}
        </button>
        {message && <Notice tone={ok ? 'success' : 'danger'}>{message}</Notice>}
      </div>
    </form>
  </details>;
}
