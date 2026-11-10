import { describe, it, expect } from 'vitest';
import { summarizeCapabilities } from './capabilities';

const byId = (list: ReturnType<typeof summarizeCapabilities>, id: string) =>
  list.find((c) => c.id === id)!;

describe('summarizeCapabilities', () => {
  it('marks every control unsupported when capabilities are missing', () => {
    const result = summarizeCapabilities(null);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((c) => c.supported === false)).toBe(true);
  });

  it('marks every control unsupported for an empty capabilities object', () => {
    expect(summarizeCapabilities({}).some((c) => c.supported)).toBe(false);
  });

  it('marks a control supported when the browser reports a range', () => {
    const result = summarizeCapabilities({ exposureTime: { min: 1, max: 1000 } });
    expect(byId(result, 'exposureTime').supported).toBe(true);
    expect(byId(result, 'iso').supported).toBe(false);
  });

  it('treats an empty array as not supported', () => {
    const result = summarizeCapabilities({ focusMode: [] });
    expect(byId(result, 'focusMode').supported).toBe(false);
  });

  it('treats a non-empty array of modes as supported', () => {
    const result = summarizeCapabilities({ exposureMode: ['manual', 'continuous'] });
    expect(byId(result, 'exposureMode').supported).toBe(true);
  });

  it('keeps a stable order and labels for the UI', () => {
    const result = summarizeCapabilities({});
    expect(result[0].id).toBe('exposureMode');
    expect(result[1].label).toBe('Shutter speed');
  });
});
