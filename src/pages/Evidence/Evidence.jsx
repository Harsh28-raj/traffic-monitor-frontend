import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Search, Camera, Clock, Car, Route, ChevronLeft, ChevronRight, FileSearch, ImageOff, ScanLine, MapPin, X, Database,
} from 'lucide-react';
import { request } from '../../api/client';
import { PageHeader, Card, Badge, Plate, EmptyState, Notice, Skeleton } from '../../components/ui';
import { fmtNumber, fmtTime } from '../../components/ui/format';
import { ConfidenceMeter, ReviewBadge } from './EvidenceParts';
import { CARTO_DARK, durationLabel } from './evidenceUtils';
import './Evidence.css';

const initial = search => ({ plate: search.get('plate') || '', camera: search.get('camera') || '',
  vehicle_type: '', source: '', verification: 'verified', start: '', end: '' });

const TEXT_FIELDS = [['plate', 'Plate', 'e.g. UP16OF8031'], ['camera', 'Camera ID', 'e.g. CAM_01'], ['vehicle_type', 'Vehicle type', 'car, truck…']];
const PAGE = 20;

function EvidenceCard({ item, index, journeyBusy, onJourney }) {
  return (
    <article className="ev-card card card--flush anim-in" style={{ '--i': Math.min(index, 12) }}>
      <div className="ev-card__media">
        {item.crop_image
          ? <img src={item.crop_image} alt={`Plate evidence ${item.id}`} loading="lazy" />
          : <div className="ev-card__noimg"><ImageOff size={22} aria-hidden="true" /><span>No crop saved for this record.</span></div>}
        <div className="ev-card__overlay">
          <ReviewBadge status={item.review_status} />
          {item.source === 'demo' && <Badge tone="info"><Database size={12} aria-hidden="true" />DEMO</Badge>}
        </div>
      </div>
      <div className="ev-card__body">
        <div className="ev-card__plates">
          <div className="ev-plate-col">
            <span className="ev-label">Verified</span>
            {item.verified_plate ? <Plate value={item.verified_plate} /> : <span className="ev-none">Not verified</span>}
          </div>
          <div className="ev-plate-col">
            <span className="ev-label">Original OCR</span>
            {item.original_plate ? <Plate value={item.original_plate} muted /> : <span className="ev-none">Not accepted</span>}
          </div>
        </div>
        <ConfidenceMeter value={item.confidence} />
        <ul className="ev-meta">
          <li><Camera size={14} aria-hidden="true" /><span className="mono">{item.camera_id}</span></li>
          <li><Clock size={14} aria-hidden="true" /><span>{item.timestamp ? fmtTime(item.timestamp) : 'Time unavailable'}</span></li>
          <li><Car size={14} aria-hidden="true" /><span className="ev-cap">{item.vehicle_type || 'Vehicle'}</span></li>
          <li><ScanLine size={14} aria-hidden="true" /><span>Candidate <span className="mono">{item.candidate_text || 'None'}</span></span></li>
        </ul>
      </div>
      <div className="ev-card__footer">
        <Link className="btn btn--ghost btn--sm" to={`/ocr-review?camera=${encodeURIComponent(item.camera_id)}`}>
          <FileSearch size={14} aria-hidden="true" />Open review queue
        </Link>
        {item.verified_plate && item.review_status === 'verified' && (
          <button type="button" className="btn btn--sm" disabled={journeyBusy}
            aria-label={`Verified sightings for ${item.verified_plate}`}
            onClick={() => onJourney(item.verified_plate, item.source)}>
            <Route size={14} aria-hidden="true" />Journey
          </button>
        )}
      </div>
    </article>
  );
}

