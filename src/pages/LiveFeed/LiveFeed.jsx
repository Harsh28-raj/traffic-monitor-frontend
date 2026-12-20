import StreamPreview from '../../components/StreamPreview';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutGrid, Maximize, RefreshCw } from 'lucide-react';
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

  return (
    <div className="live-feed-page">
      <div className="page-header">
        <div>
          <h2>Live Camera Network</h2>
          <p>
            Demo feeds — local video files.&nbsp;
            <span className="lf-demo-note">Not live backend streams.</span>
          </p>
        </div>
        <div className="header-actions">
          <button className="secondary-btn" onClick={loadCameras} disabled={camLoading}>
            <RefreshCw size={16} className={camLoading ? 'spin' : ''} />
            Refresh
          </button>
          <button className="secondary-btn"><LayoutGrid size={16} /> Layout</button>
          <button className="secondary-btn"><Maximize size={16} /> Fullscreen</button>
        </div>
      </div>

      {/* Backend cameras info strip */}
      {!camLoading && !camError && cameras.length > 0 && (
        <div className="lf-cam-strip">
          <span className="lf-cam-count">
            {cameras.length} camera{cameras.length !== 1 ? 's' : ''} in backend registry
          </span>
          <span className="lf-cam-online">
            {cameras.filter(c => c.status === 'online').length} online
          </span>
        </div>
      )}

      {cameras.filter(camera => camera.stream_enabled).map(camera => <StreamPreview key={camera.id} camera={camera} />)}

      {/* Demo camera grid — always 4 fixed demo cards */}
      <div className="live-camera-grid">
        {DEMO_CAMERAS.map(camera => (
          <CameraVideoPlaceholder
            key={camera.cameraId}
            cameraId={camera.cameraId}
            location={camera.displayName}
            status="online"
            isDemo={true}
            videoSrc={camera.videoSrc}
            detections={[]}
            jobState={jobStates[camera.cameraId]}
            onAnalyze={() => handleAnalyze(camera)}
          />
        ))}
      </div>
    </div>
  );
};

export default LiveFeed;
