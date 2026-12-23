// Renders the PNG app icons from public/icons/icon.svg. Run again after changing the SVG: npx tsx scripts/icons.ts
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const svg = readFileSync('public/icons/icon.svg', 'utf8');
const square = svg.replace(' rx="112"', '');
const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, size, art] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['icon-maskable-512', 512, square], ['icon-180', 180, square]] as const) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${art}`);
  await page.screenshot({ path: `public/icons/${name}.png`, omitBackground: true });
  await page.close();
}
await browser.close();
