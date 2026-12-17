import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click(); await p.waitForTimeout(1800);
await p.getByText('中式现炒快餐').first().click(); await p.waitForTimeout(400);
await p.getByText('一线城市').first().click(); await p.waitForTimeout(400);
await p.getByText(/^上海/).first().click(); await p.waitForTimeout(400);
await p.getByText('居民区').first().click(); await p.waitForTimeout(400);
await p.getByText('签约立项').first().click(); await p.waitForTimeout(2500);
// set speed 8x
try { await p.getByText('8×', { exact: true }).first().click({ timeout: 3000 }); } catch {}
console.log('started, waiting for store to open...');
// wait loop up to ~7 min: dismiss modals, check store open
async function dismiss() {
  for (const t of ['稍后再说', '知道了', '关闭', '继续经营']) {
    const el = p.getByText(t, { exact: false }).last();
    try { if (await el.count()) { await el.click({ timeout: 600 }); return; } } catch {}
  }
}
let opened = false;
for (let i = 0; i < 42; i++) {
  await p.waitForTimeout(10000);
  await dismiss();
  const st = await p.evaluate(() => {
    try { return { day: G.day, stores: G.stores.map(s => ({ open: s.open, name: s.name })), started: G.started }; } catch (e) { return { err: e.message }; }
  }).catch(e => ({ err: String(e).slice(0, 60) }));
  console.log(i, JSON.stringify(st));
  if (st.stores && st.stores.some(s => s.open)) { opened = true; break; }
}
console.log('opened:', opened);
// harvest card headings per tab
const tabs = ['store', 'menu', 'hr', 'finance', 'hq', 'market'];
const result = {};
for (const t of tabs) {
  await p.evaluate((tab) => { switchTab(tab); }, t);
  await p.waitForTimeout(1200);
  result[t] = await p.evaluate(() => {
    const main = document.getElementById('mainContent');
    return [...main.children].map(c => {
      const h = c.querySelector('h1,h2,h3,h4') || c.querySelector('.font-extrabold,.font-bold');
      return { tag: c.tagName, cls: c.className.toString().slice(0, 50), head: (h ? h.innerText : c.innerText || '').trim().slice(0, 40) };
    });
  });
  await p.screenshot({ path: `/home/hatch/workspace/game-dev/ui-audit/full-${t}.png` });
}
fs.writeFileSync('/home/hatch/workspace/game-dev/ui-audit/cards.json', JSON.stringify(result, null, 1));
await b.close();
console.log('harvest done');
