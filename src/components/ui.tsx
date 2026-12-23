import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  look?: 'main' | 'quiet' | 'plain'; big?: boolean; wide?: boolean; icon?: IconName;
};
export function Button({ look = 'quiet', big, wide, icon, className = '', children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={`btn btn-${look} ${big ? 'btn-big' : ''} ${wide ? 'btn-wide' : ''} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}{children}
    </button>
  );
}
/** A round icon-only button. label is what a screen reader says. */
export function IconButton({ icon, label, className = '', ...rest }: Omit<ButtonProps, 'children'> & { icon: IconName; label: string }) {
  return <button type="button" aria-label={label} className={`btn btn-quiet btn-icon ${className}`} {...rest}><Icon name={icon} /></button>;
}

export function Segmented<T extends string>({ label, hideLabel, options, value, onChange }: {
  label: string; hideLabel?: boolean; options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void;
}) {
  const name = useId();
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <fieldset>
      <legend className={hideLabel ? 'visually-hidden' : 'strong lead'} style={hideLabel ? undefined : { marginBottom: 10 }}>{label}</legend>
      <div className="seg">
        <span className="seg-thumb" style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${at * 100}%)` }} />
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Bottom sheet. Closes on Escape, the close button, or a tap outside. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id}
      onClose={() => { if (open) onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && (
        <>
          <div className="sheet-head">
            <h2 className="title" id={id}>{title}</h2>
            <IconButton icon="close" label="Close" onClick={onClose} />
          </div>
          {children}
        </>
      )}
    </dialog>
  );
}

export function Stepper({ label, value, min, max, step = 1, onChange, format = String }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; format?: (n: number) => string;
}) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, n)));
  return (
    <div className="row-between" role="group" aria-label={label}>
      <span>{label}</span>
      <span className="stepper">
        <IconButton icon="minus" label={`Less: ${label}`} disabled={value <= min} onClick={() => set(value - step)} />
        <output aria-live="polite">{format(value)}</output>
        <IconButton icon="plus" label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + step)} />
      </span>
    </div>
  );
}

export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="switch">
      <span><span className="strong">{label}</span>{hint && <span className="muted" style={{ display: 'block' }}>{hint}</span>}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** Safety messages: an icon, a heading and a ruled box. Never coral. */
export function SafetyNote({ title, icon = 'info', children }: { title: string; icon?: IconName; children: ReactNode }) {
  return <section className="safety"><Icon name={icon} size={28} /><h3 className="strong lead">{title}</h3><div className="stack-s">{children}</div></section>;
}

/** Standard page with a big headline. The h1 takes focus on navigation so screen readers land there. */
export function Page({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <main className="page">
      <header className="page-head"><h1 className="display" tabIndex={-1}>{title}</h1>{action}</header>
      {children}
    </main>
  );
}
