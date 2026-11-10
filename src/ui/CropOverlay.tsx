import type { RectPercent } from '../core/geometry';

interface CropOverlayProps {
  rect: RectPercent;
  label: string;
}

/** Dotted frame showing the selected crop. Purely presentational. */
export function CropOverlay({ rect, label }: CropOverlayProps) {
  return (
    <div
      className="crop-frame"
      style={{
        left: `${rect.left}%`,
        top: `${rect.top}%`,
        width: `${rect.width}%`,
        height: `${rect.height}%`,
      }}
      role="img"
      aria-label={`Crop frame ${label}`}
    >
      <span className="crop-label">{label}</span>
    </div>
  );
}
