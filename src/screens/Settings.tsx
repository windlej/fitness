import { useState } from 'react';
import { go } from '../app/router';
import { updateSettings, useApp } from '../app/store';
import { SafetyList } from '../components/SafetyList';
import { Button, Page, Segmented, Sheet, Switch } from '../components/ui';
import { SAFETY } from '../safety/copy';
import { DataSection } from './settings/DataSection';
import './settings.css';

const licenses = `${import.meta.env.BASE_URL}licenses/`;

export function SettingsScreen() {
  const settings = useApp((s) => s.settings);
  const [help, setHelp] = useState(false);
  return (
    <Page title="Settings">
      <div className="set stack">
        <section className="card stack" aria-labelledby="set-help">
          <h2 className="subtitle" id="set-help">Your safety</h2>
          <Button big wide icon="heart" onClick={() => setHelp(true)}>When to get help</Button>
          <p className="muted">{SAFETY.notMedicalAdvice}</p>
          <p className="muted">{SAFETY.timing}</p>
          <Button look="plain" onClick={() => { updateSettings({ welcomeSeen: false }); go('/today'); }}>Show the welcome again</Button>
        </section>

        <section className="card stack" aria-labelledby="set-app">
          <h2 className="subtitle" id="set-app">How it looks and sounds</h2>
          <Segmented label="Look" value={settings.theme} onChange={(theme) => updateSettings({ theme })}
            options={[{ value: 'auto', label: 'Auto' }, { value: 'day', label: 'Day' }, { value: 'evening', label: 'Evening' }]} />
          <div className="set-switches">
            <Switch label="Sound" checked={settings.sound} onChange={(sound) => updateSettings({ sound })} />
            {'vibrate' in navigator && <Switch label="Haptics" checked={settings.haptics} onChange={(haptics) => updateSettings({ haptics })} />}
            <Switch label="Reduce motion" hint="Also follows your phone’s setting."
              checked={settings.motion === 'reduced'} onChange={(v) => updateSettings({ motion: v ? 'reduced' : 'auto' })} />
            <Switch label="Always show videos" hint="Videos come from YouTube and load only when you press play."
              checked={settings.alwaysShowVideos} onChange={(alwaysShowVideos) => updateSettings({ alwaysShowVideos })} />
          </div>
        </section>

        <DataSection />

        <footer className="set-foot stack-s">
          <a className="set-link" href="#/coach">For the coach</a>
          <p>Set in Newsreader and Figtree, both under the SIL Open Font License.</p>
          <p>
            <a className="set-link" href={`${licenses}newsreader.txt`}>Newsreader license</a>
            <a className="set-link" href={`${licenses}figtree.txt`}>Figtree license</a>
          </p>
        </footer>
      </div>

      <Sheet open={help} onClose={() => setHelp(false)} title="When to get help">
        <div className="stack">
          <SafetyList />
          <p>{SAFETY.notMedicalAdvice}</p>
        </div>
      </Sheet>
    </Page>
  );
}
