import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://127.0.0.1:8895/', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(5000);
console.log(JSON.stringify(await p.evaluate(() => {
  const info = [];
  const walk = (el, depth) => {
    if (depth > 3 || info.length > 14) return;
    const r = el.getBoundingClientRect();
    if (r.width > 300 && r.height > 200) info.push({ tag: el.tagName, id: el.id, cls: (el.className || '').toString().slice(0, 50), w: Math.round(r.width), x: Math.round(r.x), pos: getComputedStyle(el).position, maxW: getComputedStyle(el).maxWidth });
    [...el.children].forEach(c => walk(c, depth + 1));
  };
  walk(document.body, 0);
  const nav = document.getElementById('bottomNav');
  const navInfo = nav ? { w: Math.round(nav.getBoundingClientRect().width), x: Math.round(nav.getBoundingClientRect().x), pos: getComputedStyle(nav).position, kids: nav.children.length } : null;
  return { info, navInfo, bodyCls: document.body.className };
}), null, 1));
await b.close();
