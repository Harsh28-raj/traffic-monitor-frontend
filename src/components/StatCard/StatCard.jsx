import './StatCard.css';

const cx = (...parts) => parts.filter(Boolean).join(' ');

/** Tiny inline sparkline: values are drawn left to right, scaled to the box. */
function Sparkline({ values }) {
  if (!Array.isArray(values) || values.length < 2) return null;
  const w = 120, h = 36;
  const max = Math.max(...values, 1);
  const step = w / (values.length - 1);
  const pts = values.map((v, i) => [i * step, h - 2 - (v / max) * (h - 6)]);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  return (
    <svg className="kpi__spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={`${line} L${w} ${h} L0 ${h} Z`} className="kpi__spark-fill" />
      <path d={line} className="kpi__spark-line" />
    </svg>
  );
}

/**
 * KPI tile for overview pages.
 * tone: accent | success | warning | danger | info — drives icon + accent colour.
 * progress: 0..1 renders a labelled meter (e.g. cameras online / total).
 * spark: number[] renders a sparkline (e.g. detections per hour).
 */
const StatCard = ({ title, value, icon: Icon, meta, tone = 'accent', index = 0, loading, progress, progressLabel, spark, children }) => {
  const pct = typeof progress === 'number' && Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : null;
  return (
    <div className={cx('card kpi anim-in', `kpi--${tone}`)} style={{ '--i': index }}>
      <div className="kpi__top">
        <span className="kpi__label">{title}</span>
        {Icon && <span className="kpi__icon"><Icon size={18} aria-hidden="true" /></span>}
      </div>
      <div className="kpi__body">
        {loading
          ? <div className="skeleton" style={{ height: 34, width: '55%' }} aria-hidden="true" />
          : <div className="kpi__value">{value}</div>}
        {!loading && <Sparkline values={spark} />}
      </div>
      {pct !== null && !loading && (
        <div className="kpi__meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)} aria-label={progressLabel || title}>
          <span style={{ width: `${pct * 100}%` }} />
        </div>
      )}
      {meta && <div className="kpi__meta">{loading ? <span className="skeleton" style={{ display: 'block', height: 12, width: '70%' }} /> : meta}</div>}
      {children}
    </div>
  );
};

export default StatCard;
