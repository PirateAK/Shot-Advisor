import { describe, it, expect } from 'vitest';
import {
  ev100,
  exactShutterS,
  equivalents,
  formatShutter,
  handheldMaxShutter,
  solveExposure,
  type SolveInput,
} from './exposure';
import { DEFAULT_PROFILE } from './profile';

const base = (patch: Partial<SolveInput>): SolveInput => ({
  ev100: 15,
  targetAperture: 5.6,
  maxShutterS: 1 / 60,
  limitReason: 'handheld-safe speed',
  maxShutterAssumed: false,
  profile: DEFAULT_PROFILE,
  cropFactor: 1,
  ...patch,
});

describe('ev100', () => {
  it('sunny-16 style exposure (f/16, 1/125, ISO 100) is about EV 15', () => {
    expect(ev100(16, 1 / 125, 100)).toBeCloseTo(15, 0);
  });

  it('doubling ISO lowers EV100 by one stop', () => {
    expect(ev100(8, 1 / 125, 200)).toBeCloseTo(ev100(8, 1 / 125, 100) - 1, 6);
  });

  it('round-trips with exactShutterS', () => {
    const ev = ev100(4, 1 / 250, 800);
    expect(exactShutterS(ev, 4, 800)).toBeCloseTo(1 / 250, 9);
  });

  it('halving the shutter time halves the exposure time needed at the same aperture and ISO', () => {
    expect(exactShutterS(12, 8, 400) / exactShutterS(13, 8, 400)).toBeCloseTo(2, 6);
  });
});

describe('handheldMaxShutter', () => {
  it('uses 1 / equivalent focal length when known', () => {
    expect(handheldMaxShutter(77)).toEqual({ seconds: 1 / 77, assumed: false });
  });

  it('assumes 1/60 s when focal length is unknown', () => {
    expect(handheldMaxShutter(null)).toEqual({ seconds: 1 / 60, assumed: true });
  });
});

describe('solveExposure', () => {
  it('bright sun at f/5.6 uses ISO 100 and a fast shutter within the limit', () => {
    const r = solveExposure(base({ ev100: 15, targetAperture: 5.6 }));
    expect(r.feasible).toBe(true);
    expect(r.aperture).toBe(5.6);
    expect(r.iso).toBe(100);
    expect(r.limitMet).toBe(true);
    expect(r.shutterS).toBeLessThanOrEqual(1 / 60);
    expect(Math.abs(r.errorStops)).toBeLessThanOrEqual(0.5);
  });

  it('dim room raises ISO until the shutter reaches the handheld limit', () => {
    const r = solveExposure(base({ ev100: 5, targetAperture: 5.6, maxShutterS: 1 / 60 }));
    expect(r.feasible).toBe(true);
    expect(r.limitMet).toBe(true);
    expect(r.iso).toBeGreaterThan(100);
    expect(r.shutterS).toBeLessThanOrEqual(1 / 60);
  });

  it('warns when ISO goes above the comfortable threshold', () => {
    const r = solveExposure(base({ ev100: 5, targetAperture: 5.6, maxShutterS: 1 / 60 }));
    expect(r.iso).toBeGreaterThan(3200);
    expect(r.warnings.some((w) => w.includes(`ISO ${r.iso}`))).toBe(true);
  });

  it('uses the lens limit when the target aperture is out of range', () => {
    const r = solveExposure(
      base({ ev100: 15, targetAperture: 2.8, profile: { ...DEFAULT_PROFILE, maxAperture: 4 } }),
    );
    expect(r.aperture).toBe(4);
    expect(r.why.some((w) => w.includes("can’t reach f/2.8"))).toBe(true);
  });

  it('reports infeasible when no combination fits the camera limits', () => {
    const r = solveExposure(
      base({ ev100: -10, targetAperture: 5.6, profile: { ...DEFAULT_PROFILE, shutterMaxS: 0.5 } }),
    );
    expect(r.feasible).toBe(false);
    expect(r.warnings.length).toBeGreaterThan(0);
  });

  it('warns and says so when the handheld limit is an assumption', () => {
    const r = solveExposure(base({ maxShutterAssumed: true }));
    expect(r.warnings.some((w) => w.includes('assumes 1/60 s'))).toBe(true);
  });

  it('flags a shutter that is too slow even at the highest ISO', () => {
    const r = solveExposure(base({ ev100: -2, targetAperture: 22, maxShutterS: 1 / 500 }));
    expect(r.limitMet).toBe(false);
    expect(r.warnings.some((w) => w.includes('slower than'))).toBe(true);
  });

  it('warns about diffraction on small sensors at f/8 and above', () => {
    const r = solveExposure(base({ ev100: 15, targetAperture: 8, cropFactor: 2.7 }));
    expect(r.warnings.some((w) => w.includes('diffraction'))).toBe(true);
  });

  it('explains each setting in the why list', () => {
    const r = solveExposure(base({}));
    expect(r.why.length).toBeGreaterThanOrEqual(4);
  });
});

describe('equivalents', () => {
  it('opening one stop at the same ISO roughly halves the shutter time', () => {
    const ev = ev100(8, 1 / 125, 100);
    const baseResult = solveExposure(base({ ev100: ev, targetAperture: 8 }));
    const rows = equivalents(ev, { ...baseResult, aperture: 8, iso: 100 });
    const open = rows.find((r) => r.label.startsWith('Open'))!;
    expect(open.aperture).toBe(5.6);
    expect(open.shutterS / exactShutterS(ev, 8, 100)).toBeCloseTo(0.5, 1);
  });

  it('doubling ISO at the same aperture halves the shutter time', () => {
    const ev = ev100(8, 1 / 125, 100);
    const baseResult = solveExposure(base({ ev100: ev, targetAperture: 8 }));
    const rows = equivalents(ev, { ...baseResult, aperture: 8, iso: 100 });
    const isoRow = rows.find((r) => r.label.startsWith('Keep aperture'))!;
    expect(isoRow.iso).toBe(200);
    expect(isoRow.shutterS / exactShutterS(ev, 8, 100)).toBeCloseTo(0.5, 6);
  });
});

describe('formatShutter', () => {
  it('formats fractions and whole seconds', () => {
    expect(formatShutter(1 / 125)).toBe('1/125');
    expect(formatShutter(2)).toBe('2 s');
  });
});
