// Her data, on her device only. Nothing in this file talks to a network.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Overlay, ProgressDecision, WorkoutLog } from '../types';

interface Schema extends DBSchema {
  logs: { key: string; value: WorkoutLog };
  overlays: { key: string; value: Overlay };
  decisions: { key: string; value: ProgressDecision };
  /** position, settings, active, seenPlan */
  kv: { key: string; value: unknown };
}

let handle: Promise<IDBPDatabase<Schema>> | null = null;
export const db = () => (handle ??= openDB<Schema>('fitness', 1, {
  upgrade(d) {
    d.createObjectStore('logs', { keyPath: 'id' });
    d.createObjectStore('overlays', { keyPath: 'planId' });
    d.createObjectStore('decisions', { keyPath: 'id' });
    d.createObjectStore('kv');
  },
}));

export const getKV = async <T>(key: string) => (await (await db()).get('kv', key)) as T | undefined;
export const setKV = async (key: string, value: unknown) => { await (await db()).put('kv', value, key); };

export async function clearAll() {
  const d = await db();
  const tx = d.transaction(['logs', 'overlays', 'decisions', 'kv'], 'readwrite');
  await Promise.all([tx.objectStore('logs').clear(), tx.objectStore('overlays').clear(), tx.objectStore('decisions').clear(), tx.objectStore('kv').clear(), tx.done]);
}
