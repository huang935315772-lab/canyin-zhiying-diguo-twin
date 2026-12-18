import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(16000);
async function dump(name) {
  const d = await p.evaluate(() => {
    const t = sel => { const e = document.querySelector(sel); return e ? e.textContent.trim() : ''; };
    const body = document.querySelector('#sheetBody') || document.body;
    return { title: t('#sheetTitle'), sub: t('#sheetSub'), txt: body.innerText || '' };
  });
  const lines = d.txt.split('\n').map(s => s.trim()).filter(Boolean);
  fs.writeFileSync('/tmp/copyaudit/' + name + '.txt', 'TITLE: ' + d.title + '\nSUB: ' + d.sub + '\n--- LINES: ' + lines.length + ' ---\n' + lines.join('\n'));
  console.log('DUMP', name, 'lines=' + lines.length);
}
await p.evaluate(() => { const btn = [...document.querySelectorAll('#rail button')].find(x => x.textContent.includes('总部管理')); if (btn) btn.click(); });
await p.waitForTimeout(2500);
await p.evaluate(() => { const d = DEPTS.find(x => x.id === 'fin'); curDept = d; deptWorkbench(document.querySelector('#sheetBody'), d, 0); });
await p.waitForTimeout(2500);
await p.evaluate(() => { const btn = [...document.querySelectorAll('[data-mod]')].find(x => x.textContent.trim() === '企业估值'); if (btn) btn.click(); });
await p.waitForTimeout(2500);
const gen = await p.evaluate(() => { const btn = document.querySelector('[data-valrun]'); if (btn) { btn.click(); return true; } return false; });
console.log('generate clicked:', gen);
await p.waitForTimeout(4000);
await dump('03-valuation-report-full');
await p.evaluate(() => { const e = document.querySelector('#bkHub'); if (e) e.click(); });
await p.waitForTimeout(2500);
await p.evaluate(() => { const d = DEPTS.find(x => x.id === 'str'); curDept = d; deptWorkbench(document.querySelector('#sheetBody'), d, 0); });
await p.waitForTimeout(2500);
await p.evaluate(() => { const btn = [...document.querySelectorAll('[data-mod]')].find(x => x.textContent.trim() === '市场与预测'); if (btn) btn.click(); });
await p.waitForTimeout(2500);
await dump('09b-str-after-valuation');
console.log('pageerrors:', errs.length, JSON.stringify(errs.slice(0, 5)));
await b.close();
