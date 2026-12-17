/* v3.37 深查 B 组（全域，避开 v3.34–36 九个新系统文件本身，
 * 查它们与全域的交叉）回归测试，先红：
 * 一、同日招客不咬合自家门店：优惠券（v3.34）与街坊试吃/
 *     熟客招呼（v3.35）都是当天生效，但 cust2 来客残差缓存
 *     的台账指纹 _CUST2_RESID_CROSS_KEYS 没登记 coupon334 /
 *     popnear335（memberdeep336、orderreview336 登记了）。
 *     当天切片已跑过、指纹 settled 后再发券/办试吃，
 *     abTrafficFactor/storeOpsTrafficFactor 立刻涨（聚合店与
 *     展示数咬合），custDemandBase 却吃旧缓存纹丝不动，
 *     次日才涨——花钱招客当天对自家店不咬合。
 * 二、六个新 tick 没挂日界：couponTick/orderBookTick/
 *     orderInvTick/fundTick/orgStaffTick/popNearTick 的文件头
 *     都写了「日界调一行」，sim.js 日界清单里却没有（只有
 *     v3.36 的 memberDeep336Tick/orderReview336Tick 接了）。
 *     六者全域调用点只剩各自卡面懒结算：不打开对应卡，
 *     基金赎回款 T+1 不到账、盘口挂单不逐日成交/到期不退
 *     冻结、其余四摊到期提醒不发。
 * 三、文案：周边居民卡把模型说法摆给玩家——「今天来客
 *     系数约 1.03」，应说游戏世界的话（来客约多百分之几）。
 * 四、没问题面锁定：五截合算封顶、营销认领只认一项、
 *     存档 format 1/原型键深剥/九格串档、onclick 入口、
 *     CSV 三处、现金出口拒天文数。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const S = 'GAME.state.stores.list[0]';

function trafficGame(extra = []) {
  const g = createGame();
  for (const f of ['storeops/storeops.js', 'customer/cust2.js', 'pop-ops.js',
    'pop-env-ops.js', 'pop-social-ops.js', 'pop-flow-ops.js', 'macro-ops.js',
    'patrol-ops.js', 'store-order-ops.js', 'kitchen-queue-ops.js',
    'queue-care-ops.js', 'marketing/abtest.js', 'groupbuy-ops.js',
    'expiry-ops.js', 'marketing-ledger-ops.js', 'mkt-funnel-ops.js',
    ...extra]) load(g, f);
  ev(g, `GAME.state.money.cash = 9000000;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      zone: '客村', kind: '粤菜', seats: 80, staff: 16, health: 88,
      revenue: 9000, rating: 4.6, status: '营业中' }];
    GAME.state.stores.total = 1;`);
  put(g, 'confirm', () => true);
  /* 暖机：当天切片已跑过，各台账懒种子已建、残差指纹 settled。
   * 不暖机时首次算需求会在算系数途中建台账、指纹基线被顺带
   * 刷掉，掩盖同日不咬合（探针实测）。 */
  ev(g, `custDemandBase(${S}, 214); GAME.mut.money.spend(1, '暖机');
    custDemandBase(${S}, 214); GAME.mut.money.spend(1, '暖机');`);
  expect(ev(g, `custDemandBase(${S}, 214)`)).toBe(360);
  return g;
}

test('同日发券/办街坊试吃当天就咬合自家门店需求基数', () => {
  const g = trafficGame(['coupon-ops.js']);
  expect(J(g, `couponIssue({ audience: 'price', faceC: 1000,
    thresholdC: 5000, count: 5000, days: 7, founderConfirmed: true })`).ok).toBe(true);
  const abF = ev(g, `abTrafficFactor(${S}, 214)`);
  expect(abF).toBeGreaterThan(1.01); // 券当天生效，聚合/展示路已涨
  // 自家门店需求基数当天同乘这一截，不等次日
  expect(ev(g, `custDemandBase(${S}, 214)`)).toBeCloseTo(360 * abF, 0);

  const g2 = trafficGame(['pop-near-ops.js']);
  expect(J(g2, `popNearDo(1, null, { founderConfirmed: true })`).ok).toBe(true);
  const opsF = ev(g2, `storeOpsTrafficFactor(${S}, 214)`);
  expect(opsF).toBeGreaterThan(1.005);
  expect(ev(g2, `custDemandBase(${S}, 214)`)).toBeCloseTo(360 * opsF, 0);
});

