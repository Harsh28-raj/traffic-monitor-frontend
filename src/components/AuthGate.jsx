import { useEffect, useState } from 'react';
import { ShieldCheck, ScanLine, Route, FileCheck2, User, Lock, LogIn, RefreshCw, AlertTriangle, WifiOff, X } from 'lucide-react';
import { describeApiError, isRetryableError, request, requestWithWakeRetry } from '../api/client';
import { AuthContext } from './authContext';
import './AuthGate.css';

const WAKING_MESSAGE = 'Server is waking up, please wait… The free hosting tier sleeps when idle and can take up to a minute to start.';

const FEATURES = [
  { icon: ScanLine, title: 'Automatic number-plate recognition', text: 'Plates read from every camera, with low-confidence reads routed to review.' },
  { icon: Route, title: 'Cross-camera trajectories', text: 'Follow a vehicle through the network and flag impossible transitions.' },
  { icon: FileCheck2, title: 'Evidence and audit trail', text: 'Every sighting, export and access is recorded for investigation.' },
];

// Road network for the brand panel: roads, camera nodes and vehicle paths.
const ROADS = [
  'M-20 120 C 140 120, 220 200, 360 200 S 560 120, 720 140',
  'M-20 330 C 120 320, 240 380, 380 360 S 600 280, 720 300',
  'M140 -20 C 150 120, 120 260, 180 400 S 260 560, 240 720',
  'M470 -20 C 460 140, 520 260, 500 400 S 430 600, 470 720',
  'M-20 560 C 160 540, 320 600, 480 560 S 640 500, 720 520',
];
const NODES = [[180, 168], [360, 200], [520, 236], [120, 326], [380, 360], [500, 400], [205, 470], [480, 560], [300, 588]];

function NetworkMotif() {
  return (
    <svg className="auth-motif" viewBox="0 0 700 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="auth-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M28 0H0V28" fill="none" stroke="rgba(148,163,184,0.07)" strokeWidth="1" />
        </pattern>
        <radialGradient id="auth-node" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="700" height="700" fill="url(#auth-grid)" />
      {ROADS.map((d, i) => (
        <g key={d}>
          <path d={d} className="auth-road" />
          <path d={d} className="auth-road-flow" style={{ animationDelay: `${i * -1.3}s` }} />
        </g>
      ))}
      {NODES.map(([x, y], i) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <circle r="26" fill="url(#auth-node)" className="auth-node-halo" style={{ animationDelay: `${i * 0.45}s` }} />
          <circle r="5" className="auth-node" />
        </g>
      ))}
      {ROADS.slice(0, 4).map((d, i) => (
        <circle key={`v-${d}`} r="3.5" className="auth-vehicle" style={{ offsetPath: `path('${d}')`, animationDelay: `${i * -2.6}s`, animationDuration: `${9 + i * 2}s` }} />
      ))}
    </svg>
  );
}

function BrandMark({ size = 22 }) {
  return (
    <span className="auth-brand__mark" aria-hidden="true"><ShieldCheck size={size} /></span>
  );
}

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

  const auth = { user, signOut, error };

  if (loading || !user) {
    return (
      <div className="auth">
        <aside className="auth-visual">
          <NetworkMotif />
          <div className="auth-visual__content">
            <div className="auth-brand anim-fade">
              <BrandMark />
              <div>
                <strong>Urban AI</strong>
                <span>Traffic Command Center</span>
              </div>
            </div>
            <div className="auth-visual__copy">
              <p className="auth-eyebrow">Multi-camera ANPR platform</p>
              <h2>See every vehicle across the city network, in one console.</h2>
              <ul className="auth-features">
                {FEATURES.map(({ icon: Icon, title, text }, i) => (
                  <li key={title} className="anim-in" style={{ '--i': i + 2 }}>
                    <span className="auth-features__icon"><Icon size={18} aria-hidden="true" /></span>
                    <div><strong>{title}</strong><span>{text}</span></div>
                  </li>
                ))}
              </ul>
            </div>
            <p className="auth-visual__foot">Restricted system. Access is logged and audited.</p>
          </div>
        </aside>

        <main className="auth-panel">
          <div className="auth-card anim-in">
            <div className="auth-brand auth-brand--compact">
              <BrandMark size={20} />
              <div><strong>Urban AI</strong><span>Traffic Command Center</span></div>
            </div>

            {loading ? (
              <div className="auth-connecting" role="status">
                <span className="spinner auth-connecting__spinner" aria-hidden="true" />
                <h1>{waking ? 'Waking the server' : 'Connecting'}</h1>
                <p>{waking ? WAKING_MESSAGE : 'Connecting to traffic monitoring…'}</p>
                {waking && <div className="auth-progress" aria-hidden="true"><span /></div>}
              </div>
            ) : (
              <>
                <div className="auth-card__head">
                  <h1>Sign in</h1>
                  <p>Sign in to access cameras and vehicle data.</p>
                </div>
                <form onSubmit={signIn} className="auth-form">
                  <div className="field">
                    <label htmlFor="auth-username">Username</label>
                    <div className="auth-input">
                      <User size={16} aria-hidden="true" />
                      <input id="auth-username" className="input" name="username" autoComplete="username" required placeholder="e.g. operator" />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="auth-password">Password</label>
                    <div className="auth-input">
                      <Lock size={16} aria-hidden="true" />
                      <input id="auth-password" className="input" name="password" type="password" autoComplete="current-password" required placeholder="••••••••" />
                    </div>
                  </div>
                  <button type="submit" className="btn btn--primary btn--block auth-submit" disabled={busy}>
                    {busy ? <span className="spinner auth-submit__spinner" aria-hidden="true" /> : <LogIn size={18} aria-hidden="true" />}
                    {busy ? (waking ? 'Waking server…' : 'Signing in…') : 'Sign in'}
                  </button>
                  {busy && waking && <div className="notice notice--info" role="status"><RefreshCw size={18} aria-hidden="true" /><div>{WAKING_MESSAGE}</div></div>}
                  {error && <div className="notice notice--danger" role="alert"><AlertTriangle size={18} aria-hidden="true" /><div>{error}</div></div>}
                  {canRetry && !busy && (
                    <button type="button" className="btn btn--block" onClick={retryConnection}>
                      <RefreshCw size={16} aria-hidden="true" /> Retry connection
                    </button>
                  )}
                </form>
                <p className="auth-card__foot">
                  <span className="dot dot--live" aria-hidden="true" /> Secure session · cookies are HTTP-only
                </p>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={auth}>
      {unreachable && (
        <div role="alert" className="auth-offline">
          <WifiOff size={16} aria-hidden="true" />
          <span>The server is not responding — it may be waking up. Data will load again once it is back; retry in a moment.</span>
          <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label="Dismiss" onClick={() => setUnreachable(false)}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
      {children}
    </AuthContext.Provider>
  );
}
