/* v3.08 B 组（质量安全中心按真实连锁餐饮品控逻辑校准）：
 * 门店食安巡检计划按风险分级定频次（高风险月月查、普通店
 * 双月查），巡检员人数读质量安全中心真实在岗，一人一天一家；
 * 检查项逐项过（健康证/留样/冷链温度/效期标签/虫害/操作
 * 规范/生熟分区/餐具消毒），问题分一般/严重/致命，整改
 * 期限一般 7 天、严重 3 天、致命立即停业，责任人是店长；
 * 改完复查通过才销项，没过升级一档；逾期没开改通报运营
 * 管理中心并扣门店健康分（单一出口、一次一扣、累计封顶，
 * 与巡检本身和飞检不双计），严重逾期停业整顿过大事门。
 * 巡检/整改/复查的钱走原来那本质量安全账，巡检费进大事
 * 聚合口径；拒绝零副作用，开局只看计划零变化，坏数据清洗。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const health = (g, id) => ev(g, `GAME.state.stores.list.find(s => s.id === ${id}).health`);
const status = (g, id) => ev(g, `GAME.state.stores.list.find(s => s.id === ${id}).status`);
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function fresh(cashAmt = 500000) {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.money.cash = ${cashAmt};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·上海1店', city: '上海', zone: '静安', kind: '粤菜',
        revenue: 6000, health: 92, rating: 4.6, mgr: '张店长', status: '营业中' },
      { id: 2, name: '行无疆·北京1店', city: '北京', zone: '朝阳', kind: '粤菜',
        revenue: 8000, health: 70, rating: 4.1, mgr: '李店长', status: '营业中' },
      { id: 3, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
        revenue: 9000, health: 55, rating: 3.8, mgr: '王店长', status: '营业中' },
      { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '南山', kind: '粤菜',
        revenue: 5000, health: 90, rating: 4.5, mgr: '赵店长', status: '营业中' },
      { id: 5, name: '行无疆·杭州1店', city: '杭州', zone: '西湖', kind: '粤菜',
        revenue: 5000, health: 91, rating: 4.5, mgr: '钱店长', status: '营业中' },
      { id: 6, name: '行无疆·上海2店', city: '上海', zone: '浦东', kind: '粤菜',
        revenue: 5000, health: 93, rating: 4.7, mgr: '孙店长', status: '营业中' },
    ];`);
  return g;
}
const planOf = (g, id) => J(g, 'qaInspInfo()').plan.find(p => p.storeId === id);
const issueOf = (g, storeId) => J(g, 'qaInspInfo()').issues.find(x => x.storeId === storeId);

test('开局零变化：只看计划与页面不扣分不扣钱不落账，分级频次与巡检员容量摆明', () => {
  const g = fresh();
  const cash0 = cash(g);
  const info = J(g, 'qaInspInfo()');
  expect(info.ok).toBe(true);
  expect(info.dateText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(info.inspectorQuota).toBe(4); // 巡检员编制
  expect(info.inspectors).toBeGreaterThanOrEqual(1); // 在岗读花名册现数
  expect(info.capacityToday).toBe(info.inspectors); // 一人一天一家
  expect(info.usedToday).toBe(0);
  expect(info.monthlyCapacity).toBe(info.inspectors * 22);
  // 高风险（卫生 70 / 55）每月查，普通店每两个月查；没查过排进本轮
  expect(planOf(g, 2)).toMatchObject({ risk: '高风险', freqDays: 30, dueInDays: 0, lastText: '还没查过' });
  expect(planOf(g, 3)).toMatchObject({ risk: '高风险', freqDays: 30 });
  expect(planOf(g, 1)).toMatchObject({ risk: '普通', freqDays: 60, dueInDays: 0 });
  expect(info.issues).toEqual([]);
  const html = ev(g, 'qaInspHTML()');
  expect(html).toContain('门店食安巡检计划');
  expect(html).toContain('高风险店每月查一次，普通店每两个月查一次');
  expect(html).toContain('待整改清单');
  expect(html).toContain('派巡检');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(cash(g)).toBe(cash0);
  expect(health(g, 2)).toBe(70);
  expect(ev(g, 'GAME.state.cross.qa')).toBeUndefined(); // 只看不落账
});

test('派巡检真扣差旅送检费、出问题单定级定期限落责任人，巡检本身不扣健康分', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, 'qaInspDispatch(2)'); // 卫生 70 -> 严重问题
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1200);
  expect(cash(g)).toBe(cash0 - 1200);
  expect(r.record.level).toBe('较重');
  expect(r.issue).toMatchObject({
    levelText: '严重问题', status: '待整改', owner: '李店长（店长）',
    dueDay: 214 + 3, overdueDays: 0, // 严重限 3 天
  });
  expect(r.issue.dueText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  // 检查项逐项过，严重项摆明
  const names = r.issue.items.map(i => i.name);
  expect(names).toEqual(['人员健康证', '食品留样', '冷链温度', '效期标签',
    '虫害防治', '操作规范', '生熟分区', '餐具消毒']);
  expect(r.issue.items.some(i => !i.ok && i.level === '较重')).toBe(true);
  expect(r.text).toContain('限');
  // 单一出口：巡检本身不扣健康分、不动口碑
  expect(health(g, 2)).toBe(70);
  expect(ev(g, 'qaState(false).repScore')).toBe(100);
  // 查过的店下次按频次排：高风险 30 天后
  expect(planOf(g, 2)).toMatchObject({ dueInDays: 30, canDispatch: false });
  // 同店同日再派拒绝零副作用；没这家店也拒绝
  const dup = J(g, 'qaInspDispatch(2)');
  expect(dup.ok).toBe(false);
  expect(J(g, 'qaInspDispatch(999)').ok).toBe(false);
  expect(cash(g)).toBe(cash0 - 1200);
  expect(J(g, 'qaInspInfo()').issues.length).toBe(1);
});

test('致命问题当场停业整改；一般问题限 7 天；合格店不下单', () => {
  const g = fresh();
  const fatal = J(g, 'qaInspDispatch(3)'); // 卫生 55 -> 致命
  expect(fatal.ok).toBe(true);
  expect(fatal.record.level).toBe('重大');
  expect(fatal.issue).toMatchObject({ levelText: '致命问题', dueDay: 214 }); // 立即
  expect(status(g, 3)).toBe('停业整顿');
  expect(fatal.issue.items.find(i => i.name === '生熟分区').level).toBe('重大');
  expect(fatal.text).toContain('当场停业整改');

  const g2 = fresh();
  ev(g2, 'GAME.state.stores.list[0].health = 80;'); // 分数落一般档或合格档
  const r = J(g2, 'qaInspDispatch(1)');
  expect(r.ok).toBe(true);
  if (r.issue) {
    expect(r.issue.level).toBe('一般');
    expect(r.issue.dueDay).toBe(214 + 7); // 一般限 7 天
  } else {
    expect(r.record.level).toBe('合格');
    expect(r.text).toContain('不用整改');
  }
  expect(status(g2, 1)).toBe('营业中');
});

test('巡检员容量：今天跑满再派拒绝零副作用，按计划派到期店不超人数', () => {
  const g = fresh();
  const info = J(g, 'qaInspInfo()');
  const cap = info.capacityToday;
  const cash0 = cash(g);
  const batch = J(g, 'qaInspDispatchDue()');
  expect(batch.ok).toBe(true);
  expect(batch.dispatched).toBe(Math.min(cap, 6));
  expect(batch.cost).toBe(1200 * batch.dispatched);
  expect(cash(g)).toBe(cash0 - batch.cost);
  // 今天跑满后单派、按计划派都拒绝，一分不动
  const left = J(g, 'qaInspInfo()').leftToday;
  expect(left).toBe(cap - batch.dispatched);
  if (left === 0) {
    const cash1 = cash(g);
    const one = J(g, 'qaInspDispatch(6)');
    expect(one.ok).toBe(false);
    expect(one.reason).toBe('capacity');
    expect(one.text).toContain('一人一天一家');
    expect(cash(g)).toBe(cash1);
  }
});

test('巡检费进大事聚合口径：近 30 天同类加起来满线没确认整笔不动，确认才派', () => {
  const g = fresh();
  ev(g, `globalThis.__gateSum = 9000;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      if (__gateSum + amt >= 10000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          blockedBy: ['founder'], majorKind: kind, amountYuan: amt,
          aggregated: true, windowSumYuan: __gateSum, totalYuan: __gateSum + amt,
          reason: '这阵子同类事加起来已满线，这件大事得等老板亲自拍板' };
      }
      __gateSum += amt;
      return null;
    };
    globalThis.governanceMajorGateCommit = function () {};
    globalThis.governanceMajorGateRollback = function () {};`);
  const cash0 = cash(g);
  const blocked = J(g, 'qaInspDispatch(1)');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash0); // 被拦零副作用
  expect(ev(g, 'GAME.state.cross.qa')).toBeUndefined();
  const ok = J(g, 'qaInspDispatch(1, { founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 1200);
});

test('催整改开改真扣费、改完日子不拖过期限；复查通过销项，停业店恢复营业', () => {
  const g = fresh();
  const r = J(g, 'qaInspDispatch(2)'); // 严重，限 3 天
  const cash0 = cash(g);
  const urge = J(g, `qaInspUrge('${r.issue.id}')`);
  expect(urge.ok).toBe(true);
  expect(urge.started).toBe(true);
  expect(urge.cost).toBe(6000); // 严重问题整改费走原账
  expect(cash(g)).toBe(cash0 - 6000);
  expect(urge.issue.status).toBe('整改中');
  // 原账整改要 4 天，这里压回期限内：214+3 改完
  expect(ev(g, `qaState(false).issues[0].fixDueDay`)).toBe(217);
  // 整改中催办：一天只催一次，不重复下任务
  expect(J(g, `qaInspUrge('${r.issue.id}')`).ok).toBe(true);
  const again = J(g, `qaInspUrge('${r.issue.id}')`);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('urged');
  expect(cash(g)).toBe(cash0 - 6000);
  // 到日子改完 -> 待复查；复查真扣费，通过销项
  ev(g, 'GAME.state.time.day = 217;');
  expect(issueOf(g, 2).status).toBe('待复查');
  const cash1 = cash(g);
  const re = J(g, `qaInspRecheck('${r.issue.id}')`);
  expect(re.ok).toBe(true);
  expect(re.passed).toBe(true);
  expect(re.cost).toBe(1000);
  expect(cash(g)).toBe(cash1 - 1000);
  expect(re.text).toContain('销项');
  expect(issueOf(g, 2)).toBeUndefined(); // 已销项不在待整改清单
  // 销项后再催/再复查拒绝零副作用
  expect(J(g, `qaInspUrge('${r.issue.id}')`).ok).toBe(false);
  expect(J(g, `qaInspRecheck('${r.issue.id}')`).ok).toBe(false);
  expect(cash(g)).toBe(cash1 - 1000);

  // 致命停业店：整改复查通过恢复营业
  const g2 = fresh();
  const f = J(g2, 'qaInspDispatch(3)');
  expect(status(g2, 3)).toBe('停业整顿');
  expect(J(g2, `qaInspUrge('${f.issue.id}')`).ok).toBe(true);
  ev(g2, 'GAME.state.time.day += 5;');
  const re2 = J(g2, `qaInspRecheck('${f.issue.id}')`);
  expect(re2.passed).toBe(true);
  expect(re2.reopened).toBe(true);
  expect(status(g2, 3)).toBe('营业中');
});

test('复查没过升级一档、期限重新起算，升到致命档当场停业', () => {
  const g = fresh();
  // 一张改完等复查的一般问题单，现场分还很低，复查过不了
  ev(g, `qaState(true).issues.unshift({ id: 'issue-x', source: '巡检', storeId: 1,
    storeName: '行无疆·上海1店', level: '一般', title: 'x', score: 50,
    findings: ['留样记录有空缺'], status: '待复查', openDay: 210,
    dueDay: 217, fixDueDay: 214, closedDay: null });`);
  const cash0 = cash(g);
  const re = J(g, `qaInspRecheck('issue-x')`);
  expect(re.ok).toBe(true);
  expect(re.passed).toBe(false);
  expect(re.upgraded).toBe(true);
  expect(re.level).toBe('较重');
  expect(re.issue).toMatchObject({ levelText: '严重问题', status: '待整改', dueDay: 214 + 3 });
  expect(cash(g)).toBe(cash0 - 1000); // 复查费只扣一次
  expect(status(g, 1)).toBe('营业中');

  const g2 = fresh();
  ev(g2, `qaState(true).issues.unshift({ id: 'issue-y', source: '巡检', storeId: 1,
    storeName: '行无疆·上海1店', level: '较重', title: 'y', score: 40,
    findings: ['冷藏温度超标'], status: '待复查', openDay: 210,
    dueDay: 213, fixDueDay: 214, closedDay: null });`);
  const re2 = J(g2, `qaInspRecheck('issue-y')`);
  expect(re2.passed).toBe(false);
  expect(re2.level).toBe('重大');
  expect(re2.stopped).toBe(true);
  expect(status(g2, 1)).toBe('停业整顿');
});

test('逾期未整改：通报运营中心、健康分只扣一次封顶不双计，严重逾期停业过大事门', () => {
  const g = fresh();
  const r = J(g, 'qaInspDispatch(2)'); // 严重，限 214+3
  const cash0 = cash(g);
  ev(g, 'GAME.state.time.day = 219;'); // 逾期 2 天还没开改
  const info = J(g, 'qaInspInfo()');
  const issue = info.issues.find(x => x.storeId === 2);
  expect(issue).toMatchObject({ overdueDays: 2, escalated: true, canStop: true });
  expect(health(g, 2)).toBe(68); // 只扣 2 分
  expect(ev(g, 'qaState(false).repScore')).toBe(100); // 口碑不另扣，不双计
  expect(cash(g)).toBe(cash0); // 通报扣分不扣钱
  // 重复打开/推进不重复扣
  J(g, 'qaInspInfo()');
  J(g, 'qaInspTick()');
  expect(health(g, 2)).toBe(68);
  const html = ev(g, 'qaInspHTML()');
  expect(html).toContain('已逾期 2 天');
  expect(html).toContain('已通报运营管理中心并扣了健康分');
  expect(html).toContain('停业整顿');
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  // 停业整顿满线须亲手拍板：没确认店照常开，什么都不动
  const gate = J(g, `qaInspStopStore('${r.issue.id}')`);
  expect(gate.ok).toBe(false);
  expect(gate.needFounderConfirm).toBe(true);
  expect(gate.amountYuan).toBeGreaterThanOrEqual(10000);
  expect(status(g, 2)).toBe('营业中');
  expect(cash(g)).toBe(cash0);
  const stop = J(g, `qaInspStopStore('${r.issue.id}', { founderConfirmed: true })`);
  expect(stop.ok).toBe(true);
  expect(status(g, 2)).toBe('停业整顿');
  expect(stop.text).toContain('停业否决权');
  // 已停业再停拒绝
  expect(J(g, `qaInspStopStore('${r.issue.id}', { founderConfirmed: true })`).ok).toBe(false);
});

test('还没到停业地步的单子停不了；现金不够派巡检/整改整笔拒绝零副作用', () => {
  const g = fresh();
  const r = J(g, 'qaInspDispatch(2)'); // 刚下单，还没逾期
  const no = J(g, `qaInspStopStore('${r.issue.id}', { founderConfirmed: true })`);
  expect(no.ok).toBe(false);
  expect(no.reason).toBe('not-severe');
  expect(status(g, 2)).toBe('营业中');

  const g2 = fresh(500); // 现金不够一趟巡检
  const blocked = J(g2, 'qaInspDispatch(1)');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('cash');
  expect(cash(g2)).toBe(500);
  expect(ev(g2, 'GAME.state.cross.qa')).toBeUndefined();

  const g3 = fresh();
  const r3 = J(g3, 'qaInspDispatch(2)');
  ev(g3, 'GAME.state.money.cash = 100;'); // 不够整改费
  const urge = J(g3, `qaInspUrge('${r3.issue.id}')`);
  expect(urge.ok).toBe(false);
  expect(cash(g3)).toBe(100);
  expect(issueOf(g3, 2).status).toBe('待整改'); // 原样挂着
});

test('坏数据清洗：写坏的责任人/检查项/逾期记录不堵页面、不凭空扣分', () => {
  const g = fresh();
  const r = J(g, 'qaInspDispatch(2)');
  ev(g, `var x = qaState(false).issues[0];
    x.qaOwner = 123; x.qaItems = '坏'; x.qaEscHealth = 999;
    x.qaEscDue = '明天'; x.qaUrgeDay = -5;
    qaState(false).inspections.push({ id: 'bad', kind: '乱查', day: 'x' });`);
  const info = J(g, 'qaInspInfo()');
  expect(info.ok).toBe(true);
  const issue = info.issues.find(x => x.storeId === 2);
  expect(issue.owner).toBe('李店长（店长）'); // 坏责任人按店长兜底
  expect(issue.items).toEqual([]);
  expect(health(g, 2)).toBe(70); // 没逾期不扣分
  // 逾期后扣分仍封顶：已记的累计被钳到上限，不再多扣
  ev(g, 'GAME.state.time.day = 220;');
  J(g, 'qaInspInfo()');
  expect(health(g, 2)).toBe(70);
  const html = ev(g, 'qaInspHTML()');
  expect(html).toContain('待整改清单');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(r.ok).toBe(true);
});

test('工作台卡片按钮真能派巡检：点派巡检扣费下单并重画', () => {
  const g = fresh();
  const cash0 = cash(g);
  const out = ev(g, `var __redraw = 0;
    var __btn = { dataset: { qainsp: 'dispatch:2' }, _fn: null,
      addEventListener: function (evName, fn) { this._fn = fn; } };
    var __msg = { textContent: '' };
    var __el = { querySelectorAll: function () { return [__btn]; },
      querySelector: function () { return __msg; } };
    qaInspBind(__el, function () { __redraw++; });
    __btn._fn();
    JSON.stringify({ redraw: __redraw, msg: __msg.textContent });`);
  const res = JSON.parse(out);
  expect(res.redraw).toBe(1);
  expect(res.msg).toContain('巡检员去了行无疆·北京1店');
  expect(cash(g)).toBe(cash0 - 1200);
  expect(issueOf(g, 2)).toMatchObject({ levelText: '严重问题', owner: '李店长（店长）' });
});
