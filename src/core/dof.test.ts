import { describe, it, expect } from 'vitest';
import { backgroundBlurMm, circleOfConfusionMm, dofLimits } from './dof';
import { FULL_FRAME_DIAGONAL_MM } from './profile';

const COC_FF = circleOfConfusionMm(FULL_FRAME_DIAGONAL_MM);

describe('circleOfConfusionMm', () => {
  it('is about 0.025 mm on full frame', () => {
    expect(COC_FF).toBeCloseTo(0.025, 3);
  });
});

describe('dofLimits', () => {
  it('50 mm at f/8 focused at 3 m gives about 2.43 m to 3.93 m', () => {
    // Reference values from the thin-lens formulas with c = 0.025 mm
    // (H = 12.55 m, near = s(H-f)/(H+s-2f), far = s(H-f)/(H-s)).
    const r = dofLimits(50, 8, 3000, 0.025)!;
    expect(r.nearMm).toBeCloseTo(2427.2, 0);
    expect(r.farMm).toBeCloseTo(3926.7, 0);
    expect(r.totalMm).toBeCloseTo(r.farMm - r.nearMm, 6);
  });

  it('hyperfocal distance for 50 mm at f/8 is about 12.55 m', () => {
    const r = dofLimits(50, 8, 3000, 0.025)!;
    expect(r.hyperfocalMm).toBeCloseTo(50 * 50 / (8 * 0.025) + 50, 3);
  });

  it('near limit is always closer than the subject and far limit is always beyond it', () => {
    const r = dofLimits(85, 2.8, 2000, COC_FF)!;
    expect(r.nearMm).toBeLessThan(2000);
    expect(r.farMm).toBeGreaterThan(2000);
  });

  it('far limit is infinite when focused beyond the hyperfocal distance', () => {
    // 50 mm at f/1.8 has a hyperfocal distance of about 56 m; focus at 100 m.
    const r = dofLimits(50, 1.8, 100000, COC_FF)!;
    expect(r.farMm).toBe(Infinity);
    expect(r.totalMm).toBe(Infinity);
  });

  it('narrower aperture gives more depth of field', () => {
    const wide = dofLimits(50, 2.8, 3000, COC_FF)!;
    const narrow = dofLimits(50, 11, 3000, COC_FF)!;
    expect(narrow.totalMm).toBeGreaterThan(wide.totalMm);
  });

  it('longer focal length gives less depth of field at the same distance', () => {
    const wide = dofLimits(35, 4, 3000, COC_FF)!;
    const tele = dofLimits(85, 4, 3000, COC_FF)!;
    expect(tele.totalMm).toBeLessThan(wide.totalMm);
  });

  it('returns null for invalid geometry', () => {
    expect(dofLimits(50, 8, 40, COC_FF)).toBeNull();
    expect(dofLimits(0, 8, 3000, COC_FF)).toBeNull();
    expect(dofLimits(50, 0, 3000, COC_FF)).toBeNull();
  });
});

describe('backgroundBlurMm', () => {
  it('is larger for a wider aperture at the same framing', () => {
    const wide = backgroundBlurMm(85, 1.8, 2000, 6000)!;
    const narrow = backgroundBlurMm(85, 8, 2000, 6000)!;
    expect(wide).toBeGreaterThan(narrow);
  });

  it('is zero when the background is at the subject distance', () => {
    expect(backgroundBlurMm(50, 2, 3000, 3000)).toBe(0);
  });

  it('returns null for invalid input', () => {
    expect(backgroundBlurMm(50, 2, 40, 3000)).toBeNull();
  });
});
