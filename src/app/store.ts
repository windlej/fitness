// One small external store. Memory is the working copy; every change is written through to IndexedDB.
import { useSyncExternalStore } from 'react';
import { loadContent } from '../data/load';
import { clearAll, db, getKV, setKV } from '../db/db';
import { uid } from './uid';
import { mondayOf, toISODate } from '../domain/dates';
import { diffPlans } from '../domain/diff';
import { addOnce, emptyOverlay, mergeSession, newItem, removeOnce, withOnce } from '../domain/merge';
import { currentLevel, type Suggestion } from '../domain/progression';
import { mergeLogs } from '../domain/backup-due';
import { findPhase, nextOccurrence, weekOccurrences } from '../domain/schedule';
import { createWorkout, hydrate, toLog, workoutReducer, type WorkoutAction } from '../domain/workout';
import type {
  ActiveWorkout, Backup, CheckIn, Exercise, MergedSession, Overlay, Phase, Plan, PlanPosition, ProgressDecision, Rating, Session, Settings, WorkoutLog,
} from '../types';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'auto', sound: true, haptics: true, motion: 'auto', alwaysShowVideos: false,
  lastBackupAt: null, backupReminderDismissedAt: null,
};

export type Feeling = 'good' | 'tired' | 'off';

export interface AppState {
  status: 'loading' | 'ready' | 'error';
  error: string;
  exercises: Exercise[];
  plan: Plan;
  overlay: Overlay;
  logs: WorkoutLog[];
  decisions: ProgressDecision[];
  position: PlanPosition | null;
  settings: Settings;
  active: ActiveWorkout | null;
  /** What the coach changed since she last looked. */
  planNews: string[];
  /** The log just finished, for the finish screen's suggestions. */
  lastFinishedId: string | null;
  /** How she said she is today. Held only while the app is open, never saved. */
  feeling: { date: string; value: Feeling } | null;
}

let state: AppState = {
  status: 'loading', error: '', exercises: [], plan: null as unknown as Plan, overlay: emptyOverlay(''), logs: [], decisions: [],
  position: null, settings: DEFAULT_SETTINGS, active: null, planNews: [], lastFinishedId: null, feeling: null,
};
const listeners = new Set<() => void>();
const set = (patch: Partial<AppState>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

export const getState = () => state;
/** The selector must return something stable: a field, not a freshly built object. */
export const useApp = <T,>(select: (s: AppState) => T): T => useSyncExternalStore(subscribe, () => select(state));

export const today = () => toISODate(new Date());

export async function boot() {
  try {
    const { exercises, plan } = await loadContent();
    const d = await db();
    const [logs, overlay, decisions, position, settings, active, seen] = await Promise.all([
      d.getAll('logs'), d.get('overlays', plan.id), d.getAll('decisions'),
      getKV<PlanPosition>('position'), getKV<Settings>('settings'), getKV<ActiveWorkout | null>('active'), getKV<Plan>('seenPlan'),
    ]);
    const planNews = seen && seen.id === plan.id && seen.version !== plan.version ? diffPlans(seen, plan, exercises) : [];
    if (!seen || (seen.version !== plan.version && planNews.length === 0)) await setKV('seenPlan', plan);
    set({
      status: 'ready', exercises, plan, overlay: overlay ?? emptyOverlay(plan.id),
      logs: logs.sort((a, b) => a.startedAt.localeCompare(b.startedAt)), decisions, position: position ?? null,
      settings: { ...DEFAULT_SETTINGS, ...settings }, active: active ? hydrate(active) : null, planNews,
    });
  } catch (e) {
    set({ status: 'error', error: e instanceof Error ? e.message : 'Something went wrong while opening the app.' });
  }
}

/* ---------- Reading ---------- */

export const exerciseById = (s: AppState, id: string) => s.exercises.find((e) => e.id === id);
export const phaseOf = (s: AppState): Phase => findPhase(s.plan, s.position);

/** The session as she will do it: coach's plan, her edits, then the level she is working at. */
export function sessionForHer(s: AppState, session: Session): MergedSession {
  const merged = mergeSession(session, s.overlay, s.exercises);
  const patches = s.overlay.sessions[session.id]?.items ?? {};
  return {
    ...merged,
    items: merged.items.map((i) => {
      const level = patches[i.id]?.level ?? currentLevel(i.exerciseId, s.decisions, s.logs);
      // The coach may have removed or changed the harder version since she last used it.
      const harder = exerciseById(s, i.exerciseId)?.harder;
      const allowed = level !== 'harder' || (harder && !harder.impact && harder.coreLoad !== 'high');
      return { ...i, level: allowed ? level : 'standard' };
    }),
  };
}

/** The week, what comes next, and the session as Today offers it, extras included. */
export function todaysSession(s: AppState, date: string) {
  const phase = phaseOf(s);
  const week = weekOccurrences(phase, s.overlay, s.logs, mondayOf(date), date);
  const next = nextOccurrence(week, date);
  const template = phase.sessions.find((x) => x.id === next?.sessionId) ?? phase.sessions[0];
  return { phase, week, next, session: withOnce(sessionForHer(s, template), s.overlay, date, s.exercises) };
}

/* ---------- Changing ---------- */

export function setFeeling(value: Feeling) {
  set({ feeling: { date: today(), value } });
}

export function addForToday(exercise: Exercise, id: string) {
  setOverlay(addOnce(state.overlay, today(), newItem(exercise, id)));
}

export function removeForToday(itemId: string) {
  setOverlay(removeOnce(state.overlay, today(), [itemId]));
}

export function updateSettings(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch };
  set({ settings });
  void setKV('settings', settings);
}

