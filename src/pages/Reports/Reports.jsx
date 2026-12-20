import { useState } from 'react';
import { request } from '../../api/client';
import { evidenceCSV } from './csv';
import './Reports.css';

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
  return <section className="reports-page">
    <h1>Evidence reports</h1><p>Filter recorded detections and export original OCR alongside human verification.</p>
    <form className="report-filter-form" onSubmit={generate}>
      {[['plate','Plate'],['camera','Camera ID'],['vehicle_type','Vehicle type'],['start','From'],['end','To']].map(([key,label]) =>
        <label key={key}>{label}<input aria-label={`Report ${label}`} type={['start','end'].includes(key)?'datetime-local':'text'}
          value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})} /></label>)}
      <label>Verification<select aria-label="Report verification" value={filters.verification} onChange={e=>setFilters({...filters,verification:e.target.value})}>
        {['all','verified','pending','unreadable'].map(value=><option key={value}>{value}</option>)}</select></label>
      <label>Data source<select aria-label="Report source" value={filters.source} onChange={e=>setFilters({...filters,source:e.target.value})}>
        <option value="">All sources</option><option value="demo">demo</option><option value="real">real</option></select></label>
      <label>Maximum rows<input aria-label="Report maximum rows" type="number" min="1" max="2000" value={filters.limit} onChange={e=>setFilters({...filters,limit:e.target.value})} required /></label>
      <button disabled={loading}>{loading?'Generating...':'Generate Report'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {report && <>
      <p>{report.basis}</p><p>Generated {new Date(report.generated_at).toLocaleString()} - {report.items.length} of {report.total} matching detections.</p>
      {report.limited && <p role="status">This export is limited to {report.limit} rows. Narrow the filters for a complete report.</p>}
      <button onClick={exportCSV} disabled={!report.items.length}>Export CSV</button>
      <div className="table-container"><table className="results-table"><thead><tr>
        <th>Detection</th><th>Recorded time</th><th>Camera</th><th>Type</th><th>Source</th><th>Original OCR</th><th>OCR score</th><th>Verified plate</th><th>Review</th>
      </tr></thead><tbody>{report.items.map(row=><tr key={row.id}>
        <td>{row.id}</td><td>{row.timestamp?new Date(row.timestamp).toLocaleString():'Unavailable'}</td><td>{row.camera_id}</td>
        <td>{row.vehicle_type}</td><td>{row.source}</td><td>{row.plate_text||'No accepted reading'}</td>
        <td>{row.plate_confidence==null?'Unavailable':`${(row.plate_confidence*100).toFixed(1)}%`}</td>
        <td>{row.verified_plate||'Not verified'}</td><td>{row.review_status} - v{row.review_version}</td>
      </tr>)}</tbody></table></div>
      {!report.items.length && <p>No detections match these filters.</p>}
    </>}
  </section>;
}
