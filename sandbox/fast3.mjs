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
async function handleModal() {
  return await p.evaluate(() => {
    const bd = document.getElementById('modalBackdrop');
    if (!bd || bd.classList.contains('hidden')) return null;
    const body = document.getElementById("modalBackdrop");
    const btns = [...body.querySelectorAll("button")].filter(x => x.offsetParent !== null && x.id !== "modalCloseBtn");
    if (!btns.length) return 'modal-no-btn';
    const pick = btns.find(x => /确认|同意|批准|通过|接受|是|好|继续/.test(x.innerText)) || btns[0];
    const label = (pick.innerText || '').trim().slice(0, 16);
    pick.click();
    return label;
  }).catch(() => null);
}
let opened = false;
for (let i = 0; i < 30; i++) {
  const m = await handleModal();
  await p.evaluate(() => { try { advanceDays(3); } catch (e) {} });
  await p.waitForTimeout(900);
  const st = await p.evaluate(() => ({ day: G.day, stores: G.stores.map(s => ({ open: s.open })), proj: (G.projects || []).map(x => x.status) })).catch(() => ({}));
  console.log(i, 'modal:', m, JSON.stringify(st));
  if (st.stores && st.stores.some(s => s.open)) { opened = true; break; }
}
console.log('OPENED:', opened);
if (opened) {
  // let it run a couple of days for lastDay data
  for (let i = 0; i < 4; i++) { await handleModal(); await p.evaluate(() => { try { advanceDays(2); } catch (e) {} }); await p.waitForTimeout(800); }
  const tabs = ['store', 'menu', 'hr', 'finance', 'hq', 'market'];
  const result = {};
  for (const t of tabs) {
    await p.evaluate((tab) => { switchTab(tab); }, t);
    await p.waitForTimeout(1100);
    result[t] = await p.evaluate(() => {
      const main = document.getElementById('mainContent');
      return [...main.children].filter(c => !c.getAttribute('data-nav21')).map(c => (c.innerText || '').trim().slice(0, 46).replace(/\n/g, ' | '));
    });
    await p.screenshot({ path: `/home/hatch/workspace/game-dev/ui-audit/open-${t}.png` });
  }
  fs.writeFileSync('/home/hatch/workspace/game-dev/ui-audit/cards-open.json', JSON.stringify(result, null, 1));
  // nav views on populated state
  for (const key of ['home', 'supply', 'finance', 'expand']) {
    await p.evaluate((k) => { document.querySelector(`[data-nav21="${k}"]`).click(); }, key);
    await p.waitForTimeout(1100);
    await p.screenshot({ path: `/home/hatch/workspace/game-dev/ui-audit/open-nav-${key}.png` });
  }
  await p.evaluate(() => { document.querySelector('[data-nav21="stores"]').click(); });
  await p.waitForTimeout(900);
  await p.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.innerText.trim() === '菜单菜品')?.click(); });
  await p.waitForTimeout(1100);
  await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-audit/open-nav-stores-menu.png' });
  await p.evaluate(() => { document.querySelector('[data-nav21="expand"]').click(); });
  await p.waitForTimeout(900);
  await p.evaluate(() => { [...document.querySelectorAll('button')].find(x => x.innerText.trim() === '舆情口碑')?.click(); });
  await p.waitForTimeout(1100);
  await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-audit/open-nav-expand-sentiment.png' });
}
await b.close();
console.log('done');
