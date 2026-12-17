/* twin v3.11 A 组（运营管理中心按真实连锁餐饮督导巡店校准）：
 * 督导编制与真名单读运营督导岗位表，一人一天一家；排期按门
 * 店营业额/评分/近 30 天投诉定频次；巡店查服务/出品/卫生
 * 陈列/排班考勤/现金收银五项，分数读门店真实数据演算；低
 * 分项开整改单落店长、限期、开改花钱、报改完、复查销项或
 * 升级；总分挂店长绩效封顶，健康分只在整改逾期一处出口扣
 * 且不与食安问题单双计；巡店/整改/复查费真扣公司现金进大
 * 事聚合口径，被拦零副作用；开局只看排期零变化，坏数据清
 * 洗。加载顺序同 twin（harness）。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const health = (g, id) => ev(g, `GAME.state.stores.list.find(s => s.id === ${id}).health`);
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\s*\d+\s*天/;

function fresh(cashAmt = 500000) {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  const mgrName = ev(g, `EMP.find(e => e.dept === 'ops' && e.slot === '店长教练').name`);
  const mgr2 = ev(g, `EMP.filter(e => e.dept === 'ops' && e.slot === '店长教练')[1].name`);
  ev(g, `GAME.state.money.cash = ${cashAmt};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', revenue: 9000, health: 55,
        rating: 3.8, todayCust: 300, staff: 10, mgr: ${JSON.stringify(mgrName)}, status: '营业中' },
      { id: 2, name: '行无疆·上海1店', city: '上海', revenue: 12000, health: 92,
        rating: 4.6, todayCust: 300, staff: 14, mgr: ${JSON.stringify(mgr2)}, status: '营业中' },
      { id: 3, name: '行无疆·杭州1店', city: '杭州', revenue: 4000, health: 91,
        rating: 4.7, todayCust: 120, staff: 10, mgr: '外聘店长', status: '营业中' },
    ];
    GAME.state.customers = { complaints: [
      { id: 'C1', day: 210, storeId: 1, kind: '服务差评', handled: false },
      { id: 'C2', day: 211, storeId: 1, kind: '出餐太慢', handled: false },
      { id: 'C3', day: 212, storeId: 1, kind: '菜品口味', handled: false },
      { id: 'C4', day: 213, storeId: 1, kind: '卫生投诉', handled: false },
      { id: 'C5', day: 200, storeId: 1, kind: '服务差评', handled: true },
      { id: 'C6', day: 180, storeId: 1, kind: '服务差评', handled: false },
    ] };`);
  return { g, mgrName, mgr2 };
}
function advance(g, days) {
  ev(g, `GAME.state.time.day += ${days};`); // gDay 是同一日子的代理，只推一处
}
const planOf = (g, id) => J(g, 'opsPatrolInfo()').plan.find(p => p.storeId === id);

test('开局零变化：只看名单排期与页面不扣钱不扣分不落账，频次按营业额评分投诉定', () => {
  const { g } = fresh();
  const cash0 = cash(g);
  const info = J(g, 'opsPatrolInfo()');
  expect(info.ok).toBe(true);
  expect(info.dateText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(info.supervisorQuota).toBe(8); // 运营督导编制
  expect(info.supervisors).toBeGreaterThanOrEqual(1);
  expect(info.roster.length).toBe(info.supervisors); // 真名单与在岗数对上
  expect(info.rosterText).toContain(info.roster[0].name);
  expect(info.capacityToday).toBe(info.supervisors); // 一人一天一家
  expect(info.usedToday).toBe(0);
  expect(info.monthlyCapacity).toBe(info.supervisors * 22);
  // 评分 3.8 + 近30天投诉5起 = 重点店两周一查；营业额1.2万 = 每月一查；其余一个半月
  expect(planOf(g, 1)).toMatchObject({ tier: 'focus', freqDays: 14, complaints30: 5, unhandled: 4, dueInDays: 0 });
  expect(planOf(g, 2)).toMatchObject({ tier: 'monthly', freqDays: 30 });
  expect(planOf(g, 3)).toMatchObject({ tier: 'normal', freqDays: 45 });
  expect(info.fixes).toEqual([]);
  const html = ev(g, 'opsPatrolHTML()');
  for (const t of ['督导巡店', '一人一天跑一家', '待整改清单', '派督导', info.roster[0].name]) {
    expect(html).toContain(t);
  }
  expect(html).not.toMatch(ARCH);
  expect(cash(g)).toBe(cash0);
  expect(health(g, 1)).toBe(55);
  expect(ev(g, 'GAME.state.cross.opsPatrol')).toBeUndefined(); // 只看不落账
});

test('派督导五项真打分、低分项开整改单落店长定期限，巡店本身不扣健康分', () => {
  const { g, mgrName } = fresh();
  const cash0 = cash(g);
  const perf0 = ev(g, `EMP.find(e => e.name === ${JSON.stringify(mgrName)}).perf`);
  const r = J(g, 'opsPatrolDispatch(1)');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(800);
  expect(cash(g)).toBe(cash0 - 800);
  expect(r.record.items.map(i => i.name)).toEqual(['服务', '出品', '卫生陈列', '排班考勤', '现金收银']);
  const item = n => r.record.items.find(i => i.name === n);
  expect(item('服务').score).toBeLessThan(60); // 评分3.8 + 4起没跟进投诉
  expect(item('服务').basis).toContain('近 30 天投诉 5 起');
  expect(item('卫生陈列').score).toBeLessThan(60); // 健康55
  expect(item('现金收银').score).toBeGreaterThanOrEqual(75); // 人均30元对得上
  expect(r.record.supervisor).toBe(J(g, 'opsPatrolInfo()').roster[0].name);
  // 低分项逐项开单：严重限3天、一般限7天，责任人是店长
  expect(r.fixes.length).toBeGreaterThanOrEqual(3);
  for (const f of r.fixes) {
    expect(f.owner).toBe(mgrName + '（店长）');
    expect(f.status).toBe('待整改');
    expect(f.dueDay).toBe(214 + (f.level === '严重' ? 3 : 7));
    expect(f.dueText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  }
  expect(r.fixes.some(f => f.item === '卫生陈列' && f.level === '严重')).toBe(true);
  // 单一出口：打分本身不扣健康分；总分低，店长绩效真扣
  expect(health(g, 1)).toBe(55);
  expect(r.perfDelta).toBeLessThan(0);
  expect(ev(g, `EMP.find(e => e.name === ${JSON.stringify(mgrName)}).perf`)).toBe(perf0 + r.perfDelta);
  // 查过的店下次按重点店频次排；同店同日再派拒绝零副作用
  expect(planOf(g, 1)).toMatchObject({ dueInDays: 14, canDispatch: false });
  const dup = J(g, 'opsPatrolDispatch(1)');
  expect(dup.ok).toBe(false);
  expect(J(g, 'opsPatrolDispatch(999)').ok).toBe(false);
  expect(cash(g)).toBe(cash0 - 800);
  const html = ev(g, 'opsPatrolHTML()');
  expect(html).toContain('待整改清单');
  expect(html).toContain('催整改 · 开改');
  expect(html).not.toMatch(ARCH);
});

test('好店五项过关不开单、店长绩效加分；排班名单缺口真扣排班分', () => {
  const { g, mgr2 } = fresh();
  const perf0 = ev(g, `EMP.find(e => e.name === ${JSON.stringify(mgr2)}).perf`);
  const r = J(g, 'opsPatrolDispatch(2)');
  expect(r.ok).toBe(true);
  expect(r.record.total).toBeGreaterThanOrEqual(85);
  expect(r.fixes).toEqual([]);
  expect(r.perfDelta).toBeGreaterThan(0);
  expect(ev(g, `EMP.find(e => e.name === ${JSON.stringify(mgr2)}).perf`)).toBe(perf0 + r.perfDelta);
  // 排班名单在场时读真缺口：满员14只到9人、早晚失衡
  ev(g, `globalThis.emp3ShiftCounts = function () {
    return { storeId: 2, early: 8, late: 1, total: 9, target: 14, gap: 5 }; };`);
  const scored = J(g, 'opsPatrolScore(GAME.state.stores.list[1])');
  const shift = scored.items.find(i => i.name === '排班考勤');
  expect(shift.score).toBeLessThan(75);
  expect(shift.basis).toContain('缺 5 人');
});

test('整改闭环：开改花钱→到日子报改完→复查没过升级→再改复查销项', () => {
  const { g } = fresh();
  const r = J(g, 'opsPatrolDispatch(1)');
  const fix = r.fixes.find(f => f.item === '服务');
  expect(fix.level).toBe('严重');
  // 没开改不能报改完/复查，零副作用
  expect(J(g, `opsPatrolReportDone("${fix.id}")`).ok).toBe(false);
  expect(J(g, `opsPatrolRecheck("${fix.id}")`).ok).toBe(false);
  const cash0 = cash(g);
  const started = J(g, `opsPatrolUrge("${fix.id}")`);
  expect(started.ok).toBe(true);
  expect(started.cost).toBe(1800); // 严重整改费
  expect(cash(g)).toBe(cash0 - 1800);
  expect(started.fix.status).toBe('整改中');
  expect(started.fix.fixDueDay).toBeLessThanOrEqual(fix.dueDay); // 不拖过期限
  // 没到改完日子报不了；催一次后同日再催拒绝
  expect(J(g, `opsPatrolReportDone("${fix.id}")`).ok).toBe(false);
  expect(J(g, `opsPatrolUrge("${fix.id}")`).ok).toBe(true);
  expect(J(g, `opsPatrolUrge("${fix.id}")`).reason).toBe('urged');
  advance(g, 2);
  expect(J(g, `opsPatrolReportDone("${fix.id}")`).ok).toBe(true);
  // 店里还是老样子：复查没过，升级严重、期限重起，复查费真扣
  const cash1 = cash(g);
  const fail = J(g, `opsPatrolRecheck("${fix.id}")`);
  expect(fail.ok).toBe(true);
  expect(fail.passed).toBe(false);
  expect(fail.level).toBe('严重');
  expect(fail.fix.status).toBe('待整改');
  expect(fail.fix.dueDay).toBe(216 + 3);
  expect(cash(g)).toBe(cash1 - 500);
  expect(health(g, 1)).toBe(55); // 复查没过本身不扣健康分
  // 店长真改了：投诉跟进完、评分回来，再开改→报改完→复查销项
  ev(g, `GAME.state.customers.complaints.forEach(c => c.handled = true);
    GAME.state.stores.list[0].rating = 4.6;`);
  expect(J(g, `opsPatrolUrge("${fix.id}")`).ok).toBe(true);
  advance(g, 2);
  expect(J(g, `opsPatrolReportDone("${fix.id}")`).ok).toBe(true);
  const pass = J(g, `opsPatrolRecheck("${fix.id}")`);
  expect(pass.ok).toBe(true);
  expect(pass.passed).toBe(true);
  expect(pass.fix.status).toBe('已销项');
  expect(J(g, 'opsPatrolInfo()').fixes.some(f => f.id === fix.id)).toBe(false);
});

test('整改逾期交区域经理盯办并扣健康分一次封顶，重复打开不重复扣', () => {
  const { g } = fresh();
  const r = J(g, 'opsPatrolDispatch(1)');
  const fix = r.fixes.find(f => f.item === '服务');
  advance(g, 4); // 严重限3天，已逾期
  const info = J(g, 'opsPatrolInfo()');
  const view = info.fixes.find(f => f.id === fix.id);
  expect(view.overdueDays).toBe(1);
  expect(view.escalated).toBe(true);
  expect(health(g, 1)).toBeLessThan(55);
  const after = health(g, 1);
  J(g, 'opsPatrolInfo()'); J(g, 'opsPatrolTick()');
  expect(health(g, 1)).toBe(after); // 同一期限只扣一次
  // 每张单累计封顶6分
  const st = J(g, 'opsPatrolState(false)');
  for (const x of st.fixes) expect(x.escHealth).toBeLessThanOrEqual(6);
});

test('食安挂单不双计：卫生项只打分不开单，逾期不重复扣健康分', () => {
  const { g } = fresh();
  const qa = J(g, 'qaInspDispatch(1)'); // 健康55，食安致命问题单
  expect(qa.ok).toBe(true);
  expect(qa.issue).toBeTruthy();
  ev(g, `GAME.state.stores.list[0].status = '营业中';`); // 摆回营业看运营侧口径
  const r = J(g, 'opsPatrolDispatch(1)');
  expect(r.ok).toBe(true);
  expect(r.skippedHygiene).toBe(true);
  expect(r.fixes.some(f => f.item === '卫生陈列')).toBe(false);
  expect(r.fixes.length).toBeGreaterThan(0); // 其余低分项照常开单
  const h0 = health(g, 1);
  advance(g, 8); // 运营整改单全逾期
  const tick = J(g, 'opsPatrolTick()');
  expect(tick.escalated.length).toBeGreaterThan(0);
  expect(tick.escalated.every(e => e.healthCut === 0 && e.qaOpen)).toBe(true);
  expect(health(g, 1)).toBe(h0); // 食安那边记账，运营不重复扣
});

test('一人一天一家：督导跑满拒绝；按排期派到期店不超在岗人数', () => {
  const { g } = fresh();
  ev(g, `EMP = EMP.filter(e => !(e.dept === 'ops' && e.slot === '运营督导'))
    .concat(EMP.filter(e => e.dept === 'ops' && e.slot === '运营督导').slice(0, 1));`);
  expect(J(g, 'opsPatrolInfo()').supervisors).toBe(1);
  expect(J(g, 'opsPatrolDispatch(2)').ok).toBe(true);
  const blocked = J(g, 'opsPatrolDispatch(3)');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('capacity');
  expect(blocked.text).toContain('一人一天一家');

  const { g: g2 } = fresh();
  const due = J(g2, 'opsPatrolDispatchDue()');
  expect(due.ok).toBe(true);
  expect(due.dispatched).toBe(3); // 三家都到期，督导在岗够
  expect(due.cost).toBe(2400);
  expect(J(g2, 'opsPatrolDispatchDue()').ok).toBe(false); // 今天都查过了
});

test('大事聚合门与现金不足：被拦整笔不动不落账，确认后原样办成', () => {
  const { g } = fresh();
  ev(g, `globalThis.__gateSum = 9600; globalThis.__rollbacks = 0; globalThis.__commits = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      if (__gateSum + amt >= 10000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          aggregated: true, windowSumYuan: __gateSum, totalYuan: __gateSum + amt,
          amountYuan: amt, reason: '近来同类投入加起来满了要你亲手拍板的那条线。确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
      }
      __gateSum += amt;
      return null;
    };
    globalThis.governanceMajorGateCommit = function () { __commits++; };
    globalThis.governanceMajorGateRollback = function () { __rollbacks++; };`);
  const cash0 = cash(g);
  const blocked = J(g, 'opsPatrolDispatch(2)');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.cross.opsPatrol')).toBeUndefined(); // 被拦不落账
  const ok = J(g, 'opsPatrolDispatch(2, { founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 800);
  expect(ev(g, '__commits')).toBeGreaterThanOrEqual(1);

  const { g: poor } = fresh(100);
  const r = J(poor, 'opsPatrolDispatch(2)');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(cash(poor)).toBe(100);
  expect(ev(poor, 'GAME.state.cross.opsPatrol')).toBeUndefined();
});

test('坏数据清洗与存档往返：原型键不进账，坏单丢弃，分数钳回范围', () => {
  const { g } = fresh();
  const r = J(g, 'opsPatrolDispatch(1)');
  expect(r.ok).toBe(true);
  const snap = ev(g, 'JSON.stringify(GAME.state.cross.opsPatrol)');
  ev(g, `delete GAME.state.cross.opsPatrol;
    opsPatrolRestore(JSON.parse(${JSON.stringify(snap)}));`);
  expect(J(g, 'opsPatrolInfo()').fixes.length).toBe(r.fixes.length);
  expect(J(g, 'opsPatrolInfo()').records[0].total).toBe(r.record.total);
  ev(g, `opsPatrolRestore(JSON.parse('{"__proto__":{"polluted":1},"seq":"坏",'
    + '"records":[{"id":"x","day":214,"storeId":1,"total":999,"perfDelta":-99,'
    + '"items":[{"name":"服务","score":999},{"name":"乱写","score":1}]}],'
    + '"fixes":[{"id":"f1","storeId":1,"item":"服务","level":"严重","status":"待整改",'
    + '"score":-5,"openDay":214,"dueDay":217,"escHealth":99},'
    + '{"id":"f2","storeId":1,"item":"乱写","level":"严重","status":"待整改"}]}'));`);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const st = J(g, 'opsPatrolState(false)');
  expect(st.records[0].total).toBe(100);
  expect(st.records[0].perfDelta).toBe(-4);
  expect(st.records[0].items.map(i => i.name)).toEqual(['服务', '出品', '卫生陈列', '排班考勤', '现金收银']);
  expect(st.records[0].items[0].score).toBe(100);
  expect(st.fixes.map(f => f.id)).toEqual(['f1']);
  expect(st.fixes[0].escHealth).toBe(6);
  // 旧档没有台账：恢复后只看排期仍不落账
  ev(g, 'opsPatrolRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.opsPatrol')).toBeUndefined();
  expect(J(g, 'opsPatrolInfo()').fixes).toEqual([]);
  expect(ev(g, 'GAME.state.cross.opsPatrol')).toBeUndefined();
});
