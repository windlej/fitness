// Her edits layered over the coach's plan, keyed by stable ids.
import type {
  Exercise, ItemPatch, Level, MergedItem, MergedSession, Overlay, Session, SessionItem, SessionOverlay,
} from '../types';

export function emptyOverlay(planId: string): Overlay {
  return { planId, sessions: {}, moves: {} };
}

/* ---------- Merge ---------- */

export function mergeSession(session: Session, overlay: Overlay | null, exercises: Exercise[]): MergedSession {
  const mine = overlay?.sessions[session.id] ?? emptySession();
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const coachIds = session.items.map((i) => i.id);
  const all = new Map<string, MergedItem>();

  for (const item of session.items) all.set(item.id, mergeCoachItem(item, mine.items[item.id] ?? {}, byId));
  for (const item of mine.added) {
    const exercise = byId.get(item.exerciseId);
    // Kept in the overlay, just not shown, if the exercise has left the library.
    if (exercise && !all.has(item.id)) all.set(item.id, mergeAddedItem(item, mine.items[item.id] ?? {}, exercise));
  }

  const order = arrange(coachIds, [...all.keys()], mine.order);
  markMoved(order, coachIds, mine, all);

  const items: MergedItem[] = [];
  const removed: SessionItem[] = [];
  for (const id of order) {
    const item = all.get(id)!;
    if (mine.items[id]?.removed) removed.push(plainItem(item));
    else items.push(item);
  }
  const changed = removed.length > 0 || items.some((i) => i.changes.length > 0);
  return { ...session, items, removed, changed };
}

function mergeCoachItem(coach: SessionItem, patch: ItemPatch, byId: Map<string, Exercise>): MergedItem {
  const swapTo = patch.exerciseId && patch.exerciseId !== coach.exerciseId ? byId.get(patch.exerciseId) : undefined;
  const base = swapTo ? swapTo.dose : coach;
  // A swap decides whether the item counts reps or seconds. Otherwise her number may.
  const timed = swapTo || (patch.reps === undefined && patch.seconds === undefined)
    ? base.seconds !== undefined
    : patch.reps === undefined;

  const item: MergedItem = {
    id: coach.id,
    exerciseId: swapTo?.id ?? coach.exerciseId,
    essential: coach.essential,
    sets: patch.sets ?? base.sets,
    restSeconds: patch.restSeconds ?? base.restSeconds,
    ...(timed ? { seconds: patch.seconds ?? base.seconds } : { reps: patch.reps ?? base.reps }),
    level: 'standard',
    changes: [],
    addedByHer: false,
  };
  item.level = usableLevel(patch.level, byId.get(item.exerciseId));

  if (swapTo) item.changes.push(`Swapped from ${byId.get(coach.exerciseId)?.name ?? coach.exerciseId}`);
  if (item.sets !== base.sets && patch.sets !== undefined) {
    item.changes.push(`${count(item.sets, 'set')} instead of ${base.sets}`);
  }
  if (item.reps !== undefined && base.reps !== undefined && item.reps !== base.reps) {
    item.changes.push(`${count(item.reps, 'rep')} instead of ${base.reps}`);
  }
  if (item.seconds !== undefined && base.seconds !== undefined && item.seconds !== base.seconds) {
    item.changes.push(`${count(item.seconds, 'second')} instead of ${base.seconds}`);
  }
  if (item.restSeconds !== base.restSeconds) {
    item.changes.push(`${count(item.restSeconds, 'second')} rest instead of ${base.restSeconds}`);
  }
  addLevelChange(item);
  return item;
}

function mergeAddedItem(added: SessionItem, patch: ItemPatch, exercise: Exercise): MergedItem {
  // Neither reps nor seconds is left after a swap: take the new exercise's default.
  const amount = added.reps === undefined && added.seconds === undefined ? exercise.dose : added;
  const item: MergedItem = {
    id: added.id,
    exerciseId: added.exerciseId,
    essential: added.essential,
    sets: added.sets,
    restSeconds: added.restSeconds,
    ...(amount.seconds !== undefined ? { seconds: amount.seconds } : { reps: amount.reps }),
    level: usableLevel(patch.level, exercise),
    changes: ['Added by you'],
    addedByHer: true,
  };
  addLevelChange(item);
  return item;
}

