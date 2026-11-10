import { describe, it, expect } from 'vitest';
import {
  DEFAULT_PROFILE,
  cropFactor,
  equivalentFocalLengthMm,
  missingForDof,
  sensorDiagonalMm,
  validateProfile,
  type CameraProfile,
} from './profile';

const withPatch = (patch: Partial<CameraProfile>): CameraProfile => ({ ...DEFAULT_PROFILE, ...patch });

describe('sensor and equivalence', () => {
  it('full frame has crop factor 1', () => {
    expect(cropFactor(DEFAULT_PROFILE)).toBeCloseTo(1, 3);
  });

  it('APS-C 23.5 x 15.6 mm has crop factor about 1.5', () => {
    const p = withPatch({ sensorWidthMm: 23.5, sensorHeightMm: 15.6 });
    expect(cropFactor(p)).toBeCloseTo(1.53, 1);
  });

  it('35 mm equivalent of 35 mm on APS-C is about 53 mm', () => {
    const p = withPatch({ focalLengthMm: 35, sensorWidthMm: 23.5, sensorHeightMm: 15.6 });
    expect(equivalentFocalLengthMm(p)).toBeCloseTo(35 * 1.53, 0);
  });

  it('full-frame 50 mm is 50 mm equivalent', () => {
    expect(equivalentFocalLengthMm(DEFAULT_PROFILE)).toBeCloseTo(50, 3);
  });

  it('returns null when sensor size is unknown', () => {
    const p = withPatch({ sensorWidthMm: null, sensorHeightMm: null });
    expect(sensorDiagonalMm(p)).toBeNull();
    expect(cropFactor(p)).toBeNull();
    expect(equivalentFocalLengthMm(p)).toBeNull();
  });

  it('returns null equivalence when focal length is unknown', () => {
    expect(equivalentFocalLengthMm(withPatch({ focalLengthMm: null }))).toBeNull();
  });
});

describe('missingForDof', () => {
  it('is empty for a complete profile', () => {
    expect(missingForDof(DEFAULT_PROFILE)).toEqual([]);
  });

  it('lists sensor and focal length when unknown', () => {
    const p = withPatch({ sensorWidthMm: null, sensorHeightMm: null, focalLengthMm: null });
    expect(missingForDof(p)).toEqual(['sensor size', 'focal length']);
  });
});

describe('validateProfile', () => {
  it('accepts the default profile', () => {
    expect(validateProfile(DEFAULT_PROFILE)).toEqual([]);
  });

  it('accepts unknown sensor and focal length', () => {
    const p = withPatch({ sensorWidthMm: null, sensorHeightMm: null, focalLengthMm: null });
    expect(validateProfile(p)).toEqual([]);
  });

  it('rejects a widest aperture with a larger f-number than the smallest aperture', () => {
    const errors = validateProfile(withPatch({ maxAperture: 25, minAperture: 22 }));
    expect(errors.some((e) => e.includes('Widest aperture'))).toBe(true);
  });

  it('rejects non-positive focal length and sensor dimensions', () => {
    expect(validateProfile(withPatch({ focalLengthMm: 0 })).length).toBeGreaterThan(0);
    expect(validateProfile(withPatch({ sensorWidthMm: -5 })).length).toBeGreaterThan(0);
    expect(validateProfile(withPatch({ focalLengthMm: NaN })).length).toBeGreaterThan(0);
  });

  it('rejects inverted ISO and shutter ranges', () => {
    expect(validateProfile(withPatch({ isoMin: 6400, isoMax: 100 })).length).toBeGreaterThan(0);
    expect(validateProfile(withPatch({ shutterMinS: 30, shutterMaxS: 0.001 })).length).toBeGreaterThan(0);
  });
});
