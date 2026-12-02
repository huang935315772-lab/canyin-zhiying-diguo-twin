import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click();
await p.waitForTimeout(2000);
const info = await p.evaluate(() => {
  const out = [];
  document.querySelectorAll('*').forEach(e => {
    const t = (e.childElementCount === 0 ? (e.innerText || '').trim() : '');
    if (/^0\d$/.test(t)) {
      const r = e.getBoundingClientRect();
      out.push({ text: t, cls: e.className.toString().slice(0, 80), tag: e.tagName, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), parent: e.parentElement.className.toString().slice(0, 60) });
    }
  });
  return out.slice(0, 6);
});
console.log(JSON.stringify(info, null, 1));
const fab = await p.evaluate(() => { const els = [...document.querySelectorAll('*')].filter(e => (e.innerText || '').trim() === '☁️ 云存档'); return els.map(e => ({ cls: e.className.toString().slice(0, 60), id: e.id })); });
console.log('fab:', JSON.stringify(fab));
await b.close();
