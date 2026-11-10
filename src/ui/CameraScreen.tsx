import { useEffect, useRef, useState } from 'react';
import { useCamera } from '../camera/useCamera';
import { CameraView } from '../camera/CameraView';
import { summarizeCapabilities } from '../core/capabilities';
import { STATUS_MESSAGES } from '../core/cameraStatus';
import {
  ASPECT_RATIOS,
  fitRectPercent,
  frameAspect,
  type AspectRatio,
  type Orientation,
} from '../core/geometry';
import {
  addMarker,
  moveMarker,
  removeMarker,
  MAX_FOCUS_MARKERS,
  type FocusMarker,
} from '../core/focusMarkers';
import {
  assumedBackgroundMm,
  distanceFromSliderPosition,
  dofForProfile,
  formatDistanceMm,
  previewBlurPx,
  sharpZoneRadiusPct,
  sliderPositionFromDistance,
} from '../core/dofSummary';
import { sensorHeightMm } from '../core/profile';
import type { Recommendation } from '../core/recommend';
import type { CameraProfile } from '../core/profile';
import { CropControls } from './CropControls';
import { CropOverlay } from './CropOverlay';
import { FocusLayer } from './FocusLayer';
import { DofOverlay } from './DofOverlay';
import { PreviewOverlay } from './PreviewOverlay';

/** Preview container is 3:4 (width / height). */
const PREVIEW_ASPECT = 3 / 4;

/** Focus distance slider range, in mm. */
const DISTANCE_MIN_MM = 250;
const DISTANCE_MAX_MM = 50000;

interface CameraScreenProps {
  profile: CameraProfile;
  recommendation: Recommendation;
  subjectMm: number;
  onSubjectMmChange: (mm: number) => void;
}

