/* twin v2.61 · 战略执行追踪：
 * 决议与三年规划目标定责任人（真实部门负责人，读不到标暂无）、
 * 每 90 天季度节点对真实账目算进度与偏差分档、严重偏离亲手
 * 处置（追加投入真扣/调整目标留痕/更换责任人）、季度考核
 * 评分留档与达标奖金真扣；默认开局零变化、旧档懒补齐。 */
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

function newGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'summit.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};`);
  return g;
}
/* 责任人名单读 harness 载入的真实部门表（hq.js 负责人 +
 * wb.js 副职），不另造人。 */
function injectDepts(g) {}
/* 账目样本：2026 年营收 6000万/利润 600万；2027 年初两月
 * 营收 1800万/利润 180万；口碑两家店均分 75；门店 68 家。 */
function injectBooks(g) {
  ev(g, `finLedgerMonths = function (year) {
    if (year === 2026) return [{ ym: '2026-12', revC: 6000000000, netC: 600000000, days: 365 }];
    if (year === 2027) return [{ ym: '2027-02', revC: 1800000000, netC: 180000000, days: 59 }];
    return [];
  };
  GAME.state.customers = { rep: {
    1: { '上班族': 80, '学生': 70 }, 2: { '上班族': 90, '家庭': 60 } } };
  GAME.state.stores.total = 68;`);
}

