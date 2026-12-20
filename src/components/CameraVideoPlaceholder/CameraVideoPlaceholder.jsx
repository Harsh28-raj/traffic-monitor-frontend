import React, { useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { VideoOff, ScanLine, Loader2, CheckCircle2, XCircle, AlertTriangle, ExternalLink } from 'lucide-react';
import './CameraVideoPlaceholder.css';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtMs = (ms) => {
  if (ms == null) return '—';
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;
};

const fmtPct = (v) =>
  v == null ? null : `${(Number(v) * 100).toFixed(1)}%`;

const fmtTs = (iso) => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return iso; }
};

// ─── Phase label ──────────────────────────────────────────────────────────────

const PHASE_LABELS = {
  idle:       'Ready to analyse',
  uploading:  'Uploading video…',
  processing: 'Processing video…',
  completed:  'Analysis completed',
  failed:     'Analysis failed',
};

// ─── Per-camera result panel ──────────────────────────────────────────────────

const AnalysisResult = ({ result, jobId }) => {
  const navigate   = useNavigate();
  const tracks     = Array.isArray(result?.tracks)           ? result.tracks           : [];
  const plates     = Array.isArray(result?.detected_plates)  ? result.detected_plates  : [];

  const viewTrajectory = (plateText) => {
    navigate(`/vehicles?plate=${encodeURIComponent(plateText)}`);
  };

  return (
    <div className="cvp-result">
      {/* Summary row */}
      <div className="cvp-result-summary">
        {result?.best_plate && (
          <div className="cvp-best-plate">
            <span className="cvp-bp-label">Best Plate</span>
            <span className="cvp-bp-text">{result.best_plate}</span>
          </div>
        )}
        {tracks.some(t => t.plate?.status === 'needs_review') && (
          <p className="cvp-ocr-review">Some plate readings need review. Conflicting or unclear readings are not used as vehicle identities.</p>
        )}
        <div className="cvp-stat-row">
          <span className="cvp-stat"><strong>{result?.frames_processed ?? '—'}</strong> frames</span>
          <span className="cvp-stat"><strong>{result?.ocr_successes ?? '—'}</strong> OCR hits</span>
          <span className="cvp-stat"><strong>{result?.tracks_processed ?? '—'}</strong> tracks</span>
          <span className="cvp-stat">{fmtMs(result?.total_processing_ms)}</span>
        </div>
        {plates.length > 0 && (
          <div className="cvp-plates-row">
            {plates.map((p, i) => (
              <span key={i} className="cvp-plate-chip">{p}</span>
            ))}
          </div>
        )}
      </div>

      {/* Tracks */}
      {tracks.length > 0 ? (
        <div className="cvp-tracks">
          <div className="cvp-tracks-label">Vehicles Detected</div>
          {tracks.map((t, i) => {
            const v         = t.vehicle ?? {};
            const p         = t.plate   ?? {};
            const hasPlate  = !!p.text;
            return (
              <div key={t.track_id ?? i} className="cvp-track-row">
                <div className="cvp-track-info">
                  <span className="cvp-track-type">{v.type || 'Vehicle'}</span>
                  {v.confidence != null && (
                    <span className="cvp-track-conf">{fmtPct(v.confidence)}</span>
                  )}
                  {v.color && <span className="cvp-track-detail">{v.color}</span>}
                  {(v.make || v.model) && (
                    <span className="cvp-track-detail">
                      {[v.make, v.model].filter(Boolean).join(' ')}
                    </span>
                  )}
                </div>
                <div className="cvp-track-plate-wrap">
                  {p.crop_image && <img className="cvp-plate-crop" src={p.crop_image} alt="Detected plate crop" />}
                  {hasPlate ? (
                    <>
                      <span className="cvp-track-plate">{p.text}</span>
                      {p.confidence != null && (
                        <span className="cvp-track-plate-conf" title="OCR score, not an accuracy guarantee">{fmtPct(p.confidence)} · {p.support ?? '?'} reads</span>
                      )}
                      <button
                        className="cvp-traj-btn"
                        onClick={() => viewTrajectory(p.text)}
                        title={`View trajectory for ${p.text}`}
                      >
                        <ExternalLink size={11} />
                        Trajectory
                      </button>
                    </>
                  ) : (
                    <span className="cvp-no-plate">
                      {p.status === 'needs_review'
                        ? `Needs review${p.candidate_text ? `: ${p.candidate_text}` : ''}`
                        : 'No plate read'}
                    </span>
                  )}
                </div>
                <span className="cvp-track-ts">{fmtTs(t.timestamp)}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="cvp-no-vehicles">No vehicles detected in this clip.</p>
      )}

      <div className="cvp-job-id">Job: <span className="cvp-mono">{result?.job_id || jobId}</span></div>
    </div>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────

const CameraVideoPlaceholder = ({
  cameraId,
  status    = 'online',
  location,
  detections = [],
  isDemo    = false,    // true → local demo video, label as "Demo Feed"
  videoSrc  = null,
  hideDetails = false,

  // Per-card analysis state (driven by LiveFeed)
  jobState  = null,     // { phase, jobId, progress, error, result }
  onAnalyze = null,     // () => void  — called when Analyze button clicked
}) => {
  const videoRef = useRef(null);

  // Keep demo video looping continuously
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    const resume = () => { vid.play().catch(() => {}); };
    vid.addEventListener('ended', resume);
    vid.addEventListener('pause', resume);
    vid.play().catch(() => {});

    return () => {
      vid.removeEventListener('ended', resume);
      vid.removeEventListener('pause', resume);
    };
  }, [videoSrc]);

  const isOnline  = status === 'online' || status === 'degraded' || status === 'active';
  const phase     = jobState?.phase  ?? 'idle';
  const busy      = phase === 'uploading' || phase === 'processing';
  const progress  = jobState?.progress ?? null; // 0–100 or null

  return (
    <div className={`camera-placeholder-card ${status}`}>

      {/* ── Video area ─────────────────────────────────────────── */}
      <div className="video-container">
        {videoSrc ? (
          <video
            ref={videoRef}
            className="demo-video"
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
          />
        ) : !isOnline ? (
          <div className="video-offline-state">
            <VideoOff size={48} />
            <p>NO SIGNAL</p>
            <span className="sub-status">Video Feed Unavailable</span>
          </div>
        ) : (
          <div className="video-online-placeholder" />
        )}

        {/* Demo Feed badge — replaces LIVE when it's a local file */}
        {isDemo && videoSrc && (
          <div className="demo-badge" aria-label="Demo feed — not a live stream">
            DEMO FEED
          </div>
        )}

        {/* Analyze button — overlay on video */}
        {isDemo && onAnalyze && (
          <button
            className={`cvp-analyze-btn ${busy ? 'cvp-analyze-btn--busy' : ''}`}
            onClick={busy ? undefined : onAnalyze}
            disabled={busy}
            aria-label={busy ? 'Analysis in progress' : `Analyse ${cameraId}`}
            title={busy ? 'Analysis in progress' : 'Analyse this demo feed'}
          >
            {busy
              ? <Loader2 size={14} className="cvp-spin" />
              : <ScanLine size={14} />}
            {busy ? (phase === 'uploading' ? 'Uploading…' : 'Processing…') : 'Analyse Feed'}
          </button>
        )}
      </div>

      {/* ── Card footer ────────────────────────────────────────── */}
      {!hideDetails && (
        <div className="camera-details">
          <div className="camera-header">
            <div className="camera-header-left">
              <h4>{cameraId}</h4>
              <span className="cam-location">{location}</span>
            </div>
            <span className={`status-badge ${isDemo ? 'demo' : (status || 'offline')}`}>
              <span className="status-dot" />
              {isDemo ? 'DEMO' : (status || 'UNKNOWN').toUpperCase()}
            </span>
          </div>

          {/* Phase status line */}
          {isDemo && (
            <div className={`cvp-phase-row cvp-phase--${phase}`}>
              {phase === 'completed' && <CheckCircle2 size={12} />}
              {phase === 'failed'    && <XCircle      size={12} />}
              {busy                  && <Loader2 size={12} className="cvp-spin" />}
              {phase === 'idle'      && <ScanLine size={12} />}
              <span>{PHASE_LABELS[phase] ?? phase}</span>

              {/* Progress bar */}
              {phase === 'processing' && (
                <div className="cvp-progress-track">
                  {progress != null
                    ? <div className="cvp-progress-fill" style={{ width: `${progress}%` }} />
                    : <div className="cvp-progress-indeterminate" />}
                </div>
              )}
            </div>
          )}

          {/* Job error */}
          {phase === 'failed' && jobState?.error && (
            <div className="cvp-error-msg">
              <AlertTriangle size={11} />
              <span>{jobState.error}</span>
            </div>
          )}
        </div>
      )}

      {/* ── Analysis result panel ───────────────────────────────── */}
      {phase === 'completed' && jobState?.result && (
        <AnalysisResult
          result={jobState.result}
          jobId={jobState.jobId}
          cameraId={cameraId}
        />
      )}
    </div>
  );
};

export default CameraVideoPlaceholder;
