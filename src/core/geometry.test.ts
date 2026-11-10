import { describe, it, expect } from 'vitest';
import { ASPECT_RATIOS, fitRectPercent, frameAspect } from './geometry';

const [r46, r810, r1012] = ASPECT_RATIOS;

describe('frameAspect', () => {
  it('uses width/height for portrait and inverts for landscape', () => {
    expect(frameAspect(r46, 'portrait')).toBeCloseTo(4 / 6);
    expect(frameAspect(r46, 'landscape')).toBeCloseTo(6 / 4);
  });

  it('gives the expected ratios for all three options', () => {
    expect(frameAspect(r810, 'portrait')).toBeCloseTo(0.8);
    expect(frameAspect(r1012, 'portrait')).toBeCloseTo(10 / 12);
  });
});

describe('fitRectPercent', () => {
  it('letterboxes a frame that is wider than the container', () => {
    // Container 3:4 (0.75), square frame (1.0) is wider, so it fills width.
    const r = fitRectPercent(0.75, 1);
    expect(r.width).toBe(100);
    expect(r.height).toBeCloseTo(75);
    expect(r.top).toBeCloseTo(12.5);
  });

  it('fills height and pillarboxes a narrower frame', () => {
    // Container 3:4 (0.75), frame 4:6 (0.667) is narrower.
    const r = fitRectPercent(0.75, 4 / 6);
    expect(r.height).toBe(100);
    expect(r.width).toBeCloseTo(((4 / 6) / 0.75) * 100, 6);
    expect(r.left).toBeCloseTo((100 - r.width) / 2);
    expect(r.top).toBe(0);
  });

  it('keeps the frame centered', () => {
    for (const frame of [4 / 6, 4 / 5, 5 / 6, 6 / 4, 5 / 4]) {
      const r = fitRectPercent(0.75, frame);
      expect(r.left + r.width / 2).toBeCloseTo(50);
      expect(r.top + r.height / 2).toBeCloseTo(50);
    }
  });

  it('never exceeds the container', () => {
    for (const frame of [4 / 6, 4 / 5, 5 / 6, 6 / 4, 5 / 4]) {
      const r = fitRectPercent(0.75, frame);
      expect(r.width).toBeLessThanOrEqual(100 + 1e-9);
      expect(r.height).toBeLessThanOrEqual(100 + 1e-9);
    }
  });

  it('matches the frame aspect ratio after conversion to pixels', () => {
    const containerW = 300;
    const containerH = 400;
    const frame = 5 / 6;
    const r = fitRectPercent(containerW / containerH, frame);
    const w = (r.width / 100) * containerW;
    const h = (r.height / 100) * containerH;
    expect(w / h).toBeCloseTo(frame);
  });
});
