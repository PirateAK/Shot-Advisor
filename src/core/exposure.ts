import { SHUTTER_OPTIONS, type CameraProfile } from './profile';

/** Standard full-stop apertures. */
export const STANDARD_APERTURES = [1, 1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32];
export const STANDARD_ISOS = [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600];

/** ISO above this is flagged as noisy on most cameras. Rule of thumb, not a measurement. */
export const COMFORTABLE_ISO_MAX = 3200;

/** Exposure value at ISO 100 for a given aperture, shutter (seconds), and ISO. */
export function ev100(aperture: number, shutterS: number, iso: number): number {
  return Math.log2((aperture * aperture) / shutterS) - Math.log2(iso / 100);
}

/** Shutter time (seconds) that gives the exposure for aperture and ISO. */
export function exactShutterS(ev: number, aperture: number, iso: number): number {
  return (aperture * aperture) / Math.pow(2, ev + Math.log2(iso / 100));
}

export type LightSource = 'estimate' | 'measured';

export interface LightInput {
  source: LightSource;
  ev100: number;
  label: string;
}

/** Rough EV100 values for common scenes. These are estimates, roughly ±2 EV. */
export const LIGHT_PRESETS: { id: string; label: string; ev100: number }[] = [
  { id: 'sun', label: 'Bright sun', ev100: 15 },
  { id: 'overcast', label: 'Overcast daylight', ev100: 12 },
  { id: 'shade', label: 'Open shade', ev100: 11 },
  { id: 'window', label: 'Indoors, near a window', ev100: 7 },
  { id: 'room', label: 'Indoors, typical room', ev100: 5 },
  { id: 'night', label: 'Night street, city lights', ev100: 3 },
];

export type Priority = 'isolate' | 'balanced' | 'deep' | 'freeze';

export const PRIORITIES: { id: Priority; label: string; targetAperture: number; why: string }[] = [
  {
    id: 'isolate',
    label: 'Separate subject from background',
    targetAperture: 2.8,
    why: 'A wide aperture gives a shallow depth of field, so the background softens.',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    targetAperture: 5.6,
    why: 'A middle aperture balances depth of field against the light needed.',
  },
  {
    id: 'deep',
    label: 'Keep everything sharp',
    targetAperture: 11,
    why: 'A small aperture extends the depth of field so near and far subjects stay sharp.',
  },
  {
    id: 'freeze',
    label: 'Freeze motion',
    targetAperture: 2.8,
    why: 'A fast shutter stops movement, so the solver limits shutter time and raises ISO to reach it.',
  },
];

export interface ExposureResult {
  aperture: number;
  shutterS: number;
  shutterLabel: string;
  iso: number;
  /** Longest exposure time allowed (handheld safety, or motion freeze). */
  maxShutterS: number;
  /** True when the chosen shutter is at or faster than maxShutterS. */
  limitMet: boolean;
  /** Exposure error in stops after rounding to standard steps. Within ±0.5 is acceptable. */
  errorStops: number;
  why: string[];
  warnings: string[];
  feasible: boolean;
}

export interface SolveInput {
  ev100: number;
  targetAperture: number;
  /** Longest exposure time allowed, in seconds. */
  maxShutterS: number;
  /** Why that limit applies, e.g. "handheld-safe speed" or "motion-freezing speed". */
  limitReason: string;
  /** True when focal length is unknown and the handheld limit is an assumption. */
  maxShutterAssumed: boolean;
  profile: Pick<CameraProfile, 'maxAperture' | 'minAperture' | 'isoMin' | 'isoMax' | 'shutterMinS' | 'shutterMaxS'>;
  cropFactor: number | null;
}

/** Handheld rule of thumb: 1 / equivalent focal length. Falls back to 1/60 s if unknown. */
export function handheldMaxShutter(equivFocalMm: number | null): { seconds: number; assumed: boolean } {
  if (equivFocalMm === null || equivFocalMm <= 0) return { seconds: 1 / 60, assumed: true };
  return { seconds: 1 / equivFocalMm, assumed: false };
}

function apertureCandidates(profile: SolveInput['profile']): number[] {
  const inRange = STANDARD_APERTURES.filter((a) => a >= profile.maxAperture && a <= profile.minAperture);
  return Array.from(new Set([profile.maxAperture, ...inRange, profile.minAperture])).sort((a, b) => a - b);
}

function isoCandidates(profile: SolveInput['profile']): number[] {
  return STANDARD_ISOS.filter((i) => i >= profile.isoMin && i <= profile.isoMax);
}

function shutterCandidates(profile: SolveInput['profile']) {
  return SHUTTER_OPTIONS.filter((s) => s.seconds >= profile.shutterMinS && s.seconds <= profile.shutterMaxS);
}

/** Nearest shutter option in log terms to the exact time. */
function nearestShutter(exact: number, options: ReturnType<typeof shutterCandidates>) {
  return options.reduce((best, o) =>
    Math.abs(Math.log2(o.seconds / exact)) < Math.abs(Math.log2(best.seconds / exact)) ? o : best,
  );
}

/**
 * Finds aperture, shutter and ISO for the scene light.
 *
 * Pass 1: keep the aperture closest to the target, use the lowest ISO that
 * gives a shutter no slower than the limit.
 * Pass 2 (only if pass 1 fails): accept any shutter within the camera's range,
 * trying the highest ISO first so the result is the fastest achievable, and warn.
 */
