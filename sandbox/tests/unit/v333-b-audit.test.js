/* v3.33 深查 B 组（全域老模块）回归测试，先红：
 * 一、来客漏乘：宏观/巡店/街坊结伴人流/订单流帮厨/等位安抚/
 *     营销活动只进了 storeOpsTrafficFactor 与 abTrafficFactor
 *     （聚合店与展示数），顾客需求基数 custDemandBase 一截都
 *     没乘——自家门店实际到客（cust2DemandSlice 以需求基数
 *     合计生成）纹丝不动，花钱办的招客对自家店不咬合。
 *     修法须防双计：设计/物业/v251 那几截需求基数已乘，
 *     只能补残差，且须按店按日缓存（storeOps 现算约
 *     0.9ms/次，逐切片逐店直乘会把快进拖到秒级）。
 * 二、等位安抚台账串档：cross.queuecare325 没有 Restore、
 *     save.js 恢复清单漏登记，overlay 只补新键——同会话读
 *     旧档残留不走、读新档旧账不被覆盖；且无坏档清洗。
 * 三、新 tick 补跑无窗封顶：bankBsTick/macroOpsTick 的日子
 *     钳到 1000000 而非存档上限 36500，锚点写到远古就逐周/
 *     逐月补跑上千上万期（bankBsTick(1e9) 限时探针 >30s
 *     未返回；锚点第 1 天、今天 36500 天也要补 5214 周
 *     约 3.7s）。补跑窗与 v329 同口径封顶，目标日封顶
 *     36500，跳期保持相位/收敛结果。
 * 四、宏观+打包台+帮厨超宣称总封顶：store-order 宣称与
 *     宏观合算至多多一成，帮厨只对打包台补差额，三截乘积
 *     1.1016 > 1.10。
 * 五、没问题面锁定：结伴人流共用 0.94–1.06、营销共用
 *     1.35、CSV 三处、新卡文案、现金出口拒无限数。 */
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

function trafficGame() {
  const g = createGame();
  for (const f of ['storeops/storeops.js', 'customer/cust2.js', 'pop-ops.js',
    'pop-env-ops.js', 'pop-social-ops.js', 'pop-flow-ops.js', 'macro-ops.js',
    'patrol-ops.js', 'store-order-ops.js', 'kitchen-queue-ops.js',
    'queue-care-ops.js', 'marketing/abtest.js', 'groupbuy-ops.js',
    'expiry-ops.js', 'marketing-ledger-ops.js', 'mkt-funnel-ops.js']) load(g, f);
  ev(g, `GAME.state.money.cash = 9000000;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      zone: '客村', kind: '粤菜', seats: 80, staff: 16, health: 88,
      revenue: 9000, rating: 4.6, status: '营业中' }];
    GAME.state.stores.total = 1;`);
  put(g, 'confirm', () => true);
  return g;
}

test('来客真咬合自家门店：宏观/巡店/结伴人流/订单流/安抚/营销进需求基数且不双计', () => {
  const g = trafficGame();
  const base = ev(g, `custDemandBase(${S}, 214)`);
  expect(base).toBeGreaterThan(0);
  expect(ev(g, `storeOpsTrafficFactor(${S}, 214)`)).toBe(1); // 开局零变化
  expect(ev(g, `abTrafficFactor(${S}, 214)`)).toBe(1);

  // 宏观形势拉满（信心与收入高位，系数封顶 1.08）
  ev(g, `macroOpsTick(214);
    GAME.state.cross.macroops327.indicators.confidence = 112;
    GAME.state.cross.macroops327.indicators.income = 9;`);
  expect(ev(g, 'macroDemandFactor()')).toBeCloseTo(1.08, 4);

  // 创始人巡店表彰（真扣钱，次日来客约多 1%）
  expect(J(g, `patrolVisit(1, { founderConfirmed: true })`).ok).toBe(true);
  expect(J(g, `patrolDecide('praise', { founderConfirmed: true })`).ok).toBe(true);
  ev(g, 'gDay = 215; GAME.state.time.day = 215;');
  expect(ev(g, `patrolTrafficFactor(${S}, 215)`)).toBeGreaterThan(1);

  // 结伴套餐 + 时段引流（真扣钱，共用 0.94–1.06）
  expect(J(g, `popSocialPushDo(1, null, { founderConfirmed: true })`).ok).toBe(true);
  expect(J(g, `popFlowOpenDo(1, null, { founderConfirmed: true })`).ok).toBe(true);
  expect(ev(g, `popFlowCombinedTrafficFactor(${S}, 215)`)).toBeGreaterThan(1);

  // 打包台 + 帮厨（台账轮次，合起来至多多 2%）
  ev(g, `GAME.state.cross.storeorder328 = { v: 1, seq: 1, lastTickDay: 215,
      rounds: [{ id: 'o1', storeId: 1, day: 214, startDay: 215, endDay: 218,
        cost: 1000, bonus: 0.02, endedLogged: false }],
      cooldowns: {}, stats: { arranged: 1, spent: 1000 }, log: [] };
    GAME.state.cross.kitchen331 = { v: 1, seq: 1, lastTickDay: 215,
      rounds: [{ id: 'k1', storeId: 1, day: 214, startDay: 215, endDay: 219,
        cost: 1000, bonus: 0.015, endedLogged: false }],
      cooldowns: {}, stats: { arranged: 1, spent: 1000 }, log: [] };
    GAME.state.cross.queuecare325 = { rounds: [{ storeId: 1, forDay: 215,
      bonus: 0.03 }], seq: 1, spentTotal: 1000, log: [] };`);

  // 营销活动账在办（真占预算，来客增量进 ab 出口）
  ev(g, `mktLedgerSetPool(300000); mktLedgerAllocateChannel('offline', 120000);`);
  const c = J(g, `mktLedgerCreateCampaign({ name: '周末促销', type: '促销',
    channel: 'offline', budget: 20000, days: 7 })`).campaign;
  ev(g, `mktLedgerApproveCampaign('${c.id}');
    mktLedgerScheduleCampaign('${c.id}', {}); mktLedgerTick();`);
  expect(ev(g, `abTrafficFactor(${S}, 215)`)).toBeGreaterThan(1);

  const opsF = ev(g, `storeOpsTrafficFactor(${S}, 215)`);
  const abF = ev(g, `abTrafficFactor(${S}, 215)`);
  expect(opsF).toBeGreaterThan(1.1);
  /* 需求基数须同乘这两截（设计/物业/v251 本店皆中性，残差
   * 即全额）；容差 1% 防取整口径差异，双计或漏乘都会超。 */
  const ratio = ev(g, `custDemandBase(${S}, 215)`) / base;
  expect(Math.abs(ratio - opsF * abF)).toBeLessThan(0.01);
});

