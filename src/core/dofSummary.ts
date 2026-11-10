import { circleOfConfusionMm, dofLimits, type DofLimits } from './dof';
import { FULL_FRAME_DIAGONAL_MM, sensorDiagonalMm, type CameraProfile } from './profile';

export interface DofSummary {
  limits: DofLimits;
  cocMm: number;
  /** True when the sensor size is a default guess rather than the user's real sensor. */
  approximateSensor: boolean;
}

export interface DofOutcome {
  summary: DofSummary | null;
  /** Human-readable fields that must be filled in before DoF can be shown. */
  missing: string[];
}

/**
 * Depth of field for the profile at a given aperture and focus distance.
 * Returns the missing profile fields instead of a number when it cannot be computed,
 * so the UI can say what to fix rather than showing a wrong value.
 *
 * With an unknown sensor size it falls back to a full-frame circle of confusion and
 * flags the result as approximate, because the real sharp zone will be narrower.
 */
export function dofForProfile(profile: CameraProfile, aperture: number, subjectMm: number): DofOutcome {
  if (profile.focalLengthMm === null) return { summary: null, missing: ['focal length'] };

  const diagonal = sensorDiagonalMm(profile);
  const approximateSensor = diagonal === null;
  const cocMm = circleOfConfusionMm(diagonal ?? FULL_FRAME_DIAGONAL_MM);
  const limits = dofLimits(profile.focalLengthMm, aperture, subjectMm, cocMm);
  if (limits === null) {
    return { summary: null, missing: ['a focus distance beyond the focal length'] };
  }
  return {
    summary: { limits, cocMm, approximateSensor },
    missing: [],
  };
}

/** Distances in the UI: centimetres under 1 m, metres above, and infinity past the hyperfocal. */
export function formatDistanceMm(mm: number): string {
  if (!Number.isFinite(mm)) return '∞';
  if (mm < 1000) return `${Math.round(mm / 10)} cm`;
  if (mm < 10000) return `${(mm / 1000).toFixed(1)} m`;
  return `${Math.round(mm / 1000)} m`;
}

/** Fraction of the way from the focus distance to the far limit, clamped to 0–1. Used to place the scale bar. */
export function scalePositionMm(mm: number, maxMm: number): number {
  if (!Number.isFinite(mm)) return 1;
  if (!(maxMm > 0)) return 0;
  return Math.min(1, Math.max(0, mm / maxMm));
}

export interface PreviewBlurInput {
  focalMm: number;
  aperture: number;
  subjectMm: number;
  /** Background distance assumed for the simulation. */
  backgroundMm: number;
  sensorHeightMm: number;
  /** Height of the preview element in CSS pixels. */
  frameHeightPx: number;
}

/**
 * Blur radius in CSS pixels for the simulated background, from the blur circle
 * diameter on the sensor. Approximate by design: it models blur only, not brightness or colour.
 */
export function previewBlurPx(input: PreviewBlurInput): number {
  const { focalMm, aperture, subjectMm, backgroundMm, sensorHeightMm, frameHeightPx } = input;
  if (!(focalMm > 0) || !(aperture > 0) || !(sensorHeightMm > 0) || !(frameHeightPx > 0)) return 0;
  if (!(subjectMm > focalMm) || !(backgroundMm > 0)) return 0;

  const diameterMm =
    (focalMm * focalMm * Math.abs(backgroundMm - subjectMm)) / (aperture * backgroundMm * (subjectMm - focalMm));
  const radiusPx = (diameterMm / sensorHeightMm) * frameHeightPx * 0.5;
  return Math.max(0, Math.min(40, radiusPx));
}

/** Background distance used by the preview simulation: three times the focus distance. */
export function assumedBackgroundMm(subjectMm: number): number {
  return Math.max(subjectMm * 3, subjectMm + 1000);
}

/**
 * Radius (percent of the preview's smaller side) of the region the preview keeps sharp.
 * Wide depth of field means a large sharp region; a shallow one means a small region.
 * Purely a visual approximation: depth is not a circle in the frame.
 */
export function sharpZoneRadiusPct(totalMm: number, subjectMm: number): number {
  if (!(subjectMm > 0)) return 100;
  if (!Number.isFinite(totalMm)) return 100;
  const ratio = Math.min(1, Math.max(0, totalMm / subjectMm));
  return 14 + 46 * ratio;
}

/** Maps a 0–100 slider position onto a logarithmic distance range, so near distances get room. */
export function distanceFromSliderPosition(position: number, minMm: number, maxMm: number): number {
  if (!(minMm > 0) || !(maxMm > minMm)) return minMm;
  const t = Math.min(100, Math.max(0, position)) / 100;
  return minMm * Math.pow(maxMm / minMm, t);
}

/** Inverse of distanceFromSliderPosition. */
export function sliderPositionFromDistance(distanceMm: number, minMm: number, maxMm: number): number {
  if (!(minMm > 0) || !(maxMm > minMm) || !(distanceMm > 0)) return 0;
  const t = Math.log(distanceMm / minMm) / Math.log(maxMm / minMm);
  return Math.min(100, Math.max(0, t * 100));
}
