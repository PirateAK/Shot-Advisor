import { FULL_FRAME_DIAGONAL_MM } from './profile';

/**
 * Circle of confusion (mm on the sensor) for a sensor diagonal.
 * Uses diagonal / 1730, a common convention (about 0.025 mm on full frame).
 */
export function circleOfConfusionMm(sensorDiagonalMm: number = FULL_FRAME_DIAGONAL_MM): number {
  return sensorDiagonalMm / 1730;
}

export interface DofLimits {
  /** Near limit of acceptable sharpness, mm. */
  nearMm: number;
  /** Far limit, mm. Infinity when the far limit is beyond the hyperfocal distance. */
  farMm: number;
  /** Total depth of field, mm (Infinity when far is infinite). */
  totalMm: number;
  /** Hyperfocal distance, mm. Focusing here keeps everything from half this distance to infinity sharp. */
  hyperfocalMm: number;
}

/**
 * Thin-lens depth of field.
 * @param focalMm actual focal length
 * @param aperture f-number
 * @param subjectMm focus distance
 * @param cocMm circle of confusion on the sensor
 * Returns null when focus distance is not beyond the focal length (no valid lens geometry).
 */
export function dofLimits(focalMm: number, aperture: number, subjectMm: number, cocMm: number): DofLimits | null {
  if (!(focalMm > 0) || !(aperture > 0) || !(cocMm > 0)) return null;
  if (!(subjectMm > focalMm)) return null;

  const f2 = focalMm * focalMm;
  const nc = aperture * cocMm;
  const hyperfocalMm = f2 / nc + focalMm;
  const denomNear = f2 + nc * (subjectMm - focalMm);
  const nearMm = (subjectMm * f2) / denomNear;
  const denomFar = f2 - nc * (subjectMm - focalMm);
  const farMm = denomFar > 0 ? (subjectMm * f2) / denomFar : Infinity;
  return {
    nearMm,
    farMm,
    totalMm: farMm === Infinity ? Infinity : farMm - nearMm,
    hyperfocalMm,
  };
}

/**
 * Blur circle diameter on the sensor (mm) for a background at `backgroundMm`
 * when focused at `subjectMm`. Larger means a softer background.
 */
export function backgroundBlurMm(
  focalMm: number,
  aperture: number,
  subjectMm: number,
  backgroundMm: number,
): number | null {
  if (!(focalMm > 0) || !(aperture > 0) || !(subjectMm > focalMm) || !(backgroundMm > 0)) return null;
  return (focalMm * focalMm * Math.abs(backgroundMm - subjectMm)) / (aperture * backgroundMm * (subjectMm - focalMm));
}
