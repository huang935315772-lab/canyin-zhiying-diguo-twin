import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT = '/home/hatch/workspace/game-dev/sandbox/build-out';
const URL = 'http://127.0.0.1:8898/v24-index.html';
const server = spawn('node', ['rangeserver.mjs', OUT, '8898'], { cwd: '/home/hatch/workspace/game-dev/sandbox', stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let up = false;
for (let i = 0; i < 30; i++) { await sleep(500); try { const r = await fetch(URL, { method: 'HEAD' }); if (r.ok) { up = true; break; } } catch (e) {} }
if (!up) { console.log('server fail'); server.kill(); process.exit(1); }
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push({ msg: e.message.slice(0, 200), stack: (e.stack || '').split('\n').slice(0, 6).join(' | ') }));
page.on('console', (m) => { if (m.type() === 'error') errs.push({ msg: 'console: ' + m.text().slice(0, 160), stack: '' }); });
await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
await page.waitForTimeout(3000);
const probe1 = await page.evaluate(() => {
  const desc = Object.getOwnPropertyDescriptor(window, 'EMP');
  return {
    typeofEMP: typeof EMP,
    empNull: EMP === null,
    empCtor: EMP && EMP.constructor ? EMP.constructor.name : null,
    empKeys: EMP && typeof EMP === 'object' ? Object.keys(EMP).slice(0, 8) : null,
    hasGet: !!(desc && desc.get),
    hasSet: !!(desc && desc.set),
    gameEmpList: (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.employees.list : 'no-GAME',
    typeofSeedTalent: typeof seedTalent,
  };
});
console.log('PROBE1 EMP:', JSON.stringify(probe1, null, 1));
const probe2 = await page.evaluate(() => {
  try { seedTalent(); return { afterSeed: Array.isArray(EMP), len: EMP ? EMP.length : null }; }
  catch (e) { return { error: e.message }; }
});
console.log('PROBE2 seedTalent:', JSON.stringify(probe2));
const probe3 = await page.evaluate(() => {
  const ds = defaultState();
  return { storesLen: ds.stores.length, brand: ds.brandName };
});
console.log('PROBE3 defaultState:', JSON.stringify(probe3));
// fixture: create 8 stores via createStoreObj with game-format names
const probe4 = await page.evaluate(() => {
  G = defaultState();
  G.started = true;
  const defs = [
    ['shanghai', 'east', 'commercial', '上海', 1], ['beijing', 'north', 'commercial', '北京', 1],
    ['guangzhou', 'south', 'commercial', '广州', 1], ['shenzhen', 'south', 'office', '深圳', 1],
    ['hangzhou', 'east', 'residential', '杭州', 1], ['shanghai', 'east', 'office', '上海', 2],
    ['beijing', 'north', 'residential', '北京', 2], ['guangzhou', 'south', 'office', '广州', 2],
  ];
  const names = [];
  defs.forEach(([cityId, regionId, zoneId, cityName, n]) => {
    const st = createStoreObj({ name: formatStoreName(regionId, zoneId, n, cityName), zoneId, area: 120, renoId: 'standard', plotId: null, regionId, cityId });
    st.open = true; st.openDay = 1; st.renoDaysLeft = 0; st.firePassed = true; st.envPassed = true; st.openKitchen = true;
    G.stores.push(st);
    names.push(st.name);
  });
  saveGame(true);
  return { count: G.stores.length, names };
});
console.log('PROBE4 fixture stores:', JSON.stringify(probe4));
await page.reload({ waitUntil: 'load', timeout: 120000 });
await page.waitForTimeout(4000);
const probe5 = await page.evaluate(() => ({
  stores: (G.stores || []).map((s) => s.name),
  twinEmps: G.twin && G.twin.employees ? G.twin.employees.length : null,
  empLen: (typeof EMP !== 'undefined' && EMP) ? EMP.length : null,
  bridge: window.__v24BridgeInstalled,
  cities: (typeof __v24MyCities === 'function') ? Object.keys(__v24MyCities()) : null,
}));
console.log('PROBE5 after reload:', JSON.stringify(probe5, null, 1));
console.log('ERRORS during probe:', JSON.stringify(errs, null, 1));
await browser.close();
server.kill();
