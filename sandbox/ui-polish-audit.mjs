import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
const out = [];
async function dump(label) {
  const t = await p.evaluate(() => {
    const shell = (document.querySelector('#twin')?.innerText || '').replace(/\n{2,}/g, '\n');
    const body = (document.querySelector('#sheetBody')?.innerText || '').replace(/\n{2,}/g, '\n');
    const sh = (document.querySelector('#sheet .sh')?.innerText || '') + ' | ' + (document.querySelector('#sheetTabs')?.innerText || '').replace(/\n/g, ' / ');
    return { shell, sh, body };
  });
  out.push(`\n===== ${label} =====\n[sheet header/tabs] ${t.sh}\n[sheet body]\n${t.body}`);
}
out.push('===== SHELL (main) =====\n' + await p.evaluate(() => (document.querySelector('#twin')?.innerText || '').replace(/\n{2,}/g, '\n')));
for (const [k, tab] of [['stores'], ['analysis'], ['hq'], ['hq', '审批中心'], ['hr'], ['market'], ['develop', '开店管线'], ['settings']]) {
  await p.evaluate(([k, tab]) => {
    openSheet(k, document.querySelector('#rail button[data-k="' + k + '"]')?.textContent?.trim() || k);
    if (tab) renderSection(k, tab);
  }, [k, tab]);
  await p.waitForTimeout(2500);
  await dump(k + (tab ? ' / ' + tab : ''));
}
// workbench
await p.evaluate(() => { openSheet('hq', '总部管理'); });
await p.waitForTimeout(2000);
await p.evaluate(() => { const r = document.querySelector('#deptTbl .tabulator-row'); if (r) r.click(); });
await p.waitForTimeout(2000);
await dump('workbench / CEO 办公室');
fs.writeFileSync('/tmp/audit-text.txt', out.join('\n'));
console.log('wrote', out.join('\n').length, 'chars; errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
