import { useEffect, useState } from 'react';
import { describeApiError, isRetryableError, request, requestWithWakeRetry } from '../api/client';

const WAKING_MESSAGE = 'Server is waking up, please wait… The free hosting tier sleeps when idle and can take up to a minute to start.';

export default function AuthGate({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [waking, setWaking] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [unreachable, setUnreachable] = useState(false);
  const [check, setCheck] = useState(0);
  const [canRetry, setCanRetry] = useState(false);
  useEffect(() => {
    let active = true;
    requestWithWakeRetry('/api/v1/auth/me', {}, { onWaiting: () => { if (active) setWaking(true); } })
      .then(value => { if (active) { setUser(value); setError(''); } })
      .catch(err => {
        if (active && err.status !== 401) {
          setError(describeApiError(err, 'Cannot connect to the server.'));
          setCanRetry(isRetryableError(err));
        }
      })
      .finally(() => { if (active) { setLoading(false); setWaking(false); } });
    return () => { active = false; };
  }, [check]);
  useEffect(() => {
    const expired = () => { setUser(null); setError('Your session has expired. Please sign in again.'); };
    const down = () => setUnreachable(true);
    const up = () => setUnreachable(false);
    window.addEventListener('anpr:session-expired', expired);
    window.addEventListener('anpr:server-unreachable', down);
    window.addEventListener('anpr:server-reachable', up);
    return () => {
      window.removeEventListener('anpr:session-expired', expired);
      window.removeEventListener('anpr:server-unreachable', down);
      window.removeEventListener('anpr:server-reachable', up);
    };
  }, []);
  function retryConnection() {
    setLoading(true); setError(''); setCanRetry(false);
    setCheck(value => value + 1);
  }
  async function signIn(event) {
    event.preventDefault(); setBusy(true); setError(''); setCanRetry(false);
    const form = new FormData(event.currentTarget);
    try {
      setUser(await requestWithWakeRetry('/api/v1/auth/login', { method: 'POST', body: {
        username: form.get('username'), password: form.get('password'),
      }}, { onWaiting: () => setWaking(true) }));
    } catch (err) { setError(describeApiError(err, 'Unable to sign in. Check the server connection.')); }
    finally { setBusy(false); setWaking(false); }
  }
  async function signOut() {
    try { await request('/api/v1/auth/logout', { method: 'POST' }); setUser(null); }
    catch (err) { setError(describeApiError(err, 'Sign out failed. Please try again.')); }
  }
  if (loading) return <main style={{maxWidth:420, margin:'10vh auto',padding:32}}>
    <p role="status">{waking ? WAKING_MESSAGE : 'Connecting to traffic monitoring…'}</p>
  </main>;
  if (!user) return <main style={{maxWidth:420, margin:'10vh auto',padding:32}}>
    <h1>Traffic Monitoring</h1><p>Sign in to access cameras and vehicle data.</p>
    <form onSubmit={signIn} style={{display:'grid',gap:16}}>
      <label>Username<input name="username" autoComplete="username" required style={{display:'block',width:'100%',padding:12}} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required style={{display:'block',width:'100%',padding:12}} /></label>
      <button disabled={busy}>{busy ? (waking ? 'Waking server…' : 'Signing in…') : 'Sign in'}</button>
      {busy && waking && <p role="status">{WAKING_MESSAGE}</p>}
      {error && <p role="alert">{error}</p>}
      {canRetry && !busy && <button type="button" onClick={retryConnection}>Retry connection</button>}
    </form>
  </main>;
  return <>{unreachable && <div role="alert" style={{position:'fixed',top:0,left:0,right:0,zIndex:1001,
    background:'#7c2d12',color:'#fff',padding:'8px 16px',textAlign:'center'}}>
    The server is not responding — it may be waking up. Data will load again once it is back; retry in a moment.
    <button type="button" style={{marginLeft:12}} onClick={() => setUnreachable(false)}>Dismiss</button>
  </div>}
  <div style={{position:'fixed',bottom:12,right:16,zIndex:1000,background:'#182333',padding:8,borderRadius:8}}>
    <span>{user.username} · {user.role} </span><button onClick={signOut}>Sign out</button>
    {error && <span role="alert">{error}</span>}
  </div>{children}</>;
}
