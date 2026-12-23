import { useState } from 'react';
import { LEVEL_WORDS } from '../../app/labels';
import { exerciseById, setOverlay, useApp } from '../../app/store';
import { ExercisePicker } from '../../components/ExercisePicker';
import { Button, Segmented, Sheet, Stepper } from '../../components/ui';
import { patchItem, removeItem, restoreItem, setOrder } from '../../domain/merge';
import type { Exercise, ItemPatch, Level, MergedSession } from '../../types';

interface Props { session: MergedSession; itemId: string | null; onClose: () => void; onSaid: (s: string) => void }

export function ItemSheet({ session, itemId, onClose, onSaid }: Props) {
  const state = useApp((s) => s);
  const [swapping, setSwapping] = useState(false);
  const [said, setSaid] = useState('');
  const index = session.items.findIndex((i) => i.id === itemId);
  const item = session.items[index];
  const exercise = item && exerciseById(state, item.exerciseId);

  const patch = (p: ItemPatch) => { setOverlay(patchItem(state.overlay, session.id, item.id, p)); setSaid('Saved.'); };
  const close = () => { setSaid(''); onClose(); };

  const moveBy = (by: -1 | 1) => {
    const ids = session.items.map((i) => i.id);
    [ids[index], ids[index + by]] = [ids[index + by], ids[index]];
    setOverlay(setOrder(state.overlay, session.id, ids, item.id));
    setSaid(`Moved ${by < 0 ? 'up' : 'down'}. Now ${index + by + 1} of ${ids.length}.`);
  };
  const remove = () => {
    setOverlay(removeItem(state.overlay, session.id, item.id));
    onSaid(`${exercise?.name ?? 'Exercise'} taken out. You can put it back below the list.`);
    close();
  };
  const swap = (e: Exercise) => {
    patch({ exerciseId: e.id });
    setSwapping(false);
    setSaid(`Swapped to ${e.name}.`);
  };

  const harder = exercise?.harder && !exercise.harder.impact && exercise.harder.coreLoad !== 'high' ? exercise.harder : null;
  // She may already be at a level that isn't offered here; still show it as chosen.
  const levels: Level[] = harder || item?.level === 'harder' ? ['easier', 'standard', 'harder'] : ['easier', 'standard'];
  const variation = item?.level === 'easier' ? exercise?.easier : item?.level === 'harder' ? exercise?.harder : null;

  return (
    <>
      <Sheet open={!!item && !swapping} onClose={close} title={exercise?.name ?? 'Exercise'}>
        {item && (
          <div className="stack plan-edit">
            <Stepper label="Sets" value={item.sets} min={1} max={6} onChange={(sets) => patch({ sets })} />
            {item.reps !== undefined
              ? <Stepper label="Reps" value={item.reps} min={1} max={30} onChange={(reps) => patch({ reps })} />
              : <Stepper label="Seconds" value={item.seconds!} min={5} max={120} step={5} onChange={(seconds) => patch({ seconds })} />}
            <Stepper label="Rest, seconds" value={item.restSeconds} min={0} max={180} step={15} onChange={(restSeconds) => patch({ restSeconds })} />
            {exercise && (
              <div className="stack-s">
                <Segmented label="Version" value={item.level} onChange={(level) => patch({ level })}
                  options={levels.map((l) => ({ value: l, label: LEVEL_WORDS[l] }))} />
                {variation && <p>{variation.name}. {variation.how}</p>}
              </div>
            )}
            <div className="plan-edit-grid">
              <Button icon="up" disabled={index === 0} onClick={() => moveBy(-1)}>Move up</Button>
              <Button icon="down" disabled={index === session.items.length - 1} onClick={() => moveBy(1)}>Move down</Button>
              <Button icon="swap" onClick={() => setSwapping(true)}>Swap</Button>
              <Button icon="trash" disabled={session.items.length === 1} onClick={remove}>Remove</Button>
            </div>
            {session.items.length === 1 && <p className="muted">A session needs at least one move.</p>}
            {!item.addedByHer && item.changes.length > 0 && (
              <Button look="plain" wide icon="undo" onClick={() => { setOverlay(restoreItem(state.overlay, session.id, item.id)); setSaid('Coach’s version restored.'); }}>Restore coach’s version</Button>
            )}
            <Button look="main" wide onClick={close}>Done</Button>
            <p className="visually-hidden" role="status">{said}</p>
          </div>
        )}
      </Sheet>
      <ExercisePicker open={swapping} title="Swap for" similarTo={exercise} onPick={swap} onClose={() => setSwapping(false)} />
    </>
  );
}
