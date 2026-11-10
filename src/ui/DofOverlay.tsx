import { formatDistanceMm, scalePositionMm } from '../core/dofSummary';
import type { DofSummary } from '../core/dofSummary';

interface DofOverlayProps {
  summary: DofSummary;
  subjectMm: number;
}

/** Far end of the depth scale bar: the far limit, or four times the subject distance when infinite. */
function scaleMaxMm(summary: DofSummary, subjectMm: number): number {
  const far = summary.limits.farMm;
  if (!Number.isFinite(far)) return subjectMm * 4;
  return Math.max(far * 1.15, subjectMm * 1.5);
}

/**
 * Depth scale inside the crop frame. The shaded band is the zone that should look sharp;
 * it is a distance scale, not a map of the picture, so it is drawn as a bar along the bottom.
 */
export function DofOverlay({ summary, subjectMm }: DofOverlayProps) {
  const { nearMm, farMm } = summary.limits;
  const max = scaleMaxMm(summary, subjectMm);
  const nearPct = scalePositionMm(nearMm, max) * 100;
  const farPct = scalePositionMm(farMm, max) * 100;
  const focusPct = scalePositionMm(subjectMm, max) * 100;

  return (
    <div className="dof-overlay" aria-hidden="true">
      <div className="dof-scale">
        <div className="dof-band" style={{ left: `${nearPct}%`, width: `${Math.max(0, farPct - nearPct)}%` }} />
        <div className="dof-focus" style={{ left: `${focusPct}%` }} />
        <span className="dof-tick dof-tick-near" style={{ left: `${nearPct}%` }}>
          {formatDistanceMm(nearMm)}
        </span>
        <span className="dof-tick dof-tick-far" style={{ left: `${farPct}%` }}>
          {formatDistanceMm(farMm)}
        </span>
      </div>
      <div className="dof-caption">
        Sharp zone {formatDistanceMm(nearMm)} – {formatDistanceMm(farMm)} · approximate
      </div>
    </div>
  );
}
