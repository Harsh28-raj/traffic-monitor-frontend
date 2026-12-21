import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ShieldCheck, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { request } from '../../api/client';
import { NAV_GROUPS } from './navConfig';
import './Sidebar.css';

const READINESS = {
  'Checking API': { tone: 'checking', label: 'Checking server', detail: 'Contacting API…' },
  'API ready': { tone: 'ready', label: 'Systems online', detail: 'API and database ready' },
  'API unavailable': { tone: 'down', label: 'Server unavailable', detail: 'Retrying every 30 s' },
};

const Sidebar = ({ collapsed, onToggleCollapse, mobileOpen, onClose }) => {
  const [readiness, setReadiness] = useState('Checking API');
  useEffect(() => {
    let active = true, inFlight = false, controller;
    async function check() {
      if (inFlight) return;
      inFlight = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        await request('/ready', { signal: controller.signal });
        if (active) setReadiness('API ready');
      } catch { if (active) setReadiness('API unavailable'); }
      finally { clearTimeout(timeout); inFlight = false; }
    }
    check(); const timer = setInterval(check, 30000);
    return () => { active = false; clearInterval(timer); controller?.abort(); };
  }, []);

  const status = READINESS[readiness];
  const classes = ['sidebar', collapsed && 'sidebar--collapsed', mobileOpen && 'sidebar--open'].filter(Boolean).join(' ');

  return (
    <>
      <div className={`sidebar-scrim ${mobileOpen ? 'is-visible' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={classes} id="app-sidebar" aria-label="Primary">
        <div className="sidebar__header">
          <NavLink to="/" className="sidebar__brand" aria-label="Urban AI — go to dashboard" title="Urban AI Command Center">
            <span className="sidebar__mark" aria-hidden="true"><ShieldCheck size={20} /></span>
            <span className="sidebar__brand-text">
              <strong>Urban AI</strong>
              <span>Traffic Command Center</span>
            </span>
          </NavLink>
          <button type="button" className="sidebar__close btn btn--ghost btn--icon" onClick={onClose} aria-label="Close navigation">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar__nav">
          {NAV_GROUPS.map(group => (
            <div className="sidebar__group" key={group.label} role="group" aria-labelledby={`nav-${group.label}`}>
              <div className="sidebar__group-label" id={`nav-${group.label}`}>{group.label}</div>
              <ul>
                {group.items.map(({ to, label, icon: Icon }) => (
                  <li key={to}>
                    <NavLink
                      to={to}
                      end={to === '/'}
                      title={collapsed ? label : undefined}
                      aria-label={collapsed ? label : undefined}
                      className={({ isActive }) => `sidebar__link${isActive ? ' is-active' : ''}`}
                    >
                      <Icon size={18} aria-hidden="true" className="sidebar__icon" />
                      <span className="sidebar__label">{label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <div className={`sidebar__status sidebar__status--${status.tone}`} role="status" title={`${status.label} — ${status.detail}`}>
            <span className={`dot ${status.tone === 'ready' ? 'dot--live' : ''}`} aria-hidden="true" />
            <span className="sidebar__status-text">
              <strong>{status.label}</strong>
              <span>{status.detail}</span>
            </span>
          </div>
          <button
            type="button"
            className="sidebar__collapse btn btn--ghost btn--sm"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            aria-controls="app-sidebar"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
            <span className="sidebar__label">Collapse</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
