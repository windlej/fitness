import { useState } from 'react';
import { phaseOf, updateSettings, useApp } from '../app/store';
import { SAFETY } from '../safety/copy';
import { Button, Sheet } from './ui';

/** Two short panels on first open. Closing it any way counts as seen. */
export function Welcome() {
  const phase = useApp(phaseOf);
  const open = useApp((s) => !s.active && (s.settings.welcomeSeen === false || (s.settings.welcomeSeen === undefined && s.logs.length === 0)));
  const [step, setStep] = useState(0);
  const done = () => { updateSettings({ welcomeSeen: true }); setStep(0); };
  const focus = phase.focus.charAt(0).toLowerCase() + phase.focus.slice(1);

  return (
    <Sheet open={open} onClose={done} title={step === 0 ? 'Start where you are.' : 'How you are shapes the day.'}>
      <div className="stack">
        {step === 0 ? (
          <>
            <p className="lead">Your plan begins with {phase.name}: {focus}. There’s no deadline.</p>
            <p>{SAFETY.timing}</p>
            <Button look="main" big wide onClick={() => setStep(1)}>Next</Button>
          </>
        ) : (
          <>
            <p className="lead">{SAFETY.welcome}</p>
            <Button look="main" big wide onClick={done}>Let’s begin</Button>
          </>
        )}
        <Button look="plain" wide onClick={done}>Skip</Button>
      </div>
    </Sheet>
  );
}
