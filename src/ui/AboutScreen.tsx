export const PRO_PHOTO_SORTER_URL = 'https://muskegman.gumroad.com/l/gvmaas';
export const MUSKEGMAN_URL = 'https://www.muskegman.com';

export function AboutScreen() {
  return (
    <section className="screen">
      <div className="card">
        <h2 className="card-title">About Shot-Advisor</h2>
        <p>
          Shot-Advisor helps you plan a shot: composition, focus, exposure, and depth of field.
          It only advises. It never controls your camera or saves your photos.
        </p>
        <p className="muted">
          Everything runs on your device. Camera frames are not uploaded, and the app has no
          account or analytics.
        </p>
      </div>

      <div className="card">
        <h2 className="card-title">Paid apps by Muskegman</h2>
        <p>
          <strong>Pro Photo Sorter</strong> — tag, rate, and store your photos on Windows. Offline,
          no account, no cloud.
        </p>
        <a className="button" href={PRO_PHOTO_SORTER_URL} target="_blank" rel="noopener noreferrer">
          Get Pro Photo Sorter
        </a>
        <p className="muted small">
          More from <a href={MUSKEGMAN_URL} target="_blank" rel="noopener noreferrer">muskegman.com</a>
        </p>
      </div>
    </section>
  );
}
