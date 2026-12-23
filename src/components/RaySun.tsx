import type { ReactNode, Ref } from 'react';

const at = (deg: number, r: number) => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)];

/** A flat sun with one ray per rep. The rays leave a gap at the bottom, where the ground is. */
export function RaySun({ count, lit, discRef, children }: { count: number; lit: number; discRef?: Ref<SVGCircleElement>; children?: ReactNode }) {
  const sweep = 270;
  const width = Math.min(8, 240 / Math.max(1, count));
  return (
    <svg className="raysun" viewBox="0 0 200 200" aria-hidden="true">
      <circle ref={discRef} className="raysun-disc" cx="100" cy="100" r="72" />
      {Array.from({ length: count }, (_, i) => {
        const deg = count === 1 ? 0 : -sweep / 2 + (sweep * i) / (count - 1);
        const [x1, y1] = at(deg, 82), [x2, y2] = at(deg, 95);
        return <line key={i} className={i < lit ? 'raysun-ray lit' : 'raysun-ray'} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={width} />;
      })}
      {children}
    </svg>
  );
}
