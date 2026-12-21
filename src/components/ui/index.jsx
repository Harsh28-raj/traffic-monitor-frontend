/* Shared UI primitives over src/styles/ui.css. Keep them thin: class names do the styling. */
import { Inbox, Info, AlertTriangle, XCircle, CheckCircle2 } from 'lucide-react';

const cx = (...parts) => parts.filter(Boolean).join(' ');

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <header className="page-header anim-fade">
      <div>
        {eyebrow && <div className="page-header__eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}

export function Card({ title, subtitle, icon: Icon, actions, flush, interactive, className, style, index, children, as: Tag = 'section' }) {
  const animated = index !== undefined;
  return (
    <Tag className={cx('card', flush && 'card--flush', interactive && 'card--interactive', animated && 'anim-in', className)}
         style={animated ? { ...style, '--i': index } : style}>
      {(title || actions) && (
        <div className="card-header">
          <div>
            {title && <h2 className="card-title">{Icon && <Icon size={18} aria-hidden="true" />}{title}</h2>}
            {subtitle && <div className="card-subtitle">{subtitle}</div>}
          </div>
          {actions && <div className="row">{actions}</div>}
        </div>
      )}
      {children}
    </Tag>
  );
}

export function StatTile({ label, value, meta, icon: Icon, tone, index = 0, loading }) {
  return (
    <div className={cx('card stat anim-in', tone && `stat--${tone}`)} style={{ '--i': index }}>
      <div className="stat__label">
        {Icon && <span className="stat__icon"><Icon size={18} aria-hidden="true" /></span>}
        {label}
      </div>
      {loading ? <div className="skeleton" style={{ height: 36, width: '60%' }} /> : <div className="stat__value">{value}</div>}
      {meta && <div className="stat__meta">{meta}</div>}
    </div>
  );
}

export function Badge({ tone, dot, live, children, className, title }) {
  return (
    <span className={cx('badge', tone && `badge--${tone}`, className)} title={title}>
      {dot && <span className={cx('dot', live && 'dot--live')} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Plate({ value, muted }) {
  if (!value) return <span className="muted">—</span>;
  return <span className={cx('plate', muted && 'plate--muted')}>{value}</span>;
}

export function EmptyState({ icon: Icon = Inbox, title, children, action }) {
  return (
    <div className="empty-state">
      <Icon size={40} aria-hidden="true" />
      {title && <strong>{title}</strong>}
      {children && <div>{children}</div>}
      {action}
    </div>
  );
}

const NOTICE_ICONS = { info: Info, warning: AlertTriangle, danger: XCircle, success: CheckCircle2 };

export function Notice({ tone = 'info', children, role }) {
  const Icon = NOTICE_ICONS[tone] || Info;
  return (
    <div className={`notice notice--${tone}`} role={role || (tone === 'danger' ? 'alert' : 'status')}>
      <Icon size={18} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Skeleton({ height = 14, width = '100%', style }) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden="true" />;
}

export function SkeletonRows({ rows = 5, height = 18 }) {
  return (
    <div className="stack" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} height={height} width={`${92 - (i % 3) * 12}%`} />)}
    </div>
  );
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div className="field">
      {label && <label htmlFor={htmlFor}>{label}</label>}
      {children}
      {error ? <span className="field__error">{error}</span> : hint && <span className="field__hint">{hint}</span>}
    </div>
  );
}
