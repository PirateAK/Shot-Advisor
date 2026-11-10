import { useCallback, useEffect, useState } from 'react';
import { classifyCameraError, type CameraStatus } from '../core/cameraStatus';

export interface CameraState {
  status: CameraStatus;
  stream: MediaStream | null;
  /** Raw result of track.getCapabilities(), or null if the browser does not report it. */
  capabilities: Record<string, unknown> | null;
  retry: () => void;
}

/**
 * Browser adapter for the rear camera. Owns the MediaStream lifecycle only.
 * Holds no analysis or UI logic.
 */
export function useCamera(): CameraState {
  const [status, setStatus] = useState<CameraStatus>('starting');
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capabilities, setCapabilities] = useState<Record<string, unknown> | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let active: MediaStream | null = null;

    if (!window.isSecureContext) {
      setStatus('insecure');
      return undefined;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unavailable');
      return undefined;
    }

    setStatus('starting');
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })
      .then((media) => {
        if (cancelled) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        active = media;
        const track = media.getVideoTracks()[0];
        const caps = track?.getCapabilities?.() as Record<string, unknown> | undefined;
        setCapabilities(caps ?? null);
        setStream(media);
        setStatus('active');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : 'Error';
        setStatus(classifyCameraError(name));
      });

    return () => {
      cancelled = true;
      active?.getTracks().forEach((t) => t.stop());
      setStream(null);
      setCapabilities(null);
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { status, stream, capabilities, retry };
}
