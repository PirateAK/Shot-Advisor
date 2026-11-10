import { useEffect, useState } from 'react';
import { CameraScreen } from './ui/CameraScreen';
import { ExposureScreen } from './ui/ExposureScreen';
import { ProfileForm } from './ui/ProfileForm';
import { AboutScreen } from './ui/AboutScreen';
import { loadProfile, saveProfile } from './storage/profileStorage';
import type { CameraProfile } from './core/profile';
import type { LightInput, Priority } from './core/exposure';
import { recommend } from './core/recommend';

type Tab = 'camera' | 'profile' | 'exposure' | 'about';

const TABS: { id: Tab; label: string }[] = [
  { id: 'camera', label: 'Camera' },
  { id: 'profile', label: 'Profile' },
  { id: 'exposure', label: 'Exposure' },
  { id: 'about', label: 'About' },
];

const DEFAULT_LIGHT: LightInput = { source: 'estimate', ev100: 12, label: 'Overcast daylight' };

export function App() {
  const [tab, setTab] = useState<Tab>('camera');
  const [profile, setProfile] = useState<CameraProfile>(loadProfile);
  const [light, setLight] = useState<LightInput>(DEFAULT_LIGHT);
  const [priority, setPriority] = useState<Priority>('balanced');
  const [subjectMm, setSubjectMm] = useState(3000);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const recommendation = recommend(profile, light, priority);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Shot-Advisor</h1>
      </header>

      <main className="app-main">
        {tab === 'camera' && (
          <CameraScreen
            profile={profile}
            recommendation={recommendation}
            subjectMm={subjectMm}
            onSubjectMmChange={setSubjectMm}
          />
        )}
        {tab === 'profile' && <ProfileForm profile={profile} onChange={setProfile} />}
        {tab === 'exposure' && (
          <ExposureScreen
            profile={profile}
            light={light}
            onLightChange={setLight}
            priority={priority}
            onPriorityChange={setPriority}
          />
        )}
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
