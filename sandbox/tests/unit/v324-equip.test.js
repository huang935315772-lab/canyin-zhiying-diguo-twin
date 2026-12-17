/* twin v3.24 · 门店设备维保与能耗账（equip-ops.js）：
 * 设备健康读门店真实店况/口碑/营收面积确定性演算（不造平行
 * 账），老板亲手三选一：巡检保养（真扣小额、健康回升、冷却）
 * / 大修换件（真扣大额、等天数完工、健康大回升）/ 节能改造
 * （真扣、之后水电节省按日真回账封顶、回本期明说）；设备太
 * 差故障折客只经 equipOpsTrafficFactor 一处出口封顶 0.92，
 * 没开始管之前恒 1 不追溯；开局零变化、拒绝零副作用、坏档
 * 清洗、旧档兼容。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 900000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  load(g, 'equip-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 200, health: 90, rating: 4.6,
      revenue: 8000, revTotal: 1000000, status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', area: 250, health: 80, rating: 4.2,
      revenue: 4000, revTotal: 500000, status: '营业中' },
    { id: 3, name: '行无疆·北京1店', city: '北京', area: 300, health: 38, rating: 3.8,
      revenue: 9000, revTotal: 600000, status: '营业中' }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.money.journal = [];`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    equipops: (GAME.state.cross && GAME.state.cross.equipops) || null })`);
}
const row = (g, id) => J(g, 'equipOpsView()').stores.find(r => r.storeId === id);

test('开局零变化：看设备卡不落键不动账，健康按真实店况手算一致，故障系数恒 1', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'equipOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.stores.length).toBe(3);
  // 广州1店：店况 90 + 口碑(4.6-4.2)×5=+2 − 生意强度(8000/200=40)磨损 2 + 店号种子 −1 = 89
  expect(row(g, 1).health).toBe(89);
  // 客村店：80 + 0 − 0 + 种子 1 = 81；北京1店：38 − 2 − 1 + 种子 3 = 38，排最前
  expect(row(g, 2).health).toBe(81);
  expect(v.stores[0].storeId).toBe(3);
  expect(v.stores[0].health).toBe(38);
  expect(v.faultCount).toBe(1);
  // 没开始管这摊事，设备再差也不折客
  expect(ev(g, 'equipOpsTrafficFactor(3)')).toBe(1);
  expect(row(g, 3).factor).toBe(1);
  // 三选一报价手算：保养 600+200×4， 大修 12000+300×45， 改造 5000+200×22
  expect(J(g, "equipOpsQuote(1, 'care')").cost).toBe(1400);
  expect(J(g, "equipOpsQuote(3, 'overhaul')").cost).toBe(25500);
  const rt = J(g, "equipOpsQuote(1, 'retrofit')");
  expect(rt.cost).toBe(9400);
  expect(rt.dailySave).toBe(106); // 水电 8000×6%=480，省 22% = 105.6 取整
  expect(rt.paybackDays).toBe(89); // 9400/106 向上取整，回本期明说
  expect(rt.capTotal).toBe(15040); // 累计省回封顶为成本 1.6 倍
  expect(rt.paybackTxt).toBe(ev(g, `fmtDate(${ev(g, 'gDay') + 89})`));
  const html = ev(g, 'equipOpsHTML()');
  expect(html).toContain('门店设备');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-eqo="overhaul|3"');
  expect(html).toContain('★ 推荐'); // 北京1店健康 38，推荐大修且不只靠颜色
  expect(J(g, 'equipOpsTick()')).toEqual({ savedCredited: 0, overhaulsDone: 0, faultWarned: 0 });
  expect(J(g, 'equipOpsKpis()').length).toBe(4);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.equipops')).toBeUndefined();
});

test('巡检保养：真扣小额、健康回升、冷却内拒绝零副作用，磨损按日走', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, "equipOpsDo(1, 'care', {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1400);
  expect(r.healthNow).toBe(89);
  expect(r.healthAfter).toBe(92); // 回升 (100-89)×22%≈2，保底 3 点
  expect(cash(g)).toBe(cash0 - 1400);
  expect(row(g, 1).health).toBe(92);
  // 冷却内再办拒绝，一分不动
  const before = snap(g);
  const again = J(g, "equipOpsDo(1, 'care', {})");
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('刚巡检保养过');
  expect(snap(g)).toEqual(before);
  // 14 天后冷却过，健康按日磨损 0.15×14=2.1
  adv(g, 14);
  expect(row(g, 1).health).toBe(89.9);
  expect(J(g, "equipOpsQuote(1, 'care')").can).toBe(true);
  expect(J(g, 'equipOpsView()').stats.care).toBe(1);
});

test('大修换件：真扣大额、等天数完工才抬健康，施工中别的事办不了', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, "equipOpsDo(3, 'overhaul', {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(25500);
  expect(r.days).toBe(5); // 300 平米：3 + 300/150
  expect(r.gain).toBe(34); // (100-38)×55% ≈ 34
  expect(cash(g)).toBe(cash0 - 25500);
  // 开始管了，北京1店健康 38 故障折客：1-(60-38)×0.2% = 0.956
  expect(ev(g, 'equipOpsTrafficFactor(3)')).toBe(0.956);
  expect(ev(g, 'equipOpsTrafficFactor(1)')).toBe(1); // 健康好的店不折
  // 施工中保养/改造/再大修都办不了，拒绝零副作用
  const before = snap(g);
  for (const mode of ['care', 'overhaul', 'retrofit']) {
    const x = J(g, `equipOpsDo(3, '${mode}', {})`);
    expect(x.ok).toBe(false);
    expect(x.msg).toContain('大修还没完工');
  }
  expect(snap(g)).toEqual(before);
  // 没到完工日健康不抬；到了完工日日界记完工、健康大回升
  adv(g, 4);
  expect(J(g, 'equipOpsTick()').overhaulsDone).toBe(0);
  expect(row(g, 3).health).toBeLessThan(40);
  adv(g, 1);
  expect(J(g, 'equipOpsTick()').overhaulsDone).toBe(1);
  expect(row(g, 3).health).toBe(71.3); // 38 − 磨损 0.15×5 + 34
  expect(ev(g, 'equipOpsTrafficFactor(3)')).toBe(1);
  expect(J(g, 'equipOpsTick()').overhaulsDone).toBe(0); // 重复调不重复完工
  expect(J(g, 'equipOpsView()').log[0].text).toContain('大修换件完工');
});

test('节能改造：真扣、按日真回账不重复结、封顶到顶结清后可再办一轮', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, "equipOpsDo(1, 'retrofit', {})");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(9400);
  expect(r.dailySave).toBe(106);
  expect(r.paybackDays).toBe(89);
  expect(r.msg).toContain('89 天回本');
  expect(cash(g)).toBe(cash0 - 9400);
  expect(row(g, 1).health).toBe(93); // 新节能设备顺带抬 4 点
  // 改造进行中再办一轮拒绝零副作用
  const before = snap(g);
  expect(J(g, "equipOpsDo(1, 'retrofit', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  // 当天不省，10 天后按日回账 106×10，重复调不重复结
  expect(J(g, 'equipOpsTick()').savedCredited).toBe(0);
  adv(g, 10);
  expect(J(g, 'equipOpsTick()').savedCredited).toBe(1060);
  expect(cash(g)).toBe(cash0 - 9400 + 1060);
  expect(J(g, 'equipOpsTick()').savedCredited).toBe(0);
  expect(cash(g)).toBe(cash0 - 9400 + 1060);
  // 快进到封顶：累计省回只到 15,040 为止，多一天也不多给
  adv(g, 300);
  expect(J(g, 'equipOpsTick()').savedCredited).toBe(15040 - 1060);
  expect(cash(g)).toBe(cash0 - 9400 + 15040);
  expect(row(g, 1).retrofit.done).toBe(true);
  expect(row(g, 1).retrofit.savedTotal).toBe(15040);
  adv(g, 30);
  expect(J(g, 'equipOpsTick()').savedCredited).toBe(0);
  expect(J(g, "equipOpsQuote(1, 'retrofit')").can).toBe(true); // 结清后可再办一轮
  const v = J(g, 'equipOpsView()');
  expect(v.stats.savedTotal).toBe(15040);
  expect(v.log.some(x => x.text.includes('省满封顶'))).toBe(true);
});

test('故障系数：开始管之后才生效不追溯，0.92 封底，关店与坏店号恒 1', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list.push({ id: 4, name: '行无疆·深圳1店', city: '深圳',
    area: 200, health: 5, rating: 3.0, revenue: 2000, revTotal: 100000, status: '营业中' });`);
  expect(row(g, 4).health).toBe(8); // 店况极差，健康演算下限 8
  expect(ev(g, 'equipOpsTrafficFactor(4)')).toBe(1); // 没开始管恒 1
  const today = ev(g, 'gDay');
  expect(J(g, "equipOpsDo(1, 'care', {})").ok).toBe(true); // 办第一件，开始管这摊事
  expect(ev(g, 'equipOpsTrafficFactor(4)')).toBe(0.92); // 封底，只折 8%
  expect(ev(g, `equipOpsTrafficFactor(4, ${today - 1})`)).toBe(1); // 之前的账不追溯
  expect(ev(g, 'equipOpsTrafficFactor(3)')).toBe(0.956);
  expect(ev(g, 'equipOpsTrafficFactor(999)')).toBe(1);
  expect(ev(g, 'equipOpsTrafficFactor(null)')).toBe(1);
  expect(ev(g, "equipOpsTrafficFactor('__proto__')")).toBe(1);
  ev(g, "GAME.state.stores.list[3].status = '已关店';");
  expect(ev(g, 'equipOpsTrafficFactor(4)')).toBe(1); // 关了的店不折客
  // 设备太差日界提醒一次，重复调不重复提醒
  expect(J(g, 'equipOpsTick()').faultWarned).toBe(1); // 只剩北京1店在营业且太差
  expect(J(g, 'equipOpsTick()').faultWarned).toBe(0);
});

test('现金不够与大额门被拦：一分不动、不落键；创始人确认后放行真扣', () => {
  const g = fresh(1000);
  const before = snap(g);
  const r = J(g, "equipOpsDo(3, 'overhaul', {})");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.equipops')).toBeUndefined();

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, "equipOpsDo(3, 'overhaul', {})");
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const ok = J(g2, "equipOpsDo(3, 'overhaul', { founderConfirmed: true })");
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(900000 - 25500);
});

test('不值得办与坏输入拒绝零副作用：健康好不保养不大修，关店不办', () => {
  const g = fresh();
  ev(g, "GAME.state.stores.list[1].status = '已关店';");
  const before = snap(g);
  expect(J(g, "equipOpsDo(1, 'overhaul', {})").ok).toBe(false); // 健康 89 不值大修
  expect(J(g, "equipOpsDo(2, 'care', {})").ok).toBe(false); // 关店不办
  expect(J(g, "equipOpsDo('__proto__', 'care', {})").ok).toBe(false);
  expect(J(g, "equipOpsDo(1, '凑合用', {})").ok).toBe(false);
  expect(J(g, "equipOpsDo(999, 'care', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.equipops')).toBeUndefined();
  expect(J(g, 'equipOpsView()').stores.length).toBe(2); // 只摆营业门店
});

test('坏档清洗与旧档兼容：原型键/天文数/假大修假改造收回界内', () => {
  const g = fresh();
  ev(g, `equipOpsRestore(JSON.parse('{"v":9,"seq":1e9,"engagedDay":214,"stores":{' +
    '"__proto__":{"health":1},' +
    '"1":{"health":999,"healthDay":214,"lastCareDay":214,' +
    '"overhaul":{"startDay":214,"doneDay":999999,"gain":999,"cost":1e12},' +
    '"retrofit":{"day":214,"cost":9400,"dailySave":99999,"capTotal":1e12,"savedTotal":1e12,"lastSettleDay":214,"paybackDays":89}}},' +
    '"stats":{"savedTotal":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.equipops');
  expect(Object.keys(st.stores)).toEqual(['1']);
  expect(st.stores['1'].health).toBe(98); // 天文数钳回健康上限
  expect(st.stores['1'].overhaul.gain).toBe(35); // 假大修回升钳回上限
  expect(st.stores['1'].overhaul.doneDay).toBeLessThanOrEqual(244);
  expect(st.stores['1'].retrofit.dailySave).toBe(200); // 单日节省钳回封顶
  expect(st.stores['1'].retrofit.capTotal).toBe(15040); // 累计封顶钳回成本 1.6 倍
  expect(st.stores['1'].retrofit.savedTotal).toBe(15040);
  expect(st.stores['1'].retrofit.done).toBe(1);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'equipOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.equipops')).toBeUndefined();
  expect(J(g, 'equipOpsView()').engaged).toBe(false);
  expect(ev(g, 'equipOpsHTML()')).toContain('门店设备');
});

test('文案只写游戏世界的事：设备卡摆清健康花费回本，不出现实现说法与裸天数', () => {
  const g = fresh();
  expect(J(g, "equipOpsDo(1, 'retrofit', {})").ok).toBe(true);
  const html = ev(g, 'equipOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('行无疆·北京1店');
  expect(html).toContain('随时停摆');
  expect(html).toContain('一天省约 ¥106');
  expect(html).toContain('回本约在');
  expect(html).toContain('aria-pressed="false"');
  expect(html).toContain('data-eqo=');
});
