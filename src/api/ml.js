import { request } from './client';

const ML_ENDPOINT = '/api/v1/ml';

/**
 * POST /api/v1/ml/process-video
 *
 * Confirmed request format (from OpenAPI spec):
 *   - multipart/form-data body, field name exactly "file"
 *   - Query parameters:
 *       camera_id          (string,  default "CAM_01")
 *       process_every_frame(boolean, optional)
 *       max_frames         (integer, optional)
 *       source             (string,  default "real")
 *
 * Do NOT manually set Content-Type — browser must set it with the multipart boundary.
 *
 * @param {object} opts
 * @param {File}   opts.file               The video File/Blob
 * @param {string} [opts.cameraId]         camera_id query param
 * @param {boolean}[opts.processEveryFrame]process_every_frame query param
 * @param {number} [opts.maxFrames]        max_frames query param
 * @param {string} [opts.source]           source query param (default "real")
 *
 * Returns: { job_id, status: "processing", message }
 */
export async function processVideo({
  file,
  cameraId           = 'CAM_01',
  processEveryFrame  = true,
  maxFrames          = 0,
  source             = 'real',
} = {}) {
  if (!(file instanceof Blob) || file.size === 0) {
    throw new Error('Select a non-empty video file.');
  }
  const params = new URLSearchParams({
    camera_id:           cameraId,
    process_every_frame: String(processEveryFrame),
    max_frames:          String(maxFrames),
    source,
  });

  const form = new FormData();
  form.append('file', file);   // field name MUST be "file"

  // Pass FormData directly; client.js detects FormData and skips
  // setting Content-Type so the browser adds the correct boundary.
  return request(`${ML_ENDPOINT}/process-video?${params.toString()}`, {
    method: 'POST',
    body:   form,
  });
}

/**
 * GET /api/v1/ml/jobs/{job_id}
 *
 * Confirmed job-status endpoint.
 * Returns: { status, progress, result, error }
 */
export async function getVideoProcessingJob(jobId) {
  return request(`${ML_ENDPOINT}/jobs/${encodeURIComponent(jobId)}`);
}
