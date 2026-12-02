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
for (let i = 0; i < 10; i++) { await p.evaluate(() => { try { advanceDays(3); } catch (e) {} }); await p.waitForTimeout(700); }
const info = await p.evaluate(() => {
  const bd = document.getElementById('modalBackdrop');
  const title = document.getElementById('modalTitle')?.innerText;
  const body = document.getElementById('modalBody');
  return { hidden: bd.classList.contains('hidden'), title, bodyText: (body?.innerText || '').slice(0, 200), bodyBtns: [...body.querySelectorAll('button')].map(x => x.innerText.trim().slice(0, 14)), allBtns: [...bd.querySelectorAll('button')].map(x => (x.id || '') + ':' + x.innerText.trim().slice(0, 14)) };
});
console.log(JSON.stringify(info, null, 1));
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-audit/modal.png' });
await b.close();
