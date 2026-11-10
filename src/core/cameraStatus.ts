export type CameraStatus =
  | 'starting'
  | 'active'
  | 'denied'
  | 'unavailable'
  | 'insecure'
  | 'error';

/** Maps a getUserMedia DOMException name to a user-facing camera status. */
export function classifyCameraError(errorName: string): CameraStatus {
  switch (errorName) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'NotReadableError':
    case 'OverconstrainedError':
    case 'AbortError':
      return 'unavailable';
    default:
      return 'error';
  }
}

export const STATUS_MESSAGES: Record<Exclude<CameraStatus, 'starting' | 'active'>, string> = {
  denied:
    'Camera access is blocked. Allow camera access for this site in your browser or system settings, then try again.',
  unavailable:
    'No usable camera was found, or another app is using it. Close other camera apps and try again.',
  insecure:
    'The camera needs a secure (HTTPS) connection. Open this app over https:// or on localhost.',
  error: 'The camera could not start. Try again.',
};