const usableLevel = (level: Level | undefined, exercise: Exercise | undefined): Level =>
  !level || (level === 'harder' && !exercise?.harder) ? 'standard' : level;

function addLevelChange(item: MergedItem) {
  if (item.level === 'easier') item.changes.push('Easier version');
  if (item.level === 'harder') item.changes.push('Harder version');
}

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Her order first; anything it does not mention keeps its natural place. */
function arrange(coachIds: string[], allIds: string[], order: string[] | null): string[] {
  if (!order) return allIds;
  const known = new Set(allIds);
  const result = [...new Set(order)].filter((id) => known.has(id));
  coachIds.forEach((id, i) => {
    if (result.includes(id)) return;
    result.splice(i === 0 ? 0 : result.indexOf(coachIds[i - 1]) + 1, 0, id);
  });
  for (const id of allIds) if (!result.includes(id)) result.push(id);
  return result;
}

/** Labels the fewest items that explain the new order: those outside the longest run still in coach order. */
function markMoved(order: string[], coachIds: string[], mine: SessionOverlay, all: Map<string, MergedItem>) {
  if (!mine.order) return;
  const hers = new Set(mine.order);
  const ids = order.filter((id) => hers.has(id) && coachIds.includes(id) && !mine.items[id]?.removed);
  const inOrder = ids.every((id, i) => i === 0 || coachIds.indexOf(ids[i - 1]) < coachIds.indexOf(id));
  if (inOrder) return;
  // Prefer what she actually moved. Without that, work it out from the order.
  const chosen = ids.filter((id) => mine.items[id]?.moved);
  if (chosen.length) {
    chosen.forEach((id) => all.get(id)!.changes.push('Moved'));
    return;
  }
  const kept = longestIncreasing(ids.map((id) => coachIds.indexOf(id)));
  ids.forEach((id) => {
    if (!kept.has(coachIds.indexOf(id))) all.get(id)!.changes.push('Moved');
  });
}

function longestIncreasing(values: number[]): Set<number> {
  const runs: number[][] = [];
  values.forEach((v, i) => {
    let best: number[] = [];
    for (let j = 0; j < i; j++) if (values[j] < v && runs[j].length > best.length) best = runs[j];
    runs.push([...best, v]);
  });
  return new Set(runs.reduce((a, b) => (b.length > a.length ? b : a), []));
}

function plainItem({ level: _level, changes: _changes, addedByHer: _added, ...item }: MergedItem): SessionItem {
  return item;
}

/* ---------- Edits (all return a new overlay) ---------- */

function emptySession(): SessionOverlay {
  return { items: {}, added: [], order: null };
}

function editSession(overlay: Overlay, sessionId: string, edit: (s: SessionOverlay) => SessionOverlay): Overlay {
  const current = overlay.sessions[sessionId] ?? emptySession();
  return { ...overlay, sessions: { ...overlay.sessions, [sessionId]: edit(current) } };
}

function withPatch(s: SessionOverlay, itemId: string, patch: ItemPatch): SessionOverlay {
  const items = { ...s.items };
  if (Object.keys(patch).length) items[itemId] = patch;
  else delete items[itemId];
  return { ...s, items };
}

const defined = <T extends object>(o: T): Partial<T> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

export function patchItem(overlay: Overlay, sessionId: string, itemId: string, patch: ItemPatch): Overlay {
  return editSession(overlay, sessionId, (s) => {
    const changes: ItemPatch = defined(patch);
    const added = s.added.find((i) => i.id === itemId);
    const previous = { ...s.items[itemId] };
    const swapped = changes.exerciseId !== undefined && changes.exerciseId !== (added?.exerciseId ?? previous.exerciseId);
    // Amounts and level belonged to the old exercise. Sets and rest stay hers.
    if (swapped) {
      delete previous.reps;
      delete previous.seconds;
      delete previous.level;
    }
    if (!added) {
      if (changes.reps !== undefined) delete previous.seconds;
      if (changes.seconds !== undefined) delete previous.reps;
      return withPatch(s, itemId, { ...previous, ...changes });
    }

    const { level, removed, ...dose } = changes;
    const item: SessionItem = { ...added };
    if (swapped || dose.seconds !== undefined) delete item.reps;
    if (swapped || dose.reps !== undefined) delete item.seconds;
    const next = withPatch(s, itemId, { ...previous, ...defined({ level, removed }) });
    return { ...next, added: s.added.map((i) => (i.id === itemId ? { ...item, ...dose } : i)) };
  });
}

