/** Week marks: full sun = done, half sun = today, outline = coming up, cloud = rest,
 *  half-filled ring = stopped to take care. */
export type DayMark = 'done' | 'today' | 'open' | 'rest' | 'stopped';
export const MARK_WORDS: Record<DayMark, string> = { done: 'done', today: 'today', open: 'coming up', rest: 'rest day', stopped: 'stopped to take care' };

export function DaySun({ mark, size = 32 }: { mark: DayMark; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      {mark === 'done' && <circle cx="16" cy="16" r="13" fill="var(--sun)" />}
      {mark === 'today' && <><path d="M4.5 20a11.5 11.5 0 0123 0z" fill="var(--sun)" /><path d="M2 24.5h28" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" /></>}
      {mark === 'open' && <circle cx="16" cy="16" r="11.75" fill="none" stroke="var(--ink)" strokeWidth="2.5" />}
      {mark === 'stopped' && <><path d="M16 4.25a11.75 11.75 0 000 23.5z" fill="var(--sun)" /><circle cx="16" cy="16" r="11.75" fill="none" stroke="var(--ink)" strokeWidth="2.5" /></>}
      {mark === 'rest' && <path d="M8 23a5 5 0 010-10 7.5 7.5 0 0114.2-1.5A5.8 5.8 0 0123.5 23z" fill="var(--line)" />}
    </svg>
  );
}
