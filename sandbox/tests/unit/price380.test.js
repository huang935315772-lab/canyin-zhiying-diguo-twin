/* twin v3.80 · 菜品涨价怎么传到账上（price380.js）：现
 * 价位档/客单/订单客流→四客群与口碑（价格敏感明说）
 * →涨一档降一档只做算术→毛利与集团现金拆解→机会成
 * 本→店长/老客/总部运营关系，只读现账；亲手小步调价
 * 试一周或维持现价做老客安抚（两步确认、只走公司现金
 * misc 科目一处出口挂店号留单号凭证、同店隔三十天、
 * 拒绝零副作用、只记台账快照不改门店售价档、未受影
 * 响店不动）；一个月回看对照。只看不落键、读档清洗防
 * 假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。广州1店平常价、昨日营
 * 收 ¥9,000 约 240 单、客单约 ¥38，涨一档单量不变月
 * 营收多 ¥27,000、降一档少 ¥27,000；试一周办事费底
 * 钱 ¥2,000 + 跑动 ¥1,800 = ¥3,800，安抚老客 ¥1,500
 * + ¥1,100 = ¥2,600。客村店降一档、深圳店已是最高一
 * 档（试一周往下试），新店营收单量暂缺，旧店停
 * 业。本月流水：营收 ¥300,000、食材 ¥90,000、毛利
 * ¥210,000、利润 ¥128,400。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'cost354.js');
  load(g, 'price380.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城',
      kind: '粤菜', status: '营业中', area: 180, seats: 60, staff: 14,
      revenue: 9100, health: 92, rating: 4.6, mgr: '陈小梅',
      priceFactor: 1.0, lastDay: { revenue: 9000, orders: 240 } },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村',
      kind: '粤菜', status: '营业中', area: 150, seats: 50, staff: 12,
      revenue: 6100, health: 88, rating: 4.4, mgr: '李强',
      priceFactor: 0.9, lastDay: { revenue: 6000, orders: 200 } },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城',
      kind: '茶饮', status: '营业中', area: 100, seats: 40, staff: 8,
      revenue: 5100, health: 85, rating: 4.3, mgr: '王芳',
      priceFactor: 1.1, lastDay: { revenue: 5000, orders: 125 } },
    { id: 4, name: '行无疆·新店', city: '广州', zone: '天河',
      kind: '粤菜', status: '营业中', area: 50, seats: 20, mgr: '' },
    { id: 5, name: '行无疆·旧店', city: '北京', zone: '朝阳',
      kind: '快餐', status: '停业', area: 120, revenue: 0, mgr: '刘洋',
      priceFactor: 1.0, lastDay: { revenue: 3000, orders: 100 } }
  ];
  GAME.state.money.journal = [
    { day: 213, acct: 'rev_store', amountC: 30000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -9000000, memo: '食材',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'labor', amountC: -6000000, memo: '工资',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rent', amountC: -2160000, memo: '门店租金',
      bizRef: { type: 'store', id: 1 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.price380)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：价位档客单单量四客群口碑算术毛利机会成本关系，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'price380View(1)');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.openCount).toBe(4);
  expect(v.rows[0].name).toBe('行无疆·广州1店'); // 涨一档多收最多排最前
  const sel = v.sel;
  expect(sel).toMatchObject({ id: '1', mgr: '陈小梅', tierBp: 100,
    tierName: '平常价', dailyRev: 9000, orders: 240, ticket: 38,
    rating: 4.6 });
  expect(sel.up).toMatchObject({ toBp: 110, toName: '涨一档', pct: 10,
    ticketYuan: 41, ticketDeltaYuan: 4, dailyDeltaYuan: 900,
    monthlyDeltaYuan: 27000, keepOrdersPct: -9.1 });
  expect(sel.down).toMatchObject({ toBp: 90, toName: '降一档',
    monthlyDeltaYuan: -27000, keepOrdersPct: 11.1 });
  expect(sel.profit).toMatchObject({ revYuan: 300000, foodYuan: 90000,
    grossYuan: 210000, grossPct: 70, profitYuan: 128400 });
  expect(sel.groups).toBeNull(); // 结伴客人账不在场明说暂缺
  expect(v.group.totalDailyRev).toBe(9000 + 6000 + 5000);
  expect(v.group.upMonthlyDeltaYuan).toBe(27000 + 20000);
  expect(v.group.topTierCount).toBe(1);
  expect(v.chain.map(s => s.key)).toEqual(
    ['tier', 'guests', 'arith', 'money', 'opportunity', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('店长陈小梅');
  expect(chainText).toContain('按「平常价」卖');
  expect(chainText).toContain('客单价约 ¥38');
  expect(chainText).toContain('四类结伴客人构成暂缺');
  expect(chainText).toContain('价格敏感的客人对价最上心');
  expect(chainText).toContain('一个月营收多 ¥27,000');
  expect(chainText).toContain('这里不编数');
  expect(chainText).toContain('毛利 ¥210,000');
  expect(chainText).toContain('小步调价试一周眼下要花 ¥3,800');
  expect(chainText).toContain('总部运营');
  expect(chainText).toContain('老客认的是这家店的味道与实在');
  expect(v.steps.trial).toMatchObject({ baseYuan: 2000,
    subYuan: 1800, totalYuan: 3800, can: true });
  expect(v.steps.soothe).toMatchObject({ baseYuan: 1500,
    subYuan: 1100, totalYuan: 2600, can: true });
  const html = ev(g, 'price380CardHTML()');
  expect(html).toContain('▲ 哪家店涨一档多收最多');
  expect(html).toContain('¥ 小步调价试一周');
  expect(html).toContain('¥ 维持现价做老客安抚');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 开局零变化、不替售价落键
});

test('四客群在场守卫读构成，最高一档试一周往下试', () => {
  const g = fresh();
  ev(g, `
  function popSocialOf(store) {
    return { groups: [
      { name: '朋友聚餐', share: 0.14, ticketMul: 1.3 },
      { name: '同事午餐', share: 0.16, ticketMul: 1.05 },
      { name: '家庭消费', share: 0.12, ticketMul: 1.25 },
      { name: '情侣约会', share: 0.06, ticketMul: 1.15 } ] };
  }
  function popProfileOf(store, day) { return { priceName: '街坊对价格很上心' }; }`);
  const v = J(g, 'price380View(1)');
  expect(v.sel.groups).toHaveLength(4);
  expect(v.sel.groups[0]).toMatchObject({ name: '朋友聚餐', sharePct: 14 });
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('朋友聚餐约占订单 14%');
  expect(chainText).toContain('家庭消费约占订单 12%');
  expect(chainText).toContain('街坊对价格很上心');
  expect(hasKey(g)).toBe(false);

  const v3 = J(g, 'price380View(3)');
  expect(v3.sel.tierName).toBe('涨一档');
  expect(v3.sel.up).toBeNull(); // 已经是最高一档
  expect(v3.sel.down.monthlyDeltaYuan).toBe(-13636);
  const ask = J(g, `price380Help(3, 'trial')`);
  expect(ask.needConfirm).toBe(true);
  expect(ask.targetTierBp).toBe(100); // 往下试到平常价
  expect(ask.deltaMonthly).toBe(-13636);
  expect(hasKey(g)).toBe(false);
});

test('亲手干预：两步确认、真扣现金记凭证、不改售价档、别店不动、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, 'price380View(2).sel');
  const ask = J(g, `price380Help(1, 'trial')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(3800);
  expect(ask.msg).toContain('不改门店售价档');
  expect(ask.msg).toContain('价格敏感的客人先有反应');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `price380Help(1, '小步调价试一周', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^PR-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'trial', tierBpBefore: 100,
    targetTierBpBefore: 110, ticketBefore: 38, ordersBefore: 240,
    dailyRevBefore: 9000, deltaMonthlyBefore: 27000,
    ratingBefore: 4.6, profitBefore: 128400,
    baseYuan: 2000, subYuan: 1800, totalYuan: 3800 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3800);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-3800 * 100);
  expect(String(hit.bizRef.id)).toBe('1'); // 挂店号
  expect(hit.bizRef.type).toBe('price380');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores); // 不改真实售价档
  expect(J(g, 'price380View(2).sel')).toEqual(otherBefore); // 未受影响店不动
  expect(hasKey(g)).toBe(true);

  // 同一家店三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `price380Help(1, 'soothe', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别的店不受这家冷却影响：客村店安抚老客照日营收算费
  const soothe = J(g, `price380Act('soothe', 2, true)`);
  expect(soothe.ok).toBe(true);
  expect(soothe.docNo).toMatch(/-002$/);
  expect(soothe).toMatchObject({ tierBpBefore: 90,
    targetTierBpBefore: 90, deltaMonthlyBefore: 0, totalYuan: 2200 });

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, 'price380View(1)');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 6000 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('价位档办时平常价、眼下平常价');
  expect(hist.text).toContain('客单价办时¥38、眼下¥38');
  expect(hist.text).toContain('不都算到这一笔头上');
  // 隔满三十天广州1店可以再办，单号递增
  const r3 = J(g, `price380Help(1, 'soothe', true)`);
  expect(r3.ok).toBe(true);
  expect(r3.docNo).toMatch(/-003$/);
});

test('拒绝零副作用：假店假种类、暂缺、停业、现金不够、大额核对门', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `price380Help(99, 'trial', true)`).reason).toBe('store');
  expect(J(g, `price380Help(1, 'raise', true)`).reason).toBe('kind');
  const missing = J(g, `price380Help(4, 'trial', true)`);
  expect(missing.ok).toBe(false);
  expect(missing.msg).toContain('暂缺');
  const closed = J(g, `price380Help(5, 'soothe', true)`);
  expect(closed.ok).toBe(false);
  expect(closed.msg).toContain('没在营业');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `price380Help(1, 'trial', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
  ev(g, 'GAME.state.money.cash = 500000;');

  // 大额核对门没确认：一分钱不动、不落键
  ev(g, `function governanceMajorExecuteGate() {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; }`);
  const gated = J(g, `price380Help(1, 'trial', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(gated.msg).toContain('一分钱不动');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
});

test('账不在场明说暂缺：新店无档无单、名单空', () => {
  const g = fresh();
  const v4 = J(g, 'price380View(4)');
  // 没记过档的店按门店售价那条路的规矩按平常价卖，
  // 但营收单量暂缺，客单算不了、干预办不了
  expect(v4.sel.tierBp).toBe(100);
  expect(v4.sel.ticket).toBeNull();
  expect(v4.chain[0].text).toContain('日营收暂缺');
  expect(v4.chain[0].text).toContain('客单价先算不了');
  expect(v4.missing.join('')).toContain('日营收');
  expect(ev(g, 'GAME.state.stores.list[3].priceFactor')).toBeFalsy();

  ev(g, 'GAME.state.stores.list = [];');
  const v = J(g, 'price380View()');
  expect(v.known).toBe(false);
  expect(v.rows).toEqual([]);
  expect(v.text).toContain('不编价位档');
  expect(ev(g, 'price380CardHTML()')).toContain('暂缺');
  expect(hasKey(g)).toBe(false);
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `price380Help(1, 'trial', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.price380));
  saved.entries.unshift({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'soothe',
    storeId: '2', storeName: '行无疆·客村店',
    tierBpBefore: 90, targetTierBpBefore: 90,
    ticketBefore: 30, ordersBefore: 200, dailyRevBefore: 6000,
    deltaMonthlyBefore: 0, ratingBefore: 4.4, profitBefore: null,
    baseYuan: 1500, subYuan: 700, totalYuan: 2200,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'trial', storeId: '1',
    docNo: 'PR-20990101-099', day: 99999, tierBpBefore: 100 });
  saved.entries.push({ kind: 'trial', storeId: '__proto__',
    docNo: 'PR-20261203-100', day: GAME.state.time.day,
    tierBpBefore: 100 });
  saved.entries.push({ kind: 'trial', storeId: '1',
    docNo: 'PR-20261203-101', day: GAME.state.time.day,
    tierBpBefore: 100, targetTierBpBefore: 85,
    ticketBefore: 38, ordersBefore: 240, dailyRevBefore: 9000,
    deltaMonthlyBefore: -40500, ratingBefore: 4.6,
    profitBefore: null, baseYuan: 2000, subYuan: 1800,
    totalYuan: 3800, basis: '跳档的假记录' });
  saved.stores = { '2': { storeId: '2',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  price380Restore(saved);`);
  const st = J(g, 'GAME.state.cross.price380');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].kind).toBe('trial');
  expect(st.entries[0].storeId).toBe('1');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.stores['2']).toBeUndefined(); // 假冷却不算数
  expect(st.stores['1'].count).toBe(1);
  ev(g, 'price380Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'price380View()').history).toEqual([]);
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
  price380Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask|trial|1');
  price380Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_prc380SelId')).toBe('1');
  expect(ev(g, '_prc380Confirm')).toBe('trial:1');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes|trial|1');
  price380Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3800);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_prc380Msg')).toContain('小步调价试一周');
});

test('回归：客单不跨日拼凑，截断保每店最近一笔，假记录不设冷却', () => {
  const g = fresh();
  /* 昨日营收配今日客人除不出客单：明说算不了，也不办事 */
  ev(g, `var s1 = GAME.state.stores.list[0];
    s1.revenue = null; s1.todayCust = 100;
    s1.lastDay = { revenue: 9000 };`);
  const v = J(g, 'price380View(1)');
  expect(v.sel.dailyRev).toBe(9000);
  expect(v.sel.orders).toBe(100);
  expect(v.sel.ticket).toBeNull();
  expect(v.sel.revPaired).toBe(false);
  const before = snap(g);
  const bad = J(g, `price380Help(1, 'trial', true)`);
  expect(bad.ok).toBe(false);
  expect(bad.msg).toContain('客单价算不出来');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);
  ev(g, `var s1b = GAME.state.stores.list[0];
    s1b.revenue = 9100; delete s1b.todayCust;
    s1b.lastDay = { revenue: 9000, orders: 240 };`);
  const r = J(g, `price380Help(1, 'trial', true)`);
  expect(r.ok).toBe(true);
  const good = J(g, 'GAME.state.cross.price380.entries[0]');
  const fake = { ...good, storeId: '2',
    docNo: good.docNo.replace('-001', '-002') };
  ev(g, `price380Restore(${JSON.stringify({
    v: 1, seq: 2, engagedDay: 214, entries: [fake, good] })})`);
  let st = J(g, 'GAME.state.cross.price380');
  expect(st.entries).toHaveLength(1);
  expect(st.stores['2']).toBeUndefined();
  const clones = [];
  for (let i = 0; i < 70; i++) {
    clones.push({ ...good, storeId: String(100 + i),
      docNo: good.docNo.replace('-001', '-' + String(100 + i)) });
  }
  ev(g, 'GAME.state.money.journalDroppedDay = 214;');
  ev(g, `price380Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries: [...clones, good] })})`);
  st = J(g, 'GAME.state.cross.price380');
  expect(st.entries.length).toBeGreaterThan(60);
  expect(st.stores['1'].lastDay).toBe(214);
});
