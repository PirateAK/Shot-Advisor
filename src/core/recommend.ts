import {
  PRIORITIES,
  handheldMaxShutter,
  solveExposure,
  type ExposureResult,
  type LightInput,
  type Priority,
} from './exposure';
import { cropFactor, equivalentFocalLengthMm, type CameraProfile } from './profile';

/** Shutter time used when the goal is to stop subject movement. */
export const FREEZE_MAX_SHUTTER_S = 1 / 500;

export interface Recommendation {
  result: ExposureResult;
  /** 35 mm equivalent focal length, or null when the focal length is unknown. */
  equivFocalMm: number | null;
  /** Longest handheld-safe shutter time, and whether it is an assumption. */
  handheld: { seconds: number; assumed: boolean };
  isFreeze: boolean;
}

/**
 * The single recommendation used by every screen, so the Exposure tab and the
 * preview overlays can never disagree.
 */
export function recommend(profile: CameraProfile, light: LightInput, priority: Priority): Recommendation {
  const priorityDef = PRIORITIES.find((p) => p.id === priority) ?? PRIORITIES[1];
  const equivFocalMm = equivalentFocalLengthMm(profile);
  const handheld = handheldMaxShutter(equivFocalMm);
  const isFreeze = priority === 'freeze';

  const result = solveExposure({
    ev100: light.ev100,
    targetAperture: priorityDef.targetAperture,
    maxShutterS: isFreeze ? FREEZE_MAX_SHUTTER_S : handheld.seconds,
    limitReason: isFreeze ? 'motion-freezing speed' : 'handheld-safe speed',
    maxShutterAssumed: !isFreeze && handheld.assumed,
    profile,
    cropFactor: cropFactor(profile),
  });

  return { result, equivFocalMm, handheld, isFreeze };
}
