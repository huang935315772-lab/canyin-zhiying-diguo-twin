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
    return { title: t('#sheetTitle'), sub: t('#sheetSub'), tabs: t('#sheetTabs'), txt: body.innerText || '' };
  });
  const lines = d.txt.split('\n').map(s => s.trim()).filter(Boolean);
  fs.writeFileSync('/tmp/copyaudit/' + name + '.txt',
    'TITLE: ' + d.title + '\nSUB: ' + d.sub + '\nTABS: ' + d.tabs + '\n--- LINES: ' + lines.length + ' ---\n' + lines.join('\n'));
  console.log('DUMP', name, 'lines=' + lines.length, 'sub=' + d.sub);
}
async function clickRail(text) {
  await p.evaluate(txt => { const btn = [...document.querySelectorAll('#rail button')].find(x => x.textContent.includes(txt)); if (btn) btn.click(); }, text);
  await p.waitForTimeout(2200);
}
async function clickDeptRow(name) {
  // Tabulator 虚拟行在节流 CPU 下点击不可靠；改调行点击的同一处理函数 deptWorkbench，渲染路径一致
  const ok = await p.evaluate(n => {
    const d = (typeof DEPTS !== 'undefined') ? DEPTS.find(x => x.name === n) : null;
    const B = document.querySelector('#sheetBody');
    if (d && B && typeof deptWorkbench === 'function') { curDept = d; deptWorkbench(B, d, 0); return true; }
    return false;
  }, name);
  await p.waitForTimeout(2500);
  console.log('dept', name, ok);
  return ok;
}
async function clickMod(text) {
  const ok = await p.evaluate(txt => {
    const btn = [...document.querySelectorAll('[data-mod]')].find(x => x.textContent.trim() === txt);
    if (btn) { btn.click(); return true; } return false;
  }, text);
  await p.waitForTimeout(2000);
  console.log('mod', text, ok);
  return ok;
}
async function clickSel(sel) {
  const ok = await p.evaluate(s => { const e = document.querySelector(s); if (e) { e.click(); return true; } return false; }, sel);
  await p.waitForTimeout(1800);
  console.log('sel', sel, ok);
  return ok;
}

await clickRail('总部管理');
await clickDeptRow('财务管理中心');
await dump('01-fin-default-mod');
await clickMod('银行与融资');
await dump('01-bank-market');
await clickSel('[data-bank-tab="deposits"]'); await dump('01-bank-deposits');
await clickSel('[data-bank-tab="loans"]'); await dump('01-bank-loans');
await clickSel('[data-bank-tab="credit"]'); await dump('01-bank-credit');
await clickMod('企业信用');
await dump('02-credit-report');
for (const t of ['tax', 'public', 'calendar', 'repairs']) { await clickSel('[data-ctab="' + t + '"]'); await dump('02-credit-' + t); }
await clickMod('企业估值');
await dump('03-valuation');
await clickSel('#bkHub');
await clickDeptRow('战略数据中心');
await clickMod('市场与预测');
await dump('09-str-valuation-row');
await clickSel('#bkHub');
await clickDeptRow('运营管理中心');
await clickMod('菜品研发');
await dump('04-dish');
console.log('pageerrors:', errs.length, JSON.stringify(errs.slice(0, 5)));
await b.close();
