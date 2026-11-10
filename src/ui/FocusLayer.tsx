import type { PointerEvent as ReactPointerEvent } from 'react';
import { useRef } from 'react';
import { toFrameCoords, type FocusMarker } from '../core/focusMarkers';

interface FocusLayerProps {
  markers: FocusMarker[];
  selectedId: number | null;
  onAdd: (x: number, y: number) => void;
  onMove: (id: number, x: number, y: number) => void;
  onSelect: (id: number | null) => void;
}

/**
 * Interactive layer covering the crop frame. Tap empty space to add a focus
 * marker, drag a marker to move it, tap a marker to select it.
 * Coordinates are normalized to the crop frame (0 to 1).
 */
export function FocusLayer({ markers, selectedId, onAdd, onMove, onSelect }: FocusLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const dragId = useRef<number | null>(null);

  const rawCoords = (e: ReactPointerEvent) => {
    const r = layerRef.current!.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height,
      box: { left: r.left, top: r.top, width: r.width, height: r.height },
    };
  };

  const handleBackgroundDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const { box } = rawCoords(e);
    const p = toFrameCoords(e.clientX, e.clientY, box);
    if (!p) return;
    // Parent decides whether the add succeeds; selection follows the new marker.
    onAdd(p.x, p.y);
  };

  const handleMarkerDown = (e: ReactPointerEvent<HTMLDivElement>, id: number) => {
    e.stopPropagation();
    dragId.current = id;
    onSelect(id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragId.current === null) return;
    const { x, y } = rawCoords(e);
    onMove(dragId.current, x, y);
  };

  const endDrag = () => {
    dragId.current = null;
  };

  return (
    <div
      ref={layerRef}
      className="focus-layer"
      onPointerDown={handleBackgroundDown}
      onPointerMove={handleMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {markers.map((m, i) => (
        <div
          key={m.id}
          className={m.id === selectedId ? 'focus-marker focus-marker-selected' : 'focus-marker'}
          style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%` }}
          onPointerDown={(e) => handleMarkerDown(e, m.id)}
          role="img"
          aria-label={`Focus point ${i + 1}${m.id === selectedId ? ', selected' : ''}`}
        >
          {i + 1}
        </div>
      ))}
    </div>
  );
}
