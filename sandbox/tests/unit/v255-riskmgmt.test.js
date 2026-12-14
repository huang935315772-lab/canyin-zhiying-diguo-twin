/* twin v2.55 · C 组风险管理深化：
 * 全面风险地图（只读现算不落键、逐项依据真实数字、读不到标暂无）、
 * 保险组合（三类逐类投保、保费按门店数真扣、保额/免赔明示、一年期
 * 到期提醒与失效、出险理赔真进现金且同一事件防重复、没投保零赔付）、
 * 应急预案演练（真扣真耗时、完成才提升、出口 riskmgmtMitigation 封顶
 * 三成、随时间衰减需复演）。默认开局零变化；现金不够整笔拒绝零副作用。
 * 加载方式同 v254（createGame + vm 直载）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

function newGame() {
  const g = createGame(); // 开局第 214 天
  load(g, 'riskmgmt.js');
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.money.loan = 500000;
    GAME.state.stores = { total: 10, gz: 2, list: [
      { name: '行无疆·广州1店', health: 90 }, { name: '行无疆·广州2店', health: 80 },
      { name: '行无疆·上海1店', health: 70 } ] };
    GAME.state.kitchen = { suppliers: [
      { id: 'sup1', name: '华南食材', rel: 70 }, { id: 'sup2', name: '珠江冷链', rel: 50 },
      { id: 'sup3', name: '岭南冻品', rel: 60 } ] };
    GAME.state.customers = { rep: { s1: { office: 80 }, s2: { office: 60 } } }; // 真实字段 customers.rep[店id][客层]（v2.56 对齐）
    GAME.state.rivals = { brands: [{ id: 'r1' }, { id: 'r2' }, { id: 'r3' }],
      stores: [{ id: 'rs1' }, { id: 'rs2' }, { id: 'rs3' }] };`);
  return g;
}

test('零变化：只读地图/总览/渲染/日界/出口不落键、不动现金', () => {
  const g = newGame();
  const map = J(g, 'riskmgmtMap()');
  expect(map.items.length).toBe(7);
  expect(J(g, 'riskmgmtOverview()').started).toBe(false);
  expect(ev(g, 'riskmgmtHTML()')).toContain('全面风险地图');
  expect(J(g, 'riskmgmtV255Tick(400)').changed).toBe(false);
  expect(ev(g, 'riskmgmtRestore()')).toBe(false);
  expect(ev(g, 'riskmgmtMitigation("食安")')).toBe(0);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('风险地图逐项依据真实数字分档，读不到标暂无不编数', () => {
  const g = newGame();
  const by = Object.fromEntries(J(g, 'riskmgmtMap()').items.map(i => [i.key, i]));
  expect(by.cashflow.level).toBe('低'); // 现金 100 万 / 10 店
  expect(by.cashflow.basis).toContain('¥1,000,000');
  expect(by.cashflow.basis).toContain('10 家店');
  expect(by.debt.level).toBe('低'); // 借款 50 万 = 现金 0.5 倍
  expect(by.debt.basis).toContain('¥500,000');
  expect(by.foodsafety.level).toBe('中'); // 平均 80、最低 70
  expect(by.foodsafety.basis).toContain('3 家店');
  expect(by.supply.level).toBe('中'); // 3 家供应商、关系平均 60
  expect(by.supply.basis).toContain('3 家供应商');
  expect(by.reputation.level).toBe('中'); // 口碑平均 70
  expect(by.competition.level).toBe('中'); // 对手 3 品牌 3 店
  expect(by.coverage.level).toBe('高'); // 一类保险都没投
  expect(J(g, 'riskmgmtMap()').overall).toBe('高');
  // 读不到的逐项标暂无
  ev(g, `GAME.state.kitchen = null; GAME.state.customers = null; GAME.state.rivals = null;
    GAME.state.stores.list = [];`);
  const by2 = Object.fromEntries(J(g, 'riskmgmtMap()').items.map(i => [i.key, i]));
  expect(by2.supply.level).toBe('暂无');
  expect(by2.reputation.level).toBe('暂无');
  expect(by2.competition.level).toBe('暂无');
  expect(by2.foodsafety.level).toBe('暂无');
  expect(by2.cashflow.level).toBe('低'); // 现金与门店总数还读得到
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined(); // 地图只读现算，不留档
});

test('投保真扣：保费按门店数、保额与免赔明示，一年期且不重复投', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(r.ok).toBe(true);
  expect(r.policy.premiumYuan).toBe(21000); // 10 店 × ¥2,100（v2.58 校准）
  expect(r.policy.coverYuan).toBe(5000000); // 10 店 × ¥500,000
  expect(r.policy.deductibleYuan).toBe(5000);
  expect(r.policy.endDay).toBe(214 + 364);
  expect(cash(g)).toBe(979000);
  const dup = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(dup.ok).toBe(false);
  expect(dup.reason).toContain('还在保');
  expect(cash(g)).toBe(979000);
  // 另外两类逐类投
  expect(J(g, `GAME.mut.riskmgmt.buyInsurance('public')`).policy.premiumYuan).toBe(12000);
  expect(J(g, `GAME.mut.riskmgmt.buyInsurance('interruption')`).policy.premiumYuan).toBe(7000); // 10 店 × ¥700（v2.58 校准）
  expect(cash(g)).toBe(979000 - 12000 - 7000);
  const by = Object.fromEntries(J(g, 'riskmgmtMap()').items.map(i => [i.key, i]));
  expect(by.coverage.level).toBe('低'); // 三类全生效
});

test('理赔真账：损失减免赔登记待审、审核 7 天真进现金，同一事件防重复，没投保零赔付', () => {
  const g = newGame();
  // 对不上真实出事记录：零赔付、不落键（v2.81 防套保）
  const no = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'EV-1', 105000, '火灾')`);
  expect(no.ok).toBe(false);
  expect(no.payoutYuan).toBe(0);
  expect(no.reason).toContain('对不上');
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');`); // 现金 979000
  ev(g, `GAME.state.riskmgmt.incidents.push({ id: 'INC-1', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 105000, interruptionLossYuan: 0, totalLossYuan: 105000, paidYuan: 105000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const r = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-1-property', 105000, '火灾')`);
  expect(r.ok).toBe(true);
  expect(r.payoutYuan).toBe(100000); // 105000 − 免赔 5000
  expect(r.dueDay).toBe(221); // v2.57：手动登记统一 7 天审核，先待审不进账
  expect(cash(g)).toBe(979000);
  const dup = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-1-property', 105000, '火灾')`);
  expect(dup.ok).toBe(false);
  expect(dup.reason).toContain('不能赔两遍');
  expect(cash(g)).toBe(979000);
  // 不在保障内的事件赔不了；损失没过免赔不赔但留痕
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('property', 'EV-2', 50000, '食安')`).ok).toBe(false);
  ev(g, `GAME.state.riskmgmt.incidents.push({ id: 'INC-3', day: 214, type: 'utility', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 4000, interruptionLossYuan: 0, totalLossYuan: 4000, paidYuan: 4000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const small = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-3-property', 4000, '设备损坏')`);
  expect(small.ok).toBe(true);
  expect(small.payoutYuan).toBe(0);
  expect(cash(g)).toBe(979000);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.policies.property.policy.paidTotalYuan).toBe(0); // 待审未赔
  expect(ov.policies.property.policy.pendingYuan).toBe(100000); // 待审先占保额
  expect(ov.policies.property.policy.coverLeftYuan).toBe(4900000);
  expect(ov.claims.length).toBe(2);
  ev(g, 'riskmgmtV255Tick(221)'); // 审核到期真进现金
  expect(cash(g)).toBe(1079000);
  expect(J(g, 'riskmgmtOverview()').policies.property.policy.paidTotalYuan).toBe(100000);
});

test('理赔封顶保额：累计赔付不超过保额', () => {
  const g = newGame();
  ev(g, `GAME.state.stores.total = 1; GAME.mut.riskmgmt.buyInsurance('property');`);
  // 1 店：保费 2100，保额 500000，免赔 5000（v2.81 补登记绑出事记录）
  expect(cash(g)).toBe(997900);
  ev(g, `GAME.state.riskmgmt.incidents.push({ id: 'INC-A', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 205000, interruptionLossYuan: 0, totalLossYuan: 205000, paidYuan: 205000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' }); GAME.state.riskmgmt.incidents.push({ id: 'INC-B', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 305000, interruptionLossYuan: 0, totalLossYuan: 305000, paidYuan: 305000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' }); GAME.state.riskmgmt.incidents.push({ id: 'INC-C', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 55000, interruptionLossYuan: 0, totalLossYuan: 55000, paidYuan: 55000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const r1 = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-A-property', 205000, '火灾')`);
  expect(r1.payoutYuan).toBe(200000);
  const r2 = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-B-property', 305000, '火灾')`);
  expect(r2.payoutYuan).toBe(300000); // 待审先占保额，只剩 300000
  expect(cash(g)).toBe(997900); // 两笔都待审，审核期没到不进账
  const r3 = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-C-property', 55000, '火灾')`);
  expect(r3.payoutYuan).toBe(0); // 保额被待审占满
  expect(cash(g)).toBe(997900);
  ev(g, 'riskmgmtV255Tick(221)'); // 两笔待审到期进账
  expect(cash(g)).toBe(997900 + 500000);
});

test('到期提醒、续保不断保、到期失效后零赔付', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('property');`); // 到期第 578 天
  ev(g, 'riskmgmtV255Tick(547)');
  expect(ev(g, 'riskmgmtHTML()')).not.toContain('记得在到期前续保');
  ev(g, 'riskmgmtV255Tick(548)'); // 到期前 30 天提醒
  expect(ev(g, 'riskmgmtHTML()')).toContain('记得在到期前续保');
  expect(J(g, 'riskmgmtV255Tick(548)').changed).toBe(false); // 幂等
  ev(g, 'GAME.state.time.day = 548;');
  const r = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(r.ok).toBe(true);
  expect(r.renewed).toBe(true);
  expect(r.policy.endDay).toBe(578 + 365);
  expect(cash(g)).toBe(979000 - 21000);
  // 不续保的那类到期失效
  const g2 = newGame();
  ev(g2, `GAME.mut.riskmgmt.buyInsurance('interruption'); riskmgmtV255Tick(579);`);
  expect(J(g2, 'riskmgmtOverview()').policies.interruption.policy.status).toBe('已到期');
  ev(g, 'GAME.state.time.day = 579;');
  ev(g2, `GAME.state.riskmgmt.incidents.push({ id: 'INC-LATE', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 0, interruptionLossYuan: 100000, totalLossYuan: 100000, paidYuan: 100000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const late = J(g2, `GAME.mut.riskmgmt.fileClaim('interruption', 'INC-LATE-interruption', 100000, '停业')`);
  expect(late.ok).toBe(false);
  expect(late.payoutYuan).toBe(0);
  expect(late.reason).toContain('已经到期');
  expect(cash(g2)).toBe(993000);
});

test('现金不够整笔拒绝零副作用，门店数读不到拒绝不编规模', () => {
  const g = newGame();
  ev(g, 'GAME.state.money.cash = 10000;'); // 财产险保费要 21000
  const r = J(g, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够');
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(g)).toBe(10000);
  const d = J(g, `GAME.mut.riskmgmt.startDrill('foodsafety')`); // 演练要 25000
  expect(d.ok).toBe(false);
  expect(ev(g, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(cash(g)).toBe(10000);
  const g2 = newGame();
  ev(g2, 'GAME.state.stores = { total: 0, list: [] };');
  const r2 = J(g2, `GAME.mut.riskmgmt.buyInsurance('property')`);
  expect(r2.ok).toBe(false);
  expect(r2.reason).toContain('暂无');
  expect(ev(g2, 'GAME.state.riskmgmt')).toBeUndefined();
  expect(ev(g2, 'riskmgmtHTML()')).toContain('门店数眼下暂无');
});

test('演练真扣真耗时：没结束不算数，完成后出口打折、衰减需复演', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.riskmgmt.startDrill('foodsafety')`);
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(25000); // 20000 + 10 店 × 500
  expect(r.finishDay).toBe(217);
  expect(cash(g)).toBe(975000);
  expect(ev(g, 'riskmgmtMitigation("食安")')).toBe(0); // 还在演练
  const dup = J(g, `GAME.mut.riskmgmt.startDrill('foodsafety')`);
  expect(dup.ok).toBe(false);
  expect(cash(g)).toBe(975000);
  ev(g, 'riskmgmtV255Tick(216)');
  expect(ev(g, 'riskmgmtMitigation("foodsafety")')).toBe(0);
  ev(g, 'riskmgmtV255Tick(217)'); // 演练完成，能力 25 分
  expect(ev(g, 'riskmgmtMitigation("食安")')).toBeCloseTo(0.075, 10);
  expect(ev(g, 'riskmgmtMitigation("断供")')).toBe(0); // 没练过断供
  expect(J(g, 'riskmgmtV255Tick(217)').changed).toBe(false);
  // 衰减：满 30 天降 5 分（现算与 tick 一致）
  ev(g, 'GAME.state.time.day = 247;');
  expect(ev(g, 'riskmgmtMitigation("食安")')).toBeCloseTo(0.06, 10);
  ev(g, 'riskmgmtV255Tick(247)');
  expect(J(g, 'riskmgmtOverview()').drills.foodsafety.score).toBe(20);
  expect(ev(g, 'riskmgmtHTML()')).toContain('生疏');
  // 复演补回来：20 + 25 = 45 分
  ev(g, `GAME.mut.riskmgmt.startDrill('foodsafety'); riskmgmtV255Tick(250);`);
  expect(J(g, 'riskmgmtOverview()').drills.foodsafety.score).toBe(45);
  expect(J(g, 'riskmgmtOverview()').drills.foodsafety.count).toBe(2);
  expect(cash(g)).toBe(975000 - 25000);
});

test('出口封顶三成：练满也不过 0.30，无对应演练的类别恒 0', () => {
  const g = newGame();
  ev(g, 'GAME.state.money.cash = 5000000;');
  for (let i = 0; i < 5; i++) {
    const day = 214 + i * 3;
    ev(g, `GAME.state.time.day = ${day}; GAME.mut.riskmgmt.startDrill('supply');
      riskmgmtV255Tick(${day + 3});`);
  }
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.drills.supply.score).toBe(100); // 封顶 100 分
  expect(ov.drills.supply.count).toBe(5);
  expect(ev(g, 'riskmgmtMitigation("断供")')).toBeCloseTo(0.30, 10);
  expect(ev(g, 'riskmgmtMitigation("interruption")')).toBeCloseTo(0.30, 10);
  expect(ev(g, 'riskmgmtMitigation("火灾")')).toBe(0); // 财产险那类没有对应演练
  expect(ev(g, 'riskmgmtMitigation("不存在的类别")')).toBe(0);
});

test('旧档 restore 自愈：残缺字段补齐、坏行剔除，补齐后照常推进', () => {
  const g = newGame();
  ev(g, `GAME.state.riskmgmt = {
    policies: { property: { kind: 'property', coverYuan: 1000000, startDay: 214, endDay: 578 },
                bogus: { kind: 'bogus', coverYuan: 1 } },
    claims: [{ eventId: 'EV-OLD', kind: 'property', lossYuan: 10000, payoutYuan: 5000 },
             { kind: 'property' }, '坏行'],
    drills: { foodsafety: { score: 999, count: 2, lastDoneDay: 214, lastDecayDay: 214 },
              nope: { score: 10 } },
    log: '坏的' };`);
  expect(ev(g, 'riskmgmtRestore()')).toBe(true);
  const ov = J(g, 'riskmgmtOverview()');
  expect(ov.policies.property.policy.status).toBe('生效中');
  expect(ov.policies.property.policy.deductibleYuan).toBe(5000); // 补齐免赔
  expect(ov.claims.length).toBe(1);
  expect(ov.drills.foodsafety.score).toBe(100); // 超满分收回
  // 旧事件防重复仍然有效；新理赔照常真账
  expect(J(g, `GAME.mut.riskmgmt.fileClaim('property', 'EV-OLD', 10000, '火灾')`).ok).toBe(false);
  ev(g, `GAME.state.riskmgmt.incidents.push({ id: 'INC-NEW', day: 214, type: 'fire', label: '火灾', storeName: '行无疆·广州1店', city: '广州', propertyLossYuan: 15000, interruptionLossYuan: 0, totalLossYuan: 15000, paidYuan: 15000, arrearsYuan: 0, arrearsLeftYuan: 0, affectedDays: 3, untilDay: 217, claimEventIds: [], text: '' });`);
  const r = J(g, `GAME.mut.riskmgmt.fileClaim('property', 'INC-NEW-property', 15000, '火灾')`);
  expect(r.payoutYuan).toBe(10000);
  expect(cash(g)).toBe(1000000); // 待审未到账
  ev(g, 'riskmgmtV255Tick(221)');
  expect(cash(g)).toBe(1010000);
  ev(g, 'riskmgmtV255Tick(579)'); // 保单到期、演练能力衰减推进不报错
  expect(J(g, 'riskmgmtOverview()').policies.property.policy.status).toBe('已到期');
});

test('HTML 无禁词且按钮直调 GAME.mut.riskmgmt', () => {
  const g = newGame();
  ev(g, `GAME.mut.riskmgmt.buyInsurance('public');
    GAME.mut.riskmgmt.autoClaim({ eventKind: '食安', eventId: 'EV-H', lossYuan: 53000, source: '吃出异物安抚赔偿', requireCash: false });
    GAME.mut.riskmgmt.startDrill('public');`);
  const html = ev(g, 'riskmgmtHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('GAME.mut.riskmgmt.buyInsurance');
  expect(html).toContain('GAME.mut.riskmgmt.startDrill');
  expect(html).toContain('公众责任险预计赔 ¥50,000'); // 自动登记先待审
  expect(ev(g, 'typeof GAME.mut.riskmgmt.fileClaim')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.riskmgmt.mitigation')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.riskmgmtOverview')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.riskmgmtMap')).toBe('function');
});
