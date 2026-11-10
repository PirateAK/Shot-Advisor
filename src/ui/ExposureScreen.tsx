import { useMemo, useState } from 'react';
import {
  LIGHT_PRESETS,
  PRIORITIES,
  STANDARD_ISOS,
  ev100,
  equivalents,
  formatShutter,
  handheldMaxShutter,
  solveExposure,
  STANDARD_APERTURES,
  type LightInput,
  type Priority,
} from '../core/exposure';
import { SHUTTER_OPTIONS, cropFactor, equivalentFocalLengthMm, type CameraProfile } from '../core/profile';

interface ExposureScreenProps {
  profile: CameraProfile;
  light: LightInput;
  onLightChange: (light: LightInput) => void;
}

const FREEZE_MAX_SHUTTER_S = 1 / 500;

export function ExposureScreen({ profile, light, onLightChange }: ExposureScreenProps) {
  const [priority, setPriority] = useState<Priority>('balanced');
  const [showCalibration, setShowCalibration] = useState(false);
  const [reading, setReading] = useState({ aperture: 8, shutterS: 1 / 125, iso: 100 });

  const priorityDef = PRIORITIES.find((p) => p.id === priority)!;

  const result = useMemo(() => {
    const equiv = equivalentFocalLengthMm(profile);
    const handheld = handheldMaxShutter(equiv);
    const isFreeze = priority === 'freeze';
    return solveExposure({
      ev100: light.ev100,
      targetAperture: priorityDef.targetAperture,
      maxShutterS: isFreeze ? FREEZE_MAX_SHUTTER_S : handheld.seconds,
      limitReason: isFreeze ? 'motion-freezing speed' : 'handheld-safe speed',
      maxShutterAssumed: !isFreeze && handheld.assumed,
      profile,
      cropFactor: cropFactor(profile),
    });
  }, [profile, light, priority, priorityDef]);

  const extraRows = result.feasible ? equivalents(light.ev100, result) : [];

  const useReading = () => {
    const ev = ev100(reading.aperture, reading.shutterS, reading.iso);
    onLightChange({
      source: 'measured',
      ev100: ev,
      label: `Your meter: f/${reading.aperture}, ${formatShutter(reading.shutterS)}, ISO ${reading.iso}`,
    });
  };

  return (
    <section className="screen">
      <div className="card">
        <div className="badge-row">
          <span className={light.source === 'measured' ? 'badge badge-measured' : 'badge badge-estimate'}>
            {light.source === 'measured' ? 'Light: measured' : 'Light: estimated'}
          </span>
        </div>
        <h2 className="card-title">Scene light</h2>
        <p className="muted small">
          {light.label} (EV100 {light.ev100.toFixed(1)})
        </p>
        {light.source === 'estimate' && (
          <p className="muted small">
            Estimates are roughly ±2 EV. For reliable numbers, take a reading with your own camera meter.
          </p>
        )}

        <label className="field">
          <span>Quick estimate</span>
          <select
            value=""
            onChange={(e) => {
              const preset = LIGHT_PRESETS.find((p) => p.id === e.target.value);
              if (preset) onLightChange({ source: 'estimate', ev100: preset.ev100, label: preset.label });
            }}
          >
            <option value="" disabled>
              Choose a scene…
            </option>
            {LIGHT_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="button button-secondary"
          onClick={() => setShowCalibration((v) => !v)}
          aria-expanded={showCalibration}
        >
          {showCalibration ? 'Hide meter reading' : 'Enter my meter reading'}
        </button>

        {showCalibration && (
          <div className="form">
            <p className="muted small">
              Set the exposure your camera meter suggests for this scene, then enter those values.
            </p>
            <div className="field-row">
              <label className="field">
                <span>Aperture (f/)</span>
                <select
                  value={reading.aperture}
                  onChange={(e) => setReading({ ...reading, aperture: Number(e.target.value) })}
                >
                  {STANDARD_APERTURES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Shutter</span>
                <select
                  value={reading.shutterS}
                  onChange={(e) => setReading({ ...reading, shutterS: Number(e.target.value) })}
                >
                  {SHUTTER_OPTIONS.map((s) => (
                    <option key={s.label} value={s.seconds}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>ISO</span>
                <select
                  value={reading.iso}
                  onChange={(e) => setReading({ ...reading, iso: Number(e.target.value) })}
                >
                  {STANDARD_ISOS.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button type="button" className="button" onClick={useReading}>
              Use this reading
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">What are you trying to do?</h2>
        <div className="segmented segmented-wrap" role="group" aria-label="Priority">
          {PRIORITIES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={priority === p.id}
              className={priority === p.id ? 'segment segment-active' : 'segment'}
              onClick={() => setPriority(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <p className="muted small">{priorityDef.why}</p>
      </div>

      {result.feasible ? (
        <>
          <div className="card">
            <div className="badge-row">
              <span className="badge badge-recommend">Recommended settings</span>
            </div>
            <div className="settings-row">
              <div>
                <span className="settings-label">Aperture</span>
                <strong>f/{result.aperture}</strong>
              </div>
              <div>
                <span className="settings-label">Shutter</span>
                <strong>{result.shutterLabel}</strong>
              </div>
              <div>
                <span className="settings-label">ISO</span>
                <strong>{result.iso}</strong>
              </div>
            </div>
            <p className="muted small">
              Rounded to standard camera steps, so the exposure is within about ±0.5 stop of the calculated
              value. Check the result on your own camera meter.
            </p>
          </div>

          {result.warnings.length > 0 && (
            <div className="card card-warn">
              <h2 className="card-title">Check before you shoot</h2>
              <ul className="bullets">
                {result.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="card">
            <h2 className="card-title">Why these settings</h2>
            <ul className="bullets">
              {result.why.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2 className="card-title">Same exposure, one change at a time</h2>
            <ul className="control-list">
              {extraRows.map((row) => (
                <li key={row.label}>
                  <span>{row.label}</span>
                  <span className="mono">
                    f/{row.aperture} · {formatShutter(row.shutterS)} · ISO {row.iso}
                  </span>
                </li>
              ))}
            </ul>
            <p className="muted small">
              Each row lets in the same amount of light. Choose the one that fits your depth of field,
              motion, and noise needs.
            </p>
          </div>
        </>
      ) : (
        <div className="card card-warn">
          <h2 className="card-title">No exposure found</h2>
          <ul className="bullets">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
