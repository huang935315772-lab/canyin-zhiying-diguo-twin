import { chromium } from 'playwright';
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
    const btns = [...bd.querySelectorAll('button')].filter(x => x.offsetParent !== null && x.id !== 'modalCloseBtn');
    if (!btns.length) return 'no-btn';
    const pick = btns.find(x => /确认|同意|批准|通过|接受|继续|整改|赶工|供应商|奖金|合作/.test(x.innerText)) || btns[0];
    const label = (pick.innerText || '').trim().slice(0, 14); pick.click(); return label;
  }).catch(() => null);
}
for (let i = 0; i < 12; i++) { await handleModal(); await p.evaluate(() => { try { advanceDays(3); } catch (e) {} }); await p.waitForTimeout(700); }
const info = await p.evaluate(() => {
  const proj = (G.projects || [])[0] || {};
  return { day: G.day, paused: G.paused, projKeys: Object.keys(proj), stage: proj.stage, stageName: proj.stageName, status: proj.status, daysLeft: proj.daysLeft, stageDaysLeft: proj.stageDaysLeft, curStage: proj.curStage };
});
console.log(JSON.stringify(info, null, 1));
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-audit/stuck.png' });
const btns = await p.evaluate(() => [...document.querySelectorAll('#mainContent button')].map(x => x.innerText.trim().slice(0, 18)).filter(Boolean).slice(0, 20));
console.log('main buttons:', JSON.stringify(btns));
await b.close();
