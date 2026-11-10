import type { ReactNode } from 'react';
import type { RectPercent } from '../core/geometry';

interface CropOverlayProps {
  rect: RectPercent;
  label: string;
  children?: ReactNode;
}

/** Dotted frame showing the selected crop. Children are positioned inside the frame. */
export function CropOverlay({ rect, label, children }: CropOverlayProps) {
  return (
    <div
      className="crop-frame"
      style={{
        left: `${rect.left}%`,
        top: `${rect.top}%`,
        width: `${rect.width}%`,
        height: `${rect.height}%`,
      }}
      role="group"
      aria-label={`Crop frame ${label}`}
    >
      <span className="crop-label">{label}</span>
      {children}
    </div>
  );
}
