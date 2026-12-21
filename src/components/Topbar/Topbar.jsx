import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, Bell, ChevronDown, ChevronRight, LogOut, ShieldCheck, Clock } from 'lucide-react';
import { useAuth } from '../authContext';
import { findNavItem } from '../Sidebar/navConfig';
import './Topbar.css';

const initials = (name = '') => name.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'U';

function UserMenu() {
  const { user, signOut, error } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => { if (ref.current && !ref.current.contains(event.target)) setOpen(false); };
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!user) return null;
  const role = user.role || 'user';

  return (
    <div className="usermenu" ref={ref}>
      <button type="button" className="usermenu__trigger" aria-label="User menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <span className="usermenu__avatar" aria-hidden="true">{initials(user.username)}</span>
        <span className="usermenu__who">
          <strong>{user.username}</strong>
          <span>{role}</span>
        </span>
        <ChevronDown size={16} aria-hidden="true" className="usermenu__chev" />
      </button>
      {open && (
        <div className="usermenu__panel" role="menu">
          <div className="usermenu__head">
            <span className="usermenu__avatar usermenu__avatar--lg" aria-hidden="true">{initials(user.username)}</span>
            <div>
              <strong>{user.username}</strong>
              <span className="badge badge--accent"><ShieldCheck size={12} aria-hidden="true" />{role}</span>
            </div>
          </div>
          <button type="button" role="menuitem" className="usermenu__item" onClick={() => { setOpen(false); signOut(); }}>
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
      {error && <span role="alert" className="usermenu__error">{error}</span>}
    </div>
  );
}

const Topbar = ({ onOpenNav, navOpen }) => {
  const [time, setTime] = useState(() => new Date());
  const [query, setQuery] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const current = findNavItem(location.pathname);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const searchPlate = (event) => {
    event.preventDefault();
    const plate = query.trim();
    if (!plate) return;
    navigate(`/chat?q=${encodeURIComponent(plate)}`);
    setQuery('');
  };

  return (
    <header className="topbar">
      <button type="button" className="topbar__menu btn btn--ghost btn--icon" onClick={onOpenNav}
        aria-label="Open navigation" aria-controls="app-sidebar" aria-expanded={navOpen}>
        <Menu size={20} aria-hidden="true" />
      </button>

      <div className="topbar__title">
        <nav aria-label="Breadcrumb" className="topbar__crumbs">
          <span>{current?.group || 'Console'}</span>
          <ChevronRight size={14} aria-hidden="true" />
          <strong aria-current="page">{current?.label || 'Urban Traffic Intelligence'}</strong>
        </nav>
        {current?.description && <p className="topbar__desc">{current.description}</p>}
      </div>

      <form className="topbar__search" role="search" onSubmit={searchPlate}>
        <Search size={16} aria-hidden="true" />
        <label htmlFor="topbar-plate" className="sr-only">Search vehicles by plate number</label>
        <input id="topbar-plate" className="input" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search plate, e.g. DL01AB1234" autoComplete="off" spellCheck="false" />
        <kbd aria-hidden="true">↵</kbd>
      </form>

      <div className="topbar__right">
        <div className="topbar__clock" title={time.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}>
          <Clock size={14} aria-hidden="true" />
          <span className="topbar__date">{time.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
          <time className="mono" dateTime={time.toISOString()}>{time.toLocaleTimeString('en-IN', { hour12: false })}</time>
        </div>
        <Link to="/alerts" className="btn btn--ghost btn--icon topbar__icon" aria-label="Open alerts" title="Alerts">
          <Bell size={18} aria-hidden="true" />
        </Link>
        <UserMenu />
      </div>
    </header>
  );
};

export default Topbar;
