import { useEffect, useRef } from 'react';
import { Icon } from '../../components/Icon';
import { Button } from '../../components/ui';
import { SAFETY } from '../../safety/copy';

export type StopKind = 'emergency' | 'provider';

/** The end of the road for this session. There is deliberately no way back into it. */
export function SafetyStop({ kind, ended, onEnd, onHome }: { kind: StopKind; ended: boolean; onEnd: () => void; onHome: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo(0, 0); heading.current?.focus(); }, [ended]);
  const copy = ended ? SAFETY.afterStop : SAFETY[kind];
  const body = ended ? SAFETY.afterStop.body : SAFETY[kind].action;

  return (
    <main className="page player-stop stack-l">
      <div className="stack">
        <Icon name={ended ? 'heart' : kind === 'emergency' ? 'phone' : 'alert'} size={40} />
        <h1 className="display" tabIndex={-1} ref={heading}>{copy.title}</h1>
        <p className="lead">{body}</p>
      </div>
      <div className="stack">
        {kind === 'emergency' && (
          <a className={`btn ${ended ? 'btn-quiet' : 'btn-main'} btn-big btn-wide`} href="tel:911"><Icon name="phone" />Call 911</a>
        )}
        {ended
          ? <Button look={kind === 'emergency' ? 'plain' : 'main'} big wide onClick={onHome}>Back to Today</Button>
          : <Button look={kind === 'emergency' ? 'quiet' : 'main'} big wide onClick={onEnd}>End this session</Button>}
      </div>
    </main>
  );
}
