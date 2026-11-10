import {
  SENSOR_PRESETS,
  SHUTTER_OPTIONS,
  cropFactor,
  equivalentFocalLengthMm,
  missingForDof,
  validateProfile,
  type CameraProfile,
} from '../core/profile';

interface ProfileFormProps {
  profile: CameraProfile;
  onChange: (next: CameraProfile) => void;
}

const ISO_OPTIONS = [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600];
const CUSTOM_SENSOR = 'custom';

const num = (raw: string): number => (raw.trim() === '' ? NaN : Number(raw));
/** Empty string for null or NaN so number inputs never display "NaN". */
const shown = (v: number | null): number | string => (v === null || Number.isNaN(v) ? '' : v);

export function ProfileForm({ profile, onChange }: ProfileFormProps) {
  const set = (patch: Partial<CameraProfile>) => onChange({ ...profile, ...patch });
  const errors = validateProfile(profile);
  const missing = missingForDof(profile);
  const equiv = equivalentFocalLengthMm(profile);
  const crop = cropFactor(profile);

  const onSensorPreset = (id: string) => {
    if (id === CUSTOM_SENSOR) {
      set({ sensorPresetId: CUSTOM_SENSOR });
      return;
    }
    const preset = SENSOR_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    set({
      sensorPresetId: id,
      sensorWidthMm: preset.widthMm,
      sensorHeightMm: preset.heightMm,
    });
  };

  const onSensorDim = (key: 'sensorWidthMm' | 'sensorHeightMm', raw: string) => {
    set({ [key]: num(raw), sensorPresetId: CUSTOM_SENSOR } as Partial<CameraProfile>);
  };

  const toggleFocalUnknown = (unknown: boolean) => {
    set({ focalLengthMm: unknown ? null : profile.focalLengthMm ?? 50 });
  };

  return (
    <section className="screen">
      <div className="card form">
        <h2 className="card-title">Camera and lens</h2>
        <p className="muted small">
          Enter the values for the camera and lens you plan to use. Missing values make some
          estimates approximate.
        </p>

        <label className="field">
          <span>Profile name</span>
          <input
            type="text"
            value={profile.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </label>

        <label className="field">
          <span>Sensor size</span>
          <select
            value={profile.sensorPresetId}
            onChange={(e) => onSensorPreset(e.target.value)}
          >
            {SENSOR_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
            <option value={CUSTOM_SENSOR}>Custom</option>
          </select>
        </label>

        {profile.sensorPresetId === CUSTOM_SENSOR && (
          <div className="field-row">
            <label className="field">
              <span>Width (mm)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={shown(profile.sensorWidthMm)}
                onChange={(e) => onSensorDim('sensorWidthMm', e.target.value)}
              />
            </label>
            <label className="field">
              <span>Height (mm)</span>
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={shown(profile.sensorHeightMm)}
                onChange={(e) => onSensorDim('sensorHeightMm', e.target.value)}
              />
            </label>
          </div>
        )}

        <div className="field">
          <span>Focal length (mm)</span>
          <div className="field-row">
            <input
              type="number"
              inputMode="decimal"
              step="1"
              disabled={profile.focalLengthMm === null}
              value={shown(profile.focalLengthMm)}
              onChange={(e) => set({ focalLengthMm: num(e.target.value) })}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={profile.focalLengthMm === null}
                onChange={(e) => toggleFocalUnknown(e.target.checked)}
              />
              Unknown
            </label>
          </div>
        </div>

        <div className="field-row">
          <label className="field">
            <span>Widest aperture (f/)</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={Number.isNaN(profile.maxAperture) ? '' : profile.maxAperture}
              onChange={(e) => set({ maxAperture: num(e.target.value) })}
            />
          </label>
          <label className="field">
            <span>Smallest aperture (f/)</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              value={Number.isNaN(profile.minAperture) ? '' : profile.minAperture}
              onChange={(e) => set({ minAperture: num(e.target.value) })}
            />
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span>ISO minimum</span>
            <select value={profile.isoMin} onChange={(e) => set({ isoMin: Number(e.target.value) })}>
              {ISO_OPTIONS.map((iso) => (
                <option key={iso} value={iso}>
                  {iso}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>ISO maximum</span>
            <select value={profile.isoMax} onChange={(e) => set({ isoMax: Number(e.target.value) })}>
              {ISO_OPTIONS.map((iso) => (
                <option key={iso} value={iso}>
                  {iso}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span>Fastest shutter</span>
            <select
              value={profile.shutterMinS}
              onChange={(e) => set({ shutterMinS: Number(e.target.value) })}
            >
              {SHUTTER_OPTIONS.map((s) => (
                <option key={s.label} value={s.seconds}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Slowest shutter</span>
            <select
              value={profile.shutterMaxS}
              onChange={(e) => set({ shutterMaxS: Number(e.target.value) })}
            >
              {SHUTTER_OPTIONS.map((s) => (
                <option key={s.label} value={s.seconds}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="derived">
          <p>
            <strong>Calculated, not measured.</strong>
          </p>
          <p>
            {equiv !== null && crop !== null
              ? `35 mm equivalent: ${equiv.toFixed(0)} mm (crop factor ${crop.toFixed(2)}×).`
              : 'Equivalent focal length unavailable until sensor size and focal length are set.'}
          </p>
          {missing.length > 0 && (
            <p className="warn">
              Missing: {missing.join(', ')}. Depth-of-field estimates will be approximate.
            </p>
          )}
        </div>

        {errors.length > 0 && (
          <ul className="errors" role="alert">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
