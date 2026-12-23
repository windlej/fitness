import { useRef, useState } from 'react';
import { deleteEverything, getState, importBackup, updateSettings, useApp } from '../../app/store';
import { Button, Sheet } from '../../components/ui';
import { db } from '../../db/db';
import type { Backup } from '../../types';
import { dayWords } from '../progress/words';
import { saveBackup } from './saveBackup';

export function DataSection() {
  const lastBackupAt = useApp((s) => s.settings.lastBackupAt);
  const file = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const [problem, setProblem] = useState('');
  const [found, setFound] = useState<Backup | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [sure, setSure] = useState(false);

  const save = async () => {
    setStatus(''); setProblem('');
    try {
      const { logs, decisions, position, settings } = getState();
      const overlays = await (await db()).getAll('overlays');
      const at = new Date().toISOString();
      if (await saveBackup({ logs, overlays, decisions, position, settings: { ...settings, lastBackupAt: at } }, at)) {
        updateSettings({ lastBackupAt: at });
        setStatus('Backup saved.');
      }
    } catch {
      setProblem('The backup couldn’t be saved. Please try again.');
    }
  };

  const read = async (picked: File) => {
    setStatus(''); setProblem('');
    try {
      const { parseBackup } = await import('../../domain/backup');
      const result = parseBackup(await picked.text());
      if (result.ok) setFound(result.backup);
      else setProblem(result.reason);
    } catch {
      setProblem('That file couldn’t be opened. Nothing was changed.');
    }
  };

  const restore = async (backup: Backup) => {
    setFound(null);
    try {
      await importBackup(backup);
      setStatus('Your backup is restored.');
    } catch {
      setProblem('The backup couldn’t be restored. Nothing was changed.');
    }
  };

  const closeDelete = () => { setDeleting(false); setSure(false); };
  const sessions = found?.logs.length ?? 0;

  return (
    <section className="card stack" aria-labelledby="set-data">
      <h2 className="subtitle" id="set-data">Your data</h2>
      <p>Everything stays on this phone. A backup is a file you keep somewhere safe.</p>
      <Button look="main" big wide icon="download" onClick={save}>Save a backup</Button>
      <p className="muted">{lastBackupAt ? `Last saved ${dayWords(lastBackupAt)}.` : 'No backup saved yet.'}</p>
      <Button wide icon="upload" onClick={() => file.current?.click()}>Restore a backup</Button>
      <input ref={file} type="file" accept=".json,application/json" hidden
        onChange={(e) => { const picked = e.target.files?.[0]; e.target.value = ''; if (picked) void read(picked); }} />
      <div role="status" className="set-status">{status && <p className="strong">{status}</p>}</div>
      <div role="alert" className="set-status">{problem && <p className="panel">{problem}</p>}</div>
      <Button look="plain" onClick={() => setDeleting(true)}>Delete everything</Button>

      <Sheet open={found !== null} onClose={() => setFound(null)} title="Restore this backup?">
        {found && (
          <div className="stack">
            <p className="lead">It has {sessions} {sessions === 1 ? 'session' : 'sessions'} and was saved on {dayWords(found.exportedAt)}.</p>
            <p>Its history will be combined with what’s here. Plan changes in the backup replace the ones on this phone.</p>
            <Button look="main" big wide onClick={() => restore(found)}>Restore</Button>
            <Button wide onClick={() => setFound(null)}>Cancel</Button>
          </div>
        )}
      </Sheet>

      <Sheet open={deleting} onClose={closeDelete} title="Delete everything?">
        <div className="stack">
          <p className="lead">This removes from this phone:</p>
          <ul className="set-bullets">
            <li>Your sessions, notes and symptoms</li>
            <li>Any workout in progress</li>
            <li>Your changes to the plan and your progress choices</li>
            <li>Your settings</li>
          </ul>
          <p>The plan and exercises stay. This can’t be undone.</p>
          <Button look="main" big wide icon="download" onClick={save}>Save a backup first</Button>
          <p role="status">{status || problem}</p>
          <Button wide icon="trash" onClick={() => { if (sure) { closeDelete(); void deleteEverything(); } else setSure(true); }}>
            {sure ? 'Tap again to delete it all' : 'Delete everything'}
          </Button>
        </div>
      </Sheet>
    </section>
  );
}
