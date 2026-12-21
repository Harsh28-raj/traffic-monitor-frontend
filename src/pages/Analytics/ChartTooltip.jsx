import './ChartTooltip.css';

/** Dark tooltip for Recharts: label on top, one row per series with its colour swatch. */
export default function ChartTooltip({ active, payload, label, labelFormatter, unit = '' }) {
  if (!active || !payload || payload.length === 0) return null;
  const heading = labelFormatter ? labelFormatter(label, payload) : (label ?? payload[0]?.name);
  return (
    <div className="chart-tip">
      {heading !== undefined && heading !== '' && <div className="chart-tip__label">{heading}</div>}
      {payload.map((entry, i) => (
        <div className="chart-tip__row" key={`${entry.dataKey}-${i}`}>
          <span className="chart-tip__swatch" style={{ background: entry.color || entry.payload?.fill }} aria-hidden="true" />
          <span className="chart-tip__name">{entry.name}</span>
          <span className="chart-tip__value">{Number(entry.value).toLocaleString('en-IN')}{unit}</span>
        </div>
      ))}
    </div>
  );
}
