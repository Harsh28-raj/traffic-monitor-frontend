import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Upload, Film, Camera, Play, RefreshCw, ChevronDown,
  ChevronRight, CheckCircle2, XCircle, Loader2,
  AlertTriangle, Hash, Eye, BarChart2, Cpu,
} from 'lucide-react';
import { processVideo, getVideoProcessingJob } from '../../api/ml';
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

const StatTile = ({ label, value, accent }) => (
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
    {obs.ocr_text      != null && <span className="va-obs-cell va-obs-plate">{obs.ocr_text}</span>}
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
            ? <span className="va-plate-text">{p.text}</span>
            : <span className="va-plate-none">{p.status === 'needs_review'
                ? `Needs review${p.candidate_text ? `: ${p.candidate_text}` : ''}`
                : 'No plate read'}</span>}
          {p.confidence != null && (
            <span className="va-plate-conf" title="OCR score, not an accuracy guarantee">{fmtPct(p.confidence)} · {p.support ?? '?'} reads</span>
          )}
        </div>

        {observations.length > 0 && (
          <button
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
          <div className="va-best-plate-text">{result.best_plate}</div>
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
              <span key={i} className="va-plate-chip">{pl}</span>
            ))}
          </div>
        </div>
      )}

      {/* Stats grid */}
      <div className="va-stats-grid">
        <StatTile label="Frames Total"              value={result.frames_total} />
        <StatTile label="Frames Processed"          value={result.frames_processed} />
        <StatTile label="Tracks Processed"          value={result.tracks_processed} />
        <StatTile label="Detection Attempts"        value={result.plate_detection_attempts} />
        <StatTile label="Plate Observations"        value={result.plate_observations} />
        <StatTile label="OCR Attempts"              value={result.ocr_attempts} />
        <StatTile label="OCR Successes"             value={result.ocr_successes} />
        <StatTile label="Total Processing Time"     value={fmtMs(result.total_processing_ms)} accent="time" />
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
      setUploadError(
        err?.data?.detail
          ? String(err.data.detail)
          : 'Upload failed. Check file format and backend connectivity.'
      );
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
    <div className="va-page">
      <div className="va-page-header">
        <div>
          <h1 className="va-title">Video Analysis</h1>
          <p className="va-sub">Upload a traffic video for AI plate detection and vehicle tracking</p>
        </div>
        {(phase !== 'idle') && (
          <button className="va-reset-btn" onClick={handleReset} disabled={busy}>
            <RefreshCw size={14} />
            New Analysis
          </button>
        )}
      </div>

      <div className="va-layout">
        {/* ── Left: Upload + Job status panel ── */}
        <div className="va-panel">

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
            onKeyDown={(e) => e.key === 'Enter' && !busy && fileInputRef.current?.click()}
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
                <Film size={28} className="va-file-icon" />
                <div>
                  <div className="va-file-name">{file.name}</div>
                  <div className="va-file-size">{fmtBytes(file.size)}</div>
                </div>
              </div>
            ) : (
              <div className="va-dropzone-prompt">
                <Upload size={32} className="va-upload-icon" />
                <p className="va-dz-main">Drop a video file here</p>
                <p className="va-dz-sub">or click to browse · MP4, AVI, MOV, MKV, WebM</p>
                <p className="va-dz-sub">Default limits: 250 MB, 10 minutes and 18,000 decoded frames. Longer footage needs a smaller sample or adjusted server limits.</p>
              </div>
            )}
          </div>

          {/* Camera ID */}
          <div className="va-field">
            <label className="va-label" htmlFor="va-camera-id">
              <Camera size={13} /> Camera ID
            </label>
            <div className="va-select-row">
              <select
                id="va-camera-id"
                className="va-select"
                value={cameraId}
                onChange={e => setCameraId(e.target.value)}
                disabled={busy}
                aria-label="Select camera ID"
              >
                {DEMO_CAMERAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <ChevronDown size={13} className="va-select-arrow" aria-hidden="true" />
            </div>
            <p className="va-field-hint">
              Sent as <code>camera_id</code> query parameter
            </p>
          </div>

          {/* Upload error */}
          {uploadError && (
            <div className="va-upload-error" role="alert">
              <AlertTriangle size={14} />
              {uploadError}
            </div>
          )}

          {/* Submit */}
          <button
            className="va-submit-btn"
            onClick={handleSubmit}
            disabled={busy || !file}
            aria-busy={busy}
          >
            {busy
              ? <><Loader2 size={16} className="va-spin" /> {phase === 'uploading' ? 'Uploading…' : 'Processing…'}</>
              : <><Play size={16} /> Process Video</>}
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
            <div className="va-job-info">
              <div className="va-job-row">
                <span className="va-job-key">Job ID</span>
                <span className="va-job-val va-mono">{jobId}</span>
              </div>
              {jobMsg && (
                <div className="va-job-row">
                  <span className="va-job-key">Status</span>
                  <span className="va-job-val">{jobMsg}</span>
                </div>
              )}
            </div>
          )}

          {/* Processing progress */}
          {phase === 'processing' && (
            <div className="va-progress-wrap" aria-live="polite" aria-label="Processing progress">
              {progress != null ? (
                <>
                  <div className="va-progress-bar-track">
                    <div className="va-progress-bar-fill" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="va-progress-pct">{progress}%</span>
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
            <div className="va-job-error" role="alert">
              <XCircle size={14} />
              {jobError}
            </div>
          )}
        </div>

        {/* ── Right: Results ── */}
        <div className="va-results-panel">
          {phase === 'idle' && (
            <div className="va-results-empty">
              <Cpu size={48} />
              <h3>No Analysis Yet</h3>
              <p>Upload a video and click Process Video to begin.</p>
            </div>
          )}

          {(phase === 'uploading' || phase === 'processing') && (
            <div className="va-results-empty">
              <Loader2 size={48} className="va-spin" />
              <h3>{phase === 'uploading' ? 'Uploading Video…' : 'Analysing Video…'}</h3>
              <p>Results will appear here when the job completes.</p>
            </div>
          )}

          {phase === 'failed' && !jobResult && (
            <div className="va-results-empty va-results-empty--error">
              <XCircle size={48} />
              <h3>Analysis Failed</h3>
              <p>{jobError || 'An error occurred during processing.'}</p>
              <button className="va-retry-btn" onClick={handleReset}>
                <RefreshCw size={14} /> Try Again
              </button>
            </div>
          )}

          {phase === 'completed' && jobResult && (
            <ResultDashboard result={jobResult} jobId={jobId} />
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoAnalysis;
