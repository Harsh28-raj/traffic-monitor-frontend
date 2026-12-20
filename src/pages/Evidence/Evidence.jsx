import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { request } from '../../api/client';
import './Evidence.css';

const initial = search => ({ plate: search.get('plate') || '', camera: search.get('camera') || '',
  vehicle_type: '', source: '', verification: 'verified', start: '', end: '' });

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
    const params = new URLSearchParams({ skip, limit: 20 });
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
  const located = journey?.sightings.filter(s => s.latitude != null && s.longitude != null) || [];
  return <section className="evidence-page">
    <h1>Vehicle evidence search</h1>
    <p>Search recorded detections and compare source images. Verified plates are reviewed readings.</p>
    <form className="evidence-filters" onSubmit={event => { event.preventDefault(); setLoading(true); setSkip(0); setFilters({ ...form }); setJourney(null); }}>
      {[['plate', 'Plate'], ['camera', 'Camera ID'], ['vehicle_type', 'Vehicle type'], ['start', 'From'], ['end', 'To']].map(([key, label]) =>
        <label key={key}>{label}<input aria-label={label} type={['start', 'end'].includes(key) ? 'datetime-local' : 'text'}
          maxLength={key === 'camera' ? 100 : 40} value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })} /></label>)}
      <label>Verification<select aria-label="Verification" value={form.verification} onChange={e => setForm({ ...form, verification: e.target.value })}>
        {['verified', 'pending', 'unreadable', 'all'].map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label>Data source<select aria-label="Data source" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>
        <option value="">All sources</option><option value="real">real</option><option value="demo">demo</option>
      </select></label><button disabled={loading}>Search evidence</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {loading ? <p role="status">Loading evidence…</p> : <>
      <p>{data.total} detections match these filters.</p>
      <div className="evidence-results">{data.items.map(item => <article key={item.id}>
        <h2>{item.verified_plate || item.original_plate || 'No accepted plate'}</h2>
        {item.crop_image ? <img src={item.crop_image} alt={`Plate evidence ${item.id}`} /> : <p>No crop saved for this record.</p>}
        <p>{item.camera_id} · {item.timestamp ? new Date(item.timestamp).toLocaleString() : 'Time unavailable'}</p>
        <p>{item.vehicle_type || 'Vehicle'} · {item.source} · {item.review_status}</p>
        <p>Original OCR: {item.original_plate || 'Not accepted'} · Candidate: {item.candidate_text || 'None'}</p>
        <Link to={`/ocr-review?camera=${encodeURIComponent(item.camera_id)}`}>Open review queue</Link>
        {item.verified_plate && item.review_status === 'verified' && <button disabled={journeyBusy} onClick={() => showJourney(item.verified_plate, item.source)}>Verified sightings for {item.verified_plate}</button>}
      </article>)}</div>
      <div className="evidence-actions"><button disabled={!skip} onClick={() => { setLoading(true); setSkip(Math.max(0, skip - 20)); }}>Previous</button>
        <span>Page {Math.floor(skip / 20) + 1}</span><button disabled={skip + 20 >= data.total} onClick={() => { setLoading(true); setSkip(skip + 20); }}>Next</button></div>
    </>}
    {journey && <section className="evidence-journey">
      <h2>Verified sightings: {journey.plate} · {journey.source}</h2><p>{journey.basis}</p>
      {journey.limited && <p role="status">Only the first 200 sightings are shown.</p>}
      {located.length > 0 && <MapContainer key={`${journey.plate}:${journey.source}`} center={[located[0].latitude, located[0].longitude]} zoom={11} style={{ height: 340, zIndex: 0 }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {located.map(sighting => <CircleMarker key={sighting.id} center={[sighting.latitude, sighting.longitude]} radius={7}>
          <Popup>{sighting.camera_id} · {new Date(sighting.timestamp).toLocaleString()}</Popup>
        </CircleMarker>)}
        {journey.geojson.geometry.coordinates.map((segment, index) => <Polyline key={index} positions={segment.map(([lng, lat]) => [lat, lng])} />)}
      </MapContainer>}
      <ol>{journey.sightings.map(item => <li key={item.id}>{item.camera_id} · {item.timestamp ? new Date(item.timestamp).toLocaleString() : 'Time unavailable'}
        {item.seconds_since_previous != null && ` · ${(item.seconds_since_previous / 60).toFixed(1)} minutes after previous sighting`}
        {item.latitude == null && ' · Location unavailable'}
      </li>)}</ol>
    </section>}
  </section>;
}
