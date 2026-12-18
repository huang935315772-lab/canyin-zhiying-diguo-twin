import { chromium } from 'playwright';
const url = process.argv[2] || 'https://huang935315772-lab.github.io/canyin-zhiying-diguo-twin/twin.html';
const out = process.argv[3] || '/home/hatch/workspace/v413-online-main.png';
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
let errs = [], tileOk = 0, tileFail = [];
page.on('pageerror', e => errs.push('' + e));
page.on('response', r => {
  const u = r.url();
  if (u.includes('.pmtiles') || u.includes('.pbf')) {
    if (r.status() < 400) tileOk++; else tileFail.push(r.status() + ' ' + u.slice(-60));
  }
});
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(8000);
await page.keyboard.press('Enter');
// wait for map tiles: poll canvas pixel variety via screenshot size / map idle
for (let i = 0; i < 12; i++) {
  await page.waitForTimeout(5000);
  const st = await page.evaluate(() => {
    const c = document.querySelector('.maplibregl-canvas');
    return { canvas: !!c, ver: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : '?',
      mapBase: window.__MAP_BASE__ || null };
  });
  console.log('poll', i, JSON.stringify(st), 'tileOk', tileOk, 'tileFail', tileFail.slice(0,3));
  if (tileOk > 5 && i >= 2) break;
}
await page.waitForTimeout(5000);
await page.screenshot({ path: out, timeout: 60000 });
console.log('shot', out, 'errors', errs.length, errs.slice(0,3), 'tileOk', tileOk);
await b.close();