test('九个新系统 tick 全挂日界：不靠开卡懒结算', () => {
  const sim = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
  // 对照：v3.36 两摊已接
  for (const fn of ['memberDeep336Tick', 'orderReview336Tick']) {
    expect(sim.includes(`${fn}(day)`), `${fn} 应在 sim 日界`).toBe(true);
  }
  // 六摊文件头都要求日界一行（基金到账/盘口成交退款是真钱）
  for (const fn of ['couponTick', 'orderBookTick', 'orderInvTick',
    'fundTick', 'orgStaffTick', 'popNearTick']) {
    expect(sim.includes(`${fn}(day)`), `${fn} 应在 sim 日界`).toBe(true);
  }
});

test('文案：周边居民卡不摆模型说法', () => {
  const src = fs.readFileSync(path.join(SB, 'pop-ops.js'), 'utf8');
  src.split('\n').forEach((line, i) => {
    const t = line.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
    if (/['"`]/.test(line) && line.includes('来客系数')) {
      throw new Error(`pop-ops.js:${i + 1} 界面字符串含模型说法「来客系数」`);
    }
  });
});

test('没问题面锁定：合算封顶、认领、存档、onclick、CSV、现金出口', () => {
  // 打包台+帮厨+补货+回访+宏观五截：合算守 +2% / 与宏观守一成
  const g = trafficGame(['order-inv-ops.js', 'order-review-ops.js']);
  ev(g, `macroOpsTick(214);
    GAME.state.cross.macroops327.indicators.confidence = 112;
    GAME.state.cross.macroops327.indicators.income = 9;
    GAME.state.cross.storeorder328 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'o1', storeId: 1, day: 213, startDay: 214, endDay: 217,
        cost: 1, bonus: 0.02, endedLogged: false }],
      cooldowns: {}, stats: { arranged: 1, spent: 1 }, log: [] };
    GAME.state.cross.kitchen331 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'k1', storeId: 1, day: 213, startDay: 214, endDay: 218,
        cost: 1, bonus: 0.015, endedLogged: false }],
      cooldowns: {}, stats: { arranged: 1, spent: 1 }, log: [] };
    GAME.state.cross.orderinv334 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'i1', storeId: 1, day: 213, startDay: 214, endDay: 217,
        cost: 1, bonus: 0.008, endedLogged: false }],
      cooldowns: {}, stats: {}, log: [] };
    GAME.state.cross.orderreview336 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'r1', storeId: 1, day: 213, startDay: 214, endDay: 217,
        cost: 1, bonus: 0.006, endedLogged: false }],
      cooldowns: {}, stats: {}, log: [] };`);
  const packKitchenReview = ev(g, `storeOrderTrafficFactor(${S}, 214) *
    kitchen331TrafficFactor(${S}, 214) * orderReview336TrafficFactor(${S}, 214)`);
  expect(packKitchenReview).toBeLessThanOrEqual(1.02);
  expect(ev(g, 'macroDemandFactor()') * packKitchenReview).toBeLessThanOrEqual(1.10);

  // 营销认领只认一项：联名在办时团购/会员/优惠券/临期不叠加
  const resolved = J(g, `mktLedgerResolveClaims([
    { source: '联名', bonus: 0.10 }, { source: '团购', bonus: 0.35 },
    { source: '会员', bonus: 0.015 }, { source: '优惠券', bonus: 0.012 },
    { source: '临期特价', bonus: 0.35 }])`);
  expect(resolved.total).toBe(0.10);

  // 存档：format 1、原型键深剥、九格新台账读旧档清残留
  const g2 = createGame();
  for (const f of ['coupon-ops.js', 'orderbook-ops.js', 'order-inv-ops.js',
    'fund-ops.js', 'org-staff-ops.js', 'pop-near-ops.js',
    'member-deep-ops.js', 'order-review-ops.js', 'takeover-ops.js',
    'save.js']) load(g2, f);
  const keys = ['coupon334', 'orderbook334', 'orderinv334', 'fund335',
    'orgstaff335', 'popnear335', 'memberdeep336', 'orderreview336',
    'takeover336'];
  ev(g2, keys.map(k => `GAME.state.cross.${k} = { v: 1, seq: 9, log: [] };`).join(''));
  const payload = J(g2, 'twinSaveBuildPayload()');
  expect(payload.format).toBe(1);
  for (const k of keys) expect(payload.game.cross[k]).toBeTruthy();
  const old = JSON.parse(JSON.stringify(payload));
  for (const k of keys) {
    delete old.game.cross[k];
    if (old.twin && old.twin.cross) delete old.twin.cross[k];
  }
  g2.__old = old;
  ev(g2, 'twinSaveRestorePayload(__old)');
  for (const k of keys) {
    expect(ev(g2, `GAME.state.cross.${k}`), `${k} 串档`).toBeUndefined();
  }
  const poison = J(g2, 'twinSaveBuildPayload()');
  poison.game.money.cash = 1e15;
  poison.game.time.day = 1e9;
  poison.game.cross = JSON.parse(
    '{"__proto__":{"polluted":1},"coupon334":{"__proto__":{"x":1},"seq":1}}');
  g2.__poison = poison;
  ev(g2, 'twinSaveRestorePayload(__poison)');
  expect(ev(g2, 'GAME.state.money.cash')).toBeLessThanOrEqual(1e12);
  expect(ev(g2, 'GAME.state.time.day')).toBeLessThanOrEqual(36500);
  expect(ev(g2, '({}).polluted')).toBeUndefined();
  expect(ev(g2, 'JSON.stringify(twinSaveBuildPayload()).includes("__proto__")'))
    .toBe(false);

  // onclick 裸全局入口全有定义（全域扫描，v329 口径）
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === 'tests') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.js')) files.push(p);
    }
  };
  walk(SB);
  const defs = new Set(); const callees = new Set();
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) defs.add(m[1]);
    for (const m of src.matchAll(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function|\()/g)) defs.add(m[1]);
    for (const m of src.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)) defs.add(m[1]);
    for (const m of src.matchAll(/on(?:click|change|input)\s*=\s*\\?"\s*(?:return\s+)?([A-Za-z_$][\w$.]*)\s*\(/g)) callees.add(m[1]);
  }
  expect(callees.size).toBeGreaterThan(50);
  for (const c of callees) {
    if (c.includes('.') || c === 'if') continue;
    expect(defs.has(c), `onclick 入口 ${c} 无定义`).toBe(true);
  }

  // CSV 仍三处且防注入；现金出口拒天文数
  const g3 = createGame();
  load(g3, 'governance.js'); load(g3, 'overseas.js');
  load(g3, 'founder/founder2.js');
  for (const fn of ['_gvCsvCell', '_ovCsvCell', '_fdr2CsvCell']) {
    expect(ev(g3, `${fn}('\\t=1+1')`)).toBe("'\t=1+1");
    expect(ev(g3, `${fn}('\\r@SUM(A1)')`)).toBe('"\'\r@SUM(A1)"');
    expect(ev(g3, `${fn}('正常文字')`)).toBe('正常文字');
  }
  const cash0 = ev(g3, 'GAME.state.money.cash');
  expect(ev(g3, `GAME.mut.money.earn(1e13, '探针')`)).toBe(false);
  expect(ev(g3, `GAME.mut.money.spend(Infinity, '探针')`)).toBe(false);
  expect(ev(g3, 'GAME.mut.money.borrow(1e13)')).toBe(0);
  expect(ev(g3, 'GAME.state.money.cash')).toBe(cash0);
});
