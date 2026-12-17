import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8897/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click(); await p.waitForTimeout(1800);
await p.getByText('中式现炒快餐').first().click(); await p.waitForTimeout(400);
await p.getByText('一线城市').first().click(); await p.waitForTimeout(400);
await p.getByText(/^上海/).first().click(); await p.waitForTimeout(400);
await p.getByText('居民区').first().click(); await p.waitForTimeout(400);
await p.getByText('签约立项').first().click(); await p.waitForTimeout(2500);
async function dismiss() {
  const clicked = await p.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const t = btns.find(x => /稍后|知道了|关闭|暂不|跳过/.test(x.innerText || ''));
    if (t) { t.click(); return t.innerText.trim().slice(0, 12); }
    return null;
  }).catch(() => null);
  return clicked;
}
for (let i = 0; i < 16; i++) {
  await p.evaluate(() => { try { advanceDays(4); } catch (e) {} });
  await p.waitForTimeout(1200);
  await dismiss();
  const st = await p.evaluate(() => ({ day: G.day, cash: Math.round(G.cash), stores: G.stores.map(s => ({ open: s.open })), proj: (G.projects || []).map(x => x.status) })).catch(() => ({}));
  console.log(i, JSON.stringify(st));
  if (st.stores && st.stores.some(s => s.open)) break;
}
// harvest populated cards per legacy tab + nav views
await p.evaluate(() => { try { localStorage.setItem('__t', '1'); } catch (e) {} });
const tabs = ['store', 'menu', 'hr', 'finance', 'hq', 'market'];
const result = {};
for (const t of tabs) {
  await p.evaluate((tab) => { switchTab(tab); }, t);
  await p.waitForTimeout(1100);
  result[t] = await p.evaluate(() => {
    const main = document.getElementById('mainContent');
    return [...main.children].filter(c => !c.getAttribute('data-nav21')).map(c => (c.innerText || '').trim().slice(0, 46).replace(/\n/g, ' | '));
  });
}
fs.writeFileSync('/home/hatch/workspace/game-dev/ui-audit/cards-populated.json', JSON.stringify(result, null, 1));
console.log('harvested');
// screenshot key views
for (const key of ['stores', 'supply', 'finance', 'expand']) {
  await p.evaluate((k) => { document.querySelector(`[data-nav21="${k}"]`).click(); }, key);
  await p.waitForTimeout(1100);
  await p.screenshot({ path: `/home/hatch/workspace/game-dev/ui-audit/pop-${key}.png` });
}
await p.evaluate(() => { document.querySelector('[data-nav21="stores"]').click(); });
await p.waitForTimeout(900);
await p.getByText('菜单菜品').first().click(); await p.waitForTimeout(1100);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-audit/pop-stores-menu.png' });
await b.close();
console.log('done');