export function removeItem(overlay: Overlay, sessionId: string, itemId: string): Overlay {
  return patchItem(overlay, sessionId, itemId, { removed: true });
}

export function putBackItem(overlay: Overlay, sessionId: string, itemId: string): Overlay {
  return editSession(overlay, sessionId, (s) => {
    const { removed: _removed, ...rest } = s.items[itemId] ?? {};
    return withPatch(s, itemId, rest);
  });
}

export function addItem(overlay: Overlay, sessionId: string, item: SessionItem): Overlay {
  return editSession(overlay, sessionId, (s) => ({
    ...s,
    added: [...s.added.filter((i) => i.id !== item.id), { ...item }],
  }));
}

/** movedId is the one item she moved, so the label lands on it and not on its neighbor. */
export function setOrder(overlay: Overlay, sessionId: string, ids: string[], movedId?: string): Overlay {
  const ordered = editSession(overlay, sessionId, (s) => ({ ...s, order: [...ids] }));
  return movedId ? patchItem(ordered, sessionId, movedId, { moved: true }) : ordered;
}

/** "Restore coach's version". Days she moved stay moved. */
export function restoreSession(overlay: Overlay, sessionId: string): Overlay {
  const sessions = { ...overlay.sessions };
  delete sessions[sessionId];
  return { ...overlay, sessions };
}

/** Coach items go back to the coach's dose and place. An item she added goes away. */
export function restoreItem(overlay: Overlay, sessionId: string, itemId: string): Overlay {
  return editSession(overlay, sessionId, (s) => ({
    ...withPatch(s, itemId, {}),
    added: s.added.filter((i) => i.id !== itemId),
    order: s.order && s.order.filter((id) => id !== itemId),
  }));
}

export function moveOccurrence(overlay: Overlay, key: string, isoDate: string): Overlay {
  return { ...overlay, moves: { ...overlay.moves, [key]: isoDate } };
}

/* ---------- One day only ---------- */

/** Past days are dropped as a new one is written, so this never piles up. */
export function addOnce(overlay: Overlay, date: string, item: SessionItem): Overlay {
  return { ...overlay, once: { [date]: [...(overlay.once?.[date] ?? []), { ...item }] } };
}

export function removeOnce(overlay: Overlay, date: string, itemIds: string[]): Overlay {
  const left = (overlay.once?.[date] ?? []).filter((i) => !itemIds.includes(i.id));
  return { ...overlay, once: left.length ? { [date]: left } : {} };
}

/** The session with that day's extras at the end. */
export function withOnce(session: MergedSession, overlay: Overlay | null, date: string, exercises: Exercise[]): MergedSession {
  const extras = (overlay?.once?.[date] ?? []).flatMap((item): MergedItem[] => {
    const exercise = exercises.find((e) => e.id === item.exerciseId);
    if (!exercise || session.items.some((i) => i.exerciseId === item.exerciseId)) return [];
    return [{ ...item, level: 'standard', changes: ['Added for today'], addedByHer: true }];
  });
  return extras.length ? { ...session, items: [...session.items, ...extras] } : session;
}

/** Puts one week back on the coach's usual days. */
export function clearWeekMoves(overlay: Overlay, monday: string): Overlay {
  return { ...overlay, moves: Object.fromEntries(Object.entries(overlay.moves).filter(([key]) => !key.startsWith(`${monday}:`))) };
}

export function newItem(exercise: Exercise, id: string): SessionItem {
  return { id: id.startsWith('mine-') ? id : `mine-${id}`, exerciseId: exercise.id, essential: false, ...exercise.dose };
}
