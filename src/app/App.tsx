import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { SideColumn, useWide } from '../components/SideColumn';
import { Finish } from '../screens/Finish';
import { Library } from '../screens/Library';
import { PlanScreen } from '../screens/Plan';
import { Player } from '../screens/Player';
import { Progress } from '../screens/Progress';
import { SettingsScreen } from '../screens/Settings';
import { Today } from '../screens/Today';
import { useRoute } from './router';
import { useApp } from './store';
import { useApplyTheme } from './theme';
import { UpdatePrompt } from './UpdatePrompt';

// Coach tools carry the schema library, so they load only when opened.
const Coach = lazy(() => import('../screens/coach/Coach'));

const TABS: { path: string; label: string; icon: IconName }[] = [
  { path: 'today', label: 'Today', icon: 'today' },
  { path: 'plan', label: 'Plan', icon: 'calendar' },
  { path: 'library', label: 'Library', icon: 'library' },
  { path: 'progress', label: 'Progress', icon: 'progress' },
];

function Tabs({ at }: { at: string }) {
  return (
    <nav className="tabs" aria-label="Main">
      <ul>
        {TABS.map((t) => (
          <li key={t.path}>
            <a href={`#/${t.path}`} aria-current={at === t.path ? 'page' : undefined}>
              <span className="tab-mark"><Icon name={t.icon} /></span>{t.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const SCREENS: Record<string, { title: string; tabs: boolean; view: (rest: string[]) => ReactNode }> = {
  today: { title: 'Today', tabs: true, view: () => <Today /> },
  workout: { title: 'Workout', tabs: false, view: () => <Player /> },
  finish: { title: 'Finished', tabs: false, view: () => <Finish /> },
  plan: { title: 'Plan', tabs: true, view: (rest) => <PlanScreen sessionId={rest[0]} /> },
  library: { title: 'Library', tabs: true, view: (rest) => <Library exerciseId={rest[0]} /> },
  progress: { title: 'Progress', tabs: true, view: () => <Progress /> },
  settings: { title: 'Settings', tabs: true, view: () => <SettingsScreen /> },
  coach: { title: 'Coach', tabs: false, view: (rest) => <Suspense fallback={<p className="page">Opening the coach tools…</p>}><Coach section={rest[0]} /></Suspense> },
};

export function App() {
  useApplyTheme();
  const [name = 'today', ...rest] = useRoute();
  const status = useApp((s) => s.status);
  const error = useApp((s) => s.error);
  const screen = SCREENS[name] ?? SCREENS.today;
  const key = `${name}/${rest.join('/')}`;
  const firstView = useRef(true);
  const wide = useWide();

  useEffect(() => {
    document.title = `${screen.title} · fitness`;
    if (firstView.current) { firstView.current = false; return; }
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [key, screen.title]);

  if (status === 'loading') return <p className="visually-hidden" role="status">Opening</p>;
  if (status === 'error') return <main className="page stack"><h1 className="title">The plan didn’t open</h1><p>{error}</p><button className="btn btn-main" onClick={() => location.reload()}>Try again</button></main>;
  return (
    <>
      {/* One wrapper at every width, so crossing the breakpoint keeps what is on screen. */}
      {screen.tabs
        ? <div className={wide ? 'wide' : undefined}>{screen.view(rest)}{wide && <SideColumn at={name} />}</div>
        : screen.view(rest)}
      {screen.tabs && <Tabs at={name in SCREENS ? name : 'today'} />}
      <UpdatePrompt quiet={name === 'workout' || name === 'finish'} />
    </>
  );
}
