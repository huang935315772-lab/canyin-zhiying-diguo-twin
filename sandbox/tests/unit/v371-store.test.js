/* twin v3.71 · 哪家店最忙不过来（store371.js）第一步。
 * 全店忙闲排行只读现账：订单、客流、排队、出餐、评价、
 * 损耗逐项摆，读不到明说暂缺；卡在人手/厨房/座位只按
 * 现账在营业店之间排先后，不另设权重；亲手给一家店加
 * 一班临时人手真扣公司现金 ¥600 一处出口留凭证挂店号、
 * 同店隔七天再加、拒绝零副作用；加班只记记录加一周后
 * 回看对照，不另造来客营收好处；回看近一个月记录。只
 * 看不落键、读档清洗防假记录挤占、开局零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

function fresh(withKitchen = false) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  if (withKitchen) {
    load(g, 'kitchen-queue-ops.js');
    load(g, 'order-review-ops.js');
  }
  load(g, 'store371.js');
  ev(g, 'GAME.state.money.cash = 500000;');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河城店', city: '广州', zone: '天河', kind: '粤菜',
      mgr: '陈晨', status: '营业中', revenue: 9900, rating: 4.2, health: 80,
      seats: 40, staff: 10, queue: 12,
      lastDay: { revenue: 9600, orders: 300, wasteCost: 180 } },
    { id: 2, name: '行无疆·巷子口店', city: '广州', zone: '越秀', kind: '粉面',
      mgr: '李强', status: '营业中', revenue: 6600, rating: 4.6, health: 88,
      seats: 60, staff: 12, queue: 3,
      lastDay: { revenue: 6400, orders: 180, wasteCost: 60 } },
    { id: 3, name: '行无疆·茶饮店', city: '广州', zone: '海珠', kind: '茶饮',
      status: '营业中', revenue: 3300, rating: 3.9, health: 76,
      seats: 30, staff: 6 },
  ];
  GAME.state.customers = { journey: { stores: {
    '1': { peakQueue: 16, peakDay: 214 },
    '2': { peakQueue: 3, peakDay: 213 },
  } } };
  if (!GAME.state.sim2) GAME.state.sim2 = {};
  GAME.state.sim2.cust = { dayStats: { 214: {
    1: { arrived: 420, lost: 25 }, 2: { arrived: 200, lost: 2 },
  } } };`);
  return g;
}
const view = (g, sel) => J(g, sel == null ? 'store371View()' : `store371View(${JSON.stringify(sel)})`);
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.store371)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  store371: (GAME.state.cross && GAME.state.cross.store371) || null,
  journal: GAME.state.money.journal,
  stores: GAME.state.stores.list })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const rowOf = (v, id) => v.stores.find(s => s.id === String(id));

test('只看不落键：全店排行摆忙闲现账，读不到逐项明说暂缺', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.storeCount).toBe(3);
  expect(v.openCount).toBe(3);
  // 最忙的排前面：天河城店排队占座位、每位店员摊单都排第一
  expect(v.stores.map(s => s.id)).toEqual(['1', '2', '3']);
  expect(v.busy.map(s => s.id)).toEqual(['1', '2']);
  const s1 = rowOf(v, 1);
  expect(s1.revenueYuan).toBe(9900);
  expect(s1.orders).toBe(300);
  expect(s1.arrived).toBe(420);
  expect(s1.lost).toBe(25);
  expect(s1.queuePeak).toBe(16); // 记下的峰值比眼下排着的人多，认峰值
  expect(s1.rating).toBe(4.2);
  expect(s1.wasteYuan).toBe(180);
  expect(s1.seats).toBe(40);
  expect(s1.staff).toBe(10);
  expect(s1.queuePerSeat).toBe(0.4);
  expect(s1.ordersPerStaff).toBe(30);
  expect(s1.ranks.seat).toBe(1);
  expect(s1.ranks.staff).toBe(1);
  expect(s1.bottleneckWhy).toContain('排队峰值16人，座位只有40个');
  // 没拼入厨房与评价两张卡：出餐与评价暂缺，不编数
  expect(s1.waitMin).toBeNull();
  expect(s1.reviews).toBeNull();
  expect(v.missing.join('')).toContain('出餐等待');
  expect(v.missing.join('')).toContain('单店仓里还剩多少暂缺');
  // 茶饮店订单、客流、排队、损耗都暂缺，忙闲判不了排后面
  const s3 = rowOf(v, 3);
  expect(s3.orders).toBeNull();
  expect(s3.arrived).toBeNull();
  expect(s3.queuePeak).toBeNull();
  expect(s3.wasteYuan).toBeNull();
  expect(s3.bottleneck).toBe('');
  expect(s3.bottleneckWhy).toContain('忙闲先判不了');
  expect(v.selected.id).toBe('1'); // 默认看最忙的那家
  expect(view(g, 2).selected.id).toBe('2'); // 选店看
  expect(view(g, '行无疆·茶饮店').selected.id).toBe('3');
  const html = ev(g, 'store371CardHTML()');
  expect(html).toContain('⏳ 最忙不过来的几家');
  expect(html).toContain('◆ 全店忙闲排行');
  expect(html).toContain('◎ 正在看：行无疆·天河城店');
  expect(html).toContain('✚ 给行无疆·天河城店加一班临时人手 · ¥600');
  expect(html).toContain('出餐约等暂缺');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('backdrop-filter:blur(10px)'); // 深玻璃面板
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('厨房与评价两张卡在场时出餐、压单、评价读现成的账', () => {
  const g = fresh(true);
  const before = snap(g);
  const v = view(g);
  const s1 = rowOf(v, 1);
  expect(typeof s1.waitMin).toBe('number');
  expect(s1.waitMin).toBeGreaterThan(0);
  expect(typeof s1.kitchenQueue).toBe('number');
  expect(typeof s1.reviews).toBe('number');
  expect(typeof s1.badPct).toBe('number');
  expect(s1.orders).toBe(300); // 上一日结算的订单数优先，不用约数
  expect(s1.ordersApprox).toBe(false);
  expect(v.missing.join('')).not.toContain('出餐等待、');
  const html = ev(g, 'store371CardHTML()');
  expect(html).toContain('出餐约等' + s1.waitMin + '分钟');
  expect(hasKey(g)).toBe(false);
  // 只看不替厨房与评价两张卡落键
  expect(ev(g, '!!(GAME.state.cross && GAME.state.cross.kitchen331)')).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('加一班真扣 ¥600 一处出口留凭证挂店号，同店隔七天、别店不受影响', () => {
  const g = fresh();
  const staffBefore = ev(g, 'GAME.state.stores.list[0].staff');
  const r = J(g, 'store371Help(1)');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(600);
  expect(r.docNo).toBe('LB-20261203-001');
  expect(r.before).toMatchObject(
    { queuePeak: 16, orders: 300, arrived: 420, lost: 25, rating: 4.2 });
  expect(r.reviewTxt).toBe('2026年12月10日');
  expect(r.msg).toContain('不另给来客或营收添好处');
  expect(cash(g)).toBe(500000 - 600);
  const journal = J(g, 'GAME.state.money.journal');
  const hits = journal.filter(e => e.memo && e.memo.includes(r.docNo));
  expect(hits).toHaveLength(1); // 只经一处出口，只留一笔凭证
  expect(hits[0].amountC).toBe(-60000);
  expect(hits[0].acct).toBe('labor');
  expect(hits[0].bizRef).toEqual({ type: 'store', id: 1 });
  expect(hasKey(g)).toBe(true);
  // 临时人手不冒充店里的人，店员总数不动
  expect(ev(g, 'GAME.state.stores.list[0].staff')).toBe(staffBefore);

  const v = view(g);
  const s1 = rowOf(v, 1);
  expect(s1.canHelp).toBe(false);
  expect(s1.lastHelpTxt).toBe('2026年12月3日');
  expect(s1.nextHelpTxt).toBe('2026年12月10日');
  expect(s1.helpWhy).toContain('2026年12月10日之后再加');
  expect(v.history[0].reviewed).toBe(false);
  expect(v.history[0].text).toContain('满一周再回看对照');

  const before = snap(g);
  const early = J(g, 'store371Help(1)');
  expect(early.ok).toBe(false);
  expect(early.reason).toBe('helpCooldown');
  expect(snap(g)).toEqual(before);
  // 别店同日照样能加，单号接续；也认店名
  const other = J(g, "store371Help('行无疆·巷子口店')");
  expect(other.ok).toBe(true);
  expect(other.docNo).toBe('LB-20261203-002');
  expect(cash(g)).toBe(500000 - 1200);
  // 隔满七天同店再加
  adv(g, 7);
  expect(J(g, 'store371Help(1)').ok).toBe(true);
  expect(cash(g)).toBe(500000 - 1800);
});

test('拒绝零副作用：假店、没营业、现金不够都不动账不落键', () => {
  const g = fresh();
  ev(g, "GAME.state.stores.list[2].status = '停业整顿';");
  const before = snap(g);
  expect(J(g, "store371Help('moon')").reason).toBe('store');
  expect(J(g, "store371Help('__proto__')").reason).toBe('store');
  const closed = J(g, 'store371Help(3)');
  expect(closed.reason).toBe('closed');
  expect(closed.msg).toContain('没在营业');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  // 没在营业的店排最后，忙闲不比
  const v = view(g);
  expect(v.stores[v.stores.length - 1].id).toBe('3');
  expect(rowOf(v, 3).canHelp).toBe(false);

  ev(g, 'GAME.state.money.cash = 500;');
  const before2 = snap(g);
  const poor = J(g, 'store371Help(1)');
  expect(poor.reason).toBe('cash');
  expect(poor.msg).toContain('只有¥500');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before2);
  expect({}.polluted).toBeUndefined();
});

test('回看对照：加后一周忙闲变化照实摆，近一个月记录一屏对照', () => {
  const g = fresh();
  J(g, 'store371Help(1)'); // 加时排队峰值 16、订单 300、等位走掉 25
  adv(g, 3);
  J(g, 'store371Help(2)');
  // 一周里天河城店排队短了、等位走掉的人少了
  ev(g, `GAME.state.stores.list[0].queue = 4;
    GAME.state.customers.journey.stores['1'] = { peakQueue: 6, peakDay: gDay };
    GAME.state.sim2.cust.dayStats[gDay] = { 1: { arrived: 430, lost: 9 } };
    GAME.state.stores.list[0].lastDay.orders = 310;`);
  adv(g, 4); // 给天河城店加班满一周
  ev(g, `GAME.state.customers.journey.stores['1'] = { peakQueue: 6, peakDay: gDay };
    GAME.state.sim2.cust.dayStats[gDay] = { 1: { arrived: 430, lost: 9 } };`);
  const v = view(g);
  const e1 = v.history.find(e => e.storeId === '1');
  expect(e1.reviewed).toBe(true);
  expect(e1.before.queuePeak).toBe(16);
  expect(e1.now.queuePeak).toBe(6);
  expect(e1.text).toContain('排队峰值加时16人、眼下6人，少了10人');
  expect(e1.text).toContain('等位走掉加时25人、眼下9人，少了16人');
  expect(e1.text).toContain('订单加时300单、眼下310单，多了10单');
  expect(e1.text).toContain('客人来不来、卖多少钱仍看这家店自己的生意');
  expect(v.review.recentCount).toBe(2);
  expect(v.review.recentCostYuan).toBe(1200);
  expect(v.review.text).toContain('近一个月加过2班，一共花了¥1,200');
  expect(ev(g, 'store371CardHTML()')).toContain('☰ 回看近一个月加班');
  // 过了四十天，近一个月里没有加班记录
  adv(g, 40);
  const v2 = view(g);
  expect(v2.review.recentCount).toBe(0);
  expect(v2.review.text).toContain('近一个月还没给哪家店加过临时人手');
  expect(v2.history).toHaveLength(2); // 旧记录还在，只是落出近一个月
});

test('Restore 清洗：假记录挤不掉真记录，假日子堵不了真加班，旧档清残留', () => {
  const g = fresh();
  const r = J(g, 'store371Help(1)');
  const saved = J(g, 'GAME.state.cross.store371');
  const dirty = JSON.parse(JSON.stringify(saved));
  // 一批假记录排在真记录前面：金额不对、单号日子对不上、
  // 日子在往后、店认不出、重复单号
  const fakes = [];
  for (let i = 0; i < 80; i++) {
    fakes.push({ kind: 'help', storeId: '1', amountYuan: 999,
      day: 214, docNo: 'LB-20261203-' + String(900 + i) });
    fakes.push({ kind: 'help', storeId: '1', amountYuan: 600,
      day: 214, docNo: 'LB-20260101-' + String(800 + i) });
    fakes.push({ kind: 'help', storeId: '1', amountYuan: 600,
      day: 999999, docNo: 'LB-20261203-' + String(700 + i) });
    fakes.push({ kind: 'help', storeId: 'moon', amountYuan: 600,
      day: 214, docNo: 'LB-20261203-' + String(600 + i) });
  }
  dirty.entries = fakes.concat(dirty.entries, dirty.entries);
  dirty.stores = { 1: { storeId: '1', lastHelpDay: 214, helpCount: 999 },
    2: { storeId: '2', lastHelpDay: 214, helpCount: 999 } };
  dirty.seq = 999999;
  dirty.extra = { hack: 1 };
  ev(g, `store371Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.store371');
  expect(st.entries).toHaveLength(1); // 真记录留下了，假的全清走
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.seq).toBe(1);
  expect(st.stores['2']).toBeUndefined(); // 单独塞的假日子不算数
  expect(st.stores['1'].helpCount).toBe(1);
  expect(st.extra).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 巷子口店没被假日子堵住，照样能加；单号接真记录往下走
  const other = J(g, 'store371Help(2)');
  expect(other.ok).toBe(true);
  expect(other.docNo).toBe('LB-20261203-002');
  // 旧档传 undefined 清残留
  ev(g, 'store371Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).history).toEqual([]);
  expect(view(g).review.recentCount).toBe(0);
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形够大', () => {
  const g = fresh(true);
  const msgs = [ev(g, 'store371CardHTML()')];
  msgs.push(J(g, 'store371Help(1)').msg);
  msgs.push(J(g, 'store371Help(1)').msg);
  msgs.push(J(g, "store371Help('moon')").msg);
  msgs.push(ev(g, 'store371CardHTML(2)'));
  adv(g, 8);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却', '架构', '口径'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const html = ev(g, 'store371CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('✚ 给这家店加一班临时人手');
  expect(html).toContain('☰ 回看近一个月加班');
});

test('按钮绑定与挂载：Bind 加班选店办得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  ev(g, `var __handlers = { help: [], pick: [] };
    function __btn(id, bucket) {
      return { getAttribute: function () { return id; },
        addEventListener: function (evName, fn) { __handlers[bucket].push(fn); } };
    }
    var __root = { querySelectorAll: function (sel) {
      return sel.indexOf('help') >= 0 ? [__btn('1', 'help')] : [__btn('2', 'pick')];
    } };
    var __redraws = 0;
    store371Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers.help[0]();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(cash(g)).toBe(500000 - 600);
  expect(view(g).history[0].storeId).toBe('1');
  ev(g, '__handlers.pick[0]();');
  expect(view(g).selected.id).toBe('2');
  expect(hasKey(g)).toBe(true); // 选店本身不另落键，键是加班落的
  // 统一动作入口
  expect(J(g, "store371Act('help', 2)").ok).toBe(true);
  expect(J(g, "store371Act('moon')").ok).toBe(false);

  const g2 = fresh();
  const before = snap(g2);
  ev(g2, `var __kids = [];
    var __box = { innerHTML: '', querySelectorAll: function () { return []; } };
    var __origCreate = document.createElement;
    document.createElement = function () {
      return { className: '', style: {}, innerHTML: '',
        querySelector: function () { return __box; } };
    };
    var __el = { appendChild: function (c) { __kids.push(c); } };
    var __mounted = store371Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].className')).toBe('miniCard glass');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('哪家店最忙不过来');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('store371Box');
  expect(ev(g2, '__box.innerHTML')).toContain('store371-card');
  expect(hasKey(g2)).toBe(false);
  expect(snap(g2)).toEqual(before);
});

test('回归：人手卡加过的临时班这里认同一回，截断保每店最近一笔', () => {
  const g = fresh();
  ev(g, `GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.people378 = { v: 1, seq: 1, engagedDay: 214,
      entries: [{ kind: 'shift', storeId: '1', day: 214 }] };`);
  const v = view(g, 1);
  const row = rowOf(v, 1);
  expect(row.canHelp).toBe(false);
  expect(row.nextHelpDay).toBe(221);
  const before = snap(g);
  const blocked = J(g, 'store371Help(1)');
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('helpCooldown');
  expect(snap(g)).toEqual(before);
  /* 假记录不设冷却；七十家店旧记录堆满也挤不掉最近一笔 */
  ev(g, 'delete GAME.state.cross.people378;');
  const r = J(g, 'store371Help(1)');
  expect(r.ok).toBe(true);
  const good = J(g, 'GAME.state.cross.store371.entries[0]');
  const fake = { ...good, storeId: '2',
    docNo: good.docNo.replace('-001', '-002') };
  ev(g, `store371Restore(${JSON.stringify({
    v: 1, seq: 2, engagedDay: 214, entries: [fake, good] })})`);
  let st = J(g, 'GAME.state.cross.store371');
  expect(st.entries).toHaveLength(1);
  expect(st.stores['2']).toBeUndefined();
  ev(g, `for (var i = 0; i < 70; i++) {
    GAME.state.stores.list.push({ id: 100 + i,
      name: '行无疆·分店' + i, city: '广州', kind: '快餐',
      status: '营业中', revenue: 1000, mgr: '店长' + i });
  }
  GAME.state.money.journalDroppedDay = 214;`);
  const clones = [];
  for (let i = 0; i < 70; i++) {
    clones.push({ ...good, storeId: String(100 + i),
      docNo: good.docNo.replace('-001', '-' + String(100 + i)) });
  }
  ev(g, `store371Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries: [...clones, good] })})`);
  st = J(g, 'GAME.state.cross.store371');
  expect(st.entries.length).toBeGreaterThan(60);
  expect(st.stores['1'].lastHelpDay).toBe(214);
});
