import { useState } from 'react';
import { today, useApp } from '../../app/store';
import { Button, Switch } from '../../components/ui';
import { shareSummary } from '../../domain/share';

/** Mounted only while the sheet is open, so both switches start off every time. */
export function ShareBody() {
  const logs = useApp((s) => s.logs);
  const exercises = useApp((s) => s.exercises);
  const decisions = useApp((s) => s.decisions);
  const [includeNotes, setNotes] = useState(false);
  const [includeSymptoms, setSymptoms] = useState(false);
  const [message, setMessage] = useState('');
  const text = shareSummary({ logs, exercises, decisions, today: today(), includeNotes, includeSymptoms });
  const canShare = 'share' in navigator;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Copied. Paste it into a message to your coach.');
    } catch {
      setMessage('Copying didn’t work. You can press and hold the text above to select it.');
    }
  };
  const share = async () => {
    try {
      await navigator.share({ text });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) await copy();
    }
  };

  return (
    <div className="stack">
      <p>This is exactly what will be shared. Nothing is sent until you choose.</p>
      <pre className="panel prog-preview" tabIndex={0} aria-label="Preview">{text}</pre>
      <div>
        <Switch label="Include my notes" checked={includeNotes} onChange={(v) => { setNotes(v); setMessage(''); }} />
        <Switch label="Include symptoms" checked={includeSymptoms} onChange={(v) => { setSymptoms(v); setMessage(''); }} />
      </div>
      <Button look="main" big wide icon="share" onClick={canShare ? share : copy}>{canShare ? 'Share' : 'Copy text'}</Button>
      <p role="status">{message}</p>
    </div>
  );
}
