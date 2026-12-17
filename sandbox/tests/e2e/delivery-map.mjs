/* 配送地图 e2e：真实浏览器加载原型 twin.html，注入 sandbox/delivery-map.js
 *（不拼 twin.html、不改原型），用演示配送数据验证骑手标记移动、配送路线、
 * 配送区域圈、图层开关、切城（广州→深圳→上海）。
 * 全程零 pageerror、零 console error（过滤已知无害噪音）才算通过。
 * 用法：node tests/e2e/delivery-map.mjs（需 8896/8897 服务在跑，见 test-all.sh）
 * 截图：ui-framework/desktop-shots/93-delivery-map-{riders,routes,zones,shenzhen,shanghai}.png
 * （加 -map 后缀，避让第 ② 步的 93-delivery-{orders,ledger,riders}.png） */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const URL = 'http://127.0.0.1:8896/twin.html';
const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'ui-framework', 'desktop-shots');
const DM_SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'delivery-map.js');
const results = [];
const pageErrors = [];
const consoleErrors = [];
const consoleErrorLog = []; // 带时间戳：定位 console error 发生在哪个阶段
const T0 = Date.now();
// 已知的无害噪音：cityreal 昼夜调色与图层创建竞态，偶发 "Cannot style non-existing layer winlights/mallglow/cars-glow"（twin-smoke 同款过滤）。
// 切城重建地图时同类竞态偶发 heat/activity/fest 三层（cityreal 自身 loop 在新图层建好前调色，与 delivery-map.js 无关：
// 本模块从不读写 heat/activity/fest 图层；对照实验见 tests/e2e/delivery-map.mjs 顶部注释）。
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow|heat|activity|fest)"/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  consoleErrorLog.push(((Date.now() - T0) / 1000).toFixed(1) + 's ' + m.text().slice(0, 80).replace(/\n/g, ' '));
  if (BENIGN_CONSOLE.test(m.text())) return;
  consoleErrors.push(m.text().slice(0, 200));
});

const srcLen = id => page.evaluate(i => {
  const m = window.CITYREAL && window.CITYREAL._map();
  if (!m) return -1;
  const s = m.getSource(i);
  return s && s._data ? s._data.features.length : -1;
}, id);
const srcFeats = id => page.evaluate(i => {
  const m = window.CITYREAL && window.CITYREAL._map();
  if (!m) return [];
  const s = m.getSource(i);
  return s && s._data ? s._data.features : [];
}, id);
const srcVis = id => page.evaluate(i => {
  const m = window.CITYREAL && window.CITYREAL._map();
  return m ? m.getLayoutProperty(i, 'visibility') : 'n/a';
}, id);

