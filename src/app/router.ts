import { useSyncExternalStore } from 'react';

// Hash routing: GitHub Pages has no server rewrites, so real paths would 404 on refresh.
const read = () => window.location.hash.replace(/^#/, '') || '/today';
const subscribe = (cb: () => void) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); };

export function useRoute(): string[] {
  return useSyncExternalStore(subscribe, read).split('/').filter(Boolean);
}
export function go(path: string, replace = false) {
  if (replace) { window.history.replaceState(null, '', `#${path}`); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  else window.location.hash = path;
}
