export type ControlId =
  | 'exposureMode'
  | 'exposureTime'
  | 'iso'
  | 'exposureCompensation'
  | 'focusMode'
  | 'focusDistance'
  | 'whiteBalanceMode'
  | 'zoom'
  | 'torch';

export interface ControlStatus {
  id: ControlId;
  label: string;
  supported: boolean;
}

const CONTROLS: { id: ControlId; label: string }[] = [
  { id: 'exposureMode', label: 'Exposure mode' },
  { id: 'exposureTime', label: 'Shutter speed' },
  { id: 'iso', label: 'ISO' },
  { id: 'exposureCompensation', label: 'Exposure compensation' },
  { id: 'focusMode', label: 'Focus mode' },
  { id: 'focusDistance', label: 'Focus distance' },
  { id: 'whiteBalanceMode', label: 'White balance' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'torch', label: 'Torch' },
];

/** A control counts as supported only if the browser reports a non-empty capability for it. */
function isReported(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true;
}

/**
 * Summarises which camera controls the browser reports for the active track.
 * Pass the result of `track.getCapabilities()`, or null when unavailable.
 * Controls that are not reported are marked unsupported; the app must never
 * pretend a control changed the camera when it did not.
 */
export function summarizeCapabilities(
  capabilities: Record<string, unknown> | null | undefined,
): ControlStatus[] {
  return CONTROLS.map(({ id, label }) => ({
    id,
    label,
    supported: isReported(capabilities?.[id]),
  }));
}
