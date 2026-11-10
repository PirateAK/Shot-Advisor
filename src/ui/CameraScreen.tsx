import { useState } from 'react';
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
import { CropControls } from './CropControls';
import { CropOverlay } from './CropOverlay';
import { FocusLayer } from './FocusLayer';

/** Preview container is 3:4 (width / height). */
const PREVIEW_ASPECT = 3 / 4;

export function CameraScreen() {
  const { status, stream, capabilities, retry } = useCamera();
  const controls = summarizeCapabilities(capabilities);
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [ratio, setRatio] = useState<AspectRatio>(ASPECT_RATIOS[0]);
  const [markers, setMarkers] = useState<FocusMarker[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const rect = fitRectPercent(PREVIEW_ASPECT, frameAspect(ratio, orientation));

  const handleAdd = (x: number, y: number) => {
    const result = addMarker(markers, x, y);
    setMarkers(result.markers);
    if (result.added) setSelectedId(result.added.id);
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
      <div className="preview">
        {status === 'active' && stream ? (
          <>
            <CameraView stream={stream} />
            <CropOverlay rect={rect} label={`${ratio.label} ${orientation}`}>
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
