import type { Dose, Equipment, Level, Muscle, Pattern, Position } from '../types';

export const MUSCLE_WORDS: Record<Muscle, string> = {
  'deep-core': 'Deep core', 'pelvic-floor': 'Pelvic floor', obliques: 'Side waist', 'upper-back': 'Upper back', 'lower-back': 'Lower back',
  glutes: 'Glutes', quads: 'Front of thighs', hamstrings: 'Back of thighs', calves: 'Calves', chest: 'Chest', shoulders: 'Shoulders', arms: 'Arms',
};
export const PATTERN_WORDS: Record<Pattern, string> = { breath: 'Breathing', core: 'Core', hinge: 'Hinge', squat: 'Squat', lunge: 'Lunge', pull: 'Pull', push: 'Push', calf: 'Calf' };
export const EQUIPMENT_WORDS: Record<Equipment, string> = { none: 'No equipment', mat: 'Mat', band: 'Band', chair: 'Chair', wall: 'Wall', step: 'Step', counter: 'Counter' };
export const POSITION_WORDS: Record<Position, string> = { 'lying-back': 'On your back', 'lying-front': 'On your front', side: 'On your side', 'hands-knees': 'Hands and knees', seated: 'Seated', standing: 'Standing' };
export const LEVEL_WORDS: Record<Level, string> = { easier: 'Easier', standard: 'Standard', harder: 'Harder' };

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** "2 sets of 8 each side" */
export function doseWords(d: Dose, perSide = false): string {
  const amount = d.reps !== undefined ? `${d.reps}` : `${d.seconds} seconds`;
  return `${plural(d.sets, 'set')} of ${amount}${perSide ? ' each side' : ''}`;
}