export function solveExposure(input: SolveInput): ExposureResult {
  const { profile, ev100: ev, targetAperture, maxShutterS } = input;
  const apertures = apertureCandidates(profile).sort(
    (a, b) => Math.abs(Math.log2(a / targetAperture)) - Math.abs(Math.log2(b / targetAperture)),
  );
  const isos = isoCandidates(profile);
  const shutters = shutterCandidates(profile);

  const attempt = (requireLimit: boolean, isoOrder: number[]) => {
    if (shutters.length === 0) return null;
    for (const n of apertures) {
      for (const iso of isoOrder) {
        const exact = exactShutterS(ev, n, iso);
        const chosen = nearestShutter(exact, shutters);
        const errorStops = Math.log2(chosen.seconds / exact);
        if (Math.abs(errorStops) > 0.5) continue;
        if (requireLimit && chosen.seconds > maxShutterS) continue;
        return { aperture: n, iso, shutter: chosen, errorStops };
      }
    }
    return null;
  };

  const found = attempt(true, isos) ?? attempt(false, [...isos].reverse());

  const why: string[] = [];
  const warnings: string[] = [];

  if (!found) {
    const iso = isos[isos.length - 1] ?? profile.isoMax;
    const sample = nearestShutter(
      exactShutterS(ev, profile.maxAperture, iso),
      shutters.length ? shutters : SHUTTER_OPTIONS,
    );
    return {
      aperture: profile.maxAperture,
      shutterS: sample.seconds,
      shutterLabel: sample.label,
      iso,
      maxShutterS,
      limitMet: false,
      errorStops: 0,
      why,
      warnings: [
        'No exposure within your camera’s limits matches this light. Check the profile limits or the light estimate.',
      ],
      feasible: false,
    };
  }

  const { aperture, iso, shutter, errorStops } = found;
  const limitMet = shutter.seconds <= maxShutterS;
  const limitText = `1/${Math.round(1 / maxShutterS)} s`;

  if (Math.abs(aperture - targetAperture) > 0.01) {
    why.push(
      `Your lens can’t reach f/${targetAperture} in this range, so the closest available aperture, f/${aperture}, is used.`,
    );
  }
  why.push(
    `Aperture f/${aperture} sets the depth of field. Smaller numbers blur the background more; larger numbers keep more of the scene sharp.`,
  );
  why.push(
    `Shutter ${shutter.label} sets how long light lands on the sensor. Faster shutters freeze movement but need more light.`,
  );
  why.push(
    `ISO ${iso} sets sensor sensitivity. It is the lowest ISO that works with this aperture, so noise stays as low as possible.`,
  );

  if (limitMet) {
    why.push(`Shutter is at or faster than the ${input.limitReason} of ${limitText}.`);
  } else {
    warnings.push(
      `Shutter ${shutter.label} is slower than the ${input.limitReason} of ${limitText}, even at ISO ${iso}. Expect blur, use a tripod, or open the aperture.`,
    );
  }
  if (input.maxShutterAssumed) {
    warnings.push('Focal length is unknown, so the handheld limit assumes 1/60 s. Set focal length in Profile for a better estimate.');
  }
  if (iso > COMFORTABLE_ISO_MAX) {
    warnings.push(`ISO ${iso} is above ${COMFORTABLE_ISO_MAX}, where noise is often visible. This is a rule of thumb for most cameras.`);
  }
  if (input.cropFactor !== null && input.cropFactor >= 2 && aperture >= 8) {
    warnings.push(`Small sensors start to lose sharpness to diffraction at around f/8. f/${aperture} may look soft.`);
  }

  return {
    aperture,
    shutterS: shutter.seconds,
    shutterLabel: shutter.label,
    iso,
    maxShutterS,
    limitMet,
    errorStops,
    why,
    warnings,
    feasible: true,
  };
}

export interface Equivalent {
  label: string;
  aperture: number;
  iso: number;
  shutterS: number;
}

/**
 * Settings that give the same exposure as the result, changing one thing at a time.
 * Shows the trade-off between aperture, shutter, and ISO.
 */
export function equivalents(ev: number, base: ExposureResult): Equivalent[] {
  const n = base.aperture;
  const openN = STANDARD_APERTURES.reduce((best, s) =>
    Math.abs(Math.log2(s / (n / Math.SQRT2))) < Math.abs(Math.log2(best / (n / Math.SQRT2))) ? s : best,
  );
  const closeN = STANDARD_APERTURES.reduce((best, s) =>
    Math.abs(Math.log2(s / (n * Math.SQRT2))) < Math.abs(Math.log2(best / (n * Math.SQRT2))) ? s : best,
  );
  const iso = base.iso;
  return [
    {
      label: 'Open aperture one stop, keep ISO',
      aperture: openN,
      iso,
      shutterS: exactShutterS(ev, openN, iso),
    },
    {
      label: 'Close aperture one stop, keep ISO',
      aperture: closeN,
      iso,
      shutterS: exactShutterS(ev, closeN, iso),
    },
    {
      label: 'Keep aperture, double ISO',
      aperture: n,
      iso: iso * 2,
      shutterS: exactShutterS(ev, n, iso * 2),
    },
  ];
}

export function formatShutter(seconds: number): string {
  if (seconds >= 1) return `${Number(seconds.toFixed(1))} s`;
  return `1/${Math.round(1 / seconds)}`;
}
