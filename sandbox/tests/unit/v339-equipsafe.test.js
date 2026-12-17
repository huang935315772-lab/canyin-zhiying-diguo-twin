/* twin v3.39 · 门店设备与食安（store-equipsafe-ops.js）：每店
 * 设备健康按业态摆件、读维保现账派生，食安风险四项（临期/
 * 冷藏温度/食品留样/人员健康证）各读各的现账、账缺明说暂
 * 缺不编，确定性演算同日同数，只读不另造账；老板亲手安排
 * 设备大检修或食安自查整改真扣钱管数天、同时至多三家、冷
 * 却、闲店/健康店/平稳店拒绝零副作用；后果只经
 * equipSafe339TrafficFactor 一处差额合并，与打包台/帮厨/
 * 补货/回访合算守总上限多 2%、与宏观合算至多多一成，没办
 * 恒零开局零变化；坏档清洗、文案只写游戏世界的事。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 500000, withSafe = true) {
  const g = createGame();
  load(g, 'equip-ops.js');        // 设备维保现账
  load(g, 'expiry-ops.js');       // 临期批次现账
  load(g, 'store-order-ops.js');  // 打包台出口
  load(g, 'kitchen-queue-ops.js');// 帮厨出口
  load(g, 'order-inv-ops.js');    // 补货（已含在厨房出口里）
  load(g, 'order-review-ops.js'); // 差评回访出口
  if (withSafe) load(g, 'store-equipsafe-ops.js');
  /* 第 214 天：广州1店设备旧、食安四项都挂事；客村店设备新、
   * 食安平稳；深圳店关着门；火锅店设备旧、食安账多暂缺；
   * 烘焙店设备旧但生意淡（闲店）；慢店设备旧、没业态账。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 14, area: 200, revenue: 9000, health: 62, rating: 4.0 },
    { id: 2, name: '行无疆·客村店', city: '广州', kind: '粤菜', status: '营业中', seats: 60, staff: 12, area: 200, revenue: 6000, health: 95, rating: 4.6 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', status: '停业', seats: 40, staff: 8, area: 120, revenue: 0, health: 80 },
    { id: 4, name: '行无疆·火锅店', city: '成都', kind: '火锅', status: '营业中', seats: 80, staff: 18, area: 300, revenue: 12000, health: 72, rating: 4.1 },
    { id: 5, name: '行无疆·烘焙店', city: '杭州', kind: '烘焙', status: '营业中', seats: 30, staff: 6, area: 100, revenue: 900, health: 55, rating: 3.9 },
    { id: 6, name: '行无疆·慢店', city: '广州', status: '营业中', seats: 40, staff: 6, area: 150, revenue: 15000, health: 60, rating: 3.8 }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.storeops = { roster: { byStore: {} } };
  GAME.state.customers = { journey: { stores: {
    1: { peakQueue: 36, peakDay: 214 }, 4: { peakQueue: 36, peakDay: 214 } } } };
  GAME.state.sim2 = { cust: { dayStats: {} } };
  GAME.state.inventory.items = [
    ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常'],
    ['鸡蛋', '3,860 枚', '920 枚', 4.2, '正常']
  ];
  GAME.state.cross.qa = { v: 1, seq: 2, certs: {}, recalls: [], lastFlyDay: 214,
    repScore: 90, benefitEarned: 0,
    issues: [{ id: 'issue-1', source: '巡检', storeId: 1, storeName: '行无疆·广州1店',
      level: '较重', title: '冷藏温度超标', score: 68, status: '待整改',
      openDay: 210, dueDay: 217, fixDueDay: null, closedDay: null,
      findings: ['冷藏温度超标 2 次，温度记录还有空缺', '食品留样缺了 1 天，查不到留样记录'],
      qaItems: [
        { name: '冷链温度', ok: false, level: '较重', text: '冷藏温度超标，记录还对不上' },
        { name: '食品留样', ok: false, level: '一般', text: '留样记录有空缺，克数没写全' }
      ] }],
    inspections: [
      { id: 'insp-1', kind: '巡检', day: 210, storeId: 1, storeName: '行无疆·广州1店', score: 68, level: '较重', findings: [] },
      { id: 'insp-2', kind: '巡检', day: 212, storeId: 2, storeName: '行无疆·客村店', score: 92, level: '合格', findings: ['留样、温度记录齐全，后厨分区清楚'] }
    ] };
  GAME.state.cross.law = { v: 1, seq: 0, licenses: [
    { id: 'lic-1', storeId: 1, type: 'health', status: '有效', expiryDay: 234 },
    { id: 'lic-2', storeId: 2, type: 'health', status: '有效', expiryDay: 500 }
  ] };`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  equipsafe339: (GAME.state.cross && GAME.state.cross.equipsafe339) || null,
  equipops: (GAME.state.cross && GAME.state.cross.equipops) || null,
  expiryops: (GAME.state.cross && GAME.state.cross.expiryops) || null,
  qa: (GAME.state.cross && GAME.state.cross.qa) || null,
  law: (GAME.state.cross && GAME.state.cross.law) || null })`);
const riskOf = (v, key) => v.risks.find(r => r.key === key);

test('开局零变化：只看设备与食安不落键不动账，增量恒 0、来客恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'equipSafe339View(1)');
  expect(v.equipHealth).toBe(57);
  const html = ev(g, 'equipSafe339CardHTML()');
  expect(html).toContain('设备与食安'.slice(0, 2));
  expect(J(g, 'equipSafe339Tick()')).toEqual({ ended: 0 });
  expect(ev(g, 'equipSafe339Bonus(1)')).toBe(0);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(1);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(1);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.equipsafe339')).toBeUndefined();
});

test('设备健康按业态派生：粤菜看蒸柜、火锅看汤锅、烘焙看烤箱，读维保现账', () => {
  const g = fresh();
  const v = J(g, 'equipSafe339View(1)');
  expect(J(g, 'equipSafe339View(1)')).toEqual(v); // 同一天同一家店读数每次一样
  expect(v.equipments.map(e => e.name)).toEqual(['冷藏柜', '灶台', '蒸柜', '排烟系统', '收银系统']);
  expect(v.worstEquip).toEqual({ name: '排烟系统', health: 52, label: '故障风险高' });
  expect(v.equipHealthAfter).toBe(75); // 大检修后约抬到多少先摆清
  // 整店健康锚在维保现账上：各件平均与维保那本账差不远
  const equipRow = J(g, 'equipOpsView()').stores.find(r => r.storeId === 1);
  expect(Math.abs(v.equipHealth - equipRow.health)).toBeLessThanOrEqual(6);
  const hotpot = J(g, 'equipSafe339View(4)');
  expect(hotpot.equipments.map(e => e.name)).toContain('汤底熬制锅');
  expect(hotpot.equipments.map(e => e.name)).toContain('桌边电磁炉');
  const bakery = J(g, 'equipSafe339View(5)');
  expect(bakery.equipments.map(e => e.name)).toContain('烤箱');
  expect(bakery.equipments.map(e => e.name)).toContain('醒发箱');
  // 没业态账的店按寻常后厨摆并明说
  const plain = J(g, 'equipSafe339View(6)');
  expect(plain.kindKnown).toBe(false);
  expect(plain.equipments.map(e => e.name)).toEqual(['冷藏柜', '灶台', '排烟系统', '收银系统']);
  // 关店/没这家店明说，不摆假数
  const closed = J(g, 'equipSafe339View(3)');
  expect(closed.open).toBe(false);
  expect(closed.why).toContain('没在营业');
  expect(closed.equipments).toEqual([]);
  expect(J(g, 'equipSafe339View(99)').why).toContain('没找到');
});

test('食安风险四项各有来历：临期读仓里、温度留样读巡检、健康证读证照', () => {
  const g = fresh();
  const v = J(g, 'equipSafe339View(1)');
  expect(v.riskKnownCount).toBe(4);
  expect(v.riskMissing).toEqual([]);
  expect(riskOf(v, 'expiry').level).toBe(1);
  expect(riskOf(v, 'expiry').text).toContain('五花肉（冷鲜）');
  expect(riskOf(v, 'expiry').text).toContain('各店共用一个仓');
  expect(riskOf(v, 'temp').level).toBe(2);
  expect(riskOf(v, 'temp').text).toContain('冷藏温度超标');
  expect(riskOf(v, 'sample').level).toBe(1); // 逐项等级，不随整单抬高
  expect(riskOf(v, 'sample').text).toContain('留样记录有空缺');
  expect(riskOf(v, 'cert').level).toBe(2);
  expect(riskOf(v, 'cert').text).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(riskOf(v, 'cert').text).toContain('只剩 20 天');
  expect(v.riskScore).toBe(74); // 12+25+12+25
  expect(v.riskLevelName).toBe('要紧');
  expect(v.riskAfterEst).toBe(33);
  // 平稳店：巡检查过没挂事、健康证还早，只剩仓里临期那截留意
  const calm = J(g, 'equipSafe339View(2)');
  expect(riskOf(calm, 'temp').level).toBe(0);
  expect(riskOf(calm, 'cert').level).toBe(0);
  expect(calm.riskScore).toBe(12);
});

test('账缺明说暂缺不编：没巡检没证照的店三项暂缺，全缺时风险暂缺', () => {
  const g = fresh();
  const v = J(g, 'equipSafe339View(4)');
  expect(v.riskMissing).toEqual(['冷藏温度', '食品留样', '人员健康证']);
  expect(riskOf(v, 'temp').known).toBe(false);
  expect(riskOf(v, 'temp').level).toBeNull();
  expect(riskOf(v, 'temp').text).toContain('暂缺');
  expect(v.riskScore).toBe(12); // 只算有账的临期那项
  expect(v.actions.selfcheck.can).toBe(false);
  expect(v.actions.selfcheck.why).toContain('暂缺');
  // 四项账全缺：风险明说暂缺，自查整改拒绝零副作用
  ev(g, 'delete GAME.state.cross.qa; delete GAME.state.cross.law; GAME.state.inventory.items = null;');
  const bare = J(g, 'equipSafe339View(1)');
  expect(bare.riskScore).toBeNull();
  expect(bare.riskLevelName).toBe('暂缺');
  expect(bare.riskMissing.length).toBe(4);
  const before = snap(g);
  const r = J(g, "equipSafe339Arrange(1, 'selfcheck', {})");
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('暂缺');
  expect(snap(g)).toEqual(before);
  // 店况账缺：设备健康暂缺，大检修拒绝不凭空花钱
  ev(g, `GAME.state.stores.list.push({ id: 7, name: '行无疆·新店', status: '营业中',
    seats: 50, staff: 10, area: 180, revenue: 8000 });`);
  const noHealth = J(g, 'equipSafe339View(7)');
  expect(noHealth.equipHealth).toBeNull();
  expect(noHealth.equipments.every(e => e.health === null)).toBe(true);
  expect(noHealth.actions.overhaul.can).toBe(false);
  expect(noHealth.actions.overhaul.why).toContain('暂缺');
});

test('闲店/健康店/平稳店拒绝零副作用：不花冤枉钱', () => {
  const g = fresh();
  const idle = J(g, 'equipSafe339View(5)'); // 设备旧但日营收只有 900
  expect(idle.idle).toBe(true);
  expect(idle.actions.overhaul.can).toBe(false);
  expect(idle.actions.overhaul.why).toContain('生意淡');
  const healthy = J(g, 'equipSafe339View(2)');
  expect(healthy.actions.overhaul.can).toBe(false);
  expect(healthy.actions.overhaul.why).toContain('白花钱');
  expect(healthy.actions.selfcheck.can).toBe(false);
  expect(healthy.actions.selfcheck.why).toContain('白花钱');
  const before = snap(g);
  expect(J(g, "equipSafe339Arrange(5, 'overhaul', {})").ok).toBe(false);
  expect(J(g, "equipSafe339Arrange(2, 'overhaul', {})").ok).toBe(false);
  expect(J(g, "equipSafe339Arrange(2, 'selfcheck', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.equipsafe339')).toBeUndefined();
});

test('亲手大检修真扣钱管六天：明日起后厨顺了，增量至多多 0.6 个百分点', () => {
  const g = fresh();
  const v = J(g, 'equipSafe339View(1)');
  expect(v.actions.overhaul.cost).toBe(3680); // 底子 2600 + 60 座 × 18
  expect(v.actions.overhaul.bonus).toBe(0.005);
  const cash0 = cash(g);
  const r = J(g, "equipSafe339Arrange(1, 'overhaul', {})");
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 3680); // 真扣一次
  expect(r.msg).toContain('排烟系统');
  expect(r.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'equipSafe339Bonus(1)')).toBe(0); // 明天才起
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
  setDay(g, 215);
  expect(ev(g, 'equipSafe339Bonus(1)')).toBe(0.005);
  expect(ev(g, 'equipSafe339Bonus(1)')).toBeLessThanOrEqual(0.006);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1.005); // 没别截时就是大检修那截
  const active = J(g, 'equipSafe339View(1)');
  expect(active.active).toBe(true);
  expect(active.activeKind).toBe('overhaul');
  expect(active.actions.selfcheck.can).toBe(false); // 同一家店同一时间只办一轮
  setDay(g, 221); // 管 215–220，到期增量恒 0
  expect(ev(g, 'equipSafe339Bonus(1)')).toBe(0);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
  expect(J(g, 'equipSafe339Tick()')).toEqual({ ended: 1 });
  expect(J(g, 'equipSafe339Tick()')).toEqual({ ended: 0 }); // 只记一次
});

test('亲手自查整改真扣钱管五天：风险约降一截，增量至多多 0.5 个百分点', () => {
  const g = fresh();
  const v = J(g, 'equipSafe339View(1)');
  expect(v.actions.selfcheck.cost).toBe(1660); // 900 + 60 座×8 + 14 人×20
  expect(v.actions.selfcheck.bonus).toBe(0.005); // 吃满单独上限
  const cash0 = cash(g);
  const r = J(g, 'equipSafe339SelfCheck(1, {})');
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 1660);
  expect(r.msg).toContain('冷藏温度');
  setDay(g, 215);
  expect(ev(g, 'equipSafe339Bonus(1)')).toBe(0.005);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1.005);
  setDay(g, 220); // 管 215–219
  expect(ev(g, 'equipSafe339Bonus(1)')).toBe(0);
  expect(J(g, 'equipSafe339Tick()')).toEqual({ ended: 1 });
});

test('拒绝零副作用：关店/重复安排/现金不够/假店/假办法都不动账不落键', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, "equipSafe339Arrange(3, 'overhaul', {})").ok).toBe(false);   // 关着门
  expect(J(g, "equipSafe339Arrange(99, 'overhaul', {})").ok).toBe(false);  // 没这家店
  expect(J(g, "equipSafe339Arrange('__proto__', 'overhaul', {})").ok).toBe(false);
  expect(J(g, "equipSafe339Arrange(1, 'gold', {})").ok).toBe(false);       // 假办法
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.equipsafe339')).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  // 重复安排拒绝（已安排/正办着都拒，另一轮也拒）
  expect(J(g, "equipSafe339Arrange(1, 'overhaul', {})").ok).toBe(true);
  const after = snap(g);
  expect(J(g, "equipSafe339Arrange(1, 'overhaul', {})").ok).toBe(false);
  expect(J(g, "equipSafe339Arrange(1, 'selfcheck', {})").ok).toBe(false);
  setDay(g, 215);
  expect(J(g, "equipSafe339Arrange(1, 'selfcheck', {})").ok).toBe(false);
  expect(snap(g).cash).toBe(after.cash);
  expect(snap(g).equipsafe339.rounds.length).toBe(1);
  // 现金不够拒绝且不落键
  const poor = fresh(1000);
  const poorBefore = snap(poor);
  const r = J(poor, "equipSafe339Arrange(1, 'overhaul', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.equipsafe339')).toBeUndefined();
});

test('同时至多三家：第四家够格也先等着，拒绝零副作用', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list.push({ id: 7, name: '行无疆·北京1店', kind: '粤菜',
    status: '营业中', seats: 60, staff: 12, area: 200, revenue: 8000, health: 60, rating: 4.0 });`);
  expect(J(g, "equipSafe339Arrange(1, 'overhaul', {})").ok).toBe(true);
  expect(J(g, "equipSafe339Arrange(4, 'overhaul', {})").ok).toBe(true);
  expect(J(g, "equipSafe339Arrange(6, 'overhaul', {})").ok).toBe(true);
  const v7 = J(g, 'equipSafe339View(7)');
  expect(v7.actions.overhaul.can).toBe(false);
  expect(v7.actions.overhaul.why).toContain('三家店');
  const before = snap(g);
  expect(J(g, "equipSafe339Arrange(7, 'overhaul', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('大额核对门：没确认一分不动，确认后才真扣钱', () => {
  const g = fresh();
  put(g, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before = snap(g);
  const blocked = J(g, "equipSafe339Arrange(1, 'overhaul', {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  expect(J(g, "equipSafe339Arrange(1, 'overhaul', { founderConfirmed: true })").ok).toBe(true);
  expect(cash(g)).toBeLessThan(cash0);
});

test('合算封顶 2% 不双计：打包台+帮厨+补货+回访+大检修合起来至多多 2%', () => {
  const g = fresh();
  expect(J(g, 'storeOrderAddPacking(4)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(4, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(4, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(4, {})').ok).toBe(true);
  expect(J(g, "equipSafe339Arrange(4, 'overhaul', {})").ok).toBe(true);
  setDay(g, 215);
  const packF = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenF = ev(g, 'kitchen331TrafficFactor(4)'); // 帮厨+补货已含在内
  const reviewF = ev(g, 'orderReview336TrafficFactor(4)');
  const safeF = ev(g, 'equipSafe339TrafficFactor(4)');
  expect(packF).toBeGreaterThan(1);
  expect(kitchenF).toBeGreaterThan(1);
  expect(safeF).toBeGreaterThanOrEqual(1);
  expect(packF * kitchenF * reviewF * safeF).toBeLessThanOrEqual(1.0201);
  // 宏观形势拉满时几截加形势合起来至多多一成（既有出口在形势
  // 下自己也会让一截，须在形势下重读，不能拿形势前的数字乘）
  put(g, 'macroDemandFactor', () => 1.08);
  const packMacro = ev(g, 'storeOrderTrafficFactor(4)');
  const kitchenMacro = ev(g, 'kitchen331TrafficFactor(4)');
  const reviewMacro = ev(g, 'orderReview336TrafficFactor(4)');
  const safeMacro = ev(g, 'equipSafe339TrafficFactor(4)');
  expect(1.08 * packMacro * kitchenMacro * reviewMacro * safeMacro).toBeLessThanOrEqual(1.1001);
});

test('没办时既有出口逐位不变：本文件拼入前后同一数字', () => {
  const g = fresh(500000, false); // 还没拼入本文件
  expect(J(g, 'storeOrderAddPacking(1)').ok).toBe(true);
  expect(J(g, 'kitchen331AddHelper(1, {})').ok).toBe(true);
  expect(J(g, 'orderInvRestock(1, {})').ok).toBe(true);
  expect(J(g, 'orderReview336FollowUp(1, {})').ok).toBe(true);
  setDay(g, 215);
  const packBefore = ev(g, 'storeOrderTrafficFactor(1)');
  const kitchenBefore = ev(g, 'kitchen331TrafficFactor(1)');
  const reviewBefore = ev(g, 'orderReview336TrafficFactor(1)');
  load(g, 'store-equipsafe-ops.js'); // 拼入但没办
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'storeOrderTrafficFactor(1)')).toBe(packBefore);
  expect(ev(g, 'kitchen331TrafficFactor(1)')).toBe(kitchenBefore);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(reviewBefore);
  expect(ev(g, 'GAME.state.cross.equipsafe339')).toBeUndefined(); // 看也不落键
  J(g, 'equipSafe339View(1)');
  ev(g, 'equipSafe339CardHTML()');
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBe(1);
  expect(ev(g, 'orderReview336TrafficFactor(1)')).toBe(reviewBefore);
});

test('冷却防刷：大检修办完歇十天、自查办完歇八天，歇着时拒绝零副作用', () => {
  const g = fresh();
  expect(J(g, "equipSafe339Arrange(1, 'overhaul', {})").ok).toBe(true); // 管 215–220，歇到 231
  setDay(g, 221);
  const resting = J(g, 'equipSafe339View(1)');
  expect(resting.actions.overhaul.can).toBe(false);
  expect(resting.actions.overhaul.why).toContain('缓一缓');
  const before = snap(g);
  expect(J(g, "equipSafe339Arrange(1, 'overhaul', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  setDay(g, 231);
  expect(J(g, 'equipSafe339View(1)').actions.overhaul.can).toBe(true); // 歇够了、设备还旧
  const g2 = fresh();
  expect(J(g2, "equipSafe339Arrange(1, 'selfcheck', {})").ok).toBe(true); // 管 215–219，歇到 228
  setDay(g2, 220);
  expect(J(g2, 'equipSafe339View(1)').actions.selfcheck.why).toContain('缓一缓');
  setDay(g2, 228);
  expect(J(g2, 'equipSafe339View(1)').actions.selfcheck.can).toBe(true);
});

test('坏档清洗与旧档兼容：原型键/天文数/过期轮次/假动作都收回界内', () => {
  const g = fresh();
  ev(g, `equipSafe339Restore(JSON.parse('{"v":9,"seq":1e9,"__proto__":{"polluted":1},"evil":1,' +
    '"rounds":[' +
    '{"id":"es339-1","kind":"overhaul","storeId":1,"startDay":215,"cost":1e9,"bonus":0.5,"equipHealth":999,"riskScore":999},' +
    '{"id":"es339-2","kind":"selfcheck","storeId":1,"startDay":216,"cost":1000,"bonus":0.004},' +
    '{"id":"es339-3","kind":"overhaul","storeId":2,"startDay":100,"cost":3000,"bonus":0.005},' +
    '{"id":"es339-4","kind":"gold","storeId":4,"startDay":215,"cost":3000,"bonus":0.005},' +
    '{"id":"es339-5","kind":"overhaul","storeId":4,"startDay":215,"cost":10,"bonus":0.005},' +
    '{"id":"__proto__","kind":"overhaul","storeId":6,"startDay":215,"cost":3000,"bonus":0.005}],' +
    '"cooldowns":{"__proto__":{"overhaul":99999},"1":{"overhaul":99999,"selfcheck":"坏"}},' +
    '"stats":{"overhauls":1e9,"selfchecks":1e9,"spent":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.equipsafe339');
  expect(st.evil).toBeUndefined();
  expect(st.rounds.length).toBe(1); // 重叠/过期/假动作/没花钱/原型键轮次都清掉
  expect(st.rounds[0].bonus).toBe(0.006); // 好处钳回大检修单独上限
  expect(st.rounds[0].cost).toBe(9000);
  expect(st.rounds[0].equipHealth).toBe(100);
  expect(st.rounds[0].endDay).toBe(221); // 管六天写死，不随坏档拉长
  expect(ev(g, '({}).polluted')).toBeUndefined();
  setDay(g, 215);
  expect(ev(g, 'equipSafe339Bonus(1)')).toBeLessThanOrEqual(0.006);
  expect(ev(g, 'equipSafe339TrafficFactor(1)')).toBeLessThanOrEqual(1.006);
  ev(g, 'equipSafe339Restore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.equipsafe339')).toBeUndefined();
  expect(ev(g, 'equipSafe339CardHTML()')).toContain('食安');
});

test('总部总览卡文案：各店设备食安摆清、账缺明说、按钮够大、日期年月日', () => {
  const g = fresh();
  const html = ev(g, 'equipSafe339CardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '出口', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['冷藏柜', '灶台', '排烟系统', '收银系统', '临期食材', '冷藏温度',
    '食品留样', '人员健康证', '设备大检修', '食安自查整改', '暂缺']) {
    expect(html).toContain(word);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('行无疆·广州1店');
  expect(html).toContain('行无疆·客村店');
  expect(html).toContain('最要紧的是行无疆·广州1店');
  expect(html).toContain('业态暂缺'); // 慢店没业态账明说
  // 没有营业店时明说
  ev(g, 'GAME.state.stores.list.forEach(s => { s.status = "停业"; });');
  expect(ev(g, 'equipSafe339CardHTML()')).toContain('没有营业中的门店');
});
