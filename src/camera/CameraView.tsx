import { useEffect, useRef } from 'react';

interface CameraViewProps {
  stream: MediaStream;
}

/** Renders a live camera stream. Stream lifecycle is owned by useCamera. */
export function CameraView({ stream }: CameraViewProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.srcObject = stream;
    void video.play().catch(() => {
      // Autoplay can be blocked until user interaction; muted + playsInline usually avoids this.
    });
    return () => {
      video.srcObject = null;
    };
  }, [stream]);

  return <video ref={ref} className="camera-view" autoPlay muted playsInline />;
}
