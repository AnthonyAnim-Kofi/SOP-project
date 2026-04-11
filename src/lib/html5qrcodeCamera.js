import { Html5Qrcode } from 'html5-qrcode';

/** All built-in barcode / QR formats supported by html5-qrcode in this app */
export const BARCODE_FORMATS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
];

export function defaultHtml5QrcodeLibraryConfig() {
  return {
    formatsToSupport: BARCODE_FORMATS,
    experimentalFeatures: { useBarCodeDetectorIfSupported: true },
  };
}

/**
 * Responsive scan region — works on narrow phone viewports.
 * @returns {import('html5-qrcode').Html5QrcodeCameraScanConfig}
 */
export function buildScanRuntimeConfig() {
  return {
    fps: 10,
    qrbox: (viewfinderWidth, viewfinderHeight) => {
      const w = Math.floor(Math.min(viewfinderWidth * 0.88, 380));
      const h = Math.floor(Math.min(viewfinderHeight * 0.42, 260));
      return { width: Math.max(160, w), height: Math.max(72, h) };
    },
    disableFlip: false,
  };
}

/**
 * Prefer rear camera labels when device names are visible (Android);
 * on iOS labels are often empty — order from getCameras() still helps.
 */
function sortCamerasForMobile(devices) {
  const score = (label) => {
    const l = (label || '').toLowerCase();
    if (/back|rear|environment|wide|ultra|tele|triple|dual|main/i.test(l)) return 3;
    if (/front|user|face|selfie|iris/i.test(l)) return 0;
    return 1;
  };
  return [...devices].sort((a, b) => score(b.label) - score(a.label));
}

/**
 * Try environment → user → each enumerated device until one works.
 * Call from a click/tap handler so getUserMedia stays in a user gesture on iOS Safari.
 */
export async function startCameraWithFallbacks(
  scanner,
  runtimeConfig,
  onDecoded,
  onFrameError
) {
  const facingAttempts = [{ facingMode: 'environment' }, { facingMode: 'user' }];
  for (const cfg of facingAttempts) {
    try {
      await scanner.start(cfg, runtimeConfig, onDecoded, onFrameError);
      return;
    } catch (_) {
      /* try next */
    }
  }

  let devices = [];
  try {
    devices = await Html5Qrcode.getCameras();
  } catch {
    throw new Error('Could not access the camera list. Check permissions.');
  }
  if (!devices.length) {
    throw new Error('No camera was found on this device.');
  }

  const sorted = sortCamerasForMobile(devices);
  let lastErr;
  for (const d of sorted) {
    try {
      await scanner.start(d.id, runtimeConfig, onDecoded, onFrameError);
      return;
    } catch (e) {
      lastErr = e;
    }
  }
  const msg = lastErr && (lastErr.message || String(lastErr));
  throw new Error(msg || 'Could not start any camera.');
}

/** iOS Safari needs inline playback; without it the preview can stay black. */
export function applyMobileVideoAttributes(containerEl) {
  if (!containerEl) return;
  const v = containerEl.querySelector('video');
  if (!v) return;
  v.setAttribute('playsinline', 'true');
  v.setAttribute('webkit-playsinline', 'true');
  v.muted = true;
  v.setAttribute('muted', '');
}

export function assertSecureCameraContext() {
  if (typeof window === 'undefined') return;
  const host = window.location.hostname;
  const local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  if (!window.isSecureContext && !local) {
    throw new Error(
      'Camera needs a secure connection (HTTPS). Use HTTPS or open the app on localhost for development.'
    );
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('This browser does not support camera access.');
  }
}

