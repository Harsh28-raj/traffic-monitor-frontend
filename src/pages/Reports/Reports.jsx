import { useState } from 'react';
import { FileBarChart2, Download, Play, CheckCircle2, Clock, EyeOff, Gauge, Database, FileSpreadsheet } from 'lucide-react';
import { request } from '../../api/client';
import { PageHeader, Card, StatTile, Badge, Plate, EmptyState, Notice, SkeletonRows } from '../../components/ui';
import { fmtNumber, fmtTime } from '../../components/ui/format';
import { ReviewBadge } from '../Evidence/EvidenceParts';
import { confidenceTone } from '../Evidence/evidenceUtils';
import { evidenceCSV } from './csv';
import './Reports.css';

const TEXT = [['plate','Plate','e.g. UP16'],['camera','Camera ID','e.g. CAM_03'],['vehicle_type','Vehicle type','car, truck…']];

export default function Reports() {
  const [filters, setFilters] = useState({plate:'', camera:'', vehicle_type:'', source:'', verification:'all', start:'', end:'', limit:200});
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function generate(event) {
    event.preventDefault(); setLoading(true); setError('');
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key,value]) => {
      if (value !== '') params.set(key, ['start','end'].includes(key) ? new Date(value).toISOString() : value);
    });
    try { setReport(await request(`/api/v1/reports/evidence?${params}`)); }
    catch(err) { setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Unable to generate report.'); }
    finally { setLoading(false); }
  }
  function exportCSV() {
    const url = URL.createObjectURL(new Blob(['\uFEFF',evidenceCSV(report.items)], {type:'text/csv;charset=utf-8'}));
    const link = document.createElement('a'); link.href=url; link.download=`evidence-report-${Date.now()}.csv`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const items = report?.items || [];
  const count = status => items.filter(r => r.review_status === status).length;
  const scored = items.filter(r => r.plate_confidence != null);
  const avg = scored.length ? scored.reduce((s, r) => s + r.plate_confidence, 0) / scored.length : null;

  return (
    <div className="page reports-page">
      <PageHeader eyebrow="Exports" title="Evidence reports"
        description="Filter recorded detections and export original OCR alongside human verification, ready for case files."
        actions={report && <button className="btn btn--primary" onClick={exportCSV} disabled={!report.items.length}><Download size={16} aria-hidden="true" />Export CSV</button>} />

      <form className="toolbar rp-toolbar anim-fade" onSubmit={generate}>
        {TEXT.map(([key,label,ph]) => (
          <div className="field" key={key}>
            <label htmlFor={`rp-${key}`}>{label}</label>
            <input id={`rp-${key}`} className="input" aria-label={`Report ${label}`} placeholder={ph} value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})} />
          </div>
        ))}
        {[['start','From'],['end','To']].map(([key,label]) => (
          <div className="field" key={key}>
            <label htmlFor={`rp-${key}`}>{label}</label>
            <input id={`rp-${key}`} className="input" aria-label={`Report ${label}`} type="datetime-local" value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})} />
          </div>
        ))}
        <div className="field">
          <label htmlFor="rp-verification">Verification</label>
          <select id="rp-verification" className="select" aria-label="Report verification" value={filters.verification} onChange={e=>setFilters({...filters,verification:e.target.value})}>
            {['all','verified','pending','unreadable'].map(value=><option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="rp-source">Data source</label>
          <select id="rp-source" className="select" aria-label="Report source" value={filters.source} onChange={e=>setFilters({...filters,source:e.target.value})}>
            <option value="">All sources</option><option value="demo">demo</option><option value="real">real</option>
          </select>
        </div>
        <div className="field rp-limit">
          <label htmlFor="rp-limit">Maximum rows</label>
          <input id="rp-limit" className="input" aria-label="Report maximum rows" type="number" min="1" max="2000" value={filters.limit} onChange={e=>setFilters({...filters,limit:e.target.value})} required />
        </div>
        <button className="btn btn--primary rp-submit" disabled={loading}>
          {loading ? <span className="spinner" aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
          {loading?'Generating...':'Generate Report'}
        </button>
      </form>

      {error && <Notice tone="danger">{error}</Notice>}

      {!report && !loading && (
        <Card index={1}>
          <EmptyState icon={FileBarChart2} title="No report generated yet">
            Choose filters above and select <strong>Generate Report</strong>. Leave every field empty to report on the most recent detections.
          </EmptyState>
        </Card>
      )}
      {loading && !report && <Card><SkeletonRows rows={8} /></Card>}

      {report && <>
        <div className="grid grid-4">
          <StatTile index={0} icon={FileSpreadsheet} label="Rows in report" value={fmtNumber(items.length)} meta={`of ${fmtNumber(report.total)} matching detections`} />
          <StatTile index={1} icon={CheckCircle2} tone="success" label="Verified" value={fmtNumber(count('verified'))} meta="Human-confirmed plates" />
          <StatTile index={2} icon={Clock} tone="warning" label="Pending / unreadable" value={`${count('pending')} / ${count('unreadable')}`} meta="Awaiting or rejected review" />
          <StatTile index={3} icon={Gauge} tone="info" label="Mean OCR score" value={avg == null ? '—' : `${(avg * 100).toFixed(1)}%`} meta={`${scored.length} scored readings`} />
        </div>

        <Notice tone="info">{report.basis} Generated {new Date(report.generated_at).toLocaleString()} — {report.items.length} of {report.total} matching detections.</Notice>
        {report.limited && <Notice tone="warning">This export is limited to {report.limit} rows. Narrow the filters for a complete report.</Notice>}

        <Card flush index={4} title="Report rows" icon={FileBarChart2}
          actions={<button className="btn btn--sm" onClick={exportCSV} disabled={!report.items.length}><Download size={14} aria-hidden="true" />Export CSV</button>}>
          {!report.items.length ? <EmptyState icon={EyeOff} title="No detections match these filters" /> : (
            <div className="table-wrap rp-table-wrap">
              <table className="table rp-table">
                <thead><tr>
                  <th>Detection</th><th>Recorded time</th><th>Camera</th><th>Type</th><th>Source</th><th>Original OCR</th><th className="num">OCR score</th><th>Verified plate</th><th>Review</th>
                </tr></thead>
                <tbody>{report.items.map(row=><tr key={row.id}>
                  <td className="mono rp-id">{row.id}</td>
                  <td className="rp-nowrap">{row.timestamp ? fmtTime(row.timestamp) : 'Unavailable'}</td>
                  <td className="mono">{row.camera_id}</td>
                  <td className="rp-cap">{row.vehicle_type}</td>
                  <td>{row.source === 'demo' ? <Badge tone="info"><Database size={11} aria-hidden="true" />demo</Badge> : <Badge>{row.source}</Badge>}</td>
                  <td>{row.plate_text ? <Plate value={row.plate_text} muted /> : <span className="muted">No accepted reading</span>}</td>
                  <td className={`num rp-score rp-score--${row.plate_confidence == null ? 'none' : confidenceTone(row.plate_confidence)}`}>
                    {row.plate_confidence==null?'Unavailable':`${(row.plate_confidence*100).toFixed(1)}%`}
                  </td>
                  <td>{row.verified_plate ? <Plate value={row.verified_plate} /> : <span className="muted">Not verified</span>}</td>
                  <td><div className="row rp-nowrap"><ReviewBadge status={row.review_status} /><span className="muted mono">v{row.review_version}</span></div></td>
                </tr>)}</tbody>
              </table>
            </div>
          )}
        </Card>
      </>}
    </div>
  );
}