function Journey({ journey, onClose }) {
  const located = journey.sightings.filter(s => s.latitude != null && s.longitude != null);
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [journey]);
  const segments = journey.geojson.geometry.coordinates;
  const first = journey.sightings[0];
  const last = journey.sightings[journey.sightings.length - 1];
  const spanSeconds = first?.timestamp && last?.timestamp ? (new Date(last.timestamp) - new Date(first.timestamp)) / 1000 : null;
  return (
    <section ref={ref} className="ev-journey card card--flush anim-fade" aria-label={`Verified sightings for ${journey.plate}`}>
      <div className="card-header">
        <div>
          <h2 className="card-title"><Route size={18} aria-hidden="true" />Verified journey <Plate value={journey.plate} /></h2>
          <div className="card-subtitle">{journey.basis}</div>
        </div>
        <div className="row">
          <Badge tone="accent">{journey.sightings.length} sightings</Badge>
          {spanSeconds != null && <Badge>{durationLabel(spanSeconds)} span</Badge>}
          <Badge tone={journey.source === 'demo' ? 'info' : undefined}>{journey.source}</Badge>
          <button type="button" className="btn btn--ghost btn--icon btn--sm" aria-label="Close journey" onClick={onClose}><X size={16} aria-hidden="true" /></button>
        </div>
      </div>
      {journey.limited && <div className="ev-journey__notice"><Notice tone="warning">Only the first 200 sightings are shown.</Notice></div>}
      <div className="ev-journey__grid">
        <div className="ev-journey__map">
          {located.length > 0 ? (
            <MapContainer key={`${journey.plate}:${journey.source}`} bounds={located.map(s => [s.latitude, s.longitude])}
              boundsOptions={{ padding: [40, 40], maxZoom: 15 }} style={{ height: '100%', minHeight: 360, zIndex: 0 }} scrollWheelZoom={false}>
              <TileLayer attribution={CARTO_DARK.attribution} url={CARTO_DARK.url} subdomains={CARTO_DARK.subdomains} className={CARTO_DARK.className} />
              {segments.map((segment, index) => <Polyline key={`glow-${index}`} positions={segment.map(([lng, lat]) => [lat, lng])}
                pathOptions={{ color: '#38bdf8', weight: 10, opacity: 0.18 }} />)}
              {segments.map((segment, index) => <Polyline key={index} positions={segment.map(([lng, lat]) => [lat, lng])}
                pathOptions={{ color: '#38bdf8', weight: 3, opacity: 0.95, dashArray: '8 6' }} />)}
              {located.map((sighting, i) => {
                const color = i === 0 ? '#22c55e' : i === located.length - 1 ? '#f472b6' : '#38bdf8';
                return (
                  <CircleMarker key={sighting.id} center={[sighting.latitude, sighting.longitude]} radius={8}
                    pathOptions={{ color: '#0b1222', weight: 2, fillColor: color, fillOpacity: 1 }}>
                    <Tooltip direction="top" offset={[0, -8]} permanent={located.length <= 8}>{`${i + 1} · ${sighting.camera_id}`}</Tooltip>
                    <Popup>{sighting.camera_id} · {new Date(sighting.timestamp).toLocaleString()}</Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          ) : <EmptyState icon={MapPin} title="No camera locations">These sightings come from cameras without recorded coordinates.</EmptyState>}
        </div>
        <ol className="ev-timeline">
          {journey.sightings.map((item, i) => (
            <li key={item.id} className="ev-timeline__item anim-in" style={{ '--i': i }}>
              <span className={`ev-timeline__dot ${i === 0 ? 'is-first' : i === journey.sightings.length - 1 ? 'is-last' : ''}`} aria-hidden="true">{i + 1}</span>
              <div className="ev-timeline__content">
                <div className="ev-timeline__head">
                  <strong className="mono">{item.camera_id}</strong>
                  <span className="muted">{item.timestamp ? fmtTime(item.timestamp) : 'Time unavailable'}</span>
                </div>
                <div className="ev-timeline__sub">
                  {item.seconds_since_previous != null
                    ? <Badge>+{durationLabel(item.seconds_since_previous)} after previous sighting</Badge>
                    : <Badge tone="success">First verified sighting</Badge>}
                  {item.latitude == null && <Badge tone="warning">Location unavailable</Badge>}
                </div>
              </div>
              {item.crop_image && <img className="ev-timeline__thumb" src={item.crop_image} alt={`Plate crop at ${item.camera_id}`} loading="lazy" />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function Evidence() {
  const [search] = useSearchParams();
  const [form, setForm] = useState(() => initial(search));
  const [filters, setFilters] = useState(() => initial(search));
  const [skip, setSkip] = useState(0);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [journey, setJourney] = useState(null);
  const [journeyBusy, setJourneyBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ skip, limit: PAGE });
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, ['start', 'end'].includes(key) ? new Date(value).toISOString() : value);
    });
    request(`/api/v1/evidence?${params}`).then(result => { if (active) { setData(result); setError(''); } })
      .catch(err => { if (active) setError(typeof err.data?.detail === 'string' ? err.data.detail : 'Unable to load evidence.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, skip]);
  async function showJourney(plate, source) {
    setJourneyBusy(true); setError('');
    try { setJourney(await request(`/api/v1/evidence/journey?plate=${encodeURIComponent(plate)}&source=${encodeURIComponent(source || 'real')}`)); }
    catch { setError('Unable to load verified journey.'); }
    finally { setJourneyBusy(false); }
  }
  const page = Math.floor(skip / PAGE) + 1;
  const pages = Math.max(1, Math.ceil(data.total / PAGE));
  const pager = (
    <div className="ev-pager">
      <button type="button" className="btn btn--sm" disabled={!skip || loading} onClick={() => { setLoading(true); setSkip(Math.max(0, skip - PAGE)); }}>
        <ChevronLeft size={14} aria-hidden="true" />Previous
      </button>
      <span className="mono muted">Page {page} / {pages}</span>
      <button type="button" className="btn btn--sm" disabled={skip + PAGE >= data.total || loading} onClick={() => { setLoading(true); setSkip(skip + PAGE); }}>
        Next<ChevronRight size={14} aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div className="page evidence-page">
      <PageHeader eyebrow="Investigation" title="Vehicle evidence search"
        description="Search recorded detections and compare source images. Verified plates are human-reviewed readings; original OCR is always retained."
        actions={!loading && <Badge tone="accent" dot>{fmtNumber(data.total)} matching detections</Badge>} />

      <form className="toolbar ev-toolbar anim-fade" role="search" onSubmit={event => { event.preventDefault(); setLoading(true); setSkip(0); setFilters({ ...form }); setJourney(null); }}>
        {TEXT_FIELDS.map(([key, label, placeholder]) => (
          <div className="field" key={key}>
            <label htmlFor={`ev-${key}`}>{label}</label>
            <input id={`ev-${key}`} className="input" aria-label={label} placeholder={placeholder} maxLength={key === 'camera' ? 100 : 40}
              value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} />
          </div>
        ))}
        {[['start', 'From'], ['end', 'To']].map(([key, label]) => (
          <div className="field" key={key}>
            <label htmlFor={`ev-${key}`}>{label}</label>
            <input id={`ev-${key}`} className="input" aria-label={label} type="datetime-local" value={form[key]}
              onChange={event => setForm({ ...form, [key]: event.target.value })} />
          </div>
        ))}
        <div className="field">
          <label htmlFor="ev-verification">Verification</label>
          <select id="ev-verification" className="select" aria-label="Verification" value={form.verification} onChange={e => setForm({ ...form, verification: e.target.value })}>
            {['verified', 'pending', 'unreadable', 'all'].map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ev-source">Data source</label>
          <select id="ev-source" className="select" aria-label="Data source" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>
            <option value="">All sources</option><option value="real">real</option><option value="demo">demo</option>
          </select>
        </div>
        <button className="btn btn--primary ev-submit" disabled={loading}><Search size={16} aria-hidden="true" />Search evidence</button>
      </form>

      {error && <Notice tone="danger">{error}</Notice>}

      {loading ? (
        <div className="ev-grid" role="status" aria-label="Loading evidence">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="card card--flush ev-card">
              <Skeleton height={120} style={{ borderRadius: 0 }} />
              <div className="ev-card__body"><Skeleton height={26} width="70%" /><Skeleton height={8} /><Skeleton height={14} width="55%" /></div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="ev-resultbar">
            <p className="text-2"><strong className="mono">{fmtNumber(data.total)}</strong> detections match these filters.</p>
            {data.total > PAGE && pager}
          </div>
          {data.items.length === 0
            ? <Card><EmptyState icon={FileSearch} title="No evidence found">Try a shorter plate fragment, a different verification state or a wider time range.</EmptyState></Card>
            : <div className="ev-grid">{data.items.map((item, i) => <EvidenceCard key={item.id} item={item} index={i} journeyBusy={journeyBusy} onJourney={showJourney} />)}</div>}
          {data.total > PAGE && <div className="ev-resultbar ev-resultbar--end">{pager}</div>}
        </>
      )}

      {journeyBusy && <div className="card ev-journey-loading" role="status"><span className="spinner" aria-hidden="true" />Loading verified journey…</div>}
      {journey && <Journey journey={journey} onClose={() => setJourney(null)} />}
    </div>
  );
}
