import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('PAGEERROR:', e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click(); await p.waitForTimeout(1800);
await p.getByText('中式现炒快餐').first().click(); await p.waitForTimeout(400);
await p.getByText('一线城市').first().click(); await p.waitForTimeout(400);
await p.getByText(/^上海/).first().click(); await p.waitForTimeout(400);
await p.getByText('居民区').first().click(); await p.waitForTimeout(400);
await p.getByText('签约立项').first().click(); await p.waitForTimeout(2500);
const probe = await p.evaluate(() => ({
  adv: typeof advanceDays, quick: typeof quickDay, close: typeof closeDay,
  proj: (G.projects || []).map(x => ({ status: x.status, stage: x.stage, stageIdx: x.stageIdx, keys: Object.keys(x).slice(0, 18) }))
}));
console.log(JSON.stringify(probe, null, 1));
const r = await p.evaluate(() => { try { advanceDays(30); return 'ok'; } catch (e) { return 'ERR ' + e.message.slice(0, 100); } });
console.log('advanceDays(30):', r);
await p.waitForTimeout(1500);
const st = await p.evaluate(() => ({ day: G.day, stores: G.stores.map(s => ({ open: s.open, name: s.name })), projects: (G.projects || []).map(x => x.status) }));
console.log(JSON.stringify(st));
await b.close();
