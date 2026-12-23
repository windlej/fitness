// The data model. Coach content (exercises, plans) is static JSON in /public/data.
// Everything under "Hers" lives only in IndexedDB on her device.

/* ---------- Coach content ---------- */

export const MUSCLES = [
  'deep-core', 'pelvic-floor', 'obliques', 'upper-back', 'lower-back',
  'glutes', 'quads', 'hamstrings', 'calves', 'chest', 'shoulders', 'arms',
] as const;
export type Muscle = (typeof MUSCLES)[number];

export const PATTERNS = ['breath', 'core', 'hinge', 'squat', 'lunge', 'pull', 'push', 'calf'] as const;
export type Pattern = (typeof PATTERNS)[number];

export const EQUIPMENT = ['none', 'mat', 'band', 'chair', 'wall', 'step', 'counter'] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const POSITIONS = ['lying-back', 'lying-front', 'side', 'hands-knees', 'seated', 'standing'] as const;
export type Position = (typeof POSITIONS)[number];

/** Ids of the moving figures. Each one is a module in src/figure/moves. */
export const FIGURES = [
  'breathe', 'bridge', 'birddog', 'sit', 'hinge',
  'heel-slide', 'dead-bug', 'side-plank', 'wall-angel', 'prone-w', 'band-row',
  'squat', 'split-squat', 'step-up', 'calf-raise',
  'wall-push-up', 'incline-push-up', 'shoulder-tap',
] as const;
export type FigureId = (typeof FIGURES)[number];

export type CoreLoad = 'low' | 'medium' | 'high';
/** easier and harder are the same movement, adjusted. standard is the exercise as written. */
export type Level = 'easier' | 'standard' | 'harder';

/** How much work one set is: exactly one of reps or seconds. */
export interface Dose { sets: number; reps?: number; seconds?: number; restSeconds: number }

export interface Variation {
  /** Short name, for example "Half-height bridge". */
  name: string;
  /** One sentence that says what to change. */
  how: string;
  /** Scales the figure's range of motion, 0.3 to 1. Defaults to 1. */
  range?: number;
  impact: boolean;
  coreLoad: CoreLoad;
}

export interface Video { youtubeId: string; title: string; channel: string; start: number; end: number | null }

export interface Exercise {
  id: string;
  name: string;
  muscles: Muscle[];
  pattern: Pattern;
  equipment: Equipment[];
  position: Position;
  /** Exactly three. */
  cues: string[];
  breathing: string;
  mistake: string;
  easier: Variation;
  harder: Variation | null;
  dose: Dose;
  /** Reps are done on each side. */
  perSide: boolean;
  impact: boolean;
  coreLoad: CoreLoad;
  figure: FigureId;
  /** The coach has checked the figure's form. Published phases may only use checked exercises. */
  formChecked: boolean;
  video: Video | null;
}

export interface SessionItem extends Dose {
  /** Stable. Her edits are keyed by it, so never reuse or rename one. */
  id: string;
  exerciseId: string;
  /** Kept in the 8-minute version. */
  essential: boolean;
}

export interface Session {
  id: string;
  title: string;
  /** Two to five plain words, for example "Breath, hips and back". */
  focus: string;
  /** Suggested day, 0 = Monday. */
  day: number;
  minutes: number;
  items: SessionItem[];
}

export interface Phase {
  id: string;
  name: string;
  focus: string;
  /** Draft phases are shown as "coming later" and cannot be started. */
  status: 'published' | 'draft';
  /** Suggested length. She can stay as long as she likes; the sessions repeat every week. */
  weeks: number;
  sessions: Session[];
}

export interface Plan {
  schemaVersion: 1;
  id: string;
  name: string;
  /** Goes up by one each time the coach publishes. */
  version: number;
  /** One line shown to her when this version arrives. */
  changeNote: string;
  startPhaseId: string;
  phases: Phase[];
}

/* ---------- Hers: edits layered over the plan ---------- */

export interface ItemPatch {
  exerciseId?: string;
  sets?: number;
  reps?: number;
  seconds?: number;
  restSeconds?: number;
  level?: Level;
  removed?: boolean;
  /** She changed where this item sits, so it gets the "Moved" label. */
  moved?: boolean;
}

