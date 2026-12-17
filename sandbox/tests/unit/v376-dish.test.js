/* twin v3.76 · 哪道菜最不挣钱（dish376.js）：菜单上的菜
 * 按一天毛利排行（售价/单份食材钱/销量/每份与一天毛
 * 利）只读现账，暂缺明说不编；亲手给一道菜试吃改良一
 * 轮（两步确认、只走公司现金 misc 科目一处出口留单号
 * 凭证、同菜隔二十一天、正研发回炉不重复折腾、拒绝零
 * 副作用、只记台账不改售价配方销量）；回看近一个月对
 * 照。只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。菜单四道菜：
 * 时令小炒拼盘 售价¥18、食材钱占售价110%（¥19.80），
 * 日均200份，一天毛利 -¥360，卖一份亏一份排最前；
 * 鲜虾云吞面 售价¥24，配方现算单份食材钱 ¥16.50
 * （虾仁0.6×¥26＋青菜0.2×¥4.5），近三天日均110份，
 * 一天毛利 ¥825；回锅肉饭一天 ¥16,380、炭火烤鱼一天
 * ¥12,240。试吃时令小炒：工时¥1,200＋六十份食材
 * 60×¥19.80=¥1,188，一共 ¥2,388。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'dish376.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.dishes = {
    library: [
      { id: 'dish1', name: '鲜虾云吞面', cat: '主食', stage: '稳定',
        price: 24, costRate: 0,
        recipe: [ { inv: '冻品虾仁', qty: 0.6 }, { inv: '青菜（时令）', qty: 0.2 } ],
        soldToday: 130, soldTotal: 9000, rating: 4.2, ratingCnt: 800,
        hist: [ { day: 211, sold: 100 }, { day: 212, sold: 120 },
                { day: 213, sold: 110 } ], rd: null },
      { id: 'dish2', name: '现炒回锅肉饭', cat: '主食', stage: '爆款',
        price: 28, costRate: 0.35, recipe: [],
        soldToday: 900, soldTotal: 60000, rating: 4.6, ratingCnt: 5000,
        hist: [], rd: null },
      { id: 'dish3', name: '炭火烤鱼（小份）', cat: '热菜', stage: '稳定',
        price: 68, costRate: 0.4, recipe: [],
        soldToday: 300, soldTotal: 20000, rating: 4.4, ratingCnt: 2000,
        hist: [], rd: null },
      { id: 'dish4', name: '时令小炒拼盘', cat: '热菜', stage: '衰退',
        price: 18, costRate: 1.1, recipe: [],
        soldToday: 200, soldTotal: 15000, rating: 3.6, ratingCnt: 900,
        hist: [], rd: null },
      { id: 'dish5', name: '还在研发的菜', cat: '热菜', stage: '研发中',
        price: 40, costRate: 0.3, recipe: [],
        soldToday: 0, soldTotal: 0, rating: 0, ratingCnt: 0,
        hist: [], rd: { result: '在研' } }
    ],
    menu: ['dish1', 'dish2', 'dish3', 'dish4']
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, dishes: GAME.state.dishes,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.dish376)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('排行读现账：一天毛利低的在前、配方现算食材钱、暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'dish376View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.menuCount).toBe(4); // 研发中的菜不在菜单上，不进排行
  expect(v.offMenuCount).toBe(1);
  expect(v.soldTodayTotal).toBe(1530);
  expect(v.dayMarginTotal).toBe(29085);
  expect(v.rows.map(r => r.dishId)).toEqual(['dish4', 'dish1', 'dish3', 'dish2']);
  expect(v.selId).toBe('dish4'); // 默认看最不挣钱的那道
  expect(v.worst).toMatchObject({ dishId: 'dish4', price: 18,
    unitCost: 19.8, unitMargin: -1.8, marginRate: -10,
    avgSold: 200, dayMargin: -360, levelLabel: '卖一份亏一份' });
  const shrimp = v.rows.find(r => r.dishId === 'dish1');
  expect(shrimp).toMatchObject({ unitCost: 16.5, unitMargin: 7.5,
    avgSold: 110, soldToday: 130, dayMargin: 825, levelLabel: '毛利过薄' });
  expect(shrimp.reasons.join('')).toContain('单份食材钱 ¥16.50');
  expect(v.text).toContain('最不挣钱的是「时令小炒拼盘」');
  const html = ev(g, 'dish376CardHTML()');
  expect(html).toContain('● 一天毛利排行（低的在前）');
  expect(html).toContain('¥ 试吃改良');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box'); // 零重叠加固
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 不替菜品账落键、不改账
});

test('试吃改良一轮：两步确认、真扣现金记凭证、菜品账不动、回看对照', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `dish376Taste('dish4')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2388);
  expect(ask.msg).toContain('不改售价不改配方不添销量');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `dish376Taste('时令小炒拼盘', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^SC-\d{8}-001$/);
  expect(r.baseYuan).toBe(1200);
  expect(r.sampleYuan).toBe(1188);
  expect(r.totalYuan).toBe(2388);
  expect(r.dayMarginBefore).toBe(-360);
  expect(r.basis).toContain('不改售价不改配方不添销量');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2388);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-2388 * 100);
  expect(J(g, 'GAME.state.dishes')).toEqual(before.dishes); // 不改菜品账
  expect(hasKey(g)).toBe(true);

  const v = J(g, `dish376View('dish4')`);
  expect(v.sel.tasteCount).toBe(1);
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 2388 });
  expect(v.history[0].text).toContain('试吃时售价 ¥18.00');
  expect(v.history[0].text).toContain('眼下一天毛利约 -¥360');

  // 同一道菜二十一天内再试吃：整笔不动；别的菜不受影响
  const mid = snap(g);
  const again = J(g, `dish376Taste('dish4', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再试吃');
  expect(snap(g)).toEqual(mid);
  const other = J(g, `dish376Act('taste', { dishId: 'dish1' })`);
  expect(other.needConfirm).toBe(true);

  // 隔满二十一天可以再试吃，单号递增
  adv(g, 21);
  const r2 = J(g, `dish376Taste('dish4', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-002$/);
});

test('拒绝零副作用：假菜、正研发回炉、账缺一格、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `dish376Taste('dish99', true)`).ok).toBe(false);
  expect(J(g, `dish376Taste('', true)`).reason).toBe('dish');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 正研发回炉：同一道菜不折腾两遍
  ev(g, `GAME.state.dishes.library[1].rd = { result: '在研' };`);
  const busy = J(g, `dish376Taste('dish2', true)`);
  expect(busy.ok).toBe(false);
  expect(busy.msg).toContain('正研发回炉');
  ev(g, `GAME.state.dishes.library[1].rd = null;`);

  // 销量暂缺：排行照摆、排在后面，试吃婉拒
  ev(g, `delete GAME.state.dishes.library[2].soldToday;`);
  const v = J(g, 'dish376View()');
  const fish = v.rows.find(r => r.dishId === 'dish3');
  expect(fish.avgSold).toBeNull();
  expect(fish.dayMargin).toBeNull();
  expect(v.rows[v.rows.length - 1].dishId).toBe('dish3');
  expect(v.missing.join('')).toContain('暂缺');
  const lack = J(g, `dish376Taste('dish3', true)`);
  expect(lack.ok).toBe(false);
  expect(lack.msg).toContain('暂缺');
  ev(g, `GAME.state.dishes.library[2].soldToday = 300;`);

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `dish376Taste('dish4', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'GAME.state.money.journal')).toEqual([]);
});

test('账不在场明说暂缺：菜品账没了不编排行、试吃婉拒零副作用', () => {
  const g = fresh();
  ev(g, 'GAME.state.dishes = null;');
  const v = J(g, 'dish376View()');
  expect(v.known).toBe(false);
  expect(v.rows).toEqual([]);
  expect(v.text).toContain('不编排行');
  expect(v.missing.join('')).toContain('暂缺');
  const r = J(g, `dish376Taste('dish4', true)`);
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const html = ev(g, 'dish376CardHTML()');
  expect(html).toContain('暂缺');
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `dish376Taste('dish4', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.dish376));
  saved.entries.push({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'taste',
    dishId: 'dish1', dishName: '鲜虾云吞面', servings: 60,
    priceBefore: 24, unitCostBefore: 16.5, avgSoldBefore: 110,
    soldTodayBefore: 130, dayMarginBefore: 825, marginRateBefore: 31.3,
    baseYuan: 1200, sampleYuan: 990, totalYuan: 2190,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'taste', dishId: 'dish4',
    docNo: 'SC-20990101-099', day: 99999, servings: 60 });
  saved.entries.push({ kind: 'taste', dishId: '__proto__',
    docNo: 'SC-20261203-100', day: GAME.state.time.day, servings: 60 });
  saved.dishes = { dish1: { dishId: 'dish1',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  dish376Restore(saved);`);
  const st = J(g, 'GAME.state.cross.dish376');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].dishId).toBe('dish4');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.dishes.dish1).toBeUndefined(); // 假冷却不算数
  expect(st.dishes.dish4.count).toBe(1);
  expect(J(g, `dish376Taste('dish1')`).needConfirm).toBe(true);
  ev(g, 'dish376Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'dish376View()').history).toEqual([]);
});

test('卡片按钮：选菜、先问一句、确认试吃都走同一入口', () => {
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
  mkBtn('sel:dish1');
  dish376Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask:dish1');
  dish376Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_dish376SelId')).toBe('dish1');
  expect(ev(g, '_dish376Confirm')).toBe('dish1');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes:dish1');
  dish376Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2190);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_dish376Msg')).toContain('给「鲜虾云吞面」做了一轮试吃改良');
});

test('v3.77回归：菜名与单价入口预检、id与菜名对应、验真绑bizRef', () => {
  const g = fresh();
  ev(g, `GAME.state.dishes.library[3].name = '时令<小炒>';`);
  const badName = J(g, `dish376Taste('dish4', true)`);
  expect(badName.ok).toBe(false);
  expect(badName.msg).toContain('编号或名字暂缺');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
  // 售价小到四舍五入为零：入口预检拦下
  ev(g, `GAME.state.dishes.library[3].name = '时令小炒拼盘';
    GAME.state.dishes.library[3].price = 0.004;
    GAME.state.dishes.library[3].costRate = 3;`);
  const zero = J(g, `dish376Taste('dish4', true)`);
  expect(zero.ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
  ev(g, `GAME.state.dishes.library[3].price = 18;
    GAME.state.dishes.library[3].costRate = 1.1;`);

  const r = J(g, `dish376Taste('dish4', true)`);
  expect(r.ok).toBe(true);
  // 同单号假记录顶着dish1编号、dish4菜名排在前面也抢不到验真
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.dish376));
  var fake = JSON.parse(JSON.stringify(saved.entries[0]));
  fake.dishId = 'dish1';
  saved.entries.unshift(fake);
  dish376Restore(saved);`);
  let st = J(g, 'GAME.state.cross.dish376');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].dishId).toBe('dish4');
  expect(st.entries[0].verified).toBe(true);
  // 编号与菜名对不上库、又没凭证的记录不留
  ev(g, `
  var saved2 = JSON.parse(JSON.stringify(GAME.state.cross.dish376));
  saved2.entries[0].dishId = 'dish2';
  dish376Restore(saved2);`);
  expect(J(g, 'GAME.state.cross.dish376').entries).toHaveLength(0);
  // 流水bizRef删掉后只剩摘要，不算验真（真记录本身照留）
  const g2 = fresh();
  expect(J(g2, `dish376Taste('dish4', true)`).ok).toBe(true);
  ev(g2, `GAME.state.money.journal.forEach(function (e) { delete e.bizRef; });
    dish376Restore(JSON.parse(JSON.stringify(GAME.state.cross.dish376)));`);
  st = J(g2, 'GAME.state.cross.dish376');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].verified).toBe(false);
});

test('v3.77回归：截断保每道菜最近一笔，冷却不被旧记录挤掉', () => {
  const g = fresh();
  ev(g, `
  var lib = [], menu = [], entries = [], seq = 0;
  for (var i = 0; i <= 30; i++) {
    lib.push({ id: 'k' + i, name: '菜' + i, price: 10, costRate: 0.5,
      recipe: [], soldToday: 10, hist: [], rd: null });
    menu.push('k' + i);
  }
  GAME.state.dishes = { library: lib, menu: menu };
  GAME.state.money.journal = [];
  function mkEntry(i, day, verified) {
    seq++;
    var docNo = 'SC-' + _dish376Ymd(day) + '-' + String(seq).padStart(3, '0');
    entries.push({ docNo: docNo, kind: 'taste', dishId: 'k' + i,
      dishName: '菜' + i, servings: 60, priceBefore: 10,
      unitCostBefore: 5, avgSoldBefore: 10, soldTodayBefore: 10,
      dayMarginBefore: 50, marginRateBefore: 50,
      baseYuan: 1200, sampleYuan: 300, totalYuan: 1500,
      day: day, basis: '试吃' });
    if (verified) {
      GAME.state.money.journal.push({ day: day, acct: 'misc',
        amountC: -150000,
        bizRef: { type: 'dish376', id: 'k' + i },
        memo: '试吃改良 「菜' + i + '」 60 份（单号 ' + docNo + '）' });
    }
  }
  for (var j = 0; j < 30; j++) { mkEntry(j, 120, true); mkEntry(j, 160, true); }
  mkEntry(30, 180, false);
  mkEntry(30, 214, false);
  dish376Restore({ v: 1, seq: seq, engagedDay: 120, entries: entries });`);
  const st = J(g, 'GAME.state.cross.dish376');
  expect(st.entries).toHaveLength(60);
  expect(st.dishes.k30.lastDay).toBe(214);
  expect(st.entries.some(e => e.dishId === 'k30' && e.day === 214)).toBe(true);
});