test('零变化：没办峰会没定规划不落键，名单与账目读不到标暂无不编人编数', () => {
  const g = newGame();
  const ov = J(g, 'summitOverview()');
  expect(ov.tracking.items).toEqual([]);
  expect(ov.tracking.owners.length).toBeGreaterThan(0); // 名单只读现算，不落键
  expect(ov.tracking.checkpoints).toEqual([]);
  const html = ev(g, 'summitHTML()');
  expect(html).toContain('决议与目标追踪');
  expect(html).toContain('眼下还没有要追踪的决议或规划目标');
  expect(J(g, 'summitV260Tick(500)').changed).toBe(false);
  expect(ev(g, 'GAME.state.summit')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
  // 无效动作不落键不动钱
  for (const code of [
      `GAME.mut.summit.assignTrackOwner('plan-2027', 'dept:ops')`,
      `GAME.mut.summit.addResolution({ title: '', metric: 'rev', target: 100 })`,
      `GAME.mut.summit.addResolution({ title: '冲营收', metric: 'rev', target: 0 })`,
      `GAME.mut.summit.runQuarterCheck('res-9')`,
      `GAME.mut.summit.trackInvest('res-9', 100000)`,
      `GAME.mut.summit.payTrackBonus('asm-9')`]) {
    expect(J(g, code).ok, code).toBe(false);
    expect(ev(g, 'GAME.state.summit')).toBeUndefined();
    expect(cash(g)).toBe(5000000);
  }
  // 立决议没定责任人：标暂无，不编人；名单外的人指定不了
  const r = J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 90 家', metric: 'stores', target: 90 })`);
  expect(r.ok).toBe(true);
  expect(r.owner).toBeNull();
  expect(r.text).toContain('责任人暂无');
  const no = J(g, `GAME.mut.summit.assignTrackOwner('${r.resolution.id}', 'dept:ghost')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('名单里没有这个人');
  const prog = J(g, `GAME.sel.summitTrackProgress('${r.resolution.id}')`);
  expect(prog.owner).toBeNull();
  expect(prog.text).toContain('责任人暂无');
});

test('责任人：从真实部门负责人里选，名单外的人指定不了', () => {
  const g = newGame();
  injectDepts(g); injectBooks(g);
  const owners = J(g, 'GAME.sel.summitTrackOwners()');
  const byId = Object.fromEntries(owners.map(o => [o.id, o]));
  expect(byId['dept:ops']).toMatchObject({ name: '王建国', deptName: '运营管理中心' });
  expect(byId['dept:ops:vp'].name).toBe('李秀英');
  expect(byId['dept:fin']).toMatchObject({ name: '郑会计', deptName: '财务管理中心' });
  expect(byId['dept:str']).toMatchObject({ name: '沈亦舟', deptName: '战略数据中心' });
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  const bad = J(g, `GAME.mut.summit.assignTrackOwner('plan-2027', 'dept:ghost')`);
  expect(bad.ok).toBe(false);
  expect(J(g, `summitTrackProgress('plan-2027')`).owner).toBeNull();
  const ok = J(g, `GAME.mut.summit.assignTrackOwner('plan-2027', 'dept:ops')`);
  expect(ok.ok).toBe(true);
  expect(ok.text).toContain('王建国');
  expect(J(g, `summitTrackProgress('plan-2027')`).owner.name).toBe('王建国');
  // 未来年份还没到，不提前追踪
  expect(J(g, `GAME.mut.summit.runQuarterCheck('plan-2028')`).ok).toBe(false);
});

test('偏差分档：正常/留意/严重偏离，依据数字明示，账暂无不判定', () => {
  const g = newGame();
  injectDepts(g); injectBooks(g);
  // 三条门店决议，180 天了结；90 天后应到进度 50%，实际 68 家
  const ids = [100, 170, 300].map(t =>
    J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 ${t} 家', metric: 'stores',
      target: ${t}, dueInDays: 180, ownerId: 'dept:ops' })`).resolution.id);
  ev(g, 'GAME.state.time.day = 214 + 90;');
  const bands = ids.map(id => J(g, `summitTrackProgress('${id}')`));
  expect(bands.map(p => p.band)).toEqual(['正常', '留意', '严重偏离']);
  expect(bands[0]).toMatchObject({ done: 0.68, expected: 0.5, dev: 0.18 });
  expect(bands[1].dev).toBeCloseTo(-0.1, 3);
  expect(bands[2].dev).toBeCloseTo(-0.273, 3);
  expect(bands[2].text).toContain('门店目标 300 家，实际 68 家');
  expect(bands[2].text).toContain('落后 27 个百分点');
  expect(bands[2].text).toContain('严重偏离');
  // 营收决议但账目读不到：标暂无，季度节点到了也不下判定、不落档
  const g2 = newGame();
  injectDepts(g2);
  const r = J(g2, `GAME.mut.summit.addResolution({ title: '营收冲一亿', metric: 'rev',
    target: 100000000, dueInDays: 180, ownerId: 'dept:fin' })`);
  ev(g2, 'GAME.state.time.day = 214 + 90;');
  const prog = J(g2, `summitTrackProgress('${r.resolution.id}')`);
  expect(prog).toMatchObject({ done: null, band: '账目暂无', quarterDue: true });
  expect(prog.text).toContain('实际 暂无');
  const no = J(g2, `GAME.mut.summit.runQuarterCheck('${r.resolution.id}')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('暂无');
  expect(J(g2, 'summitTrackingOverview()').checkpoints).toEqual([]);
});

test('季度节点：90 天一追踪，规划目标达标评分留档、奖金真扣、不重复追踪', () => {
  const g = newGame();
  injectDepts(g); injectBooks(g);
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  J(g, `GAME.mut.summit.assignTrackOwner('plan-2027', 'dept:ops')`);
  const before = cash(g);
  // 节点没到：拒绝，什么都不落
  const early = J(g, `GAME.mut.summit.runQuarterCheck('plan-2027')`);
  expect(early.ok).toBe(false);
  expect(early.reason).toContain('还没到');
  expect(J(g, 'summitTrackingOverview()').checkpoints).toEqual([]);
  // 第 304 天（2027 年 3 月初）：营收实际 1800万/目标 7000万，
  // 门店 68/78 家，应到进度约 17%，判定正常
  ev(g, 'GAME.state.time.day = 214 + 90;');
  const prog = J(g, `summitTrackProgress('plan-2027')`);
  expect(prog).toMatchObject({ band: '正常', quarterDue: true, nextDueDay: 304 });
  expect(prog.text).toContain('营收目标 ¥70,000,000，实际 ¥18,000,000');
  const chk = J(g, `GAME.mut.summit.runQuarterCheck('plan-2027')`);
  expect(chk.ok).toBe(true);
  expect(chk.checkpoint).toMatchObject({ quarterNo: 1, band: '正常' });
  expect(chk.assessment).toMatchObject({ met: true, bonusStatus: '已发', bonusYuan: 50000 });
  expect(chk.assessment.owner.name).toBe('王建国');
  expect(chk.assessment.score).toBeGreaterThanOrEqual(85);
  expect(chk.bonusPaidYuan).toBe(50000);
  expect(cash(g)).toBe(before - 50000);
  // 同一季不重复追踪、不重复发奖金
  expect(J(g, `GAME.mut.summit.runQuarterCheck('plan-2027')`).ok).toBe(false);
  expect(cash(g)).toBe(before - 50000);
  expect(J(g, 'summitTrackingOverview()').assessments.length).toBe(1);
  expect(J(g, `summitTrackProgress('plan-2027')`).nextDueDay).toBe(394);
});

test('考核：未达标不发奖金并明示影响；达标现金不够记待发、补发真扣', () => {
  const g = newGame();
  injectDepts(g); injectBooks(g);
  const severe = J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 300 家',
    metric: 'stores', target: 300, dueInDays: 180, ownerId: 'dept:ops' })`).resolution.id;
  const good = J(g, `GAME.mut.summit.addResolution({ title: '口碑做回 80 分',
    metric: 'reputation', target: 80, dueInDays: 360, ownerId: 'dept:str' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 214 + 90; GAME.state.money.cash = 40000;');
  const chk = J(g, `GAME.mut.summit.runQuarterCheck('${severe}')`);
  expect(chk.ok).toBe(true);
  expect(chk.assessment).toMatchObject({ met: false, bonusStatus: '不发', bonusYuan: 0 });
  expect(chk.assessment.score).toBeLessThan(60);
  expect(chk.assessment.perfNote).toContain('不发奖金');
  expect(chk.assessment.perfNote).toContain('不与既有奖金、绩效重复计算');
  expect(cash(g)).toBe(40000);
  // 达标但现金不够发奖金：评分照记，奖金待发，现金不动
  const chk2 = J(g, `GAME.mut.summit.runQuarterCheck('${good}')`);
  expect(chk2.ok).toBe(true);
  expect(chk2.assessment).toMatchObject({ met: true, bonusStatus: '待发', bonusYuan: 50000 });
  expect(chk2.bonusPaidYuan).toBe(0);
  expect(cash(g)).toBe(40000);
  // 现金不够补发：整笔拒绝零副作用
  const no = J(g, `GAME.mut.summit.payTrackBonus('${chk2.assessment.id}')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(cash(g)).toBe(40000);
  expect(J(g, 'summitTrackingOverview()').pendingBonuses.length).toBe(1);
  // 现金宽裕后补发真扣，重复补发拒绝
  ev(g, 'GAME.state.money.cash = 200000;');
  const paid = J(g, `GAME.mut.summit.payTrackBonus('${chk2.assessment.id}')`);
  expect(paid.ok).toBe(true);
  expect(cash(g)).toBe(150000);
  expect(J(g, `GAME.mut.summit.payTrackBonus('${chk2.assessment.id}')`).ok).toBe(false);
  expect(cash(g)).toBe(150000);
});

test('严重偏离处置：追加投入真扣/现金不够零副作用、换人留痕、调目标留痕', () => {
  const g = newGame();
  injectDepts(g); injectBooks(g);
  const id = J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 300 家',
    metric: 'stores', target: 300, dueInDays: 180, ownerId: 'dept:ops' })`).resolution.id;
  const fine = J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 100 家',
    metric: 'stores', target: 100, dueInDays: 180, ownerId: 'dept:fin' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 214 + 90;');
  // 没到严重偏离不处置
  expect(J(g, `GAME.mut.summit.trackInvest('${fine}', 100000)`).ok).toBe(false);
  expect(cash(g)).toBe(5000000);
  // 现金不够追加投入：整笔拒绝，台账与现金零副作用
  ev(g, 'GAME.state.money.cash = 100000;');
  const no = J(g, `GAME.mut.summit.trackInvest('${id}', 200000, '加开新店')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(cash(g)).toBe(100000);
  expect(J(g, 'summitTrackingOverview()').disposals).toEqual([]);
  // 追加投入真扣并留痕
  ev(g, 'GAME.state.money.cash = 1000000;');
  const inv = J(g, `GAME.mut.summit.trackInvest('${id}', 200000, '加开新店')`);
  expect(inv.ok).toBe(true);
  expect(cash(g)).toBe(800000);
  expect(inv.text).toContain('追加投入 ¥200,000');
  // 更换责任人留痕，旧人考核记录不抹
  const rep = J(g, `GAME.mut.summit.trackReplaceOwner('${id}', 'dept:str', '换人盯开店')`);
  expect(rep.ok).toBe(true);
  expect(rep.before.name).toBe('王建国');
  expect(rep.owner.name).toBe('沈亦舟');
  expect(J(g, `summitTrackProgress('${id}')`).owner.name).toBe('沈亦舟');
  // 调整目标留痕：300 家改 120 家，旧目标在记录里
  const adj = J(g, `GAME.mut.summit.trackAdjustTarget('${id}', { target: 120 }, '先站稳再铺开')`);
  expect(adj.ok).toBe(true);
  expect(adj.adjustment.changes).toEqual([
    { key: 'stores', label: '决议目标', from: 300, to: 120 }]);
  expect(adj.text).toContain('由 300 改为 120');
  expect(J(g, `summitTrackProgress('${id}')`).targets.stores).toBe(120);
  const tr = J(g, 'summitTrackingOverview()');
  expect(tr.disposals.map(d => d.kind)).toEqual(['追加投入', '更换责任人', '调整目标']);
  expect(cash(g)).toBe(800000);
});

