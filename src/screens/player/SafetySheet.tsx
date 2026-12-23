import { SafetyList } from '../../components/SafetyList';
import { Button, SafetyNote, Sheet } from '../../components/ui';
import { SAFETY } from '../../safety/copy';
import type { StopKind } from './SafetyStop';

interface Props {
  view: 'closed' | 'choose' | 'doming';
  alreadyEasier: boolean;
  onClose: () => void;
  onPick: (id: string, severity: StopKind) => void;
  onDoming: () => void;
  onMakeEasier: () => void;
}

export function SafetySheet({ view, alreadyEasier, onClose, onPick, onDoming, onMakeEasier }: Props) {
  return (
    <Sheet open={view !== 'closed'} onClose={onClose} title={view === 'doming' ? SAFETY.doming.label : SAFETY.chooser.title}>
      {view === 'doming' ? (
        <div className="stack">
          <SafetyNote title={SAFETY.doming.title} icon="heart"><p>{SAFETY.doming.body}</p></SafetyNote>
          <Button look="main" big wide onClick={onMakeEasier}>{alreadyEasier ? 'Skip this one' : SAFETY.doming.action}</Button>
        </div>
      ) : (
        <div className="stack">
          <p className="lead">{SAFETY.chooser.body}</p>
          <SafetyList onPick={onPick} />
          <div className="player-doming"><Button big wide onClick={onDoming}>{SAFETY.doming.label}</Button></div>
        </div>
      )}
    </Sheet>
  );
}
