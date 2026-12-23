// Small form pieces shared by the coach sections.
import { useId, useState, type ReactNode } from 'react';
import { Button, Segmented, Stepper } from '../../components/ui';
import type { Dose } from '../../types';

export function TextField({ label, value, onChange, rows, hint }: {
  label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {rows
        ? <textarea id={id} rows={rows} value={value} aria-describedby={hint ? `${id}-h` : undefined} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} type="text" value={value} aria-describedby={hint ? `${id}-h` : undefined} onChange={(e) => onChange(e.target.value)} />}
      {hint && <span id={`${id}-h`} className="muted coach-hint">{hint}</span>}
    </div>
  );
}

export function SelectField<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <label className="field">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function ChipField<T extends string>({ label, all, words, value, onChange }: {
  label: string; all: readonly T[]; words: Record<T, string>; value: T[]; onChange: (v: T[]) => void;
}) {
  return (
    <fieldset>
      <legend className="coach-legend">{label}</legend>
      <div className="chips">
        {all.map((o) => (
          <button key={o} type="button" className="chip" aria-pressed={value.includes(o)}
            onClick={() => onChange(all.filter((x) => (x === o ? !value.includes(o) : value.includes(x))))}>
            {words[o]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function DoseFields<T extends Dose>({ dose, onChange }: { dose: T; onChange: (d: T) => void }) {
  const timed = dose.seconds !== undefined;
  // Delete rather than blank the other one, so the exported file has exactly one of the two.
  const measure = (kind: 'reps' | 'seconds') => {
    const { reps: _r, seconds: _s, ...rest } = dose;
    onChange({ ...rest, ...(kind === 'reps' ? { reps: 8 } : { seconds: 20 }) } as T);
  };
  return (
    <div className="stack-s">
      <Stepper label="Sets" value={dose.sets} min={1} max={6} onChange={(sets) => onChange({ ...dose, sets })} />
      <Segmented label="Count in" hideLabel value={timed ? 'seconds' : 'reps'} onChange={measure}
        options={[{ value: 'reps', label: 'Reps' }, { value: 'seconds', label: 'Seconds' }]} />
      {timed
        ? <Stepper label="Seconds" value={dose.seconds!} min={5} max={120} step={5} onChange={(seconds) => onChange({ ...dose, seconds })} />
        : <Stepper label="Reps" value={dose.reps!} min={1} max={30} onChange={(reps) => onChange({ ...dose, reps })} />}
      <Stepper label="Rest, seconds" value={dose.restSeconds} min={0} max={180} step={15} onChange={(restSeconds) => onChange({ ...dose, restSeconds })} />
    </div>
  );
}

export function Problems({ items, ready }: { items: { text: string; go?: () => void }[]; ready: string }) {
  return (
    <div aria-live="polite">
      {items.length === 0 ? <p className="lead strong">{ready}</p> : (
        <>
          <p className="lead strong">{items.length === 1 ? '1 thing to fix' : `${items.length} things to fix`}</p>
          <ul className="coach-rows">
            {items.map((p, i) => (
              <li key={i}>
                <p>{p.text}</p>
                {p.go && <Button look="plain" className="coach-flush" onClick={p.go} aria-label={`Go to it: ${p.text}`}>Go to it</Button>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Copy or download a finished file, and how to publish it. json is null while something blocks it. */
export function Publish({ json, file, path, children }: { json: string | null; file: string; path: string; children?: ReactNode }) {
  const [said, setSaid] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json!);
      setSaid('Copied.');
    } catch {
      setSaid('Copying is blocked here. Download the file instead.');
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([json!], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: file }).click();
    URL.revokeObjectURL(url);
    setSaid(`Downloaded ${file}.`);
  };
  return (
    <div className="stack">
      {children}
      <div className="coach-actions">
        <Button look="main" icon="share" disabled={!json} onClick={copy}>Copy JSON</Button>
        <Button icon="download" disabled={!json} onClick={download}>Download {file}</Button>
      </div>
      <p role="status" className="strong">{said}</p>
      <ol className="coach-steps">
        <li>Replace <code>{path}</code> with this file.</li>
        <li>Commit the change.</li>
        <li>Push. The app updates once the build passes.</li>
      </ol>
    </div>
  );
}

export const toFile = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

export function ImportJson({ onImport }: { onImport: (json: unknown) => string[] | null }) {
  const [text, setText] = useState('');
  const [problems, setProblems] = useState<string[]>([]);
  const load = () => {
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (e) {
      setProblems([`That isn’t valid JSON. Look for a missing or extra comma, quote or bracket. (${(e as Error).message})`]);
      return;
    }
    const result = onImport(json);
    setProblems(result ?? []);
    if (!result) setText('');
  };
  return (
    <details className="coach-more">
      <summary>Import JSON</summary>
      <div className="stack">
        <TextField label="Paste the file’s text" rows={5} value={text} onChange={setText} />
        <label className="field">
          Or choose a file
          <input type="file" accept=".json,application/json"
            onChange={(e) => { void e.target.files?.[0]?.text().then(setText); e.target.value = ''; }} />
        </label>
        <Button disabled={!text.trim()} onClick={load}>Load into the draft</Button>
        {problems.length > 0 && (
          <div role="alert" className="stack-s">
            <p className="strong">Nothing was loaded.</p>
            <ul className="coach-rows">{problems.slice(0, 12).map((p, i) => <li key={i}>{p}</li>)}</ul>
          </div>
        )}
      </div>
    </details>
  );
}
