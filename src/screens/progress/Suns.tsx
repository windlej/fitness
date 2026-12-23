import { countWords } from './words';

const GROUP_AFTER = 60;

/** One sun per finished session, stacking upward from the hills. Past sixty, a large sun holds ten. */
export function Suns({ count }: { count: number }) {
  const tens = count > GROUP_AFTER ? Math.floor(count / 10) : 0;
  const ones = count - tens * 10;
  return (
    <div className="prog-sky">
      <div className="prog-suns" role="img" aria-label={countWords(count)}>
        {Array.from({ length: tens }, (_, i) => <span key={`t${i}`} className="prog-sun prog-sun-ten" />)}
        {Array.from({ length: ones }, (_, i) => <span key={i} className="prog-sun" />)}
      </div>
      {tens > 0 && <p className="prog-key muted">Each large sun is ten sessions.</p>}
      <svg className="prog-hills" viewBox="0 0 400 70" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="70" cy="262" r="250" fill="var(--hill-far)" />
        <circle cx="372" cy="270" r="236" fill="var(--hill-mid)" />
        <circle cx="140" cy="542" r="500" fill="var(--hill-near)" />
      </svg>
    </div>
  );
}
