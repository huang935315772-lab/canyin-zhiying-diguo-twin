import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const root = '/home/hatch/workspace/twin-repo';
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.pmtiles':'application/octet-stream','.pbf':'application/x-protobuf'};
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/twin.html';
  const f = path.join(root, p);
  fs.stat(f, (e, st) => {
    if (e) { res.writeHead(404); res.end(); return; }
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d+)-(\d*)/.exec(range);
      const start = +m[1], end = m[2] ? +m[2] : st.size - 1;
      res.writeHead(206, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream',
        'Content-Range': `bytes ${start}-${end}/${st.size}`,
        'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      fs.createReadStream(f, { start, end }).pipe(res);
    } else {
      res.writeHead(200, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream',
        'Accept-Ranges': 'bytes', 'Content-Length': st.size });
      fs.createReadStream(f).pipe(res);
    }
  });
});
await new Promise(r => srv.listen(8954, r));
const b = await chromium.launch();
for (const w of [1440]) {
  const page = await b.newPage({ viewport: { width: w, height: 900 } });
  let errs = [], tileOk = 0, tileFail = [];
  page.on('pageerror', e => errs.push('' + e));
  page.on('response', r => {
    const u = r.url();
    if (u.includes('.pmtiles') || u.includes('.pbf')) {
      if (r.status() < 400) tileOk++; else tileFail.push(r.status() + ' ' + u.slice(-50));
    }
  });
  // emulate github.io hosted mode: MAP_BASE -> local assets/ (pmtiles)
  await page.addInitScript(() => { window.__MAP_BASE__ = 'http://127.0.0.1:8954/assets/'; });
  await page.goto('http://127.0.0.1:8954/twin.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(8000);
  await page.keyboard.press('Enter');
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(4000);
    if (tileOk > 8 && i >= 2) break;
  }
  const info = await page.evaluate(() => ({ ver: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : '?',
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth }));
  console.log(w, JSON.stringify(info), 'overflow', info.scrollW - info.innerW,
    'tileOk', tileOk, 'tileFail', tileFail.slice(0,3), 'errors', errs.length, errs.slice(0,2));
  await page.screenshot({ path: `/home/hatch/workspace/v413-map-${w}.png`, timeout: 90000, animations: 'disabled' });
  
  await page.close();
}
await b.close(); srv.close();
