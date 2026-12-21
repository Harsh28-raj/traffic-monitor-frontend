/* Shared Recharts theme for the Dashboard and Analytics pages (dark ops console). */
export const CHART_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)', 'var(--chart-8)'];

export const AXIS_PROPS = {
  stroke: 'var(--border)',
  tick: { fill: 'var(--text-3)', fontSize: 12, fontFamily: 'var(--font-mono)' },
  tickLine: false,
  axisLine: false,
};

export const GRID_PROPS = { stroke: 'rgba(38, 50, 77, 0.55)', strokeDasharray: '2 6', vertical: false };

export const CURSOR_FILL = { fill: 'rgba(56, 189, 248, 0.07)' };

export const LEGEND_PROPS = {
  iconType: 'circle',
  iconSize: 8,
  wrapperStyle: { color: 'var(--text-2)', fontSize: 12, paddingTop: 8 },
};

/** Fill all 24 hours so the trend line has no gaps for hours without traffic. */
export function fillHours(peakHours) {
  const byHour = new Map((Array.isArray(peakHours) ? peakHours : []).map(p => [Number(p.hour), Number(p.volume) || 0]));
  return Array.from({ length: 24 }, (_, hour) => ({ hour, label: `${String(hour).padStart(2, '0')}:00`, volume: byHour.get(hour) ?? 0 }));
}

/** LOW_OCR_CONFIDENCE -> "Low OCR confidence" */
export function humanize(value) {
  if (!value) return '—';
  const words = String(value).toLowerCase().split(/[_\s]+/).filter(Boolean);
  const upper = new Set(['ocr', 'anpr', 'id', 'api', 'gps']);
  return words.map((w, i) => (upper.has(w) ? w.toUpperCase() : i === 0 ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}

export function severityTone(severity) {
  const s = String(severity || '').toLowerCase();
  if (s === 'critical' || s === 'high') return 'danger';
  if (s === 'warning' || s === 'medium') return 'warning';
  return 'info';
}
