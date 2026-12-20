/**
 * Single source of truth for demo camera â†’ local video asset mapping.
 *
 * isDemo: true  â†’ these are local demo files, NOT live backend streams.
 * The UI must label them clearly as "Demo Feed".
 */
import cam1Video from '../assets/demo/cam 1 .mp4';
import cam2Video from '../assets/demo/cam 2.mp4';
import cam3Video from '../assets/demo/cam 3.mp4';
import cam4Video from '../assets/demo/cam 4.mp4';

const DEMO_CAMERAS = [
  {
    cameraId:    'CAM_01',
    displayName: 'Connaught Place Junction',
    videoSrc:    cam1Video,
    isDemo:      true,
  },
  {
    cameraId:    'CAM_02',
    displayName: 'Karol Bagh Market',
    videoSrc:    cam2Video,
    isDemo:      true,
  },
  {
    cameraId:    'CAM_03',
    displayName: 'Saket Metro Station',
    videoSrc:    cam3Video,
    isDemo:      true,
  },
  {
    cameraId:    'CAM_04',
    displayName: 'Hauz Khas Village',
    videoSrc:    cam4Video,
    isDemo:      true,
  },
];

export default DEMO_CAMERAS;