test('等位安抚台账以存档为准：读旧档清残留、读新档覆盖、毒档清洗', () => {
  const g = createGame();
  load(g, 'queue-care-ops.js');
  load(g, 'save.js');
  ev(g, `GAME.state.cross.queuecare325 = { rounds: [{ id: 'qcare-9',
      storeId: 1, day: 214, forDay: 215, bonus: 0.02, cost: 900 }],
    seq: 9, spentTotal: 900, log: [] };`);
  const payload = J(g, 'twinSaveBuildPayload()');
  expect(payload.game.cross.queuecare325.seq).toBe(9);

  // 同会话读没有这格的旧档：上一局安抚轮次不许串过来
  const old = JSON.parse(JSON.stringify(payload));
  delete old.game.cross.queuecare325;
  if (old.twin && old.twin.cross) delete old.twin.cross.queuecare325;
  g.__old = old;
  ev(g, 'twinSaveRestorePayload(__old)');
  expect(ev(g, 'GAME.state.cross.queuecare325')).toBeUndefined();

  // 读带这格的档：以档为准覆盖活状态里的旧账
  ev(g, `GAME.state.cross.queuecare325 = { rounds: [], seq: 3,
    spentTotal: 0, log: [] };`);
  const newer = JSON.parse(JSON.stringify(payload));
  newer.game.cross.queuecare325.seq = 77;
  newer.game.cross.queuecare325.rounds = [];
  g.__new = newer;
  ev(g, 'twinSaveRestorePayload(__new)');
  expect(ev(g, 'GAME.state.cross.queuecare325.seq')).toBe(77);

  // 毒档：轮次超量、序号写坏、增量天文数，恢复后收回界内
  const poison = JSON.parse(JSON.stringify(payload));
  poison.game.cross.queuecare325 = {
    rounds: Array.from({ length: 500 }, (_, i) => ({
      id: 'q' + i, storeId: 1, day: 214, forDay: 215, bonus: 99, cost: 1e15 })),
    seq: '坏', spentTotal: 1e15, log: '坏' };
  g.__poison = poison;
  ev(g, 'twinSaveRestorePayload(__poison)');
  const st = J(g, 'GAME.state.cross.queuecare325');
  expect(st.rounds.length).toBeLessThanOrEqual(80);
  expect(typeof st.seq).toBe('number');
  expect(st.rounds.every(r => r.bonus <= 0.03)).toBe(true);
});

