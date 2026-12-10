import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:8080/?q=med';
const OUT = '/home/user/great-migration/shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--disable-gpu-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const errors = [];
page.on('console', (msg) => {
  const t = msg.type();
  if (t === 'error' || t === 'warning') errors.push(`[${t}] ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push('[pageerror] ' + err.message));

console.log('goto...');
await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => window.GM !== undefined, null, { timeout: 60000 });
await page.waitForTimeout(3000);
const shot = async (name) => {
  try {
    await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 150000 });
    console.log('shot', name);
  } catch (e) {
    console.log('SHOT_FAIL', name, e.message.split('\n')[0]);
  }
};
await shot('00-title');
console.log('title shot done');

// begin
await page.evaluate(() => document.getElementById('btn-begin').click());
await page.waitForTimeout(2500);

const points = [
  [0.03, '01-dawn'],
  [0.06, '02-herd'],
  [0.12, '03-highlands'],
  [0.28, '04-rest'],
  [0.42, '05-storm-approach'],
  [0.53, '06-storm'],
  [0.72, '07-dusk'],
  [0.80, '08-night-rise'],
  [0.87, '09-river'],
  [0.97, '10-gateway'],
];

for (const [p, name] of points) {
  await page.evaluate((pp) => {
    window.GM.setProgress(pp);
    if (pp >= 0.8 && pp < 0.9) window.GM.player.pitch = 0.42; // look up at the river
    else window.GM.player.pitch = 0.035;
  }, p);
  // give SwiftShader a few frames
  await page.waitForTimeout(3500);
  await shot(name);
  const st = await page.evaluate(() => window.GM.getState());
  console.log(name, JSON.stringify(st));
}

// narrative verification: chapter card + caption + end card
await page.evaluate(() => {
  window.GM.setProgress(0.336, true);
  window.GM.player.pitch = 0.035;
});
await page.waitForTimeout(3000);
await shot('11-chapter2-caption');
console.log('chapter check:', await page.evaluate(() => document.getElementById('chapter-name').textContent + ' / ' + document.getElementById('caption-text').textContent));

await page.evaluate(() => window.GM.setProgress(0.999, true));
await page.waitForTimeout(3000);
await shot('12-end-card');
console.log('end check:', await page.evaluate(() => document.getElementById('end-card').className));
console.log('chaptersShown:', await page.evaluate(() => JSON.stringify(window.GM.chaptersShown)));

console.log('ERRORS:', JSON.stringify(errors.slice(0, 40), null, 2));
const gmErrors = await page.evaluate(() => window.GM.errors);
console.log('GM.ERRORS:', JSON.stringify(gmErrors));
await browser.close();
console.log('DONE');
