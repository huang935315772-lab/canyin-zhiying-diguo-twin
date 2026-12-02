import { chromium } from 'playwright';
const b = await chromium.launch();
const out = '/home/hatch/workspace/game-dev/ui-audit';
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
p.on('pageerror', e => errors.push('PAGEERROR: ' + e.message.slice(0, 120)));
p.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text().slice(0, 120)); });
await p.goto('http://127.0.0.1:8897/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
const navInfo = await p.evaluate(() => {
  const nav = document.getElementById('bottomNav');
  return { cols: nav.className.includes('grid-cols-8'), btns: [...nav.querySelectorAll('.nav-btn')].map(b => b.getAttribute('data-nav21') + ':' + (b.querySelector('span:not([id])')?.innerText || '')) };
});
console.log('NAV:', JSON.stringify(navInfo));
await p.getByText('开启新创业').first().click(); await p.waitForTimeout(1800);
await p.getByText('中式现炒快餐').first().click(); await p.waitForTimeout(400);
await p.getByText('一线城市').first().click(); await p.waitForTimeout(400);
await p.getByText(/^上海/).first().click(); await p.waitForTimeout(400);
await p.getByText('居民区').first().click(); await p.waitForTimeout(400);
await p.getByText('签约立项').first().click(); await p.waitForTimeout(2500);
await p.screenshot({ path: out + '/n21-01-stores.png' });
// click each nav button by data-nav21
for (const key of ['home', 'finance', 'hr', 'supply', 'expand', 'capital', 'founder', 'stores']) {
  await p.evaluate((k) => { document.querySelector(`[data-nav21="${k}"]`).click(); }, key);
  await p.waitForTimeout(1300);
  await p.screenshot({ path: out + `/n21-${key}.png` });
  const cap = await p.evaluate(() => {
    const main = document.getElementById('mainContent');
    const first = main.children[0];
    return { firstText: (first?.innerText || '').trim().slice(0, 30), childCount: main.children.length };
  });
  console.log(key, JSON.stringify(cap));
}
// segment test: stores -> 菜单菜品
await p.evaluate(() => { document.querySelector('[data-nav21="stores"]').click(); });
await p.waitForTimeout(1000);
await p.getByText('菜单菜品').first().click(); await p.waitForTimeout(1200);
await p.screenshot({ path: out + '/n21-stores-menu.png' });
// expand -> 舆情口碑
await p.evaluate(() => { document.querySelector('[data-nav21="expand"]').click(); });
await p.waitForTimeout(1000);
await p.getByText('舆情口碑').first().click(); await p.waitForTimeout(1200);
await p.screenshot({ path: out + '/n21-expand-sentiment.png' });
console.log('ERRORS:', JSON.stringify(errors.slice(0, 8)));
await b.close();
console.log('test done');
