/* twin v3.78 · 人手不够怎么传到账上（people378.js）：缺
 * 岗→排班→出餐等待→差评口碑→复购客流→营收利润拆解
 * →店长/员工/客人/总部人事关系，只读现账、暂缺明说不
 * 编（离职无单店账不编数）；亲手加一班临时人手或安排
 * 店长带教（两步确认、只走公司现金 labor 科目一处出
 * 口挂店号留单号凭证、同店隔七天、已有人帮着不重复
 * 请、拒绝零副作用、只记记录不造来客营收好处、未受影
 * 响店不动）；一周回看对照。只看不落键、读档清洗防假
 * 记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。广州1店当班缺 3 人，客
 * 村店五岗齐整，火锅店缺 6 人最缺，烘焙店缺人但生意
 * 淡，新店没店员没营收（暂缺），深圳店关着门。给广州
 * 1店加一班照缺口请 3 人，花底钱 ¥400 + 工钱 3×¥300
 * = ¥1,300；安排带教带 3 人，花 ¥300 + 3×¥200 = ¥900。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'store-crew-ops.js');
  load(g, 'kitchen-queue-ops.js');
  load(g, 'order-review-ops.js');
  load(g, 'cost354.js');
  load(g, 'people378.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中',
      seats: 60, staff: 12, revenue: 9000, health: 62, rating: 4.0, mgr: '陈小梅',
      lastDay: { revenue: 8600, orders: 240 } },
    { id: 2, name: '行无疆·客村店', city: '广州', kind: '粤菜', status: '营业中',
      seats: 60, staff: 16, revenue: 6000, health: 95, rating: 4.6, mgr: '李强',
      lastDay: { revenue: 5900, orders: 170 } },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', status: '停业',
      seats: 40, staff: 8, revenue: 0, health: 80, mgr: '王芳' },
    { id: 4, name: '行无疆·火锅店', city: '成都', kind: '火锅', status: '营业中',
      seats: 80, staff: 13, revenue: 14000, health: 68, rating: 3.8, mgr: '赵磊',
      lastDay: { revenue: 13500, orders: 380 } },
    { id: 5, name: '行无疆·烘焙店', city: '杭州', kind: '烘焙', status: '营业中',
      seats: 30, staff: 5, revenue: 900, health: 55, rating: 3.9, mgr: '周敏',
      lastDay: { revenue: 850, orders: 40 } },
    { id: 6, name: '行无疆·新店', city: '广州', kind: '粤菜', status: '营业中',
      seats: 50, area: 180, mgr: '' }
  ];
  GAME.state.storeops = { roster: { byStore: {} } };
  GAME.state.customers = { journey: { stores: {} }, members: {} };
  GAME.state.sim2 = { cust: { dayStats: { 214: {
    1: { arrived: 320, lost: 18 }, 2: { arrived: 210, lost: 2 },
    4: { arrived: 460, lost: 40 } } } } };
  GAME.state.delivery = { orders: [], riders: [], ledger: [],
    stats: { repurchase: 38.5 } };
  GAME.state.money.journal = [
    { day: 213, acct: 'rev_store', amountC: 2000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -600000, memo: '食材',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'labor', amountC: -500000, memo: '工资',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'labor', amountC: -200000, memo: '离职替补',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rent', amountC: -300000, memo: '租金',
      bizRef: { type: 'store', id: 1 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  delivery: GAME.state.delivery, sim2: GAME.state.sim2,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.people378)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：缺岗排班出餐差评复购客流利润关系，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'people378View(1)');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.repurchase).toBe(38.5);
  expect(v.tightCount).toBe(3); // 广州1/火锅/烘焙
  expect(v.rows[0].name).toBe('行无疆·火锅店'); // 缺口最大排最前
  expect(v.rows[0].gap).toBe(6);
  const sel = v.sel;
  expect(sel).toMatchObject({ id: '1', mgr: '陈小梅', staffTotal: 12,
    onDuty: 11, needTotal: 14, gap: 3, revenueYuan: 9000,
    arrived: 320, lost: 18, rating: 4.0 });
  expect(sel.waitMin).toBeGreaterThan(0);
  expect(sel.badPct).toBeGreaterThan(0);
  expect(sel.turnover).toEqual({ count: 1, yuan: 2000 });
  expect(sel.profit).toMatchObject({ revYuan: 20000, variableYuan: 6000,
    fixedYuan: 10000, profitYuan: 4000 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['gap', 'roster', 'wait', 'review', 'flow', 'money', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('店长陈小梅');
  expect(chainText).toContain('最近走了几个人没有单店的账，暂缺不编');
  expect(chainText).toContain('离职替补花费');
  expect(chainText).toContain('气等太久');
  expect(chainText).toContain('全公司的读数、不是这一家店的');
  expect(chainText).toContain('经营利润 ¥4,000');
  expect(chainText).toContain('总部人事');
  expect(v.steps.shift).toMatchObject({ hands: 3, baseYuan: 400,
    subYuan: 900, totalYuan: 1300, can: true });
  expect(v.steps.mentor).toMatchObject({ hands: 3, baseYuan: 300,
    subYuan: 600, totalYuan: 900, can: true });
  const html = ev(g, 'people378CardHTML()');
  expect(html).toContain('▲ 哪家店最缺人');
  expect(html).toContain('¥ 加一班临时人手');
  expect(html).toContain('¥ 安排店长带教');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before);
});

test('亲手干预：两步确认、真扣现金记凭证、别店不动、一周回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, 'people378View(2).sel');
  const ask = J(g, `people378Help(1, 'shift')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.hands).toBe(3);
  expect(ask.totalYuan).toBe(1300);
  expect(ask.msg).toContain('不添来客、不记营收、不改评分');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `people378Help(1, '加一班临时人手', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^RS-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'shift', hands: 3, gapBefore: 3,
    baseYuan: 400, subYuan: 900, totalYuan: 1300, revenueBefore: 9000 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1300);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('labor'); // 公司现金一处出口
  expect(hit.amountC).toBe(-1300 * 100);
  expect(String(hit.bizRef.id)).toBe('1'); // 挂店号进单店人力花费
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores); // 不改店员排班
  expect(J(g, 'people378View(2).sel')).toEqual(otherBefore); // 未受影响店不动
  expect(hasKey(g)).toBe(true);

  // 同一家店七天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `people378Help(1, 'mentor', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别的店不受这家冷却影响：火锅店安排带教照缺口带 3 人
  const mentor = J(g, `people378Act('mentor', 4, true)`);
  expect(mentor.ok).toBe(true);
  expect(mentor.docNo).toMatch(/-002$/);
  expect(mentor).toMatchObject({ hands: 3, totalYuan: 900, gapBefore: 6 });

  // 满一周回看：办时与眼下对照、近一周对再往前一周
  adv(g, 7);
  const v = J(g, 'people378View(1)');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 2200 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一周');
  expect(hist.text).toContain('缺口办时3 人、眼下3 人');
  // 隔满七天广州1店可以再办，单号递增
  const r3 = J(g, `people378Help(1, 'mentor', true)`);
  expect(r3.ok).toBe(true);
  expect(r3.docNo).toMatch(/-003$/);
});

test('拒绝零副作用：假店假种类、岗位齐、生意淡、已有人帮、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `people378Help(99, 'shift', true)`).reason).toBe('store');
  expect(J(g, `people378Help(1, 'hire', true)`).reason).toBe('kind');
  const full = J(g, `people378Help(2, 'shift', true)`);
  expect(full.ok).toBe(false);
  expect(full.msg).toContain('白花');
  const idle = J(g, `people378Help(5, 'shift', true)`);
  expect(idle.ok).toBe(false);
  expect(idle.msg).toContain('生意淡');
  const closed = J(g, `people378Help(3, 'shift', true)`);
  expect(closed.ok).toBe(false);
  expect(closed.msg).toContain('没在营业');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 借调支援正办着：不再另请临时人手，同一批人不补两遍
  ev(g, `GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.storecrew344 = { rounds: [
      { id: 'scw344-1', kind: 'borrow', storeId: 1,
        startDay: 214, endDay: 219 } ] };`);
  const dup = J(g, `people378Help(1, 'shift', true)`);
  expect(dup.ok).toBe(false);
  expect(dup.msg).toContain('不补两遍');
  expect(hasKey(g)).toBe(false);
  ev(g, 'delete GAME.state.cross.storecrew344;');

  // 这几天刚加过临时班（忙闲卡那笔）：同样不重复请
  ev(g, `GAME.state.cross.store371 = { entries: [
    { storeId: '1', day: 212 } ] };`);
  expect(J(g, `people378Help(1, 'shift', true)`).msg).toContain('不补两遍');
  ev(g, 'delete GAME.state.cross.store371;');

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `people378Help(1, 'shift', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
});

test('账不在场明说暂缺：新店缺口营收暂缺、复购暂缺、名单空', () => {
  const g = fresh();
  const v = J(g, 'people378View(6)');
  expect(v.sel.gap).toBeNull();
  expect(v.sel.revenueYuan).toBeNull();
  expect(v.chain[0].value).toBe('暂缺');
  expect(v.chain.map(s => s.text).join('')).toContain('暂缺');
  expect(v.missing.join('')).toContain('暂缺');
  const r = J(g, `people378Help(6, 'shift', true)`);
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);

  ev(g, 'GAME.state.delivery = null;');
  const v2 = J(g, 'people378View(1)');
  expect(v2.repurchase).toBeNull(); // 不替外卖账补种子
  expect(ev(g, 'GAME.state.delivery')).toBeNull();
  expect(v2.missing.join('')).toContain('复购读数暂缺');

  ev(g, 'GAME.state.stores.list = [];');
  const v3 = J(g, 'people378View()');
  expect(v3.known).toBe(false);
  expect(v3.rows).toEqual([]);
  expect(v3.text).toContain('不编缺口');
  const html = ev(g, 'people378CardHTML()');
  expect(html).toContain('暂缺');
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `people378Help(1, 'shift', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.people378));
  saved.entries.unshift({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'mentor',
    storeId: '4', storeName: '行无疆·火锅店', hands: 3, gapBefore: 6,
    waitBefore: 20, badPctBefore: 9, scoreBefore: 3.8, ratingBefore: 3.8,
    arrivedBefore: 460, revenueBefore: 14000,
    baseYuan: 300, subYuan: 600, totalYuan: 900,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'shift', storeId: '1',
    docNo: 'RS-20990101-099', day: 99999, hands: 3, gapBefore: 3 });
  saved.entries.push({ kind: 'shift', storeId: '__proto__',
    docNo: 'RS-20261203-100', day: GAME.state.time.day,
    hands: 3, gapBefore: 3 });
  saved.stores = { '2': { storeId: '2',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  people378Restore(saved);`);
  const st = J(g, 'GAME.state.cross.people378');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].kind).toBe('shift');
  expect(st.entries[0].storeId).toBe('1');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.stores['2']).toBeUndefined(); // 假冷却不算数
  expect(st.stores['1'].count).toBe(1);
  ev(g, 'people378Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'people378View()').history).toEqual([]);
});

test('卡片按钮：选店、先问一句、确认干预都走同一入口', () => {
  const g = fresh();
  ev(g, `
  var btns = [];
  function mkBtn(act) {
    var b = { act: act, fn: null,
      getAttribute: function () { return act; },
      addEventListener: function (evName, fn) { b.fn = fn; } };
    btns.push(b); return b;
  }
  var root = { innerHTML: '',
    querySelectorAll: function () { return btns; } };
  mkBtn('sel|1');
  people378Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask|shift|1');
  people378Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_ppl378SelId')).toBe('1');
  expect(ev(g, '_ppl378Confirm')).toBe('shift:1');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes|shift|1');
  people378Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1300);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_ppl378Msg')).toContain('加一班临时人手');
});

test('回归：台账截断保每店最近一笔，流水对不上的假记录不设冷却', () => {
  const g = fresh();
  const r = J(g, `people378Help(1, 'shift', true)`);
  expect(r.ok).toBe(true);
  const good = J(g, 'GAME.state.cross.people378.entries[0]');
  /* 假记录顶着火锅店同日办理：流水覆盖得到却对不上凭证，
   * 整笔不留，火锅店冷却不被它堵住 */
  const fake = { ...good, storeId: '4',
    docNo: good.docNo.replace('-001', '-002') };
  ev(g, `people378Restore(${JSON.stringify({
    v: 1, seq: 2, engagedDay: 214, entries: [fake, good] })})`);
  let st = J(g, 'GAME.state.cross.people378');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.stores['4']).toBeUndefined();
  /* 七十家店各一笔旧记录堆满台账：截断先保每店最近一笔
   * 且不受上限截，广州1店上回日子挤不掉 */
  const clones = [];
  for (let i = 0; i < 70; i++) {
    clones.push({ ...good, storeId: String(100 + i),
      docNo: good.docNo.replace('-001', '-' + String(100 + i)) });
  }
  ev(g, 'GAME.state.money.journalDroppedDay = 214;');
  ev(g, `people378Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries: [...clones, good] })})`);
  st = J(g, 'GAME.state.cross.people378');
  expect(st.entries.length).toBeGreaterThan(60);
  expect(st.stores['1'].lastDay).toBe(214);
  const again = J(g, `people378Help(1, 'mentor', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
});
