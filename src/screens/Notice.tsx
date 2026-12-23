import { useState } from 'react';
import type { NoticeKind } from '../app/notices';
import { go } from '../app/router';
import { dismissPlanNews, setPosition, today, updateSettings } from '../app/store';
import { Button } from '../components/ui';

export function Notice({ notice }: { notice: NoticeKind }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  if (notice.kind === 'plan') {
    return (
      <section className="card today-notice stack" aria-label="Plan update">
        <h2 className="subtitle">Your coach updated the plan</h2>
        {notice.note && <p>{notice.note}</p>}
        <ul className="today-changes">{notice.changes.map((c) => <li key={c}>{c}</li>)}</ul>
        <p className="muted">Your own changes and history are still here.</p>
        <Button onClick={dismissPlanNews}>Got it</Button>
      </section>
    );
  }
  if (notice.kind === 'phase') {
    return (
      <section className="card today-notice stack">
        <h2 className="subtitle">{notice.phase.name} is open to you</h2>
        <p>Your last sessions felt good. Next up: {notice.phase.focus.charAt(0).toLowerCase() + notice.phase.focus.slice(1)}. There’s no hurry.</p>
        <div className="row wrap">
          <Button look="main" onClick={() => setPosition({ phaseId: notice.phase.id, since: today() })}>Move on</Button>
          <Button onClick={() => setHidden(true)}>Stay here for now</Button>
        </div>
      </section>
    );
  }
  return (
    <section className="card today-notice stack">
      <h2 className="subtitle">Keep a copy</h2>
      <p>Your history lives only on this phone. Saving a backup takes a moment.</p>
      <div className="row wrap">
        <Button look="main" onClick={() => go('/settings')}>Save a backup</Button>
        <Button onClick={() => updateSettings({ backupReminderDismissedAt: new Date().toISOString() })}>Later</Button>
      </div>
    </section>
  );
}
