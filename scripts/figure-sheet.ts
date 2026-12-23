// Renders start, middle and end frames of figures to a PNG for form checks.
// Usage: npx tsx scripts/figure-sheet.ts <out.png> <move> [move...]
import { chromium } from 'playwright-core';
import { figureFrame } from '../src/figure/engine';
import { MOVES } from '../src/figure/moves';
import type { FigureId } from '../src/types';

const [out, ...ids] = process.argv.slice(2);
const moves = (ids.length ? ids : Object.keys(MOVES)) as FigureId[];
const colors = { ink: '#12303f', far: '#5d8093', mat: '#ffffff', accent: '#f4694c' };
const svg = (move: FigureId, at: number) => {
  const f = figureFrame({ move, time: 0, at, ...colors });
  const glow = `<path d="${f.glow}" pathLength="100" stroke="${f.heat}" stroke-width="${f.glowWidth}" stroke-dasharray="${f.dash}" stroke-dashoffset="${f.dashAt}"/>`;
  return `<svg viewBox="${f.box}" width="300"><rect x="24" y="169" width="284" height="9" rx="4.5" fill="${colors.mat}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${f.prop}" stroke="${colors.mat}" stroke-width="8"/><path d="${f.farArm}" stroke="${colors.far}" stroke-width="12"/><path d="${f.farLeg}" stroke="${colors.far}" stroke-width="12"/><path d="${f.body}" stroke="${colors.ink}" stroke-width="13"/>${f.glowOverArm ? '' : glow}<path d="${f.arm}" stroke="${colors.ink}" stroke-width="11"/>${f.glowOverArm ? glow : ''}</g><circle cx="${f.hx}" cy="${f.hy}" r="16" fill="${colors.ink}"/></svg>`;
};
const html = `<body style="margin:0;padding:16px;background:#D3E9F7;font:16px sans-serif">${moves
  .map((m) => `<h3 style="margin:8px 0">${m}</h3><div style="display:flex;gap:12px">${[0, 0.33, 0.66, 1].map((a) => svg(m, a)).join('')}</div>`)
  .join('')}</body>`;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1290, height: 600 } });
await page.setContent(html);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