test('规划目标严重偏离可调目标：改的是规划本身并留痕', () => {
  const g = newGame();
  injectDepts(g);
  // 家底读不到按三等分：2027 年营收目标 3000万；实际只有 100万
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000 })');
  J(g, `GAME.mut.summit.assignTrackOwner('plan-2027', 'dept:fin')`);
  ev(g, `finLedgerMonths = function (year) {
      return year === 2027 ? [{ ym: '2027-06', revC: 100000000, netC: 0, days: 180 }] : []; };
    GAME.state.time.day = 214 + 270;`); // 2027 年 8 月底，应到进度约 66%
  const prog = J(g, `summitTrackProgress('plan-2027')`);
  expect(prog.band).toBe('严重偏离');
  const adj = J(g, `GAME.mut.summit.trackAdjustTarget('plan-2027',
    { revYuan: 20000000 }, '租金涨得比预期快')`);
  expect(adj.ok).toBe(true);
  expect(adj.adjustment.changes[0]).toMatchObject({ from: 30000000, to: 20000000 });
  expect(J(g, 'summitOverview()').plan.years[0].revTargetYuan).toBe(20000000);
  expect(J(g, 'summitOverview()').plan.years[2].revTargetYuan).toBe(90000000);
});

test('tick 提醒季度节点与严重偏离，幂等且不扣钱', () => {
  const g = newGame();
  injectDepts(g); injectBooks(g);
  J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 300 家', metric: 'stores',
    target: 300, dueInDays: 180, ownerId: 'dept:ops' })`);
  const before = cash(g);
  const t1 = J(g, 'summitV260Tick(214 + 90)');
  expect(t1.changed).toBe(true);
  const log = J(g, 'summitOverview()').log.map(e => e.text).join('\n');
  expect(log).toContain('到季度追踪的日子了');
  expect(log).toContain('严重偏离');
  expect(cash(g)).toBe(before);
  const len = J(g, 'summitOverview()').log.length;
  expect(J(g, 'summitV260Tick(214 + 90)').changed).toBe(false);
  expect(J(g, 'summitOverview()').log.length).toBe(len);
});

test('旧档懒补齐：没有追踪台账的 summit 自愈，规划与记录不丢', () => {
  const g = newGame();
  injectDepts(g); injectBooks(g);
  ev(g, `GAME.state.summit = {
    reviews: [{ year: 2026, day: 214, minutes: '旧纪要' }],
    plan: { setDay: 214, years: [
      { year: 2027, revTargetYuan: 70000000, storeTarget: 78 },
      { year: 2028, revTargetYuan: 80000000, storeTarget: 88 },
      { year: 2029, revTargetYuan: 90000000, storeTarget: 98 }] },
    brandAudits: [] };`);
  expect(ev(g, 'summitRestore()')).toBe(true);
  const ov = J(g, 'summitOverview()');
  expect(ov.reviews.length).toBe(1);
  expect(ov.plan.years.length).toBe(3);
  expect(ov.tracking.items.map(i => i.itemId))
    .toEqual(['plan-2027', 'plan-2028', 'plan-2029']);
  expect(ov.tracking.items[0].owner).toBeNull();
  expect(J(g, `GAME.mut.summit.assignTrackOwner('plan-2027', 'dept:ops')`).ok).toBe(true);
  // 残缺追踪字段也自愈，不串档不重放
  ev(g, `GAME.state.summit.tracking = { owners: { 'plan-2027': { name: '李秀英' }, bad: 1 },
    resolutions: [{ id: 'res-1', title: '旧决议', metric: 'stores', target: 90 },
      { id: '', title: '坏决议', metric: 'stores', target: 90 }],
    checkpoints: '乱写的', assessments: [{ itemId: 'res-1', day: 214 }] };`);
  expect(ev(g, 'summitRestore()')).toBe(true);
  const tr = J(g, 'summitTrackingOverview()');
  expect(tr.items.some(i => i.itemId === 'res-1')).toBe(true);
  expect(tr.checkpoints).toEqual([]);
  expect(tr.assessments.length).toBe(1);
});

test('界面：追踪按钮齐全，无禁词，入口可达', () => {
  const g = newGame();
  injectDepts(g); injectBooks(g);
  J(g, 'GAME.mut.summit.setPlan({ revYuan: 90000000, stores: 98 })');
  const id = J(g, `GAME.mut.summit.addResolution({ title: '门店冲到 300 家',
    metric: 'stores', target: 300, dueInDays: 180, ownerId: 'dept:ops' })`).resolution.id;
  ev(g, 'GAME.state.time.day = 214 + 90;');
  J(g, `GAME.mut.summit.runQuarterCheck('${id}')`);
  const html = ev(g, 'summitHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('决议与目标追踪');
  expect(html).toContain('严重偏离');
  expect(html).toContain('GAME.mut.summit.assignTrackOwner(');
  expect(html).toContain('GAME.mut.summit.addResolution(');
  expect(html).toContain('GAME.mut.summit.runQuarterCheck(');
  expect(html).toContain('summitTrackInvestUI('); // v2.66 大事拦截：按钮先经亲手确认入口再调 trackInvest
  expect(html).toContain('GAME.mut.summit.trackAdjustTarget(');
  expect(html).toContain('GAME.mut.summit.trackReplaceOwner(');
  expect(html).toContain('季度考核台账');
  for (const fn of ['assignTrackOwner', 'addResolution', 'runQuarterCheck',
      'payTrackBonus', 'trackInvest', 'trackAdjustTarget', 'trackReplaceOwner']) {
    expect(ev(g, `typeof GAME.mut.summit.${fn}`), fn).toBe('function');
  }
  for (const fn of ['summitTrackingOverview', 'summitTrackProgress', 'summitTrackOwners']) {
    expect(ev(g, `typeof GAME.sel.${fn}`), fn).toBe('function');
  }
});
