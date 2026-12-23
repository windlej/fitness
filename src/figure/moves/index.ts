import type { FigureId } from '../../types';
import type { Move } from '../types';
import { birddog, breathe, bridge, hinge, sit } from './supplied';
import { floorMoves } from './floor';
import { standingMoves } from './standing';

const all: Move[] = [breathe, bridge, birddog, sit, hinge, ...floorMoves, ...standingMoves];
export const MOVES = Object.fromEntries(all.map((m) => [m.id, m])) as Record<FigureId, Move>;
