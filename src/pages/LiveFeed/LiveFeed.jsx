import StreamPreview from '../../components/StreamPreview';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize, Minimize, RefreshCw, Cctv, CheckCircle2, Film, Radio } from 'lucide-react';
import { PageHeader, StatTile, Notice } from '../../components/ui';
import CameraVideoPlaceholder from '../../components/CameraVideoPlaceholder/CameraVideoPlaceholder';
import { getCameras } from '../../api/cameras';
import { processVideo, getVideoProcessingJob } from '../../api/ml';
import { describeApiError } from '../../api/client';
import DEMO_CAMERAS from '../../config/demoCameras';
import './LiveFeed.css';

// ─── Constants ────────────────────────────────────────────────────────────────

const POLL_INTERVAL_MS   = 2000;
const TERMINAL_STATUSES  = new Set(['completed', 'failed', 'cancelled', 'error']);

/**
 * Initial per-camera job state shape.
 * Keyed by cameraId in the jobStates map.
 */
const makeInitialJobState = () => ({
  phase:    'idle',   // idle | uploading | processing | completed | failed
  jobId:    null,
  progress: null,     // 0–100 from backend, or null
  result:   null,
  error:    null,
});

// ─── LiveFeed ─────────────────────────────────────────────────────────────────

const LiveFeed = () => {
  // Backend camera list (for header stats / refresh)
  const [cameras, setCameras]   = useState([]);
  const [camLoading, setCamLoading] = useState(true);
  const [camError, setCamError] = useState(null);

  // Per-camera job states: { [cameraId]: jobState }
  const [jobStates, setJobStates] = useState(() =>
    Object.fromEntries(DEMO_CAMERAS.map(c => [c.cameraId, makeInitialJobState()]))
  );

  // Polling timers: { [cameraId]: intervalId }
  const pollRefs = useRef({});

  // Video-wall presentation state
  const [columns, setColumns] = useState(4);
  const [fullscreen, setFullscreen] = useState(false);
  const wallRef = useRef(null);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === wallRef.current && !!wallRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else wallRef.current?.requestFullscreen?.().catch(() => {});
  };

  // ── Cleanup all timers on unmount ────────────────────────────

  useEffect(() => {
    const refs = pollRefs.current;
    return () => { Object.values(refs).forEach(clearInterval); };
  }, []);

  // ── Load camera list ─────────────────────────────────────────

  // Fetch only: state updates happen in promise callbacks, so the mount
  // effect can call it directly (camLoading already starts as true).
  const fetchCameras = useCallback(() => getCameras()
    .then(data => { setCameras(Array.isArray(data) ? data : data?.cameras || []); setCamError(null); })
    .catch(() => setCamError('Failed to load camera list from backend.'))
    .finally(() => setCamLoading(false)), []);

  const loadCameras = useCallback(() => {
    setCamLoading(true);
    setCamError(null);
    return fetchCameras();
  }, [fetchCameras]);

  useEffect(() => {
    fetchCameras();
    const iv = setInterval(loadCameras, 30000);
    return () => clearInterval(iv);
  }, [fetchCameras, loadCameras]);

  // ── Per-camera state updater ─────────────────────────────────

  const updateJob = useCallback((cameraId, patch) => {
    setJobStates(prev => ({
      ...prev,
      [cameraId]: { ...prev[cameraId], ...patch },
    }));
  }, []);

  // ── Stop polling for one camera ──────────────────────────────

  const stopPolling = useCallback((cameraId) => {
    if (pollRefs.current[cameraId]) {
      clearInterval(pollRefs.current[cameraId]);
      delete pollRefs.current[cameraId];
    }
  }, []);

  // ── Start polling for one camera ─────────────────────────────

  const startPolling = useCallback((cameraId, jobId) => {
    stopPolling(cameraId);
    pollRefs.current[cameraId] = setInterval(async () => {
      try {
        const data = await getVideoProcessingJob(jobId);

        // progress comes back as 0–1 from backend; display as 0–100
        const pct = data.progress != null
          ? Math.round(Number(data.progress) * 100)
          : null;

        if (TERMINAL_STATUSES.has(data.status)) {
          stopPolling(cameraId);
          if (data.status === 'completed') {
            updateJob(cameraId, {
              phase:    'completed',
              progress: 100,
              result:   data.result ?? null,
              error:    data.error  ?? null,
            });
          } else {
            updateJob(cameraId, {
              phase: 'failed',
              error: data.error || `Job ${data.status}.`,
            });
          }
        } else {
          // Still processing — update progress if available
          updateJob(cameraId, { progress: pct });
        }
      } catch {
        stopPolling(cameraId);
        updateJob(cameraId, {
          phase: 'failed',
          error: 'Lost connection while polling job status.',
        });
      }
    }, POLL_INTERVAL_MS);
  }, [stopPolling, updateJob]);

  // ── Handle Analyze click for one camera ─────────────────────

  const handleAnalyze = useCallback(async (camera) => {
    const { cameraId, videoSrc } = camera;

    // Stop any existing poll for this camera
    stopPolling(cameraId);

    // Reset state for this camera only
    updateJob(cameraId, { ...makeInitialJobState(), phase: 'uploading' });

    try {
      // Fetch the local demo video as a Blob, then wrap in a File
      const response = await fetch(videoSrc);
      if (!response.ok) throw new Error('Could not load local demo video file.');
      const blob = await response.blob();
      const file = new File([blob], `${cameraId}_demo.mp4`, { type: blob.type || 'video/mp4' });

      // Submit — exact query params as specified
      const res = await processVideo({
        file,
        cameraId,
        processEveryFrame: true,
        maxFrames:         0,
        source:            'demo',
      });

      updateJob(cameraId, {
        phase: 'processing',
        jobId: res.job_id,
      });

      // Begin polling — never auto-resubmit on video loop
      startPolling(cameraId, res.job_id);
    } catch (err) {
      const msg = describeApiError(err, err?.message || 'Upload failed. Check backend connectivity.');
      updateJob(cameraId, { phase: 'failed', error: msg });
    }
  }, [stopPolling, updateJob, startPolling]);

  // ── Render ───────────────────────────────────────────────────

  // Registry cameras drive the wall; recorded clips exist for CAM_01–04 only.
  const clipFor = (id) => DEMO_CAMERAS.find(c => c.cameraId === id);
  const registry = [...cameras].sort((a, b) => String(a.camera_id).localeCompare(String(b.camera_id)));
  const tiles = registry.length
    ? registry.map(cam => ({ id: cam.camera_id, name: cam.name, area: cam.location, status: cam.status || 'offline', clip: clipFor(cam.camera_id) }))
    : DEMO_CAMERAS.map(c => ({ id: c.cameraId, name: c.displayName, area: null, status: 'online', clip: c }));
  const onlineCount = cameras.filter(c => c.status === 'online' || c.status === 'active').length;
  const streams = cameras.filter(camera => camera.stream_enabled);

  return (
    <div className="page live-feed-page">
      <PageHeader
        eyebrow="Monitoring"
        title="Camera video wall"
        description="Recorded clips play for cameras that have demo footage. This hosted deployment has no live RTSP ingest, so other tiles show their configured status only."
        actions={<>
          <div className="segmented" role="group" aria-label="Wall layout">
            {[2, 3, 4].map(n => (
              <button key={n} type="button" aria-pressed={columns === n} onClick={() => setColumns(n)} aria-label={`${n} columns`}>{n}×</button>
            ))}
          </div>
          <button type="button" className="btn" onClick={loadCameras} disabled={camLoading}>
            <RefreshCw size={16} className={camLoading ? 'lf-rotating' : ''} aria-hidden="true" />
            Refresh
          </button>
          <button type="button" className="btn" onClick={toggleFullscreen}>
            {fullscreen ? <Minimize size={16} aria-hidden="true" /> : <Maximize size={16} aria-hidden="true" />}
            {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          </button>
        </>}
      />

      <div className="grid grid-4">
        <StatTile index={0} icon={Cctv} label="Cameras in registry" value={cameras.length} loading={camLoading && !cameras.length} meta="Backend camera list" />
        <StatTile index={1} icon={CheckCircle2} tone="success" label="Configured online" value={onlineCount} loading={camLoading && !cameras.length} meta="Camera metadata status" />
        <StatTile index={2} icon={Film} tone="warning" label="Recorded clips" value={DEMO_CAMERAS.length} meta="Bundled demo footage" />
        <StatTile index={3} icon={Radio} tone="info" label="Live streams" value={streams.length} loading={camLoading && !cameras.length} meta={streams.length ? 'Configured RTSP / HTTP' : 'None on this deployment'} />
      </div>

      {camError && <Notice tone="warning">{camError} Showing the recorded clips only.</Notice>}

      {streams.length > 0 && (
        <section className="card anim-in" style={{ '--i': 4 }}>
          <div className="card-header"><h2 className="card-title"><Radio size={18} aria-hidden="true" /> Configured live streams</h2></div>
          <div className="lf-streams">
            {streams.map(camera => <StreamPreview key={camera.id} camera={camera} />)}
          </div>
        </section>
      )}

      {/* Video wall */}
      <section ref={wallRef} className={`lf-wall lf-wall--c${columns} ${fullscreen ? 'lf-wall--fullscreen' : ''}`} aria-label="Camera video wall">
        {fullscreen && <div className="lf-wall__bar"><strong>Video wall</strong><button type="button" className="btn btn--sm" onClick={toggleFullscreen}><Minimize size={14} aria-hidden="true" /> Exit</button></div>}
        <div className="live-camera-grid">
          {tiles.map((tile, i) => (
            <div key={tile.id} className="anim-in" style={{ '--i': i + 4 }}>
              <CameraVideoPlaceholder
                cameraId={tile.id}
                location={tile.name}
                area={tile.area}
                status={tile.status}
                isDemo={!!tile.clip}
                videoSrc={tile.clip?.videoSrc ?? null}
                detections={[]}
                jobState={tile.clip ? jobStates[tile.clip.cameraId] : null}
                onAnalyze={tile.clip ? () => handleAnalyze(tile.clip) : null}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default LiveFeed;
