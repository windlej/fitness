import { useTheme } from '../app/theme';
import './sky.css';

/** The world: flat sky, one sun or moon, three hills. All circles, no gradients.
 *  rise is 0 (half behind the hill) to 1 (high and clear). */
export function Sky({ rise = 0.5, sun = true, className = '' }: { rise?: number; sun?: boolean; className?: string }) {
  const evening = useTheme() === 'evening';
  const y = 150 - 76 * rise;
  return (
    <svg className={`sky ${className}`} viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {sun && <g className="sky-sun" style={{ transform: `translate(262px, ${y}px)` }}>
        <circle r="62" fill="var(--sun)" />
        {evening && <circle cx="26" cy="-16" r="52" fill="var(--sky)" />}
      </g>}
      {/* The outer hills only show on screens wider than a phone. */}
      <circle cx="-420" cy="690" r="520" fill="var(--hill-far)" />
      <circle cx="900" cy="650" r="500" fill="var(--hill-far)" />
      <circle cx="60" cy="384" r="250" fill="var(--hill-far)" />
      <circle cx="372" cy="388" r="236" fill="var(--hill-mid)" />
      <circle cx="-560" cy="860" r="600" fill="var(--hill-mid)" />
      <circle cx="960" cy="880" r="620" fill="var(--hill-near)" />
      <circle cx="130" cy="694" r="500" fill="var(--hill-near)" />
    </svg>
  );
}
