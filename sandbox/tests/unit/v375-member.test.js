/* twin v3.75 · 老客回没回来（member375.js）：老客按等级
 * 分层（在册/睡着/太久没来/还常来/流失预警）与近月对
 * 照只读现账，暂缺明说不编；亲手回访一批老客（两步确
 * 认、只走公司现金 misc 科目一处出口留单号凭证、同等
 * 隔十四天、防与认真请老会员和沉睡召回重复找、拒绝零
 * 副作用、只记台账不造营收加成）；回看近一个月对照。
 * 只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。在册 122,000 人，睡着
 * 26,900、太久没来 6,220、还常来的 88,880；注册会员
 * 睡走约 31.3% 排最前。金卡睡着 800 人，回访三百人花
 * 工时 ¥800 + 小礼 300×¥16 = ¥5,600。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'member375.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.member = {
    total: 122000,
    byTier: { normal: 80000, silver: 30000, gold: 10000, black: 2000 },
    stored: { balance: 3860000 },
    points: { issued: 100000, redeemed: 60000, expired: 5000, liabilityYuan: 3500 },
    concession: { monthKey: '2026-12', monthYuan: 42000 },
    sleep: [
      { id: 'office|normal', seg: 'office', tier: 'normal', count: 20000,
        lost: 5000, sleepDays: 110, lastRecallDay: -10000, recalls: 0, returnedTotal: 900 },
      { id: 'office|silver', seg: 'office', tier: 'silver', count: 6000,
        lost: 1000, sleepDays: 100, lastRecallDay: -10000, recalls: 0, returnedTotal: 400 },
      { id: 'office|gold', seg: 'office', tier: 'gold', count: 800,
        lost: 200, sleepDays: 120, lastRecallDay: -10000, recalls: 0, returnedTotal: 150 },
      { id: 'office|black', seg: 'office', tier: 'black', count: 100,
        lost: 20, sleepDays: 95, lastRecallDay: -10000, recalls: 0, returnedTotal: 30 }
    ],
    churnWatch: [
      { id: 'c1', tier: 'gold', count: 120, state: '待处理' },
      { id: 'c2', tier: 'silver', count: 300, state: '处理中' },
      { id: 'c3', tier: 'gold', count: 999, state: '已处理' }
    ],
    deep: {
      memberDay: { history: [
        { day: 200, people: 500, skipped: false },
        { day: 170, people: 300, skipped: false } ] },
      winback: { campaigns: [
        { id: 'w1', state: 'settled', startDay: 205, targeted: 1000 },
        { id: 'w2', state: 'settled', startDay: 160, targeted: 800 } ] }
    }
  };
  GAME.state.delivery = { stats: { repurchase: 38.5 } };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, member: GAME.state.member,
  delivery: GAME.state.delivery, cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.member375)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('分层读现账：睡走份额、流失预警、复购率、近月对照，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'member375View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.tierTotal).toBe(122000);
  expect(v.sleepTotal).toBe(26900);
  expect(v.lostTotal).toBe(6220);
  expect(v.activeTotal).toBe(88880);
  expect(v.churnWatchTotal).toBe(420); // 已处理的不算压着
  expect(v.repurchase).toBe(38.5);
  expect(v.storedBalance).toBe(3860000);
  expect(v.pointsOutstanding).toBe(35000);
  expect(v.selTier).toBe('normal'); // 睡走份额最高
  const gold = v.rows.find(r => r.tier === 'gold');
  expect(gold).toMatchObject({ count: 10000, sleep: 800, lost: 200,
    active: 9000, churnWatch: 120, avgSleepDays: 120,
    returnedTotal: 150, sleepShare: 10, levelLabel: '还认店' });
  expect(gold.reasons.join('')).toContain('流失预警还压着 120 人');
  expect(gold.reasons.join('')).toContain('以前找回来过约 150 人');
  expect(v.recent.memberDay.recent).toEqual({ runs: 1, people: 500 });
  expect(v.recent.memberDay.earlier).toEqual({ runs: 1, people: 300 });
  expect(v.recent.winback.recent).toEqual({ runs: 1, people: 1000 });
  expect(v.recent.winback.earlier).toEqual({ runs: 1, people: 800 });
  expect(v.recent.text).toContain('近一个月会员日多回来约 500 人');
  expect(v.text).toContain('近三十天复购率 38.5%');
  const html = ev(g, 'member375CardHTML()');
  expect(html).toContain('● 老客分层');
  expect(html).toContain('¥ 回访一批');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box'); // 零重叠加固
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before);
});

test('回访一批：两步确认、真扣现金记凭证、会员账不动、回看对照', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `member375Visit('gold', 300)`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.people).toBe(300);
  expect(ask.totalYuan).toBe(5600);
  expect(ask.msg).toContain('不添来客也不记营收');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `member375Visit('金卡会员', 300, true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^HF-\d{8}-001$/);
  expect(r.baseYuan).toBe(800);
  expect(r.giftYuan).toBe(4800);
  expect(r.totalYuan).toBe(5600);
  expect(r.sleepBefore).toBe(800);
  expect(r.repurchaseBefore).toBe(38.5);
  expect(r.basis).toContain('回来的人照常走门店的账');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 5600);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-5600 * 100);
  expect(J(g, 'GAME.state.member')).toEqual(before.member); // 不改会员账
  expect(hasKey(g)).toBe(true);

  const v = J(g, `member375View('gold')`);
  expect(v.sel.visitCount).toBe(1);
  expect(v.review.recent).toEqual({ count: 1, people: 300, totalYuan: 5600 });
  expect(v.history[0].text).toContain('回访时这一等睡着 800 人');
  expect(v.history[0].text).toContain('眼下睡着 800 人');

  // 同一等十四天内再回访：整笔不动；别等不受影响
  const mid = snap(g);
  const again = J(g, `member375Visit('gold', 100, true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再回访');
  expect(snap(g)).toEqual(mid);
  const other = J(g, `member375Act('visit', { tier: 'silver', batch: 100 })`);
  expect(other.needConfirm).toBe(true);

  // 隔满十四天可以再回访，单号递增
  adv(g, 14);
  const r2 = J(g, `member375Visit('gold', 100, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-002$/);
});

test('拒绝零副作用：假等级、坏批量、睡着太少、现金不够、正办着不重复找', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `member375Visit('diamond', 100, true)`).ok).toBe(false);
  expect(J(g, `member375Visit('gold', 200, true)`).reason).toBe('batch');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 认真请老会员正办着：同一批人不找两遍
  ev(g, `GAME.state.member.deep.winback.campaigns.push(
    { id: 'w3', state: 'open', startDay: 214, targeted: 500 });`);
  const busy1 = J(g, `member375Visit('gold', 100, true)`);
  expect(busy1.ok).toBe(false);
  expect(busy1.msg).toContain('不找两遍');
  ev(g, `GAME.state.member.deep.winback.campaigns.pop();`);

  // 沉睡召回正办着：同样不重复找
  ev(g, `GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.memberdeep336 = { v: 1, campaigns: [
      { kind: 'recall', startDay: 210, endDay: 224 } ] };`);
  const busy2 = J(g, `member375Visit('gold', 100, true)`);
  expect(busy2.ok).toBe(false);
  expect(busy2.msg).toContain('沉睡召回正办着');
  ev(g, `delete GAME.state.cross.memberdeep336;`);

  // 睡着的人太少：不值得专门回访
  ev(g, `GAME.state.member.sleep[3].count = 30;`);
  const few = J(g, `member375Visit('black', 100, true)`);
  expect(few.ok).toBe(false);
  expect(few.msg).toContain('太少了');
  ev(g, `GAME.state.member.sleep[3].count = 100;`);

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `member375Visit('gold', 300, true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'GAME.state.money.journal')).toEqual([]);
});

test('账不在场明说暂缺：会员账没了不编分层、回访婉拒零副作用', () => {
  const g = fresh();
  ev(g, 'GAME.state.member = null; GAME.state.delivery = null;');
  const v = J(g, 'member375View()');
  expect(v.known).toBe(false);
  expect(v.rows.every(r => r.count === null && r.sleep === null)).toBe(true);
  expect(v.repurchase).toBeNull();
  expect(v.text).toContain('不编分层');
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.recent.text).toContain('对照不了');
  const r = J(g, `member375Visit('gold', 100, true)`);
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const html = ev(g, 'member375CardHTML()');
  expect(html).toContain('暂缺');
  expect(html).toContain('disabled');
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `member375Visit('gold', 300, true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.member375));
  saved.entries.push({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'visit',
    tier: 'silver', tierName: '银卡会员', batch: 300, people: 300,
    baseYuan: 800, giftYuan: 3000, totalYuan: 3800,
    sleepBefore: 6000, lostBefore: 1000, activeBefore: 23000,
    repurchaseBefore: 38.5, day: GAME.state.time.day, basis: '假的',
    bonus: 999 });
  saved.entries.push({ kind: 'visit', tier: 'gold',
    docNo: 'HF-20990101-099', day: 99999, batch: 100, people: 100 });
  saved.entries.push({ kind: 'visit', tier: '__proto__',
    docNo: 'HF-20261203-100', day: GAME.state.time.day,
    batch: 100, people: 100 });
  saved.tiers = { silver: { tier: 'silver',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  member375Restore(saved);`);
  const st = J(g, 'GAME.state.cross.member375');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].tier).toBe('gold');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.tiers.silver).toBeUndefined(); // 假冷却不算数
  expect(st.tiers.gold.count).toBe(1);
  expect(J(g, `member375Visit('silver', 100)`).needConfirm).toBe(true);
  ev(g, 'member375Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'member375View()').history).toEqual([]);
});

test('卡片按钮：选等级、先问一句、确认回访都走同一入口', () => {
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
  mkBtn('sel:gold');
  member375Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask:gold:300');
  member375Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_mem375SelTier')).toBe('gold');
  expect(ev(g, '_mem375Confirm')).toBe('gold:300');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes:gold:300');
  member375Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 5600);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_mem375Msg')).toContain('回访了金卡会员');
});

test('v3.77回归：等级写法归一化不崩、回访人数封顶在册、验真绑bizRef', () => {
  const g = fresh();
  // byTier/沉睡/预警都记中文等级名；金卡在册只有80、睡着记了500
  ev(g, `
  GAME.state.member.byTier = { '注册会员': 80000, '银卡会员': 30000,
    '金卡会员': 80, '黑金会员': 2000 };
  GAME.state.member.sleep.forEach(function (b) {
    if (b.tier === 'gold') { b.tier = '金卡会员'; b.count = 500; }
  });
  GAME.state.member.churnWatch.forEach(function (t) {
    if (t.tier === 'gold') t.tier = '金卡会员';
  });`);
  const v = J(g, `member375View('gold')`);
  expect(v.sel).toMatchObject({ count: 80, sleep: 500, churnWatch: 120 });
  expect(v.steps[1].people).toBe(80); // 批量300也封顶在册80
  const r = J(g, `member375Visit('gold', 300, true)`);
  expect(r.ok).toBe(true);
  expect(r.people).toBe(80);
  expect(r.totalYuan).toBe(800 + 80 * 16);
  let st = J(g, 'GAME.state.cross.member375');
  expect(st.entries[0].countBefore).toBe(80);
  expect(st.entries[0].verified).toBe(true);

  // 同单号、同金额的银卡假记录排在前面也抢不到验真
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.member375));
  saved.entries.unshift({
    docNo: ${JSON.stringify(r.docNo)}, kind: 'visit', tier: 'silver',
    batch: 300, people: 128, countBefore: 30000,
    baseYuan: 800, giftYuan: 1280, totalYuan: ${'2080'},
    sleepBefore: 6000, lostBefore: 1000, activeBefore: 23000,
    repurchaseBefore: 38.5, day: GAME.state.time.day, basis: '假的' });
  member375Restore(saved);`);
  st = J(g, 'GAME.state.cross.member375');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].tier).toBe('gold');
  expect(st.entries[0].verified).toBe(true);
  // 流水bizRef删掉后只剩摘要，不算验真
  ev(g, `GAME.state.money.journal.forEach(function (e) { delete e.bizRef; });
    member375Restore(JSON.parse(JSON.stringify(GAME.state.cross.member375)));`);
  expect(J(g, 'GAME.state.cross.member375').entries[0].verified).toBe(false);

  // 在册不足50：入口预检拦下，不付钱后被清洗丢记录
  const g2 = fresh();
  ev(g2, `GAME.state.member.byTier.gold = 40;`);
  const few = J(g2, `member375Visit('gold', 100, true)`);
  expect(few.ok).toBe(false);
  expect(few.msg).toContain('在册只有 40 人');
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g2)).toBe(false);
});
