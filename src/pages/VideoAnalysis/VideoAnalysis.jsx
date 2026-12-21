import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import {
  Upload, Film, Play, RefreshCw,
  ChevronRight, CheckCircle2, XCircle, Loader2,
  AlertTriangle, Hash, Eye, BarChart2, Cpu, ListChecks, ScanLine, Car, Type, Layers,
} from 'lucide-react';
import { processVideo, getVideoProcessingJob } from '../../api/ml';
import { describeApiError } from '../../api/client';
import { getHealth } from '../../api/health';
import { PageHeader } from '../../components/ui';
import MlUnavailableNotice from './MlUnavailableNotice';
import './VideoAnalysis.css';

// ─── Constants ────────────────────────────────────────────────────────────────

const POLL_INTERVAL_MS = 2000;
const TERMINAL_STATUSES = new Set(['completed', 'failed', 'cancelled', 'error']);

const DEMO_CAMERAS = ['CAM_01', 'CAM_02', 'CAM_03', 'CAM_04', 'CAM_05',
                      'CAM_06', 'CAM_07', 'CAM_08'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtBytes = (b) => {
  if (!b) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const fmtMs = (ms) => {
  if (ms == null) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
};

const fmtPct = (v) => (v == null ? '—' : `${(Number(v) * 100).toFixed(1)}%`);

const fmtTs = (iso) => {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleString(); } catch { return iso; }
};

const pct = (v) => (v == null ? null : Math.round(Number(v) * 100));

// ─── Status timeline step ────────────────────────────────────────────────────

const TimelineStep = ({ label, state }) => (
  <div className={`va-timeline-step va-step--${state}`}>
    <div className="va-step-dot">
      {state === 'done'    && <CheckCircle2 size={14} />}
      {state === 'active'  && <Loader2 size={14} className="va-spin" />}
      {state === 'failed'  && <XCircle size={14} />}
      {state === 'pending' && <div className="va-dot-inner" />}
    </div>
    <span className="va-step-label">{label}</span>
  </div>
);

// ─── Stat tile ────────────────────────────────────────────────────────────────

const ResultStat = ({ label, value, accent }) => (
  <div className={`va-stat-tile ${accent ? `va-stat--${accent}` : ''}`}>
    <div className="va-stat-val">{value ?? '—'}</div>
    <div className="va-stat-lbl">{label}</div>
  </div>
);

// ─── Track observation row ───────────────────────────────────────────────────

const ObservationRow = ({ obs }) => (
  <div className="va-obs-row">
    {obs.frame_number != null && <span className="va-obs-cell">Frame {obs.frame_number}</span>}
    {obs.timestamp    != null && <span className="va-obs-cell">{fmtTs(obs.timestamp)}</span>}
    {obs.detector_confidence != null && (
      <span className="va-obs-cell">Det: {fmtPct(obs.detector_confidence)}</span>
    )}
    {obs.ocr_text      != null && <span className="va-obs-cell va-obs-plate mono">{obs.ocr_text}</span>}
    {obs.ocr_confidence != null && (
      <span className="va-obs-cell">OCR: {fmtPct(obs.ocr_confidence)}</span>
    )}
    {obs.quality_score  != null && (
      <span className="va-obs-cell">Q: {fmtPct(obs.quality_score)}</span>
    )}
  </div>
);

// ─── Track card ───────────────────────────────────────────────────────────────

const TrackCard = ({ track }) => {
  const [expanded, setExpanded] = useState(false);
  const observations = track.plate?.observations ?? [];
  const v = track.vehicle ?? {};
  const p = track.plate   ?? {};

  return (
    <div className="va-track-card">
      <div className="va-track-header" onClick={() => setExpanded(e => !e)}>
        <div className="va-track-id">
          <Hash size={13} />
          <span>{track.track_id ?? '—'}</span>
        </div>

        <div className="va-track-meta">
          <span className="va-track-cam">{track.camera_id || '—'}</span>
          <span className="va-track-sep">·</span>
          <span className="va-track-ts">{fmtTs(track.timestamp)}</span>
        </div>

        <div className="va-track-vehicle">
          <span className="va-track-vtype">{v.type || 'Vehicle'}</span>
          {v.color && <span className="va-track-color">{v.color}</span>}
          {(v.make || v.model) && (
            <span className="va-track-makemodel">
              {[v.make, v.model].filter(Boolean).join(' ')}
            </span>
          )}
          {v.confidence != null && (
            <span className="va-track-conf">{fmtPct(v.confidence)}</span>
          )}
        </div>

        <div className="va-track-plate">
          {p.crop_image && <img src={p.crop_image} alt="Detected plate crop" style={{ width: 140, maxHeight: 72, objectFit: 'contain' }} />}
          {p.text
            ? <span className="plate">{p.text}</span>
            : <span className="va-plate-none">{p.status === 'needs_review'
                ? `Needs review${p.candidate_text ? `: ${p.candidate_text}` : ''}`
                : 'No plate read'}</span>}
          {p.confidence != null && (
            <span className="va-plate-conf" title="OCR score, not an accuracy guarantee">{fmtPct(p.confidence)} · {p.support ?? '?'} reads</span>
          )}
        </div>

        {observations.length > 0 && (
          <button
            type="button"
            className="va-track-expand"
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse observations' : 'Expand observations'}
          >
            <ChevronRight size={14} className={expanded ? 'va-chevron-open' : ''} />
            <span>{observations.length} obs</span>
          </button>
        )}
      </div>

      {expanded && observations.length > 0 && (
        <div className="va-track-obs">
          <div className="va-obs-header">Observations</div>
          {observations.map((obs, i) => (
            <ObservationRow key={i} obs={obs} />
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Result dashboard ─────────────────────────────────────────────────────────

const ResultDashboard = ({ result, jobId }) => {
  if (!result) return null;

  const tracks = Array.isArray(result.tracks) ? result.tracks : [];
  const detectedPlates = Array.isArray(result.detected_plates)
    ? result.detected_plates : [];

  return (
    <div className="va-result">
      {/* Hero — best plate */}
      {result.best_plate && (
        <div className="va-best-plate">
          <div className="va-best-plate-label">Best Detected Plate</div>
          <div className="plate va-best-plate-text">{result.best_plate}</div>
        </div>
      )}

      {/* All detected plates */}
      {detectedPlates.length > 0 && (
        <div className="va-detected-plates">
          <div className="va-section-title">
            <Eye size={14} /> Detected Plates ({detectedPlates.length})
          </div>
          <div className="va-plates-row">
            {detectedPlates.map((pl, i) => (
              <span key={i} className="plate">{pl}</span>
            ))}
          </div>
        </div>
      )}

      {/* Stats grid */}
      <div className="va-stats-grid">
        <ResultStat label="Frames Total"              value={result.frames_total} />
        <ResultStat label="Frames Processed"          value={result.frames_processed} />
        <ResultStat label="Tracks Processed"          value={result.tracks_processed} />
        <ResultStat label="Detection Attempts"        value={result.plate_detection_attempts} />
        <ResultStat label="Plate Observations"        value={result.plate_observations} />
        <ResultStat label="OCR Attempts"              value={result.ocr_attempts} />
        <ResultStat label="OCR Successes"             value={result.ocr_successes} />
        <ResultStat label="Total Processing Time"     value={fmtMs(result.total_processing_ms)} accent="time" />
      </div>

      {/* Job / camera meta */}
      <div className="va-job-meta">
        <div className="va-job-meta-row">
          <span className="va-jm-key">Job ID</span>
          <span className="va-jm-val va-mono">{result.job_id || jobId}</span>
        </div>
        <div className="va-job-meta-row">
          <span className="va-jm-key">Camera ID</span>
          <span className="va-jm-val">{result.camera_id || '—'}</span>
        </div>
        <div className="va-job-meta-row">
          <span className="va-jm-key">Result Status</span>
          <span className={`va-jm-val va-jm-status--${result.status}`}>
            {result.status || '—'}
          </span>
        </div>
      </div>

      {/* Tracks */}
      {tracks.length > 0 && (
        <div className="va-tracks-section">
          <div className="va-section-title">
            <BarChart2 size={14} /> Vehicle Tracks ({tracks.length})
          </div>
          <div className="va-tracks-header">
            <span>Track ID</span>
            <span>Camera · Time</span>
            <span>Vehicle</span>
            <span>Plate</span>
            <span></span>
          </div>
          <div className="va-tracks-list">
            {tracks.map((t, i) => <TrackCard key={t.track_id ?? i} track={t} />)}
          </div>
        </div>
      )}

      {tracks.length === 0 && (
        <div className="va-no-tracks">No vehicle tracks detected.</div>
      )}
    </div>
  );
};

// ─── Main page ────────────────────────────────────────────────────────────────

const VideoAnalysis = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedJob = searchParams.get('job');
  // Upload form
  const [file, setFile]             = useState(null);
  const [cameraId, setCameraId]     = useState('CAM_01');
  const [dragOver, setDragOver]     = useState(false);
  const fileInputRef                = useRef(null);

  // Job lifecycle
  const [phase, setPhase]           = useState(() => (requestedJob || localStorage.getItem('anpr:last-video-job')) ? 'processing' : 'idle');
  // phases: idle | uploading | processing | completed | failed

  const [jobId, setJobId]           = useState(() => requestedJob || localStorage.getItem('anpr:last-video-job'));
  const [jobMsg, setJobMsg]         = useState(null);
  const [jobResult, setJobResult]   = useState(null);
  const [jobError, setJobError]     = useState(null);
  const [progress, setProgress]     = useState(null);

  // Upload error (distinct from job error)
  const [uploadError, setUploadError] = useState(null);
  // Backend reported that ML is disabled on this deployment
  const [mlDisabled, setMlDisabled] = useState(false);

  // Say so before the user picks a file, not after a failed upload.
  useEffect(() => {
    let active = true;
    getHealth().then((h) => { if (active && h?.ml_enabled === false) setMlDisabled(true); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const pollRef = useRef(null);

  // Stop polling helper
  const stopPolling = useCallback(() => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  // ── Start polling ──────────────────────────────────────────────────────────

  const startPolling = useCallback((id) => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const data = await getVideoProcessingJob(id);
        const p = pct(data.progress);
        setProgress(p);

        if (TERMINAL_STATUSES.has(data.status)) {
          stopPolling();
          if (data.status === 'completed') {
            setJobResult(data.result ?? null);
            setJobError(data.error ?? null);
            setPhase('completed');
          } else {
            setJobError(data.error || `Job ${data.status}.`);
            setPhase('failed');
          }
        }
      } catch {
        stopPolling();
        setJobError('Lost connection while polling job status.');
        setPhase('failed');
      }
    }, POLL_INTERVAL_MS);
  }, [stopPolling]);

  // When the ?job= URL parameter changes while mounted, switch to that job
  // during render (initial state already covers the first render).
  const [trackedJob, setTrackedJob] = useState(requestedJob);
  if (trackedJob !== requestedJob) {
    setTrackedJob(requestedJob);
    const saved = requestedJob || localStorage.getItem('anpr:last-video-job');
    if (saved) { setJobId(saved); setPhase('processing'); }
  }

  useEffect(() => {
    const saved = requestedJob || localStorage.getItem('anpr:last-video-job');
    if (saved) startPolling(saved);
    return stopPolling;
  }, [startPolling, stopPolling, requestedJob]);


  // ── Submit ─────────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!file)     { setUploadError('Please select a video file.'); return; }
    if (!cameraId) { setUploadError('Please enter a Camera ID.'); return; }

    stopPolling();
    setUploadError(null);
    setJobId(null);
    setJobMsg(null);
    setJobResult(null);
    setJobError(null);
    setProgress(null);
    setPhase('uploading');

    try {
      const res = await processVideo({ file, cameraId });
      localStorage.setItem('anpr:last-video-job', res.job_id);
      setSearchParams({ job: res.job_id });
      setJobId(res.job_id);
      setJobMsg(res.message || 'Video processing started.');
      setPhase('processing');
      startPolling(res.job_id);
    } catch (err) {
      setMlDisabled(err?.kind === 'ml-disabled');
      setUploadError(describeApiError(err, 'Upload failed. Check file format and backend connectivity.'));
      setPhase('idle');
    }
  };

  // ── File helpers ───────────────────────────────────────────────────────────

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (f) { setFile(f); setUploadError(null); }
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) { setFile(f); setUploadError(null); }
  };

  const handleReset = () => {
    setSearchParams({});
    localStorage.removeItem('anpr:last-video-job');
    stopPolling();
    setFile(null); setCameraId('CAM_01');
    setPhase('idle'); setJobId(null); setJobMsg(null);
    setJobResult(null); setJobError(null); setProgress(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ── Timeline state ─────────────────────────────────────────────────────────

  const stepState = (step) => {
    if (phase === 'idle')       return step === 'upload' ? 'pending' : 'pending';
    if (phase === 'uploading')  return step === 'upload' ? 'active'  : 'pending';
    if (phase === 'processing') {
      if (step === 'upload')    return 'done';
      if (step === 'process')   return 'active';
      return 'pending';
    }
    if (phase === 'completed') {
      if (step === 'complete')  return 'done';
      return 'done';
    }
    if (phase === 'failed') {
      if (step === 'upload')    return phase === 'uploading' ? 'failed' : 'done';
      return 'failed';
    }
    return 'pending';
  };

  const busy = phase === 'uploading' || phase === 'processing';

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="page va-page">
      <PageHeader
        eyebrow="Analysis pipeline"
        title="Video analysis"
        description="Upload traffic footage for vehicle detection, tracking and number-plate recognition."
        actions={<>
          <Link to="/processing" className="btn"><ListChecks size={16} aria-hidden="true" /> Processing queue</Link>
          {(phase !== 'idle') && (
            <button type="button" className="btn" onClick={handleReset} disabled={busy}>
              <RefreshCw size={16} aria-hidden="true" />
              New analysis
            </button>
          )}
        </>}
      />

      {mlDisabled && <MlUnavailableNotice />}

      <div className="va-layout">
        {/* ── Left: Upload + Job status panel ── */}
        <section className="card va-panel anim-in" style={{ '--i': 0 }} aria-label="Upload video">
          <h2 className="card-title"><Upload size={18} aria-hidden="true" /> Upload footage</h2>

          {/* File drop zone */}
          <div
            className={`va-dropzone ${dragOver ? 'va-dropzone--over' : ''} ${file ? 'va-dropzone--has-file' : ''} ${busy ? 'va-dropzone--disabled' : ''}`}
            onDragOver={(e) => { e.preventDefault(); if (!busy) setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={busy ? undefined : handleDrop}
            onClick={() => !busy && fileInputRef.current?.click()}
            role="button"
            tabIndex={busy ? -1 : 0}
            aria-label="Drop video file or click to browse"
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !busy && (e.preventDefault(), fileInputRef.current?.click())}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*,.mp4,.avi,.mov,.mkv,.webm"
              className="va-file-input"
              onChange={handleFileChange}
              disabled={busy}
              aria-label="Select video file"
            />

            {file ? (
              <div className="va-file-info">
                <span className="va-file-icon" aria-hidden="true"><Film size={22} /></span>
                <div className="va-file-text">
                  <div className="va-file-name">{file.name}</div>
                  <div className="va-file-size mono">{fmtBytes(file.size)} · click to change</div>
                </div>
                <CheckCircle2 size={18} className="va-file-ok" aria-hidden="true" />
              </div>
            ) : (
              <div className="va-dropzone-prompt">
                <span className="va-upload-icon" aria-hidden="true"><Upload size={24} /></span>
                <p className="va-dz-main">Drop a video file here</p>
                <p className="va-dz-sub">or click to browse · MP4, AVI, MOV, MKV, WebM</p>
              </div>
            )}
          </div>
          <p className="va-dz-limits">Default limits: 250 MB, 10 minutes and 18,000 decoded frames. Longer footage needs a smaller sample or adjusted server limits.</p>

          {/* Camera ID */}
          <div className="field">
            <label htmlFor="va-camera-id">Camera ID</label>
            <select
              id="va-camera-id"
              className="select"
              value={cameraId}
              onChange={e => setCameraId(e.target.value)}
              disabled={busy}
              aria-label="Select camera ID"
            >
              {DEMO_CAMERAS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span className="field__hint">Sent as the <code className="mono">camera_id</code> query parameter</span>
          </div>

          {/* Upload error */}
          {uploadError && !mlDisabled && (
            <div className="notice notice--danger" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <div>{uploadError}</div>
            </div>
          )}
          {uploadError && mlDisabled && (
            <div className="notice notice--info" role="status">
              <Cpu size={16} aria-hidden="true" />
              <div>{uploadError}</div>
            </div>
          )}

          {/* Submit */}
          <button
            type="button"
            className="btn btn--primary btn--block va-submit-btn"
            onClick={handleSubmit}
            disabled={busy || !file}
            aria-busy={busy}
          >
            {busy
              ? <><Loader2 size={16} className="va-spin" aria-hidden="true" /> {phase === 'uploading' ? 'Uploading…' : 'Processing…'}</>
              : <><Play size={16} aria-hidden="true" /> Process video</>}
          </button>

          {/* Status timeline */}
          <div className="va-timeline" aria-label="Processing status">
            <TimelineStep label="Upload"     state={stepState('upload')} />
            <div className="va-timeline-line" />
            <TimelineStep label="Processing" state={stepState('process')} />
            <div className="va-timeline-line" />
            <TimelineStep label={phase === 'failed' ? 'Failed' : 'Completed'} state={stepState('complete')} />
          </div>

          {/* Job ID + backend message */}
          {jobId && (
            <dl className="kv va-job-info">
              <dt>Job ID</dt><dd className="mono">{jobId}</dd>
              {jobMsg && <><dt>Status</dt><dd>{jobMsg}</dd></>}
            </dl>
          )}

          {/* Processing progress */}
          {phase === 'processing' && (
            <div className="va-progress-wrap" aria-live="polite" aria-label="Processing progress">
              {progress != null ? (
                <>
                  <div className="va-progress-bar-track">
                    <div className="va-progress-bar-fill" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="va-progress-pct mono">{progress}%</span>
                </>
              ) : (
                <div className="va-progress-bar-track">
                  <div className="va-progress-indeterminate" />
                </div>
              )}
            </div>
          )}

          {/* Job-level error */}
          {jobError && (
            <div className="notice notice--danger" role="alert">
              <XCircle size={16} aria-hidden="true" />
              <div>{jobError}</div>
            </div>
          )}
        </section>

        {/* ── Right: Results ── */}
        <section className="card va-results-panel anim-in" style={{ '--i': 1 }} aria-label="Analysis results">
          {phase === 'idle' && (
            <div className="va-results-empty">
              <span className="va-empty-icon" aria-hidden="true"><Cpu size={28} /></span>
              <h3>No analysis yet</h3>
              <p>Upload a video and click Process video to begin. Each job runs through these stages:</p>
              <ol className="va-pipeline">
                <li><span aria-hidden="true"><Layers size={16} /></span><strong>Decode</strong><small>Sample frames</small></li>
                <li><span aria-hidden="true"><Car size={16} /></span><strong>Detect &amp; track</strong><small>Vehicles across frames</small></li>
                <li><span aria-hidden="true"><ScanLine size={16} /></span><strong>Locate plates</strong><small>Per tracked vehicle</small></li>
                <li><span aria-hidden="true"><Type size={16} /></span><strong>OCR</strong><small>Best reading per track</small></li>
              </ol>
            </div>
          )}

          {(phase === 'uploading' || phase === 'processing') && (
            <div className="va-results-empty">
              <span className="va-empty-icon va-empty-icon--busy" aria-hidden="true"><Loader2 size={28} className="va-spin" /></span>
              <h3>{phase === 'uploading' ? 'Uploading video…' : 'Analysing video…'}</h3>
              <p>Results will appear here when the job completes.</p>
            </div>
          )}

          {phase === 'failed' && !jobResult && (
            <div className="va-results-empty va-results-empty--error">
              <span className="va-empty-icon va-empty-icon--error" aria-hidden="true"><XCircle size={28} /></span>
              <h3>Analysis failed</h3>
              <p>{jobError || 'An error occurred during processing.'}</p>
              <button type="button" className="btn" onClick={handleReset}>
                <RefreshCw size={14} aria-hidden="true" /> Try again
              </button>
            </div>
          )}

          {phase === 'completed' && jobResult && (
            <ResultDashboard result={jobResult} jobId={jobId} />
          )}
        </section>
      </div>
    </div>
  );
};

export default VideoAnalysis;
