import { chromium } from 'playwright';
import fs from 'fs';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('PAGEERROR:', e.message.slice(0, 90)));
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
    const btns = [...bd.querySelectorAll('button')].filter(x => x.offsetParent !== null && x.id !== 'modalCloseBtn');
    if (!btns.length) return 'no-btn';
    const pick = btns[0]; const label = (pick.innerText || '').trim().slice(0, 14); pick.click(); return label;
  }).catch(() => null);
}
let opened = false;
for (let i = 0; i < 40; i++) {
  await handleModal();
  const r = await p.evaluate(() => {
    const proj = (G.projects || [])[0];
    if (proj) { proj.phaseDaysLeft = 0; proj.paused = false; }
    try { advanceDays(1); } catch (e) { return 'advErr ' + e.message.slice(0, 50); }
    return 'ok';
  }).catch(e => 'evalErr');
  await p.waitForTimeout(500);
  const st = await p.evaluate(() => ({ day: G.day, phase: (G.projects || [])[0]?.phaseIdx, left: (G.projects || [])[0]?.phaseDaysLeft, stores: G.stores.map(s => ({ open: s.open })) })).catch(() => ({}));
  if (i % 5 === 0 || (st.stores || []).some(s => s.open)) console.log(i, r, JSON.stringify(st));
  if ((st.stores || []).some(s => s.open)) { opened = true; break; }
}
console.log('OPENED:', opened);
if (opened) {
  for (let i = 0; i < 5; i++) { await handleModal(); await p.evaluate(() => { try { advanceDays(2); } catch (e) {} }); await p.waitForTimeout(700); }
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
