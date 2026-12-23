import { SAFETY } from '../safety/copy';
import { Icon } from './Icon';

type Severity = 'emergency' | 'provider';

/** Both symptom lists, emergency first. With onPick each symptom is a button; without it, it is for reading. */
export function SafetyList({ onPick }: { onPick?: (id: string, severity: Severity) => void }) {
  return (
    <div className="stack">
      {(['emergency', 'provider'] as const).map((k) => {
        const group = SAFETY[k];
        return (
          <section className="safety" key={k} aria-label={group.title}>
            <Icon name={k === 'emergency' ? 'phone' : 'alert'} size={28} />
            <h3 className="strong lead">{group.title}</h3>
            {!onPick && <p>{group.action}</p>}
            <ul className="stack-s" style={{ marginTop: 8 }}>
              {group.symptoms.map((s) => (
                <li key={s.id}>
                  {onPick
                    ? <button type="button" className="btn btn-quiet btn-wide" style={{ justifyContent: 'flex-start', textAlign: 'left', borderRadius: 16 }} onClick={() => onPick(s.id, k)}>{s.label}</button>
                    : s.label}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
