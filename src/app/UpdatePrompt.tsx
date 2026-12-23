import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '../components/ui';
import { useApp } from './store';

/** Offers a new version. Stays silent during a workout, then appears afterwards. */
export function UpdatePrompt({ quiet }: { quiet: boolean }) {
  const { needRefresh: [ready, setReady], updateServiceWorker } = useRegisterSW({
    onRegisteredSW: (_url, reg) => { if (reg) setInterval(() => void reg.update().catch(() => {}), 60 * 60 * 1000); },
  });
  const active = useApp((s) => s.active);
  if (!ready || quiet || active) return null;
  return (
    <div className="update" role="status">
      <p className="strong grow">Update ready</p>
      <Button look="plain" onClick={() => setReady(false)}>Later</Button>
      <Button look="main" onClick={() => void updateServiceWorker(true)}>Update</Button>
    </div>
  );
}
