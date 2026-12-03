// Final coordinator check: V24 as copied into the game clone.
// Serves ~/workspace/game-repo and loads BOTH root index.html and
// versions/v24/index.html at 1440x900, checking pageerrors, failed
// map-asset requests, twin shell presence, and real cash.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/home/hatch/workspace/game-repo';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.pmtiles': 'application/octet-stream', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  const fp = path.join(ROOT, p);
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    res.writeHead(404); res.end('nf'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream',
    'Accept-Ranges': 'bytes' });
  fs.createReadStream(fp).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;

const browser = await chromium.launch();
let failures = 0;
for (const [label, url] of [
  ['root', `http://127.0.0.1:${PORT}/index.html`],
  ['archive', `http://127.0.0.1:${PORT}/versions/v24/index.html`],
]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [], failedReqs = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', r => failedReqs.push(r.url().slice(-80) + ' :: ' + (r.failure()?.errorText || '')));
  page.on('response', r => { if (r.status() >= 400) failedReqs.push(r.status() + ' ' + r.url().slice(-80)); });
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(15000);
  const state = await page.evaluate(() => ({
    twinVisible: !!document.querySelector('#twinRoot, #twin, .twin-shell, #appRoot.v24-desktop, body.v24-desktop'),
    bodyClass: document.body.className.slice(0, 120),
    cash: (document.querySelector('#topCash, #cashVal, .top-cash') || {}).innerText || null,
    mapCanvas: !!document.querySelector('canvas.maplibregl-canvas'),
    title: document.title,
    // F4: skyline imgs — src as written in the DOM + whether each actually loaded.
    skyline: [...document.querySelectorAll('img[src*="skyline"]')].map(im => ({ src: im.getAttribute('src'), w: im.naturalWidth })),
  }));
  console.log(`\n== ${label} ==`);
  console.log(JSON.stringify(state, null, 1));
  console.log('pageerrors:', errors.length ? errors : 'none');
  console.log('failedReqs:', failedReqs.length ? failedReqs.slice(0, 8) : 'none');
  if (errors.length) failures++;
  if (failedReqs.length) { console.log('FAIL: failed requests present'); failures++; }
  if (!state.title.includes('V24')) { console.log('FAIL: title is not V24: ' + state.title); failures++; }
  // F4: both copies must load both skyline images (archive copy rewrites the src at parse time).
  if (state.skyline.length !== 2 || state.skyline.some(s => s.w <= 0)) { console.log('FAIL: skyline imgs not all loaded: ' + JSON.stringify(state.skyline)); failures++; }
  await page.close();
}
await browser.close();
server.close();
console.log('\nFINAL-CHECK ' + (failures ? 'FAIL(' + failures + ')' : 'PASS'));
process.exit(failures ? 1 : 0);
