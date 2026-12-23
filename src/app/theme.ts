import { useEffect, useSyncExternalStore } from 'react';
import { useApp } from './store';

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => { const m = matchMedia(query); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => matchMedia(query).matches,
  );
}
export function useTheme(): 'day' | 'evening' {
  const choice = useApp((s) => s.settings.theme);
  const dark = useMedia('(prefers-color-scheme: dark)');
  return choice === 'auto' ? (dark ? 'evening' : 'day') : choice;
}
export function useReducedMotion(): boolean {
  const choice = useApp((s) => s.settings.motion);
  const system = useMedia('(prefers-reduced-motion: reduce)');
  return choice === 'reduced' || system;
}
export function useApplyTheme() {
  const theme = useTheme(), reduced = useReducedMotion();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.motion = reduced ? 'reduced' : 'full';
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'evening' ? '#1C2F4A' : '#D3E9F7');
  }, [theme, reduced]);
}
