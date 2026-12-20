import { useEffect, useState } from 'react';
import { request } from '../api/client';

export default function AuthGate({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    request('/api/v1/auth/me').then(value => { if (active) setUser(value); })
      .catch(err => { if (active && err.status !== 401) setError('Cannot connect to the server.'); })
      .finally(() => { if (active) setLoading(false); });
    const expired = () => setUser(null);
    window.addEventListener('anpr:session-expired', expired);
    return () => { active = false; window.removeEventListener('anpr:session-expired', expired); };
  }, []);
  async function signIn(event) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      setUser(await request('/api/v1/auth/login', { method: 'POST', body: {
        username: form.get('username'), password: form.get('password'),
      }}));
    } catch (err) { setError(err.data?.detail || 'Unable to sign in. Check the server connection.'); }
    finally { setBusy(false); }
  }
  async function signOut() {
    try { await request('/api/v1/auth/logout', { method: 'POST' }); setUser(null); }
    catch { setError('Sign out failed. Please try again.'); }
  }
  if (loading) return <p role="status">Connecting to traffic monitoring…</p>;
  if (!user) return <main style={{maxWidth:420, margin:'10vh auto',padding:32}}>
    <h1>Traffic Monitoring</h1><p>Sign in to access cameras and vehicle data.</p>
    <form onSubmit={signIn} style={{display:'grid',gap:16}}>
      <label>Username<input name="username" autoComplete="username" required style={{display:'block',width:'100%',padding:12}} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required style={{display:'block',width:'100%',padding:12}} /></label>
      <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  </main>;
  return <><div style={{position:'fixed',bottom:12,right:16,zIndex:1000,background:'#182333',padding:8,borderRadius:8}}>
    <span>{user.username} · {user.role} </span><button onClick={signOut}>Sign out</button>
    {error && <span role="alert">{error}</span>}
  </div>{children}</>;
}
