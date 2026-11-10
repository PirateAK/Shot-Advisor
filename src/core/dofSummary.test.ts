import { describe, it, expect } from 'vitest';
import {
  assumedBackgroundMm,
  distanceFromSliderPosition,
  dofForProfile,
  formatDistanceMm,
  previewBlurPx,
  scalePositionMm,
  sharpZoneRadiusPct,
  sliderPositionFromDistance,
} from './dofSummary';
import { DEFAULT_PROFILE, type CameraProfile } from './profile';

const UNKNOWN_FOCAL: CameraProfile = { ...DEFAULT_PROFILE, focalLengthMm: null };
const UNKNOWN_SENSOR: CameraProfile = {
  ...DEFAULT_PROFILE,
  sensorPresetId: 'unknown',
  sensorWidthMm: null,
  sensorHeightMm: null,
};

describe('dofForProfile', () => {
  it('computes limits for a complete profile', () => {
    const out = dofForProfile(DEFAULT_PROFILE, 8, 3000);
    expect(out.missing).toEqual([]);
    expect(out.summary).not.toBeNull();
    expect(out.summary!.limits.nearMm).toBeCloseTo(2427.2, 0);
    expect(out.summary!.approximateSensor).toBe(false);
  });

  it('reports the missing focal length instead of guessing', () => {
    const out = dofForProfile(UNKNOWN_FOCAL, 8, 3000);
    expect(out.summary).toBeNull();
    expect(out.missing).toContain('focal length');
  });

  it('falls back to full-frame assumptions and flags them when the sensor is unknown', () => {
    const out = dofForProfile(UNKNOWN_SENSOR, 8, 3000);
    expect(out.missing).toEqual([]);
    expect(out.summary).not.toBeNull();
    expect(out.summary!.approximateSensor).toBe(true);
    expect(out.summary!.cocMm).toBeCloseTo(0.025, 3);
  });

  it('returns null for a focus distance inside the focal length', () => {
    const out = dofForProfile(DEFAULT_PROFILE, 8, 10);
    expect(out.summary).toBeNull();
  });
});

describe('formatDistanceMm', () => {
  it('uses centimetres under a metre', () => {
    expect(formatDistanceMm(850)).toBe('85 cm');
  });

  it('uses metres from one metre', () => {
    expect(formatDistanceMm(2427.2)).toBe('2.4 m');
    expect(formatDistanceMm(12345)).toBe('12 m');
  });

  it('shows infinity for an infinite far limit', () => {
    expect(formatDistanceMm(Infinity)).toBe('∞');
  });
});

describe('scalePositionMm', () => {
  it('clamps to the 0–1 range', () => {
    expect(scalePositionMm(-100, 1000)).toBe(0);
    expect(scalePositionMm(2000, 1000)).toBe(1);
    expect(scalePositionMm(250, 1000)).toBeCloseTo(0.25, 6);
  });

  it('puts infinity at the far end', () => {
    expect(scalePositionMm(Infinity, 1000)).toBe(1);
  });

  it('returns 0 for a non-positive maximum', () => {
    expect(scalePositionMm(500, 0)).toBe(0);
  });
});

describe('previewBlurPx', () => {
  const base = {
    focalMm: 50,
    aperture: 2.8,
    subjectMm: 3000,
    backgroundMm: 9000,
    sensorHeightMm: 24,
    frameHeightPx: 600,
  };

  it('is negligible at a very narrow aperture', () => {
    expect(previewBlurPx({ ...base, aperture: 1e6 })).toBeLessThan(0.01);
  });

  it('grows with a wider aperture', () => {
    const wide = previewBlurPx({ ...base, aperture: 1.8 });
    const narrow = previewBlurPx({ ...base, aperture: 11 });
    expect(wide).toBeGreaterThan(narrow);
  });

  it('is larger on a small sensor for the same blur circle', () => {
    const full = previewBlurPx(base);
    const phone = previewBlurPx({ ...base, sensorHeightMm: 7.4 });
    expect(phone).toBeGreaterThan(full);
  });

  it('is capped so the preview cannot become unreadable', () => {
    const huge = previewBlurPx({ ...base, aperture: 0.95, sensorHeightMm: 1, frameHeightPx: 1000 });
    expect(huge).toBeLessThanOrEqual(40);
  });

  it('returns 0 for invalid input', () => {
    expect(previewBlurPx({ ...base, frameHeightPx: 0 })).toBe(0);
    expect(previewBlurPx({ ...base, sensorHeightMm: 0 })).toBe(0);
  });
});

describe('assumedBackgroundMm', () => {
  it('places the background well behind the subject', () => {
    expect(assumedBackgroundMm(3000)).toBeGreaterThan(3000);
    expect(assumedBackgroundMm(500)).toBeGreaterThan(500);
  });
});

describe('sharpZoneRadiusPct', () => {
  it('stays within the preview', () => {
    expect(sharpZoneRadiusPct(Infinity, 3000)).toBe(100);
    expect(sharpZoneRadiusPct(60000, 3000)).toBeLessThanOrEqual(60);
    expect(sharpZoneRadiusPct(50, 3000)).toBeGreaterThan(0);
  });

  it('is wider when the depth of field is deeper', () => {
    expect(sharpZoneRadiusPct(8000, 3000)).toBeGreaterThan(sharpZoneRadiusPct(500, 3000));
  });

  it('handles a non-positive subject distance', () => {
    expect(sharpZoneRadiusPct(500, 0)).toBe(100);
  });
});

describe('distance slider mapping', () => {
  it('round-trips a distance through the slider position', () => {
    const pos = sliderPositionFromDistance(3000, 250, 50000);
    expect(distanceFromSliderPosition(pos, 250, 50000)).toBeCloseTo(3000, 0);
  });

  it('maps the ends of the slider to the range limits', () => {
    expect(distanceFromSliderPosition(0, 250, 50000)).toBeCloseTo(250, 6);
    expect(distanceFromSliderPosition(100, 250, 50000)).toBeCloseTo(50000, 6);
  });

  it('clamps out-of-range input', () => {
    expect(sliderPositionFromDistance(10, 250, 50000)).toBe(0);
    expect(sliderPositionFromDistance(1e9, 250, 50000)).toBe(100);
  });
});
