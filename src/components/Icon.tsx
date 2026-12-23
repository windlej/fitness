// One icon set, drawn on a 24 grid with a 2px round line to match the figure.
const PATHS = {
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  back: 'M15 5l-7 7 7 7',
  forward: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  pause: 'M8 5v14M16 5v14',
  play: 'M8 5l11 7-11 7z',
  swap: 'M5 9h13l-4-4M19 15H6l4 4',
  easier: 'M12 5v14M6 13l6 6 6-6',
  harder: 'M12 19V5M6 11l6-6 6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  check: 'M5 13l5 5 9-11',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3',
  video: 'M4 6h11v12H4zM15 11l5-3v8l-5-3',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.01',
  heart: 'M12 20C5 15 3 11 4.5 7.5 6 4.5 10 5 12 8c2-3 6-3.5 7.5-.5C21 11 19 15 12 20z',
  phone: 'M6 4h3l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v3a2 2 0 01-2 2C10 20 4 14 4 6a2 2 0 012-2z',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7',
  download: 'M12 4v11M8 11l4 4 4-4M5 20h14',
  upload: 'M12 15V4M8 8l4-4 4 4M5 20h14',
  today: 'M3 18h18M6 18a6 6 0 0112 0M12 5v3M4.5 9l2 2M19.5 9l-2 2',
  calendar: 'M4 6h16v14H4zM4 11h16M8 3v5M16 3v5',
  library: 'M4 5h6v14H4zM14 5h6v14h-6z',
  progress: 'M4 20c4 0 4-7 8-7s4-8 8-8M4 20h16',
  move: 'M8 6h8M8 12h8M8 18h8',
  more: 'M5 11a1 1 0 100 2 1 1 0 000-2zM12 11a1 1 0 100 2 1 1 0 000-2zM19 11a1 1 0 100 2 1 1 0 000-2z',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8v.01',
  moon: 'M19 14.5A8 8 0 019.5 5 8 8 0 1019 14.5z',
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