export interface SessionOverlay {
  items: Record<string, ItemPatch>;
  /** Items she added. Ids start with "mine-". */
  added: SessionItem[];
  /** Item ids in her order, or null for the coach's order. */
  order: string[] | null;
}

export interface Overlay {
  planId: string;
  sessions: Record<string, SessionOverlay>;
  /** Occurrence key -> ISO date she moved it to. */
  moves: Record<string, string>;
  /** ISO date -> moves she added for that day only. */
  once?: Record<string, SessionItem[]>;
}

/** An item after her edits are applied. */
export interface MergedItem extends SessionItem {
  level: Level;
  /** Her changes in words, for example "3 sets instead of 2". Empty when it matches the coach. */
  changes: string[];
  addedByHer: boolean;
}
export interface MergedSession extends Omit<Session, 'items'> {
  items: MergedItem[];
  /** Items she removed, so they can be put back. */
  removed: SessionItem[];
  changed: boolean;
}

/* ---------- Hers: schedule ---------- */

/** One planned session on one day. key = `${isoMonday}:${sessionId}`. */
export interface Occurrence { key: string; sessionId: string; date: string; moved: boolean; status: 'done' | 'today' | 'open' }
export interface PlanPosition { phaseId: string; /** ISO date */ since: string }

/* ---------- Hers: workouts ---------- */

export type CheckIn = 'good' | 'tired';
export type Rating = 'easy' | 'right' | 'hard';

export interface WorkoutItem {
  itemId: string;
  exerciseId: string;
  level: Level;
  /** For perSide exercises one set is both sides: side 0, then side 1, then the set counts. */
  sets: number;
  reps?: number;
  seconds?: number;
  restSeconds: number;
  /** Finished sets. */
  setsDone: number;
  /** Reps lit so far in the current set. */
  repsDone: number;
  /** Side being worked now. Always 0 when the exercise is not perSide. */
  side: 0 | 1;
  skipped: boolean;
}

export interface Timer {
  kind: 'hold' | 'rest';
  totalMs: number;
  /** Time left when it was last started or paused. */
  remainingMs: number;
  /** Epoch ms when it last started running, or null while paused. */
  startedAt: number | null;
}

/** The workout in progress. Saved after every change so it resumes exactly. */
export interface ActiveWorkout {
  id: string;
  planId: string;
  phaseId: string;
  sessionId: string;
  occurrenceKey: string;
  title: string;
  checkIn: CheckIn;
  short: boolean;
  startedAt: string;
  items: WorkoutItem[];
  index: number;
  timer: Timer | null;
  paused: boolean;
  symptoms: Symptom[];
  stage: 'moving' | 'finished';
}

export interface Symptom { at: string; id: string; exerciseId: string | null; severity: 'provider' | 'emergency' | 'doming' }

export interface WorkoutLog {
  id: string;
  planId: string;
  phaseId: string;
  sessionId: string;
  occurrenceKey: string;
  title: string;
  startedAt: string;
  finishedAt: string;
  checkIn: CheckIn;
  short: boolean;
  /** 'stopped' means she ended it early because something didn't feel right. */
  status: 'done' | 'stopped';
  items: WorkoutItem[];
  rating: Rating | null;
  note: string;
  symptoms: Symptom[];
}

/* ---------- Hers: progress decisions and settings ---------- */

/** Her answer to a suggested harder version. */
export interface ProgressDecision {
  id: string;
  exerciseId: string;
  from: Level;
  to: Level;
  answer: 'accepted' | 'declined';
  at: string;
}

export interface Settings {
  theme: 'auto' | 'day' | 'evening';
  sound: boolean;
  haptics: boolean;
  motion: 'auto' | 'reduced';
  alwaysShowVideos: boolean;
  lastBackupAt: string | null;
  backupReminderDismissedAt: string | null;
  /** Unset until she has seen the welcome; false asks for it again. */
  welcomeSeen?: boolean;
}

export interface Backup {
  app: 'fitness';
  backupVersion: 1;
  exportedAt: string;
  logs: WorkoutLog[];
  overlays: Overlay[];
  decisions: ProgressDecision[];
  position: PlanPosition | null;
  settings: Settings;
}
