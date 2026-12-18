// map-national-verify.mjs — 全国离线底图 + 全国玩法层 + 门店真坐标 验证
// 起 rangeserver(ui-framework/prototype) 打开 map-national-test.html，断言：
//  ① state().pins 中 8 家详细店坐标与 MOCK.stores 的 [lng,lat] 一致（容差 1e-4；逐城开图收集）
//  ② 地图 sources 含 natmap 与 basemap
//  ③ attribution 文本含 'OpenStreetMap'
//  ④ 全程 pageerror 为 0
// 并逐档截图 nation/region/city/street 到 team-prep/map/shots/
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';

const ROOT = '/home/hatch/workspace/game-dev/ui-framework/prototype';
const SHOTS = '/home/hatch/workspace/game-dev/team-prep/map/shots';
fs.mkdirSync(SHOTS, { recursive: true });

async function pageOk(port) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/map-national-test.html`);
    if (!r.ok) return false;
    const t = await r.text();
    return t.includes('全国地图测试');
  } catch (e) { return false; }
}

// 端口 8896 被占且不是本根目录服务时改用 8898
let PORT = 8896, server = null;
if (await pageOk(8896)) {
  console.log('reuse existing server on 8896');
} else {
  for (const p of [8896, 8898]) {
    const srv = spawn('node', ['/home/hatch/workspace/game-dev/sandbox/rangeserver.mjs', ROOT, String(p)], { stdio: 'ignore' });
    let exited = false; srv.on('exit', () => { exited = true; });
    for (let i = 0; i < 20 && !exited; i++) { await new Promise(r => setTimeout(r, 300)); if (await pageOk(p)) break; }
    if (!exited && await pageOk(p)) { PORT = p; server = srv; console.log('spawned rangeserver on', p); break; }
    try { srv.kill(); } catch (e) {}
  }
}
if (!server && !(await pageOk(PORT))) { console.error('FATAL: no static server for prototype root'); process.exit(2); }

const results = { assertions: {}, pageerrors: [], shots: [] };
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => results.pageerrors.push((String(e.message) + ' || ' + String(e.stack || '')).slice(0, 600)));

const url = `http://127.0.0.1:${PORT}/map-national-test.html`;
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => window.CITYREAL && window.CITYREAL._map(), null, { timeout: 30000 });
await page.waitForFunction(() => window.CITYREAL.state().pins.length > 0, null, { timeout: 40000 });
await page.waitForTimeout(2500);

// ② sources
const srcKeys = await page.evaluate(() => Object.keys(window.CITYREAL._map().getStyle().sources));
results.assertions.sources = srcKeys;
results.assertions.hasNatmapBasemap = srcKeys.includes('natmap') && srcKeys.includes('basemap');

// ③ attribution
const attrib = await page.evaluate(() => { const el = document.querySelector('.maplibregl-ctrl-attrib'); return el ? el.innerText : ''; });
results.assertions.attrib = attrib;
results.assertions.attribHasOSM = attrib.includes('OpenStreetMap');

// ① pins：先收广州市，再逐城开图收齐 8 家
const pinMap = {};
async function collectPins(tag) {
  const pins = await page.evaluate(() => window.CITYREAL.state().pins);
  for (const p of pins) pinMap[p.name] = p.coord;
  console.log(tag, 'pins:', JSON.stringify(pins));
}
await collectPins('广州市');

// 四档截图（仍在广州图上）
async function shot(name, zoom, center) {
  await page.evaluate(([z, c]) => window.__NT.go(z, c), [zoom, center]);
  await page.waitForFunction(() => { const m = window.CITYREAL._map(); return m && m.loaded(); }, null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const st = await page.evaluate(() => { const s = window.CITYREAL.state(); return { zoom: s.zoom, tier: s.tier, natEntered: s.natEntered }; });
  const path = `${SHOTS}/${name}.png`;
  await page.screenshot({ path, timeout: 120000, animations: 'disabled' });
  results.shots.push({ name, path, ...st });
  console.log('shot', name, JSON.stringify(st));
}
await shot('nation', 4.3, [104.5, 34.5]);
await shot('region', 7.6, [113.4, 23.4]);
await shot('city', 12.2, [113.33, 23.133]);
await shot('street', 15.6, [113.319, 23.125]);

// 逐城收集其余门店 pins
const otherCities = [['上海市', '上海市'], ['北京市', '北京市'], ['深圳市', '广东省'], ['杭州市', '浙江省']];
for (const [city, province] of otherCities) {
  await page.evaluate(([cy, pv]) => {
    window.CITYREAL.open({ province: pv, city: cy, stores: window.MOCK.stores.map(s => s.name), status: 'in' });
  }, [city, province]);
  // 等新城 setup 真正完成：pins 里出现该城门店才算数（只看 length>0 会被上一城旧 pins 抢先满足）
  await page.waitForFunction(k => window.CITYREAL.state().pins.some(p => p.name.includes(k)), city.replace(/市$/, ''), { timeout: 90000 });
  await page.waitForTimeout(800);
  await collectPins(city);
}

const mock = await page.evaluate(() => window.MOCK.stores.map(s => ({ name: s.name, lng: s.lng, lat: s.lat })));
const pinCheck = mock.map(s => {
  const c = pinMap[s.name];
  const ok = !!c && Math.abs(c[0] - s.lng) <= 1e-4 && Math.abs(c[1] - s.lat) <= 1e-4;
  return { name: s.name, expect: [s.lng, s.lat], got: c || null, ok };
});
results.assertions.pinCheck = pinCheck;
results.assertions.pins8ok = pinCheck.length === 8 && pinCheck.every(x => x.ok);
results.assertions.pageerrorCount = results.pageerrors.length;
results.assertions.allOk = results.assertions.hasNatmapBasemap && results.assertions.attribHasOSM && results.assertions.pins8ok && results.pageerrors.length === 0;

console.log(JSON.stringify(results, null, 1));
await browser.close();
if (server) { try { server.kill(); } catch (e) {} }
process.exit(results.assertions.allOk ? 0 : 1);
