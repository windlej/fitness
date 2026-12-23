// Plain text for the phone's share sheet. She previews it first.
import type { Exercise, Muscle, ProgressDecision, Rating, WorkoutLog } from '../types';
import { addDays, toISODate, weekday } from './dates';
import { muscleBalance, notes, progressions } from './stats';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FELT: Record<Rating, string> = { easy: 'felt easy', right: 'felt about right', hard: 'felt hard' };
const SEVERITY = { provider: 'worth raising with a provider', emergency: 'urgent', doming: 'belly doming' };

const shortDate = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;
const localDate = (timestamp: string) => toISODate(new Date(timestamp));
const dayLabel = (timestamp: string) => {
  const iso = localDate(timestamp);
  return `${DAYS[weekday(iso)]} ${shortDate(iso)}`;
};
const words = (id: string) => id.replaceAll('-', ' ');

export function shareSummary({ logs, exercises, decisions, today, includeNotes, includeSymptoms }: {
  logs: WorkoutLog[]; exercises: Exercise[]; decisions: ProgressDecision[]; today: string;
  includeNotes: boolean; includeSymptoms: boolean;
}): string {
  const from = addDays(today, -6);
  const inWeek = (timestamp: string) => localDate(timestamp) >= from && localDate(timestamp) <= today;
  const week = logs.filter((l) => inWeek(l.finishedAt)).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  const done = week.filter((l) => l.status === 'done');

  const lines = [`My last 7 days (${shortDate(from)} to ${shortDate(today)})`, '', `Sessions completed: ${done.length}`];
  for (const l of done) {
    lines.push(`- ${dayLabel(l.finishedAt)}: ${l.title}${l.rating ? `, ${FELT[l.rating]}` : ''}`);
  }

  const upward = decisions.filter((d) => inWeek(d.at) && d.to !== 'easier' && d.from !== 'harder');
  const moved = progressions(upward, exercises);
  if (moved.length) {
    lines.push('', 'Movements progressed:', ...moved.map((p) => `- ${p.name}: ${p.text.toLowerCase()}`));
  }

  const muscles: Muscle[] = muscleBalance(week, exercises).filter((m) => m.sets > 0).slice(0, 3).map((m) => m.muscle);
  if (muscles.length) lines.push('', `Most worked: ${muscles.map(words).join(', ')}`);

  const written = includeNotes ? notes(week).reverse() : [];
  if (written.length) lines.push('', 'Notes:', ...written.map((n) => `- ${dayLabel(n.at)}: ${n.note}`));

  if (includeSymptoms) {
    const reported = week.flatMap((l) => [
      ...l.symptoms.map((s) => {
        const name = exercises.find((e) => e.id === s.exerciseId)?.name;
        return `- ${dayLabel(s.at)}: ${words(s.id)}${name ? ` during ${name}` : ''} (${SEVERITY[s.severity]})`;
      }),
      ...(l.status === 'stopped' ? [`- ${dayLabel(l.finishedAt)}: stopped ${l.title} early`] : []),
    ]);
    if (reported.length) lines.push('', 'Symptoms:', ...reported);
  }
  return lines.join('\n');
}
