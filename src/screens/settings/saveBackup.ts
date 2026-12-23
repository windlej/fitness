import { toISODate } from '../../domain/dates';
import type { Backup } from '../../types';

/** Hands the file to the phone's share sheet when it takes files, otherwise downloads it.
 *  Returns false when she closes the share sheet without saving. */
export async function saveBackup(parts: Omit<Backup, 'app' | 'backupVersion' | 'exportedAt'>, at: string): Promise<boolean> {
  // Loaded on demand because it carries the schema library.
  const { makeBackup } = await import('../../domain/backup');
  const name = `fitness-backup-${toISODate(new Date(at))}.json`;
  const file = new File([JSON.stringify(makeBackup(parts, at), null, 2)], name, { type: 'application/json' });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return true;
}
