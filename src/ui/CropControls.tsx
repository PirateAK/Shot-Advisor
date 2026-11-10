import { ASPECT_RATIOS, type AspectRatio, type Orientation } from '../core/geometry';

interface CropControlsProps {
  orientation: Orientation;
  ratio: AspectRatio;
  onOrientationChange: (o: Orientation) => void;
  onRatioChange: (r: AspectRatio) => void;
}

export function CropControls({
  orientation,
  ratio,
  onOrientationChange,
  onRatioChange,
}: CropControlsProps) {
  return (
    <div className="crop-controls">
      <div className="segmented" role="group" aria-label="Orientation">
        {(['portrait', 'landscape'] as const).map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={orientation === o}
            className={orientation === o ? 'segment segment-active' : 'segment'}
            onClick={() => onOrientationChange(o)}
          >
            {o === 'portrait' ? 'Portrait' : 'Landscape'}
          </button>
        ))}
      </div>
      <div className="segmented" role="group" aria-label="Aspect ratio">
        {ASPECT_RATIOS.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-pressed={ratio.id === r.id}
            className={ratio.id === r.id ? 'segment segment-active' : 'segment'}
            onClick={() => onRatioChange(r)}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}
