import { phaseOf, useApp } from '../../app/store';
import { PathRibbon } from '../../components/PathRibbon';
import { Page } from '../../components/ui';
import { Phases } from './Phases';
import { Week } from './Week';

export function Overview() {
  const phase = useApp(phaseOf);
  const toPath = () => document.getElementById('plan-path')?.scrollIntoView({ block: 'center' });
  return (
    <Page title={phase.name}>
      <div className="stack-l">
        <div className="stack">
          <p className="lead">{phase.focus}.</p>
          <PathRibbon onOpen={toPath} />
        </div>
        <Week />
        <Phases />
      </div>
    </Page>
  );
}