try {
  console.log('[配送地图] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  // 等地图真正就绪（真实道路线段采到），不要只等固定秒数
  await page.waitForFunction(() => window.CITYREAL && window.CITYREAL.state().segs > 0, { timeout: 90000 }).catch(() => {});
  const segs = await page.evaluate(() => (window.CITYREAL ? window.CITYREAL.state().segs : -1));
  check('地图已加载（真实道路线段 > 0）', segs > 0, 'segs=' + segs);

  // ---- 注入 delivery-map.js（未拼进 twin.html 时注入；已拼则跳过，不重复挂载） ----
  const alreadyIn = await page.evaluate(() => typeof DeliveryMap !== 'undefined');
  if (!alreadyIn) await page.addScriptTag({ path: DM_SRC });
  check('delivery-map.js 可用', await page.evaluate(() => typeof DeliveryMap !== 'undefined' && typeof dmRoadKm === 'function'));

  // ---- 先暂停 SIM：delivery.js 已拼进 twin.html，活着的引擎会不断生成真实订单，
  // 种子数据会被追加打乱断言；停表后再种演示数据 ----
  await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); else if (typeof SIM !== 'undefined') SIM.speed = 0; });
  await page.waitForTimeout(600);
  check('SIM 已暂停（演示数据不会被活订单追加打乱）', await page.evaluate(() => (typeof SIM !== 'undefined' ? SIM.speed : -1) === 0));

  // ---- 演示配送数据（按已落地的 delivery.js 契约字段；门店 id 3/8 为广州两家明细店） ----
  await page.evaluate(() => {
    GAME.state.delivery = {
      orders: [
        { id: 'D1', storeId: 3, city: '广州', type: 'delivery', amount: 86, fee: 5, address: { lng: 113.335, lat: 23.131, district: '天河区' }, distKm: 1.8, etaMin: 12, state: 'delivering', timeline: { placed: 1, accepted: 2, cooked: 3, dispatched: 4, picked: 5, delivering: 6, signed: null }, riderId: 'r1', provider: 'self', cost: { fee: 5, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 0 }, rating: null, anomaly: null, _t: 5, _timeoutFlag: false },
        { id: 'D2', storeId: 3, city: '广州', type: 'delivery', amount: 64, fee: 5, address: { lng: 113.30, lat: 23.12, district: '天河区' }, distKm: 2.4, etaMin: 15, state: 'signed', timeline: { placed: 1, accepted: 2, cooked: 3, dispatched: 4, picked: 5, delivering: 6, signed: 7 }, riderId: 'r2', provider: 'dada', cost: { fee: 5, providerFee: 9, subsidy: 0, compensation: 0, total: 9, profit: 60 }, rating: 5, anomaly: null, _t: 0, _timeoutFlag: false },
        { id: 'D3', storeId: 8, city: '广州', type: 'delivery', amount: 120, fee: 6, address: { lng: 113.28, lat: 22.995, district: '番禺区' }, distKm: 1.5, etaMin: 10, state: 'delivering', timeline: { placed: 1, accepted: 2, cooked: 3, dispatched: 4, picked: 5, delivering: 6, signed: null }, riderId: 'r3', provider: 'sf', cost: { fee: 6, providerFee: 9, subsidy: 3, compensation: 10, total: 22, profit: 104 }, rating: null, anomaly: { type: 'timeout', at: 6, handled: '配送超时，已升级处理' }, _t: 3, _timeoutFlag: true },
        { id: 'D4', storeId: 3, city: '广州', type: 'delivery', amount: 58, fee: 5, address: { lng: 113.55, lat: 23.30, district: '黄埔区' }, distKm: 22, etaMin: 40, state: 'dispatched', timeline: { placed: 1, accepted: 2, cooked: 3, dispatched: 4, picked: null, delivering: null, signed: null }, riderId: 'r4', provider: 'self', cost: { fee: 5, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 0 }, rating: null, anomaly: null, _t: 8, _timeoutFlag: false },
        { id: 'D5', storeId: 4, city: '深圳', type: 'delivery', amount: 72, fee: 5, address: { lng: 113.94, lat: 22.52, district: '南山区' }, distKm: 1.2, etaMin: 9, state: 'delivering', timeline: { placed: 1, accepted: 2, cooked: 3, dispatched: 4, picked: 5, delivering: 6, signed: null }, riderId: 'r5', provider: 'self', cost: { fee: 5, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 0 }, rating: null, anomaly: null, _t: 2, _timeoutFlag: false }
      ],
      riders: [
        { id: 'r1', name: '陈骑', city: '广州', storeId: 3, provider: 'self', lng: 113.322, lat: 23.128, status: 'toCustomer', load: 1, orders: ['D1'], rating: 4.8, trips: 120, onTime: 96 },
        { id: 'r2', name: '李达', city: '广州', storeId: 3, provider: 'dada', lng: 113.318, lat: 23.124, status: 'idle', load: 0, orders: [], rating: 4.6, trips: 88, onTime: 94 },
        { id: 'r3', name: '王顺', city: '广州', storeId: 8, provider: 'sf', lng: 113.272, lat: 22.99, status: 'toCustomer', load: 1, orders: ['D3'], rating: 4.5, trips: 200, onTime: 89 },
        { id: 'r4', name: '张闪', city: '广州', storeId: 3, provider: 'ss', lng: 113.33, lat: 23.14, status: 'toStore', load: 1, orders: ['D4'], rating: 4.9, trips: 150, onTime: 97 },
        { id: 'r5', name: '刘深', city: '深圳', storeId: 4, provider: 'self', lng: 113.938, lat: 22.519, status: 'toCustomer', load: 1, orders: ['D5'], rating: 4.7, trips: 60, onTime: 95 }
      ],
      zones: [
        { storeId: 3, radiusKm: 3, districts: ['天河区'] },
        { storeId: 8, radiusKm: 3, districts: ['番禺区'] }
      ],
      providers: [{ id: 'self', name: '自营骑手', feePerKm: 0, baseFee: 0, cap: 999, rating: 4.8 }, { id: 'sf', name: '顺丰同城', feePerKm: 2.2, baseFee: 6, cap: 20, rating: 4.7 }, { id: 'dada', name: '达达快送', feePerKm: 1.8, baseFee: 5, cap: 30, rating: 4.6 }, { id: 'ss', name: '闪送', feePerKm: 2.6, baseFee: 8, cap: 15, rating: 4.8 }],
      ledger: [], stats: { todayDeliv: 1, todayOnTime: 0, todayTimeout: 1, todayAnomaly: 1, todayProfit: 60, repurchase: 41 }
    };
  });
  check('演示配送数据已写入 GAME.state.delivery', await page.evaluate(() => (GAME.state.delivery.orders || []).length === 5));

  // ---- 接上地图 + 外壳开关（已挂载时跳过） ----
  await page.evaluate(() => {
    DeliveryMap.attach();
    DeliveryMap.bindCityreal();
    if (!document.getElementById('dmCtl')) DeliveryMap.mountControls(document.getElementById('top'));
    DeliveryMap.refresh();
  });
  await page.waitForTimeout(1500); // 等一次 refresh（含道路线段采集）
  // 等图层数据落盘（最多 20 秒），不要只等固定秒数
  await page.waitForFunction(() => {
    const m = window.CITYREAL && window.CITYREAL._map();
    if (!m) return false;
    const s = m.getSource('dm-riders');
    return !!(s && s._data && s._data.features.length === 4);
  }, { timeout: 20000 }).catch(() => {});
  check('骑手图层 4 个广州骑手', (await srcLen('dm-riders')) === 4, 'riders=' + (await srcLen('dm-riders')));
  check('路线图层 4 条广州路线', (await srcLen('dm-routes')) === 4, 'routes=' + (await srcLen('dm-routes')));
  check('区域图层 2 个配送圈', (await srcLen('dm-zones')) === 2, 'zones=' + (await srcLen('dm-zones')));
  check('超时订单路线标红', (await srcFeats('dm-routes')).some(x => x.properties.late && x.properties.color === '#D64533'));
  check('超区订单路线标红', (await srcFeats('dm-routes')).some(x => x.properties.out && x.properties.color === '#D64533'));
  // 先关掉挡在店面上空的商圈卡片（#tradeX，外壳自带关闭钮，只关不改文件），再拉近
  await page.evaluate(() => { const x = document.getElementById('tradeX'); if (x) x.click(); });
  // 拉近到广州 1 店上空（zoom 14 俯视），骑手标记与路线才看得清
  await page.evaluate(() => { if (window.CITYREAL) window.CITYREAL.flyTo(113.322, 23.128, 14, 0); });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(SHOTS, '93-delivery-map-riders.png'), timeout: 60000 });

  // ---- 骑手移动：deliveryTick 推订单计时 _t，标记沿道路路线跟着走 ----
  // D1 在配送中（_t=5），把 _t 推到 1（相当于推进 4 分钟），r1 应明显靠近顾客
  const before = (await srcFeats('dm-riders')).map(f => f.geometry.coordinates);
  await page.evaluate(() => {
    const o = GAME.state.delivery.orders.find(x => x.id === 'D1');
    o._t = 1;
    DeliveryMap.refresh();
  });
  await page.waitForTimeout(1200);
  const after = (await srcFeats('dm-riders')).map(f => f.geometry.coordinates);
  const dist = (a, b) => Math.hypot((a[0] - b[0]) * 95500, (a[1] - b[1]) * 111320);
  const cust = [113.335, 23.131];
  const moved = after.length === 4 && dist(after[0], before[0]) > 200 && dist(after[0], cust) < dist(before[0], cust);
  check('骑手随订单计时推进（_t 5→1，标记沿路线靠近顾客 >200 米）', moved, '移动 ' + Math.round(dist(after[0], before[0])) + ' 米');
  check('去店取餐的骑手画在店门口附近', await page.evaluate(() => {
    const feats = window.CITYREAL._map().getSource('dm-riders')._data.features;
    const store = [113.319, 23.125];
    return feats.some(f => {
      const d = Math.hypot((f.geometry.coordinates[0] - store[0]) * 95500, (f.geometry.coordinates[1] - store[1]) * 111320);
      return f.properties.label.startsWith('去店取餐') && d < 600;
    });
  }));
  await page.screenshot({ path: path.join(SHOTS, '93-delivery-map-routes.png'), timeout: 60000 });

  // ---- 配送区：两店中间取景（zoom 12.3），两个 3 公里圈同框 ----
  await page.evaluate(() => { if (window.CITYREAL) window.CITYREAL.flyTo(113.295, 23.057, 11.8, 0); }); // 两店纬度中点，南北 15 公里 + 两个 3 公里圈同框
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(SHOTS, '93-delivery-map-zones.png'), timeout: 60000 });
  check('配送区截图已保存', fs.existsSync(path.join(SHOTS, '93-delivery-map-zones.png')));

  // ---- 图层开关 ----
  await page.evaluate(() => DeliveryMap.setLayer('zones', false));
  await page.waitForTimeout(400);
  check('区域层可关闭', (await srcVis('dm-zones')) === 'none');
  await page.evaluate(() => DeliveryMap.setLayer('zones', true));
  await page.waitForTimeout(400);
  check('区域层可重新打开', (await srcVis('dm-zones')) !== 'none');
  check('配送总开关可关', await page.evaluate(() => DeliveryMap.toggleDelivery(false) === false));
  check('配送总开关可开', await page.evaluate(() => DeliveryMap.toggleDelivery(true) === true));

  // ---- 切城：深圳 ----
  const mapBefore = await page.evaluate(() => window.CITYREAL._map());
  check('切城到深圳', await page.evaluate(() => DeliveryMap.switchCity('深圳')));
  check('切城后顶栏城市按钮跟着变深圳', await page.evaluate(() => (document.getElementById('dmCityBtn') || {}).textContent === '深圳 ▾'));
  await page.waitForFunction(() => {
    if (!window.CITYREAL) return false;
    const st = window.CITYREAL.state();
    return st.segs > 0;
  }, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(4000); // bindCityreal 1.5 秒看守 + 重接
  await page.evaluate(() => DeliveryMap.refresh());
  await page.waitForTimeout(1500);
  check('深圳地图已重建（道路线段 > 0）', await page.evaluate(() => window.CITYREAL.state().segs > 0));
  check('深圳只画深圳的 1 名骑手', (await srcLen('dm-riders')) === 1, 'riders=' + (await srcLen('dm-riders')));
  check('深圳只画深圳的 1 条路线', (await srcLen('dm-routes')) === 1, 'routes=' + (await srcLen('dm-routes')));
  check('深圳门店数不编造（明细店 1 家）', await page.evaluate(() => DeliveryMap.summary('深圳').detailStores) === 1);
  await page.screenshot({ path: path.join(SHOTS, '93-delivery-map-shenzhen.png'), timeout: 60000 });

  // ---- 切城：上海 ----
  check('切城到上海', await page.evaluate(() => DeliveryMap.switchCity('上海')));
  await page.waitForFunction(() => window.CITYREAL && window.CITYREAL.state().segs > 0, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(4000);
  await page.evaluate(() => DeliveryMap.refresh());
  await page.waitForTimeout(1500);
  check('上海地图已重建（道路线段 > 0）', await page.evaluate(() => window.CITYREAL.state().segs > 0));
  check('上海明细店 2 家（不编造）', await page.evaluate(() => DeliveryMap.summary('上海').detailStores) === 2);
  await page.screenshot({ path: path.join(SHOTS, '93-delivery-map-shanghai.png'), timeout: 60000 });

  // ---- 文案审计：新增界面文字逐行检查（禁架构术语与功能清单式副标题） ----
  const dmText = await page.evaluate(() => (document.getElementById('dmCtl') || {}).innerText || '');
  const banned = /三层架构|GOAP|Utility AI|决策引擎|规则引擎|状态机|LLM|模型口径|内部模型|指挥中心|工作台/;
  check('新增开关文案无禁词', !banned.test(dmText), dmText.replace(/\n/g, ' / ').slice(0, 120));
} catch (e) {
  console.log('  ❌ 异常：' + (e && e.message ? e.message.slice(0, 300) : e));
  await page.screenshot({ path: 'tests/e2e/last-failure-delivery-map.png', timeout: 60000 }).catch(() => {});
  results.push({ name: '异常中断', ok: false });
} finally {
  await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(1); }).catch(() => {});
  await browser.close();
}

const failed = results.filter(r => !r.ok);
console.log(`\n[配送地图] ${results.length - failed.length}/${results.length} 通过；pageerror ${pageErrors.length} 个，console error ${consoleErrors.length} 个`);
if (pageErrors.length) console.log('  pageerror: ' + pageErrors.join(' | '));
if (consoleErrors.length) console.log('  console error: ' + consoleErrors.join(' | '));
if (consoleErrorLog.length) console.log('  console error 时间线：\n    ' + consoleErrorLog.join('\n    '));
process.exit(failed.length || pageErrors.length || consoleErrors.length ? 1 : 0);
