export type Orientation = 'portrait' | 'landscape';

export interface AspectRatio {
  id: string;
  label: string;
  /** Short side : long side, in portrait form. */
  short: number;
  long: number;
}

export const ASPECT_RATIOS: AspectRatio[] = [
  { id: '4x6', label: '4:6', short: 4, long: 6 },
  { id: '8x10', label: '8:10', short: 8, long: 10 },
  { id: '10x12', label: '10:12', short: 10, long: 12 },
];

/** Width / height of the crop frame for the given ratio and orientation. */
export function frameAspect(ratio: AspectRatio, orientation: Orientation): number {
  return orientation === 'portrait' ? ratio.short / ratio.long : ratio.long / ratio.short;
}

export interface RectPercent {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Largest centered rectangle with aspect `frame` that fits inside a container
 * with aspect `container` (both width / height). Returned in percent of the container.
 */
export function fitRectPercent(container: number, frame: number): RectPercent {
  if (frame >= container) {
    // Frame is wider than the container: fill width, letterbox top and bottom.
    const height = (container / frame) * 100;
    return { left: 0, top: (100 - height) / 2, width: 100, height };
  }
  // Frame is taller than the container: fill height, pillarbox left and right.
  const width = (frame / container) * 100;
  return { left: (100 - width) / 2, top: 0, width, height: 100 };
}
