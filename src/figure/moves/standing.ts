import type { Move } from '../types';
import { calfRaise, splitSquat, squat, stepUp } from './standing-legs';
import { bandRow, inclinePushUp, shoulderTap, wallAngel, wallPushUp } from './standing-push';

export const standingMoves: Move[] = [
  squat, splitSquat, stepUp, calfRaise, wallAngel, bandRow, wallPushUp, inclinePushUp, shoulderTap,
];
