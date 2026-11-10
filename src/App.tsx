import { useState } from 'react';
import { CameraScreen } from './ui/CameraScreen';
import { AboutScreen } from './ui/AboutScreen';

type Tab = 'camera' | 'about';

export function App() {
  const [tab, setTab] = useState<Tab>('camera');

  return (
    <div className="app">
      <header className="app-header">
        <h1>Shot-Advisor</h1>
      </header>

      <main className="app-main">{tab === 'camera' ? <CameraScreen /> : <AboutScreen />}</main>

      <nav className="tab-bar" aria-label="Main">
        <button
          type="button"
          className={tab === 'camera' ? 'tab tab-active' : 'tab'}
          aria-current={tab === 'camera' ? 'page' : undefined}
          onClick={() => setTab('camera')}
        >
          Camera
        </button>
        <button
          type="button"
          className={tab === 'about' ? 'tab tab-active' : 'tab'}
          aria-current={tab === 'about' ? 'page' : undefined}
          onClick={() => setTab('about')}
        >
          About
        </button>
      </nav>
    </div>
  );
}
