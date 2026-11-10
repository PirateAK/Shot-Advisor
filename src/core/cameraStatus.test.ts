import { describe, it, expect } from 'vitest';
import { classifyCameraError } from './cameraStatus';

describe('classifyCameraError', () => {
  it.each([
    ['NotAllowedError', 'denied'],
    ['SecurityError', 'denied'],
    ['NotFoundError', 'unavailable'],
    ['NotReadableError', 'unavailable'],
    ['OverconstrainedError', 'unavailable'],
    ['SomethingElse', 'error'],
  ])('maps %s to %s', (name, expected) => {
    expect(classifyCameraError(name)).toBe(expected);
  });
});
