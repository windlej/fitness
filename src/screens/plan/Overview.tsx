import { phaseOf, today as todayISO, useApp } from '../../app/store';
import { Page } from '../../components/ui';
import { weekNumber } from '../../domain/schedule';
import { Phases } from './Phases';
import { Week } from './Week';

export function Overview() {
  const state = useApp((s) => s);
  const phase = phaseOf(state);
  const week = weekNumber(state.position, todayISO());
  return (
    <Page title={phase.name}>
      <div className="stack-l">
        <div className="stack-s">
          <p className="lead">{phase.focus}.</p>
          <p className="muted">{week > phase.weeks ? 'Stay as long as you like.' : `Week ${week} of ${phase.weeks}`}</p>
        </div>
        <Week />
        <Phases />
      </div>
    </Page>
  );
}