export function CameraScreen({ profile, recommendation, subjectMm, onSubjectMmChange }: CameraScreenProps) {
  const { status, stream, capabilities, retry } = useCamera();
  const controls = summarizeCapabilities(capabilities);
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [ratio, setRatio] = useState<AspectRatio>(ASPECT_RATIOS[0]);
  const [markers, setMarkers] = useState<FocusMarker[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showDof, setShowDof] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [frameHeightPx, setFrameHeightPx] = useState(0);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const rect = fitRectPercent(PREVIEW_ASPECT, frameAspect(ratio, orientation));
  const { result } = recommendation;

  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const update = () => setFrameHeightPx(el.getBoundingClientRect().height);
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const dof = dofForProfile(profile, result.feasible ? result.aperture : profile.maxAperture, subjectMm);
  const activeMarker = markers.find((m) => m.id === selectedId) ?? markers[0] ?? null;
  const centerX = activeMarker ? activeMarker.x * 100 : 50;
  const centerY = activeMarker ? activeMarker.y * 100 : 50;

  const blurPx = dof.summary
    ? previewBlurPx({
        focalMm: profile.focalLengthMm ?? 0,
        aperture: result.feasible ? result.aperture : profile.maxAperture,
        subjectMm,
        backgroundMm: assumedBackgroundMm(subjectMm),
        sensorHeightMm: sensorHeightMm(profile) ?? 24,
        frameHeightPx,
      })
    : 0;
  const sharpPct = dof.summary ? sharpZoneRadiusPct(dof.summary.limits.totalMm, subjectMm) : 100;
  // The preview is 3:4, so its width is the shorter side.
  const sharpRadiusPx = (sharpPct / 100) * (frameHeightPx * PREVIEW_ASPECT) * 0.5;

  const handleAdd = (x: number, y: number) => {
    const added = addMarker(markers, x, y);
    setMarkers(added.markers);
    if (added.added) setSelectedId(added.added.id);
  };

  const handleRemoveSelected = () => {
    if (selectedId === null) return;
    setMarkers((ms) => removeMarker(ms, selectedId));
    setSelectedId(null);
  };

  const handleClear = () => {
    setMarkers([]);
    setSelectedId(null);
  };

  return (
    <section className="screen">
      <div className="preview" ref={previewRef}>
        {status === 'active' && stream ? (
          <>
            <CameraView stream={stream} />
            <CropOverlay rect={rect} label={`${ratio.label} ${orientation}`}>
              {showPreview && (
                <PreviewOverlay
                  blurPx={blurPx}
                  sharpRadiusPx={sharpRadiusPx}
                  centerX={centerX}
                  centerY={centerY}
                />
              )}
              {showDof && dof.summary && <DofOverlay summary={dof.summary} subjectMm={subjectMm} />}
              <FocusLayer
                markers={markers}
                selectedId={selectedId}
                onAdd={handleAdd}
                onMove={(id, x, y) => setMarkers((ms) => moveMarker(ms, id, x, y))}
                onSelect={setSelectedId}
              />
            </CropOverlay>
          </>
        ) : status === 'starting' || status === 'active' ? (
          <div className="preview-state" role="status">
            Starting camera…
          </div>
        ) : (
          <div className="preview-state" role="status">
            {STATUS_MESSAGES[status]}
            {status !== 'insecure' && (
              <button type="button" className="button" onClick={retry}>
                Try again
              </button>
            )}
          </div>
        )}
      </div>

      <CropControls
        orientation={orientation}
        ratio={ratio}
        onOrientationChange={setOrientation}
        onRatioChange={setRatio}
      />

      <div className="card">
        <div className="badge-row">
          <span className="badge badge-recommend">
            f/{result.feasible ? result.aperture : profile.maxAperture} ·{' '}
            {result.feasible ? result.shutterLabel : 'no shutter'} · ISO{' '}
            {result.feasible ? result.iso : '—'}
          </span>
        </div>
        <h2 className="card-title">Overlays</h2>
        <div className="segmented" role="group" aria-label="Overlays">
          <button
            type="button"
            aria-pressed={showDof}
            className={showDof ? 'segment segment-active' : 'segment'}
            onClick={() => setShowDof((v) => !v)}
          >
            Sharp zone
          </button>
          <button
            type="button"
            aria-pressed={showPreview}
            className={showPreview ? 'segment segment-active' : 'segment'}
            onClick={() => setShowPreview((v) => !v)}
          >
            Preview
          </button>
        </div>

        <label className="field">
          <span>Subject distance: {formatDistanceMm(subjectMm)}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={sliderPositionFromDistance(subjectMm, DISTANCE_MIN_MM, DISTANCE_MAX_MM)}
            onChange={(e) =>
              onSubjectMmChange(
                distanceFromSliderPosition(Number(e.target.value), DISTANCE_MIN_MM, DISTANCE_MAX_MM),
              )
            }
          />
        </label>

        {dof.summary ? (
          <p className="muted small">
            Sharp from {formatDistanceMm(dof.summary.limits.nearMm)} to{' '}
            {formatDistanceMm(dof.summary.limits.farMm)} at f/
            {result.feasible ? result.aperture : profile.maxAperture}. Both overlays are approximate
            {dof.summary.approximateSensor ? ', and assume a full-frame sensor because yours is not set' : ''}
            . The preview shows blur only, not brightness or colour.
          </p>
        ) : (
          <p className="warn small">
            Add {dof.missing.join(' and ')} in the Profile tab to see the sharp zone.
          </p>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Focus points</h2>
        <p className="muted">
          Tap the frame to add a focus point ({markers.length}/{MAX_FOCUS_MARKERS}). Drag to move.
          Tap a point to select it.
        </p>
        <div className="button-row">
          <button
            type="button"
            className="button button-secondary"
            onClick={handleRemoveSelected}
            disabled={selectedId === null}
          >
            Remove selected
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={handleClear}
            disabled={markers.length === 0}
          >
            Clear all
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Camera controls on this device</h2>
        <p className="muted">
          Measured values come from the phone. Controls marked “Not available” cannot be changed
          by this app on this device.
        </p>
        <ul className="control-list">
          {controls.map((c) => (
            <li key={c.id}>
              <span>{c.label}</span>
              <span className={c.supported ? 'tag tag-ok' : 'tag tag-off'}>
                {c.supported ? 'Available' : 'Not available'}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
