import { DEFAULT_PROFILE, validateProfile, type CameraProfile } from '../core/profile';

export const PROFILE_STORAGE_KEY = 'shot-advisor.profile.v1';

const NUMBER_KEYS = [
  'sensorWidthMm',
  'sensorHeightMm',
  'focalLengthMm',
  'maxAperture',
  'minAperture',
  'isoMin',
  'isoMax',
  'shutterMinS',
  'shutterMaxS',
] as const;

/**
 * Parses stored JSON into a valid profile. Anything malformed or invalid
 * falls back to the default profile rather than producing wrong numbers.
 */
export function parseProfile(raw: string | null): CameraProfile {
  if (!raw) return DEFAULT_PROFILE;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_PROFILE;
  }
  if (typeof data !== 'object' || data === null) return DEFAULT_PROFILE;
  const obj = data as Record<string, unknown>;

  const merged: CameraProfile = { ...DEFAULT_PROFILE };
  if (typeof obj.name === 'string') merged.name = obj.name;
  if (typeof obj.sensorPresetId === 'string') merged.sensorPresetId = obj.sensorPresetId;
  for (const key of NUMBER_KEYS) {
    const v = obj[key];
    if (typeof v === 'number' && Number.isFinite(v)) {
      merged[key] = v;
    } else if (v === null && (key === 'sensorWidthMm' || key === 'sensorHeightMm' || key === 'focalLengthMm')) {
      merged[key] = null;
    }
  }

  return validateProfile(merged).length === 0 ? merged : DEFAULT_PROFILE;
}

export function loadProfile(): CameraProfile {
  try {
    return parseProfile(window.localStorage.getItem(PROFILE_STORAGE_KEY));
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: CameraProfile): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Storage may be unavailable (private mode, quota). The profile still works for this session.
  }
}
