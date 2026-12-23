import type { ReactNode } from 'react';
import { BodyOutline } from '../../components/BodyMap';
import { DaySun } from '../../components/DaySun';

/** A faint picture of what a section will become, with one sentence on what fills it. */
export function Empty({ art, children }: { art: 'weeks' | 'body' | 'lines'; children: ReactNode }) {
  return (
    <div className="prog-empty">
      <div className="prog-ghost" aria-hidden="true">
        {art === 'weeks' && (
          <div className="prog-ghost-weeks">{Array.from({ length: 28 }, (_, i) => <DaySun key={i} mark="open" size={16} />)}</div>
        )}
        {art === 'body' && <BodyOutline />}
        {art === 'lines' && <div className="prog-ghost-lines"><span /><span /></div>}
      </div>
      <p className="muted">{children}</p>
    </div>
  );
}