export function setOverlay(overlay: Overlay) {
  set({ overlay });
  void db().then((d) => d.put('overlays', overlay));
}

function saveActive(active: ActiveWorkout | null) {
  set({ active });
  void setKV('active', active);
}

export function startWorkout(session: MergedSession, occurrenceKey: string, checkIn: CheckIn, short: boolean) {
  const phase = phaseOf(state);
  if (!state.position) setPosition({ phaseId: phase.id, since: today() });
  saveActive(createWorkout({
    id: uid(), planId: state.plan.id, phaseId: phase.id, occurrenceKey, session,
    checkIn, short, exercises: state.exercises, now: Date.now(),
  }));
  void navigator.storage?.persist?.();
}

export function dispatch(action: WorkoutAction) {
  if (state.active) saveActive(workoutReducer(state.active, action, Date.now(), state.exercises));
}

/** Ends the workout and writes it to her history. */
export async function endWorkout(status: 'done' | 'stopped', rating: Rating | null = null, note = ''): Promise<WorkoutLog | null> {
  if (!state.active) return null;
  const log = toLog(state.active, { status, rating, note: note.trim(), now: Date.now() });
  await (await db()).put('logs', log);
  set({ logs: [...state.logs, log], lastFinishedId: log.id });
  // What was added for today has now been done. A stopped session keeps it.
  if (status === 'done' && state.overlay.once) setOverlay(removeOnce(state.overlay, today(), log.items.map((i) => i.itemId)));
  saveActive(null);
  return log;
}
export const discardWorkout = () => saveActive(null);

export function decide(suggestion: Suggestion, answer: ProgressDecision['answer']) {
  const d: ProgressDecision = { id: uid(), exerciseId: suggestion.exerciseId, from: suggestion.from, to: suggestion.to, answer, at: new Date().toISOString() };
  set({ decisions: [...state.decisions, d] });
  void db().then((x) => x.put('decisions', d));
}

export function setPosition(position: PlanPosition) {
  set({ position });
  void setKV('position', position);
}

export function dismissPlanNews() {
  set({ planNews: [] });
  void setKV('seenPlan', state.plan);
}

export async function importBackup(b: Backup) {
  const logs = mergeLogs(state.logs, b.logs);
  const seen = new Set(state.decisions.map((d) => d.id));
  const decisions = [...state.decisions, ...b.decisions.filter((d) => !seen.has(d.id))];
  const overlay = b.overlays.find((o) => o.planId === state.plan.id) ?? state.overlay;
  const position = b.position ?? state.position;
  const { settings } = b;
  const d = await db();
  const tx = d.transaction(['logs', 'overlays', 'decisions', 'kv'], 'readwrite');
  await Promise.all([
    ...logs.map((l) => tx.objectStore('logs').put(l)), ...decisions.map((x) => tx.objectStore('decisions').put(x)),
    tx.objectStore('overlays').put(overlay), tx.objectStore('kv').put(position, 'position'), tx.objectStore('kv').put(settings, 'settings'), tx.done,
  ]);
  set({ logs, decisions, overlay, position, settings });
}

export async function deleteEverything() {
  await clearAll();
  set({ overlay: emptyOverlay(state.plan.id), logs: [], decisions: [], position: null, settings: DEFAULT_SETTINGS, active: null, planNews: [], lastFinishedId: null });
  await setKV('seenPlan', state.plan);
}