test('银行家底/宏观补跑封顶：锚点远古不逐周逐月磨上千期', () => {
  const g = createGame();
  load(g, 'macro-ops.js');
  load(g, 'bank-bs-ops.js');
  ev(g, `GAME.state.time.day = 36500; gDay = 36500;
    bankBsTick(214); macroOpsTick(214);
    GAME.state.cross.bankbs328.anchorDay = 1;
    GAME.state.cross.bankbs328.settledWeeks = 0;
    GAME.state.cross.macroops327.anchorDay = 1;
    GAME.state.cross.macroops327.settledMonths = 0;`);
  // 补跑窗与 v329 同口径（370 天）：周至多补约 53 期、月约 13 期，
  // 容差放宽到 64 周 / 24 月给跳期收敛留余地，仍须远离上千期。
  expect(J(g, 'bankBsTick(36500)').settled).toBeLessThanOrEqual(64);
  expect(J(g, 'macroOpsTick(36500)').settled).toBeLessThanOrEqual(24);
  // 重复调不重复补
  expect(J(g, 'bankBsTick(36500)').settled).toBe(0);
  expect(J(g, 'macroOpsTick(36500)').settled).toBe(0);
});

test('宏观+打包台+帮厨合算不超宣称总封顶一成', () => {
  const g = trafficGame();
  ev(g, `macroOpsTick(214);
    GAME.state.cross.macroops327.indicators.confidence = 112;
    GAME.state.cross.macroops327.indicators.income = 9;
    GAME.state.cross.storeorder328 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'o1', storeId: 1, day: 213, startDay: 214, endDay: 217,
        cost: 1000, bonus: 0.02, endedLogged: false }],
      cooldowns: {}, stats: { arranged: 1, spent: 1000 }, log: [] };
    GAME.state.cross.kitchen331 = { v: 1, seq: 1, lastTickDay: 214,
      rounds: [{ id: 'k1', storeId: 1, day: 213, startDay: 214, endDay: 218,
        cost: 1000, bonus: 0.015, endedLogged: false }],
      cooldowns: {}, stats: { arranged: 1, spent: 1000 }, log: [] };`);
  const product = ev(g, `macroDemandFactor() *
    storeOrderTrafficFactor(${S}, 214) * kitchen331TrafficFactor(${S}, 214)`);
  expect(product).toBeLessThanOrEqual(1.10);
  // 打包台+帮厨两截本身仍守 +2%
  expect(ev(g, `storeOrderTrafficFactor(${S}, 214) *
    kitchen331TrafficFactor(${S}, 214)`)).toBeLessThanOrEqual(1.02);
});

test('没问题面锁定：共用封顶、CSV、新卡文案、现金出口', () => {
  const g = trafficGame();
  // 结伴/人流/街坊共用 0.94–1.06，营销共用 1.35：毒增量也压得住
  ev(g, `GAME.state.cross.popsocial330 = { v: 1, seq: 1,
      packages: { '1': { group: 'family', startDay: 214, untilDay: 9999,
        cost: 1, fit: 99 } }, cooldowns: {}, stats: {}, log: [] };`);
  const popF = ev(g, `popFlowCombinedTrafficFactor(${S}, 214)`);
  expect(popF).toBeGreaterThanOrEqual(0.94);
  expect(popF).toBeLessThanOrEqual(1.06);
  expect(ev(g, `abBrandTrafficFactor(${S}, 214)`)).toBeLessThanOrEqual(1.35);

  load(g, 'governance.js'); load(g, 'overseas.js'); load(g, 'founder/founder2.js');
  for (const fn of ['_gvCsvCell', '_ovCsvCell', '_fdr2CsvCell']) {
    expect(ev(g, `${fn}('\\t=1+1')`)).toBe("'\t=1+1");
    expect(ev(g, `${fn}('\\r@SUM(A1)')`)).toBe('"\'\r@SUM(A1)"');
    expect(ev(g, `${fn}('+2+2')`)).toBe("'+2+2");
    expect(ev(g, `${fn}('正常文字')`)).toBe('正常文字');
  }

  // 新卡文案：实现词与裸第X天不进界面字符串（注释除外）
  const bans = ['状态机', '决策引擎', '规则引擎', '模型口径', '工作台皮肤',
    'LLM', 'GOAP', '指挥中心'];
  for (const f of ['marketing-ledger-ops.js', 'mkt-funnel-ops.js',
    'pop-flow-ops.js', 'pop-social-ops.js', 'org-exec-ops.js',
    'org-region-ops.js', 'fin3-ops.js', 'kitchen-queue-ops.js',
    'sector-invest-ops.js', 'queue-care-ops.js']) {
    fs.readFileSync(path.join(SB, f), 'utf8').split('\n').forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
      for (const b of bans) {
        if (line.includes(b) && /['"`]/.test(line)) {
          throw new Error(`${f}:${i + 1} 界面字符串含禁令词 ${b}`);
        }
      }
      if (/['"`][^'"`]*第\s*\d+\s*天/.test(line)) {
        throw new Error(`${f}:${i + 1} 界面字符串裸写第X天`);
      }
    });
  }

  // 现金单一出口拒无限数/天文数，正常进出照旧
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, `GAME.mut.money.earn(Infinity, '探针')`)).toBe(false);
  expect(ev(g, `GAME.mut.money.spend(Infinity, '探针')`)).toBe(false);
  expect(ev(g, `GAME.mut.money.borrow(Infinity)`)).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});
