export interface FocusMarker {
  id: number;
  /** Position inside the crop frame, 0 to 1 on each axis. */
  x: number;
  y: number;
}

export const MAX_FOCUS_MARKERS = 5;

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Converts a viewport point into normalized coordinates inside `box`
 * (the crop frame's on-screen rectangle). Returns null when the point is outside.
 */
export function toFrameCoords(
  clientX: number,
  clientY: number,
  box: Box,
): { x: number; y: number } | null {
  if (box.width <= 0 || box.height <= 0) return null;
  const x = (clientX - box.left) / box.width;
  const y = (clientY - box.top) / box.height;
  if (x < 0 || x > 1 || y < 0 || y > 1) return null;
  return { x, y };
}

/** Returns a new list with a marker added at (x, y), or the same list when full. */
export function addMarker(
  markers: FocusMarker[],
  x: number,
  y: number,
  max = MAX_FOCUS_MARKERS,
): { markers: FocusMarker[]; added: FocusMarker | null } {
  if (markers.length >= max) return { markers, added: null };
  const nextId = markers.reduce((m, f) => Math.max(m, f.id), 0) + 1;
  const added = { id: nextId, x: clamp01(x), y: clamp01(y) };
  return { markers: [...markers, added], added };
}

export function moveMarker(
  markers: FocusMarker[],
  id: number,
  x: number,
  y: number,
): FocusMarker[] {
  return markers.map((m) => (m.id === id ? { ...m, x: clamp01(x), y: clamp01(y) } : m));
}

export function removeMarker(markers: FocusMarker[], id: number): FocusMarker[] {
  return markers.filter((m) => m.id !== id);
}
