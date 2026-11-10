/** Diagonal of a full-frame (36 x 24 mm) sensor, the reference for equivalence. */
export const FULL_FRAME_DIAGONAL_MM = Math.hypot(36, 24);

export interface SensorPreset {
  id: string;
  label: string;
  /** Null means unknown: calculations that need sensor size will be marked approximate. */
  widthMm: number | null;
  heightMm: number | null;
}

export const SENSOR_PRESETS: SensorPreset[] = [
  { id: 'full', label: 'Full frame (36 × 24 mm)', widthMm: 36, heightMm: 24 },
  { id: 'aps-c', label: 'APS-C (≈23.5 × 15.6 mm)', widthMm: 23.5, heightMm: 15.6 },
  { id: 'mft', label: 'Micro Four Thirds (17.3 × 13 mm)', widthMm: 17.3, heightMm: 13 },
  { id: '1in', label: '1-inch (13.2 × 8.8 mm)', widthMm: 13.2, heightMm: 8.8 },
  { id: 'phone', label: 'Phone main (≈9.8 × 7.4 mm, varies)', widthMm: 9.8, heightMm: 7.4 },
  { id: 'unknown', label: 'Unknown', widthMm: null, heightMm: null },
];

export interface CameraProfile {
  name: string;
  sensorPresetId: string;
  sensorWidthMm: number | null;
  sensorHeightMm: number | null;
  /** Actual focal length of the lens in mm. Null if unknown. */
  focalLengthMm: number | null;
  /** Widest aperture (smallest f-number), e.g. 1.8. */
  maxAperture: number;
  /** Smallest aperture (largest f-number), e.g. 22. */
  minAperture: number;
  isoMin: number;
  isoMax: number;
  /** Shutter limits in seconds, e.g. 1/4000 = 0.00025. */
  shutterMinS: number;
  shutterMaxS: number;
}

/** Standard shutter speeds in seconds, fastest first. Labels are what a camera shows. */
export const SHUTTER_OPTIONS: { label: string; seconds: number }[] = [
  { label: '1/8000', seconds: 1 / 8000 },
  { label: '1/4000', seconds: 1 / 4000 },
  { label: '1/2000', seconds: 1 / 2000 },
  { label: '1/1000', seconds: 1 / 1000 },
  { label: '1/500', seconds: 1 / 500 },
  { label: '1/250', seconds: 1 / 250 },
  { label: '1/125', seconds: 1 / 125 },
  { label: '1/60', seconds: 1 / 60 },
  { label: '1/30', seconds: 1 / 30 },
  { label: '1/15', seconds: 1 / 15 },
  { label: '1/8', seconds: 1 / 8 },
  { label: '1/4', seconds: 1 / 4 },
  { label: '1/2', seconds: 1 / 2 },
  { label: '1 s', seconds: 1 },
  { label: '2 s', seconds: 2 },
  { label: '4 s', seconds: 4 },
  { label: '8 s', seconds: 8 },
  { label: '15 s', seconds: 15 },
  { label: '30 s', seconds: 30 },
];

export const DEFAULT_PROFILE: CameraProfile = {
  name: 'Default: full frame, 50 mm f/1.8',
  sensorPresetId: 'full',
  sensorWidthMm: 36,
  sensorHeightMm: 24,
  focalLengthMm: 50,
  maxAperture: 1.8,
  minAperture: 22,
  isoMin: 100,
  isoMax: 6400,
  shutterMinS: 1 / 4000,
  shutterMaxS: 30,
};

export function sensorDiagonalMm(p: Pick<CameraProfile, 'sensorWidthMm' | 'sensorHeightMm'>): number | null {
  if (p.sensorWidthMm === null || p.sensorHeightMm === null) return null;
  return Math.hypot(p.sensorWidthMm, p.sensorHeightMm);
}

/** Sensor height in mm, or null if unknown. */
export function sensorHeightMm(p: Pick<CameraProfile, 'sensorHeightMm'>): number | null {
  return p.sensorHeightMm !== null && p.sensorHeightMm > 0 ? p.sensorHeightMm : null;
}

/** Crop factor relative to full frame, or null if sensor size is unknown. */
export function cropFactor(p: CameraProfile): number | null {
  const diag = sensorDiagonalMm(p);
  return diag === null ? null : FULL_FRAME_DIAGONAL_MM / diag;
}

/** 35 mm-equivalent focal length, or null if focal length or sensor size is unknown. */
export function equivalentFocalLengthMm(p: CameraProfile): number | null {
  const crop = cropFactor(p);
  if (p.focalLengthMm === null || crop === null) return null;
  return p.focalLengthMm * crop;
}

/** Fields the depth-of-field overlay needs that are currently missing. */
export function missingForDof(p: CameraProfile): string[] {
  const missing: string[] = [];
  if (sensorDiagonalMm(p) === null) missing.push('sensor size');
  if (p.focalLengthMm === null) missing.push('focal length');
  return missing;
}

/** Returns a list of human-readable problems. An empty list means the profile is valid. */
export function validateProfile(p: CameraProfile): string[] {
  const errors: string[] = [];
  const positive = (v: number | null) => v !== null && Number.isFinite(v) && v > 0;

  if (p.sensorWidthMm !== null && !positive(p.sensorWidthMm)) errors.push('Sensor width must be greater than 0 mm.');
  if (p.sensorHeightMm !== null && !positive(p.sensorHeightMm)) errors.push('Sensor height must be greater than 0 mm.');
  if (p.focalLengthMm !== null && (!positive(p.focalLengthMm) || p.focalLengthMm > 2000)) {
    errors.push('Focal length must be between 0 and 2000 mm.');
  }
  if (!positive(p.maxAperture) || p.maxAperture < 0.7) errors.push('Widest aperture must be at least f/0.7.');
  if (!positive(p.minAperture)) errors.push('Smallest aperture must be a valid f-number.');
  if (p.maxAperture > p.minAperture) errors.push('Widest aperture (smallest f-number) must not be above the smallest aperture.');
  if (!positive(p.isoMin) || !positive(p.isoMax) || p.isoMin > p.isoMax) errors.push('ISO minimum must be at or below maximum.');
  if (!positive(p.shutterMinS) || !positive(p.shutterMaxS) || p.shutterMinS > p.shutterMaxS) {
    errors.push('Fastest shutter must be at or below slowest shutter.');
  }
  return errors;
}
