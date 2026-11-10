import { describe, it, expect } from 'vitest';
import { parseProfile } from './profileStorage';
import { DEFAULT_PROFILE } from '../core/profile';

describe('parseProfile', () => {
  it('returns the default when nothing is stored', () => {
    expect(parseProfile(null)).toEqual(DEFAULT_PROFILE);
  });

  it('returns the default for invalid JSON', () => {
    expect(parseProfile('{not json')).toEqual(DEFAULT_PROFILE);
  });

  it('returns the default for a non-object', () => {
    expect(parseProfile('42')).toEqual(DEFAULT_PROFILE);
  });

  it('restores a valid stored profile', () => {
    const stored = { ...DEFAULT_PROFILE, focalLengthMm: 35, sensorWidthMm: 23.5, sensorHeightMm: 15.6 };
    expect(parseProfile(JSON.stringify(stored))).toEqual(stored);
  });

  it('keeps null for unknown sensor and focal length', () => {
    const stored = { ...DEFAULT_PROFILE, focalLengthMm: null, sensorWidthMm: null, sensorHeightMm: null };
    const parsed = parseProfile(JSON.stringify(stored));
    expect(parsed.focalLengthMm).toBeNull();
    expect(parsed.sensorWidthMm).toBeNull();
  });

  it('falls back to the default when stored values are invalid', () => {
    const stored = { ...DEFAULT_PROFILE, maxAperture: 30, minAperture: 22 };
    expect(parseProfile(JSON.stringify(stored))).toEqual(DEFAULT_PROFILE);
  });

  it('ignores wrongly typed fields and keeps defaults for them', () => {
    const parsed = parseProfile(JSON.stringify({ focalLengthMm: 'fifty', isoMax: '6400' }));
    expect(parsed.focalLengthMm).toBe(DEFAULT_PROFILE.focalLengthMm);
    expect(parsed.isoMax).toBe(DEFAULT_PROFILE.isoMax);
  });
});
