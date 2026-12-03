/* 配送核心系统浏览器验证（第 ② 步）：
 * 1. 一单全流程现金对账精确（现金变化 = 台账新增利润之和；该单公式逐项对上）
 * 2. 超时升级触发（eta 压到 1 分钟，SIM.tick 推进后记超时 + 赔 ¥10）
 * 3. 异常赔偿入账（商品损坏补偿 ¥5 进台账与现金）
 * 4. 复购率联动可观测（强制出餐慢 → 差评 → 复购率降、门店健康降、需求率降）
 * 5. SIM.today.deliv 与个体签收数一致（不双算）；配送界面三页签渲染 + 截图
 * 6. 存档：手动保存后 twin_save_v1 里有 delivery 域；刷新后订单与复购率恢复
 * 用法：node tests/e2e/delivery-verify.mjs（需 8896/8897 服务在跑）。
 * 截图存 ui-framework/desktop-shots/93-delivery-*.png。 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const URL = process.env.DELIV_URL || 'http://127.0.0.1:8896/twin.html';
const SHOTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'ui-framework', 'desktop-shots');
const results = [];
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
let benignConsole = 0;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 200));
});

async function waitSigned(id, maxSteps = 40) {
  for (let i = 0; i < maxSteps; i++) {
    const st = await page.evaluate((oid) => {
      const o = GAME.state.delivery.orders.find(x => x.id === oid);
      if (!o) return 'missing';
      if (o.state === 'signed' || o.state === 'cancelled' || o.state === 'lost') return o.state;
      SIM.tick(30);
      return o.state;
    }, id);
    if (st === 'signed' || st === 'cancelled' || st === 'lost') return st;
  }
  return await page.evaluate((oid) => GAME.state.delivery.orders.find(x => x.id === oid).state, id);
}

try {
  console.log('[配送验证] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）

  const wiring = await page.evaluate(() => ({
    hasDeliv: typeof delivState === 'function' && typeof deliveryTick === 'function',
    hasMut: !!(GAME.mut && GAME.mut.delivery && typeof GAME.mut.delivery.placeOrder === 'function'),
    selToday: GAME.sel.delivToday(),
    repurchase: GAME.sel.delivRepurchase(),
    riders: GAME.state.delivery ? GAME.state.delivery.riders.length : 0,
    providers: GAME.state.delivery ? GAME.state.delivery.providers.length : 0,
    simDeliv: SIM.today.deliv,
  }));
  check('配送模块已拼入：delivState/deliveryTick/GAME.mut.delivery 均在', wiring.hasDeliv && wiring.hasMut,
    JSON.stringify({ riders: wiring.riders, providers: wiring.providers, repurchase: wiring.repurchase }));

  // --- 1. 一单全流程现金对账 ---
  const acct = await page.evaluate(() => {
    const cash0 = GAME_CASH;
    const led0 = GAME.state.delivery.ledger.length;
    const store = GAME.state.stores.list.find(s => s.city === '广州') || GAME.state.stores.list[0];
    const o = GAME.mut.delivery.placeOrder({ storeId: store.id, type: 'delivery', amount: 40, distKm: 2 });
    return { cash0, led0, id: o.id, store: store.name, fee: o.fee, etaMin: o.etaMin };
  });
  console.log('  [对账] 下单 ' + acct.id + '（' + acct.store + '，菜品 ¥40，配送费 ¥' + acct.fee + '，预计 ' + acct.etaMin + ' 分钟）');
  const finalState = await waitSigned(acct.id);
  const acct2 = await page.evaluate((a) => {
    const o = GAME.state.delivery.orders.find(x => x.id === a.id);
    const news = GAME.state.delivery.ledger.slice(a.led0);
    const sumProfit = news.reduce((s, l) => s + l.profit, 0);
    return {
      state: o.state, rating: o.rating,
      amount: o.amount, fee: o.fee, providerFee: o.cost.providerFee, subsidy: o.cost.subsidy, compensation: o.cost.compensation,
      profit: o.cost.profit, total: o.cost.total,
      cash1: GAME_CASH, cashDelta: GAME_CASH - a.cash0, sumProfit, newLedger: news.length,
      anomaly: o.anomaly ? o.anomaly.type : null,
    };
  }, acct);
  check('一单全流程走完 7 步签收', finalState === 'signed', 'state=' + finalState + ' rating=' + acct2.rating);
  check('现金变化 = 新增台账利润之和（不双算、不漏算）', acct2.cashDelta === acct2.sumProfit,
    'Δ现金 ¥' + acct2.cashDelta + ' = 台账新增利润 ¥' + acct2.sumProfit + '（新增 ' + acct2.newLedger + ' 笔）');
  check('该单公式精确：现金变化 = 菜品 + 配送费 − 第三方费 − 补贴 − 赔偿',
    acct2.profit === acct2.amount + acct2.fee - acct2.providerFee - acct2.subsidy - acct2.compensation,
    `¥${acct2.amount} + ¥${acct2.fee} − ¥${acct2.providerFee} − ¥${acct2.subsidy} − ¥${acct2.compensation} = ¥${acct2.profit}`);
  console.log(`  [对账实例] ${acct.id}：菜品 ¥${acct2.amount}、配送费 ¥${acct2.fee}、第三方费 ¥${acct2.providerFee}、补贴 ¥${acct2.subsidy}、赔偿 ¥${acct2.compensation} → 毛利 ¥${acct2.profit}，评分 ${acct2.rating} 分`);

  // --- 2. 超时升级 ---
  const to = await page.evaluate(() => {
    const store = GAME.state.stores.list.find(s => s.city === '广州') || GAME.state.stores.list[0];
    const o = GAME.mut.delivery.placeOrder({ storeId: store.id, type: 'delivery', amount: 40, distKm: 2 });
    o.etaMin = 1; // 人为压低预计送达
    return { id: o.id };
  });
  await page.evaluate(() => { SIM.tick(120); });
  const toRes = await page.evaluate((oid) => {
    const o = GAME.state.delivery.orders.find(x => x.id === oid);
    return { anomaly: o.anomaly ? o.anomaly.type : null, comp: o.cost.compensation, timeouts: GAME.state.delivery.stats.todayTimeout, state: o.state };
  }, to.id);
  check('超时升级触发：超时记异常 + 赔 ¥10 + todayTimeout 计数', toRes.anomaly === 'timeout' && toRes.comp >= 10 && toRes.timeouts >= 1,
    JSON.stringify(toRes));

  // --- 3. 异常赔偿入账（商品损坏 ¥5） ---
  const dmg = await page.evaluate(() => {
    const store = GAME.state.stores.list.find(s => s.city === '广州') || GAME.state.stores.list[0];
    const o = GAME.mut.delivery.placeOrder({ storeId: store.id, type: 'delivery', amount: 40, distKm: 2 });
    delivAcceptOrder(o.id);
    o.state = 'ready'; o._t = 0;
    delivDispatchOrder(o.id);
    delivPickupOrder(o.id);
    GAME.mut.delivery.anomalyHandle(o.id, 'damaged');
    return { id: o.id, comp: o.cost.compensation, state: o.state };
  });
  check('商品损坏：回厨房重做 + 补偿 ¥5', dmg.comp === 5 && dmg.state === 'cooking', JSON.stringify(dmg));
  await waitSigned(dmg.id);
  const dmgLed = await page.evaluate((oid) => {
    const l = GAME.state.delivery.ledger.find(x => x.id === oid);
    return l ? { comp: l.compensation, profit: l.profit, anomaly: l.anomaly } : null;
  }, dmg.id);
  check('损坏赔偿进台账：该单台账 compensation=¥5', !!dmgLed && dmgLed.comp === 5, JSON.stringify(dmgLed));

  // --- 4. 复购率联动（强制出餐慢） ---
  // 算术对账：窗口内签收的每单按源码逐项折算（≤2 分 −0.5、3 分 −0.2、5 分 +0.02、
  // 逐单四舍五入 2 位小数、clamp [15,60]），与实测复购率精确对上；需求率 = clamp(复购/41, 0.5, 1.2)。
  // 方向断言不可靠：窗口内几十单好评的 +0.01 会淹没一单差评，且复购触底后不再下降。
  const chain = await page.evaluate(() => {
    const store = GAME.state.stores.list.find(s => s.city === '广州') || GAME.state.stores.list[0];
    const o = GAME.mut.delivery.placeOrder({ storeId: store.id, type: 'delivery', amount: 40, distKm: 2 });
    return { id: o.id, storeId: store.id, repBefore: GAME.sel.delivRepurchase(), healthBefore: store.health, demandBefore: delivDemandFactor(),
      signedBefore: GAME.state.delivery.orders.filter(x => x.state === 'signed').map(x => x.id) };
  });
  await page.evaluate(() => { SIM.tick(5); }); // 先接单进制作
  await page.evaluate((oid) => {
    const o = GAME.state.delivery.orders.find(x => x.id === oid);
    o._cookMin = 25; o._t = 25; o.etaMin = 15; // 强制出餐慢
  }, chain.id);
  await page.evaluate(() => { SIM.tick(240); });
  const chainRes = await page.evaluate((c) => {
    const o = GAME.state.delivery.orders.find(x => x.id === c.id);
    const store = GAME.state.stores.list.find(s => s.id === c.storeId);
    const fresh = GAME.state.delivery.orders
      .filter(x => x.state === 'signed' && c.signedBefore.indexOf(x.id) < 0)
      .sort((a, b) => (a.timeline.signed || 0) - (b.timeline.signed || 0));
    return {
      state: o.state, anomaly: o.anomaly ? o.anomaly.type : null, rating: o.rating,
      repAfter: GAME.sel.delivRepurchase(), healthAfter: store.health, demandAfter: delivDemandFactor(),
      freshRatings: fresh.map(x => x.rating),
    };
  }, chain);
  check('因果链：出餐慢记异常、签收为差评（≤3 分）', chainRes.state === 'signed' && chainRes.anomaly === 'cook_delay' && chainRes.rating <= 3, JSON.stringify(chainRes));
  const chainCalc = (() => {
    let rep = chain.repBefore;
    for (const r of chainRes.freshRatings) {
      if (r <= 2) rep -= 0.5; else if (r === 3) rep -= 0.2; else if (r === 5) rep += 0.02;
      rep = Math.max(15, Math.min(60, Math.round(rep * 100) / 100));
    }
    const demand = Math.max(0.5, Math.min(1.2, rep / 41));
    return { rep, demand, n: chainRes.freshRatings.length };
  })();
  check('复购率联动可算：窗口内每单评分贡献之和 = 复购率实测变化，需求率由复购率算出',
    Math.abs(chainRes.repAfter - chainCalc.rep) < 0.01 && Math.abs(chainRes.demandAfter - chainCalc.demand) < 0.01 && chainRes.healthAfter < chain.healthBefore,
    `窗口 ${chainCalc.n} 单 · 复购 ${chain.repBefore}%→${chainRes.repAfter}%（算出 ${chainCalc.rep}%） · 健康 ${chain.healthBefore}→${chainRes.healthAfter} · 需求率 ${chain.demandBefore.toFixed(2)}→${chainRes.demandAfter.toFixed(2)}（算出 ${chainCalc.demand.toFixed(2)}）`);

  // --- 5. SIM.today.deliv 与个体签收数一致 ---
  const counts = await page.evaluate(() => ({
    simDeliv: SIM.today.deliv,
    statsDeliv: GAME.state.delivery.stats.todayDeliv,
    signed: GAME.state.delivery.orders.filter(x => x.state === 'signed' && x.type === 'delivery').length,
    selToday: GAME.sel.delivToday(),
  }));
  check('不双算：SIM.today.deliv = stats.todayDeliv = 当日签收外卖单数', counts.simDeliv === counts.statsDeliv && counts.simDeliv === counts.signed,
    JSON.stringify(counts));

async function shot(p) {
  try { await page.screenshot({ path: p, timeout: 60000 }); }
  catch (e) { await page.waitForTimeout(2000); await page.screenshot({ path: p, timeout: 60000 }); } // 字体加载超时重试一次
}

  // --- 6. 界面三页签 + 截图 ---
  await page.evaluate(() => { openSheet('delivery', '配送'); });
  await page.waitForTimeout(800);
  const uiOrders = await page.evaluate(() => document.querySelector('#sheetBody').textContent.includes('今日配送'));
  await shot(path.join(SHOTS, '93-delivery-orders.png'));
  check('配送界面：今日订单页签渲染出今日配送 KPI 与订单表', uiOrders);
  await page.evaluate(() => { renderSection('delivery', '费用结算'); });
  await page.waitForTimeout(500);
  const uiLedger = await page.evaluate(() => document.querySelector('#sheetBody').textContent.includes('每单一笔账'));
  await shot(path.join(SHOTS, '93-delivery-ledger.png'));
  check('配送界面：费用结算页签渲染出每单一笔账', uiLedger);
  await page.evaluate(() => { renderSection('delivery', '骑手'); });
  await page.waitForTimeout(500);
  const uiRiders = await page.evaluate(() => document.querySelector('#sheetBody').textContent.includes('骑手'));
  await shot(path.join(SHOTS, '93-delivery-riders.png'));
  check('配送界面：骑手页签渲染出骑手表', uiRiders);

  // --- 7. 存档：保存 → 刷新 → 恢复 ---
  const saved = await page.evaluate(() => {
    const r = twinSaveManual();
    const raw = localStorage.getItem('twin_save_v1');
    const p = JSON.parse(raw);
    return { ok: r.ok, format: p.format, hasDelivery: !!p.game.delivery, orders: p.game.delivery ? p.game.delivery.orders.length : 0, repurchase: p.game.delivery ? p.game.delivery.stats.repurchase : null };
  });
  check('存档进 twin_save_v1（format=1）：含 delivery 域与订单', saved.ok && saved.format === 1 && saved.hasDelivery && saved.orders > 0, JSON.stringify(saved));
  const beforeReload = await page.evaluate((oid) => ({
    orders: GAME.state.delivery.orders.length, rep: GAME.sel.delivRepurchase(),
    hasOrder: GAME.state.delivery.orders.some(o => o.id === oid),
  }), acct.id);
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  const afterReload = await page.evaluate((oid) => ({
    orders: GAME.state.delivery ? GAME.state.delivery.orders.length : 0,
    rep: GAME.sel.delivRepurchase(),
    riders: GAME.state.delivery ? GAME.state.delivery.riders.length : 0,
    hasOrder: GAME.state.delivery ? GAME.state.delivery.orders.some(o => o.id === oid && o.state === 'signed') : false,
  }), acct.id);
  check('刷新后读档：对账单仍在且已签收、订单数不少、复购率接近、骑手重建',
    afterReload.hasOrder && afterReload.orders >= beforeReload.orders && Math.abs(afterReload.rep - beforeReload.rep) <= 2 && afterReload.riders > 0,
    `订单 ${beforeReload.orders}→${afterReload.orders} · 复购 ${beforeReload.rep}→${afterReload.rep} · 对账单在档：${afterReload.hasOrder}`);
} catch (e) {
  console.log('  ❌ 异常：' + (e && e.message));
  results.push({ name: '脚本未抛错跑完', ok: false, detail: String(e && e.message) });
  try { await page.screenshot({ path: path.join(SHOTS, '93-delivery-failure.png') }); } catch (e2) {}
} finally {
  await browser.close();
}

const failed = results.filter(r => !r.ok);
console.log(`\n[配送验证] ${results.length - failed.length}/${results.length} 通过；pageerror ${pageErrors.length} 条；console error ${consoleErrors.length} 条（良性地图警告 ${benignConsole} 条已滤）`);
if (pageErrors.length) console.log('  pageerror: ' + pageErrors.slice(0, 5).join(' | '));
if (consoleErrors.length) console.log('  console error: ' + consoleErrors.slice(0, 5).join(' | '));
if (failed.length) { console.log('  失败项：' + failed.map(f => f.name).join('；')); process.exit(1); }
