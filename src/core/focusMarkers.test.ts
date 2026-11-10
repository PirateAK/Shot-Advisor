import { describe, it, expect } from 'vitest';
import {
  addMarker,
  clamp01,
  moveMarker,
  removeMarker,
  toFrameCoords,
  MAX_FOCUS_MARKERS,
  type FocusMarker,
} from './focusMarkers';

const box = { left: 100, top: 50, width: 200, height: 400 };

describe('toFrameCoords', () => {
  it('maps the box corners and centre to 0..1', () => {
    expect(toFrameCoords(100, 50, box)).toEqual({ x: 0, y: 0 });
    expect(toFrameCoords(300, 450, box)).toEqual({ x: 1, y: 1 });
    expect(toFrameCoords(200, 250, box)).toEqual({ x: 0.5, y: 0.5 });
  });

  it('returns null for points outside the box', () => {
    expect(toFrameCoords(99, 100, box)).toBeNull();
    expect(toFrameCoords(150, 451, box)).toBeNull();
  });

  it('returns null for a degenerate box', () => {
    expect(toFrameCoords(0, 0, { left: 0, top: 0, width: 0, height: 10 })).toBeNull();
  });
});

describe('clamp01', () => {
  it('clamps below 0 and above 1', () => {
    expect(clamp01(-0.2)).toBe(0);
    expect(clamp01(1.4)).toBe(1);
    expect(clamp01(0.3)).toBe(0.3);
  });
});

describe('addMarker', () => {
  it('adds a marker with a new id', () => {
    const first = addMarker([], 0.2, 0.3);
    expect(first.markers).toEqual([{ id: 1, x: 0.2, y: 0.3 }]);
    const second = addMarker(first.markers, 0.5, 0.5);
    expect(second.markers.map((m) => m.id)).toEqual([1, 2]);
  });

  it('refuses to add beyond the maximum', () => {
    let markers: FocusMarker[] = [];
    for (let i = 0; i < MAX_FOCUS_MARKERS; i++) {
      markers = addMarker(markers, 0.5, 0.5).markers;
    }
    const result = addMarker(markers, 0.1, 0.1);
    expect(result.added).toBeNull();
    expect(result.markers).toHaveLength(MAX_FOCUS_MARKERS);
  });

  it('keeps ids unique among live markers after removals', () => {
    const a = addMarker([], 0.1, 0.1).markers;
    const b = addMarker(a, 0.2, 0.2).markers;
    const pruned = removeMarker(b, 2);
    const c = addMarker(pruned, 0.3, 0.3).markers;
    const ids = c.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(1);
  });
});

describe('moveMarker', () => {
  it('moves only the target and clamps to the frame', () => {
    const markers: FocusMarker[] = [
      { id: 1, x: 0.1, y: 0.1 },
      { id: 2, x: 0.5, y: 0.5 },
    ];
    const moved = moveMarker(markers, 2, 1.5, -0.3);
    expect(moved[0]).toEqual({ id: 1, x: 0.1, y: 0.1 });
    expect(moved[1]).toEqual({ id: 2, x: 1, y: 0 });
  });
});

describe('removeMarker', () => {
  it('removes only the given id', () => {
    const markers: FocusMarker[] = [
      { id: 1, x: 0, y: 0 },
      { id: 2, x: 1, y: 1 },
    ];
    expect(removeMarker(markers, 1)).toEqual([{ id: 2, x: 1, y: 1 }]);
    expect(removeMarker(markers, 99)).toEqual(markers);
  });
});
