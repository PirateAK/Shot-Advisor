import { useCamera } from '../camera/useCamera';
import { CameraView } from '../camera/CameraView';
import { summarizeCapabilities } from '../core/capabilities';
import { STATUS_MESSAGES } from '../core/cameraStatus';

export function CameraScreen() {
  const { status, stream, capabilities, retry } = useCamera();
  const controls = summarizeCapabilities(capabilities);

  return (
    <section className="screen">
      <div className="preview">
        {status === 'active' && stream ? (
          <CameraView stream={stream} />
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
