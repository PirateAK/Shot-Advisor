import type { CSSProperties } from 'react';

interface PreviewOverlayProps {
  /** Blur radius in CSS pixels for the out-of-focus areas. */
  blurPx: number;
  /** Radius of the sharp zone in CSS pixels. */
  sharpRadiusPx: number;
  /** Centre of the sharp zone, in percent of the crop frame. */
  centerX: number;
  centerY: number;
}

/**
 * Approximate depth-of-field preview. It blurs the live view outside a circular sharp zone,
 * which is how a shallow depth of field reads at a glance. It does not simulate brightness,
 * colour, or the exact shape of the sharp zone.
 */
export function PreviewOverlay({ blurPx, sharpRadiusPx, centerX, centerY }: PreviewOverlayProps) {
  const inner = Math.max(0, sharpRadiusPx);
  const outer = inner + 8;
  const gradient = `radial-gradient(circle at ${centerX}% ${centerY}%, transparent ${inner}px, #000 ${outer}px)`;
  const style: CSSProperties = {
    backdropFilter: `blur(${blurPx.toFixed(1)}px)`,
    WebkitBackdropFilter: `blur(${blurPx.toFixed(1)}px)`,
    maskImage: gradient,
    WebkitMaskImage: gradient,
  };

  return (
    <div className="preview-sim" aria-hidden="true">
      <div className="preview-sim-blur" style={style} />
      <div
        className="preview-sim-sharp"
        style={{
          left: `${centerX}%`,
          top: `${centerY}%`,
          width: `${inner * 2}px`,
          height: `${inner * 2}px`,
        }}
      />
      <div className="preview-sim-label">Preview approximation · blur only</div>
    </div>
  );
}
