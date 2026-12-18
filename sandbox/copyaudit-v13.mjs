import { chromium } from 'playwright';
import fs from 'fs';
fs.mkdirSync('/tmp/copyaudit', { recursive: true });
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(16000);

const summary = [];
async function dump(name) {
  const d = await p.evaluate(() => {
    const t = sel => { const e = document.querySelector(sel); return e ? e.textContent.trim() : ''; };
    const body = document.querySelector('#sheetBody') || document.body;
    const txt = body.innerText || '';
    return { title: t('#sheetTitle'), sub: t('#sheetSub'), tabs: t('#sheetTabs'), txt };
  });
  const lines = d.txt.split('\n').map(s => s.trim()).filter(Boolean);
  fs.writeFileSync('/tmp/copyaudit/' + name + '.txt',
    'TITLE: ' + d.title + '\nSUB: ' + d.sub + '\nTABS: ' + d.tabs + '\n--- LINES: ' + lines.length + ' ---\n' + lines.join('\n'));
  summary.push(name + ': lines=' + lines.length + ' title=' + d.title + ' sub=' + d.sub);
  console.log('DUMP', name, 'lines=' + lines.length);
}
async function clickRail(text) {
  const ok = await p.evaluate(txt => {
    const btn = [...document.querySelectorAll('#rail button')].find(x => x.textContent.includes(txt));
    if (btn) { btn.click(); return true; } return false;
  }, text);
  await p.waitForTimeout(2200);
  return ok;
}
async function clickSel(sel) {
  const ok = await p.evaluate(s => { const e = document.querySelector(s); if (e) { e.click(); return true; } return false; }, sel);
  await p.waitForTimeout(1800);
  return ok;
}
async function clickModByText(text) {
  const ok = await p.evaluate(txt => {
    const btn = [...document.querySelectorAll('[data-mod]')].find(x => x.textContent.trim() === txt);
    if (btn) { btn.click(); return true; } return false;
  }, text);
  await p.waitForTimeout(2000);
  return ok;
}
async function clickSheetTab(text) {
  const ok = await p.evaluate(txt => {
    const btn = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === txt);
    if (btn) { btn.click(); return true; } return false;
  }, text);
  await p.waitForTimeout(2000);
  return ok;
}

// ---------- 1. HQ -> fin -> bank ----------
console.log('rail HQ:', await clickRail('总部管理'));
console.log('dept fin:', await clickSel('[data-dept="fin"]'));
console.log('mod bankfin:', await clickModByText('银行与融资'));
await dump('01-bank-market');
console.log('tab deposits:', await clickSel('[data-bank-tab="deposits"]'));
await dump('01-bank-deposits');
console.log('tab loans:', await clickSel('[data-bank-tab="loans"]'));
await dump('01-bank-loans');
console.log('tab credit:', await clickSel('[data-bank-tab="credit"]'));
await dump('01-bank-credit');
// ---------- 2. credit ----------
console.log('mod credit:', await clickModByText('企业信用'));
await dump('02-credit-report');
for (const t of ['tax', 'public', 'calendar', 'repairs']) {
  console.log('ctab', t, await clickSel('[data-ctab="' + t + '"]'));
  await dump('02-credit-' + t);
}
// ---------- 3. valuation ----------
console.log('mod valuation:', await clickModByText('企业估值'));
await dump('03-valuation');
// ---------- 9. str valuation row ----------
console.log('bkHub:', await clickSel('#bkHub'));
console.log('dept str:', await clickSel('[data-dept="str"]'));
console.log('mod market-forecast:', await clickModByText('市场与预测'));
await dump('09-str-valuation-row');
// ---------- 4. dish ----------
console.log('bkHub:', await clickSel('#bkHub'));
console.log('dept ops:', await clickSel('[data-dept="ops"]'));
console.log('mod dishes:', await clickModByText('菜品研发'));
await dump('04-dish');
// ---------- 5. market ----------
console.log('rail market:', await clickRail('营销活动'));
console.log('tab reviews:', await clickSheetTab('口碑评价'));
await dump('05-cust-reviews');
console.log('tab rivals:', await clickSheetTab('竞品情报'));
await dump('05-rival-intel');
// ---------- 6. capital ----------
console.log('rail capital:', await clickRail('资本市场'));
await dump('06-cap-overview');
for (const t of ['stocks', 'funds', 'futures', 'derivatives', 'primary', 'bankassets']) {
  console.log('captab', t, await clickSel('[data-captab="' + t + '"]'));
  await dump('06-cap-' + t);
}
console.log('back stocks:', await clickSel('[data-captab="stocks"]'));
const symOk = await p.evaluate(() => { const tr = document.querySelector('[data-capsym]'); if (tr) { tr.click(); return true; } return false; });
await p.waitForTimeout(2000);
console.log('stock detail clicked:', symOk);
await dump('06-cap-stock-detail');
// ---------- 7. store detail ----------
console.log('rail stores:', await clickRail('门店管理'));
await p.waitForTimeout(1500);
const rowOk = await p.evaluate(() => { const r = document.querySelector('.tabulator-row'); if (r) { r.click(); return true; } return false; });
await p.waitForTimeout(2500);
console.log('store row clicked:', rowOk);
await dump('07-store-detail');
// ---------- 8. supply inventory ----------
console.log('rail supply:', await clickRail('供应链'));
await dump('08-supply-inventory');

console.log('=== SUMMARY ===');
summary.forEach(s => console.log(s));
console.log('pageerrors:', errs.length, JSON.stringify(errs.slice(0, 5)));
await b.close();
