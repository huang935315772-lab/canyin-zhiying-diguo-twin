import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const bad = [], mapErrs = [];
p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url().split('/').slice(-2).join('/')); });
p.on('requestfailed', r => bad.push('FAILED ' + r.url().split('/').slice(-2).join('/') + ' ' + (r.failure() || {}).errorText));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => {
  window.__mapErrs = [];
  window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 });
  const iv = setInterval(() => {
    const m = window.CITYREAL._map();
    if (m) { m.on('error', e => window.__mapErrs.push(String((e.error && e.error.message) || e.error || 'unknown').slice(0, 160))); clearInterval(iv); }
  }, 100);
});
await p.waitForTimeout(40000);
console.log('map errors:', JSON.stringify(await p.evaluate(() => window.__mapErrs.slice(0, 6))));
console.log('bad responses:', JSON.stringify([...new Set(bad)].slice(0, 10)));
await b.close();
