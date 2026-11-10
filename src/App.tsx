import { useEffect, useState } from 'react';
import { CameraScreen } from './ui/CameraScreen';
import { ProfileForm } from './ui/ProfileForm';
import { AboutScreen } from './ui/AboutScreen';
import { loadProfile, saveProfile } from './storage/profileStorage';
import type { CameraProfile } from './core/profile';

type Tab = 'camera' | 'profile' | 'about';

const TABS: { id: Tab; label: string }[] = [
  { id: 'camera', label: 'Camera' },
  { id: 'profile', label: 'Profile' },
  { id: 'about', label: 'About' },
];

export function App() {
  const [tab, setTab] = useState<Tab>('camera');
  const [profile, setProfile] = useState<CameraProfile>(loadProfile);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Shot-Advisor</h1>
      </header>

      <main className="app-main">
        {tab === 'camera' && <CameraScreen />}
        {tab === 'profile' && <ProfileForm profile={profile} onChange={setProfile} />}
        {tab === 'about' && <AboutScreen />}
      </main>

      <nav className="tab-bar" aria-label="Main">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'tab tab-active' : 'tab'}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
