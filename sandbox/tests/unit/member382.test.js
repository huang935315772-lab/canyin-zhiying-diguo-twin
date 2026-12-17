/* twin v3.82 · 老客回来怎么传到账上（member382.js）：
 * 复购率/还常来与久没来的人→客单单量→本月让利→每多
 * 回来一百单的算术→毛利与集团现金→机会成本→品牌营
 * 销/店长/老客关系，只读现账；亲手给久没来的老客备回
 * 店小礼或给常客稳住出品与回访（两步确认、只走公司现
 * 金 misc 科目一处出口留单号凭证、两件合算隔三十天、
 * 拒绝零副作用、只记台账快照不改会员账）；一个月回看
 * 对照。只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。在册会员 10,000 人、还
 * 常来 9,000 人、久没来 800 人、太久没来 200 人，复购
 * 率 41%，本月让利 ¥18,000；两家营业店昨日营收
 * ¥9,000/240 单与 ¥6,000/200 单，合起来日营收
 * ¥15,000、440 单、客单约 ¥34。本月公司营收
 * ¥900,000、食材 ¥270,000、毛利 ¥630,000、利润
 * ¥300,000，让利占营收 2%、食材占 30%，每多回来一百
 * 单营收多 ¥3,400、让利吃 ¥68、食材吃 ¥1,020、剩
 * ¥2,312。备小礼招呼 300 人花 ¥1,500+¥3,600=¥5,100，
 * 稳常客 ¥1,200+¥2,400=¥3,600。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'cost354.js');
  load(g, 'member382.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.member = {
    total: 10000,
    byTier: { normal: 6000, silver: 2500, gold: 1000, black: 500 },
    sleep: [
      { seg: 'family', tier: 'normal', count: 500, lost: 120 },
      { seg: 'office', tier: 'silver', count: 300, lost: 80 } ],
    concession: { monthYuan: 18000, totalYuan: 90000 },
    stored: { balance: 386000 },
    points: { issued: 100000, redeemed: 60000, expired: 5000 }
  };
  GAME.state.delivery = { stats: { repurchase: 41 } };
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城',
      kind: '粤菜', status: '营业中', mgr: '陈小梅',
      revenue: 9100, lastDay: { revenue: 9000, orders: 240 } },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村',
      kind: '粤菜', status: '营业中', mgr: '李强',
      revenue: 6100, lastDay: { revenue: 6000, orders: 200 } },
    { id: 3, name: '行无疆·旧店', city: '北京', zone: '朝阳',
      kind: '快餐', status: '停业', mgr: '刘洋',
      lastDay: { revenue: 3000, orders: 100 } }
  ];
  GAME.state.money.journal = [];
  function finMonthPL(year, ym) {
    return { revC: 90000000, netC: 30000000, rows: [
      { key: 'food', label: '食材', amtC: 27000000 },
      { key: 'util', label: '水电燃气', amtC: 3000000 },
      { key: 'other', label: '其他变动', amtC: 2000000 },
      { key: 'rent', label: '租金', amtC: 9000000 },
      { key: 'labor', label: '人工', amtC: 18000000 },
      { key: 'tax', label: '税费', amtC: 1000000 } ] };
  }`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  member: GAME.state.member, delivery: GAME.state.delivery,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.member382)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：复购客单让利算术毛利现金机会成本关系，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'member382View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.repurchase).toBe(41);
  expect(v.book).toMatchObject({ total: 10000, tierTotal: 10000,
    sleep: 800, lost: 200, active: 9000, concessionMonth: 18000,
    storedBalance: 386000, pointsOutstanding: 35000 });
  expect(v.stores).toMatchObject({ openCount: 2, pairedCount: 2,
    dailyRev: 15000, orders: 440, ticket: 34 });
  expect(v.profit).toMatchObject({ revYuan: 900000, foodYuan: 270000,
    grossYuan: 630000, grossPct: 70, profitYuan: 300000 });
  expect(v.arith).toMatchObject({ concessionPct: 2, foodPct: 30,
    rev100Yuan: 3400, concession100Yuan: 68, food100Yuan: 1020,
    keep100Yuan: 2312 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['repeat', 'ticket', 'concession', 'arith', 'money',
     'opportunity', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('复购率眼下约 41%');
  expect(chainText).toContain('还常来的约 9,000 人');
  expect(chainText).toContain('客单价约 ¥34');
  expect(chainText).toContain('本月给会员让利约 ¥18,000');
  expect(chainText).toContain('每多回来一百单，营收多约 ¥3,400');
  expect(chainText).toContain('还剩约 ¥2,312');
  expect(chainText).toContain('这里不编数、不打包票');
  expect(chainText).toContain('毛利 ¥630,000');
  expect(chainText).toContain('会员储值还欠着约 ¥386,000');
  expect(chainText).toContain('别把储值当新营收');
  expect(chainText).toContain('约多回来 221 单才回本');
  expect(chainText).toContain('品牌营销');
  expect(chainText).toContain('店长陈小梅');
  expect(v.steps.gift).toMatchObject({ pool: 800, people: 300,
    baseYuan: 1500, subYuan: 3600, totalYuan: 5100, can: true });
  expect(v.steps.care).toMatchObject({ pool: 9000, people: 300,
    baseYuan: 1200, subYuan: 2400, totalYuan: 3600, can: true });
  const html = ev(g, 'member382CardHTML()');
  expect(html).toContain('☰ 老客回来这一串');
  expect(html).toContain('¥ 给久没来的老客备回店小礼');
  expect(html).toContain('¥ 给常客稳住出品与回访');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 开局零变化、不替会员账落键
});

test('亲手干预：两步确认、真扣现金记凭证、不改会员账、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `member382Help('gift')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(5100);
  expect(ask.msg).toContain('不改会员账');
  expect(ask.msg).toContain('不打包票');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `member382Help('给久没来的老客备回店小礼', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^MB-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'gift', people: 300, poolBefore: 800,
    totalBefore: 10000, activeBefore: 9000, sleepBefore: 800,
    lostBefore: 200, repurchaseBefore: 41, ticketBefore: 34,
    ordersBefore: 440, dailyRevBefore: 15000,
    concessionMonthBefore: 18000, grossPctBefore: 70,
    profitBefore: 300000, baseYuan: 1500, subYuan: 3600,
    totalYuan: 5100 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 5100);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-5100 * 100);
  expect(hit.bizRef).toEqual({ type: 'member382', id: 'gift' });
  expect(J(g, 'GAME.state.member')).toEqual(before.member); // 不改会员账
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.delivery')).toEqual(before.delivery);
  expect(hasKey(g)).toBe(true);

  // 两件合算三十天内不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `member382Help('care', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, 'member382View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 5100 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('复购率办时41%、眼下41%');
  expect(hist.text).toContain('客单价办时¥34、眼下¥34');
  expect(hist.text).toContain('不都算到这一笔头上');
  // 隔满三十天可以再办另一件，单号递增
  const r2 = J(g, `member382Act('care', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-002$/);
  expect(r2).toMatchObject({ kind: 'care', people: 300,
    poolBefore: 9000, totalYuan: 3600 });
});

test('拒绝零副作用：假种类、暂缺、人太少、现金不够、大额核对门', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `member382Help('raise', true)`).reason).toBe('kind');
  ev(g, 'delete GAME.state.delivery;');
  const missing = J(g, `member382Help('gift', true)`);
  expect(missing.ok).toBe(false);
  expect(missing.msg).toContain('复购率暂缺');
  ev(g, 'GAME.state.delivery = { stats: { repurchase: 41 } };');
  ev(g, `GAME.state.member.sleep = [{ seg: 'family', tier: 'normal',
    count: 20, lost: 0 }];`);
  const few = J(g, `member382Help('gift', true)`);
  expect(few.ok).toBe(false);
  expect(few.msg).toContain('太少了');
  ev(g, `GAME.state.member.sleep = [
    { seg: 'family', tier: 'normal', count: 500, lost: 120 },
    { seg: 'office', tier: 'silver', count: 300, lost: 80 } ];`);
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `member382Help('gift', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
  ev(g, 'GAME.state.money.cash = 500000;');

  // 大额核对门没确认：一分钱不动、不落键
  ev(g, `function governanceMajorExecuteGate() {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; }`);
  const gated = J(g, `member382Help('gift', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(gated.msg).toContain('一分钱不动');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
});

test('账不在场明说暂缺：会员账缺、客单不跨日拼凑', () => {
  const g = fresh();
  ev(g, 'delete GAME.state.member;');
  const v = J(g, 'member382View()');
  expect(v.known).toBe(false);
  expect(v.text).toContain('不编复购率');
  expect(v.missing.join('')).toContain('会员总数');
  expect(ev(g, 'member382CardHTML()')).toContain('暂缺');
  expect(ev(g, `'member' in GAME.state`)).toBe(false); // 不替会员账落键
  expect(hasKey(g)).toBe(false);

  const g2 = fresh();
  /* 昨日营收配今日客人除不出客单：明说算不了，也不办事 */
  ev(g2, `GAME.state.stores.list.forEach(function (s) {
    s.revenue = null; s.todayCust = 100;
    s.lastDay = { revenue: 9000 }; });`);
  const v2 = J(g2, 'member382View()');
  expect(v2.stores.ticket).toBeNull();
  expect(v2.chain[1].text).toContain('不跨日拼凑');
  const bad = J(g2, `member382Help('gift', true)`);
  expect(bad.ok).toBe(false);
  expect(bad.msg).toContain('客单价算不出来');
  expect(hasKey(g2)).toBe(false);
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `member382Help('gift', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.member382));
  saved.entries.unshift({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'care',
    people: 300, poolBefore: 9000, totalBefore: 10000,
    activeBefore: 9000, sleepBefore: 800, lostBefore: 200,
    repurchaseBefore: 41, ticketBefore: 34, ordersBefore: 440,
    dailyRevBefore: 15000, concessionMonthBefore: 18000,
    grossPctBefore: 70, profitBefore: 300000,
    baseYuan: 1200, subYuan: 2400, totalYuan: 3600,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'gift',
    docNo: 'MB-20990101-099', day: 99999 });
  saved.entries.push({ kind: 'gift', people: 300, poolBefore: 800,
    totalBefore: 100, activeBefore: 9000, sleepBefore: 800,
    lostBefore: 200, repurchaseBefore: 41, ticketBefore: 34,
    ordersBefore: 440, dailyRevBefore: 15000,
    concessionMonthBefore: 18000, grossPctBefore: null,
    profitBefore: null, baseYuan: 1500, subYuan: 3600,
    totalYuan: 5100, docNo: 'MB-20261203-100',
    day: GAME.state.time.day, basis: '人数对不上的假记录' });
  saved.lastDay = 1; saved.count = 99; saved.seq = 9999999999;
  member382Restore(saved);`);
  const st = J(g, 'GAME.state.cross.member382');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].kind).toBe('gift');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.count).toBe(1); // 假次数不算数
  expect(st.lastDay).toBe(214); // 假日子不算数、冷却照真记录
  const again = J(g, `member382Help('care', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  ev(g, 'member382Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'member382View()').history).toEqual([]);
});

test('卡片按钮：先问一句、确认干预都走同一入口', () => {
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
  mkBtn('ask|gift');
  member382Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_mem382Confirm')).toBe('gift');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes|gift');
  member382Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 5100);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_mem382Msg')).toContain('给久没来的老客备回店小礼');
});
