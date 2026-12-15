/* twin v2.85 全面深查 B 组修复回归（边界损坏数据/存档兼容/导出只读/性能）。
 * B1 巡检聚合账折叠 O(n) + 窗口读清洗写回有界；
 * B2 加盟子表 null/字符串条目过滤 + 恢复回调抛错标 partial；
 * B3 未来日期一族清洗（派人盯/帮扶/辅导/宵夜/店庆/团餐）；
 * B4 供应商审核子状态自愈（数组子域/数值钳/finding 复算/nextDueDay 补排）；
 * B5 journalDaily 保留窗 + 总账标量钳；
 * B6 跟进账先截断后清洗；
 * B7 积分批次封顶 + 截断留最新；
 * B8 创始人导出只读 + 金额封顶；
 * B9 未登记顶层键清残留（恢复 + 构建）+ 赋值点对齐扫描；
 * S1 databoard 数组形布局/对标店不挂数组。
 * 存档 format 仍 1、旧档可读、清洗不编数。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const SAVE_LIB_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8')
  .split('/* v2.5：以下启动尾行')[0];
function saveGame() {
  const g = createGame();
  load(g, 'sim.js'); load(g, 'twinsave.js');
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
  return g;
}
function memStorage() {
  const m = {};
  return { _map: m, getItem(k) { return k in m ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); }, removeItem(k) { delete m[k]; } };
}
function bootPayload(g) {
  const st = memStorage(); put(g, '__st', st);
  ev(g, 'twinSaveBoot(__st)');
  return JSON.parse(st._map['twin_save_v1']);
}
function restore(g, payload) {
  put(g, '__raw', JSON.stringify(payload));
  return J(g, 'twinSaveRestorePayload(JSON.parse(__raw))');
}
function founderGame() {
  const g = createGame();
  load(g, 'founder/founder.js'); load(g, 'founder/founder2.js');
  return g;
}

/* ---------------- B1 聚合账折叠 ---------------- */
test('B1 聚合账：2 万条异日异类窗口读快、金额笔数准、清洗写回有界、二次读不重折', () => {
  const g = founderGame();
  ev(g, `GAME.state.founderLife = { legacy: { succession: { majorSpendLog: [] } } };
    var log = GAME.state.founderLife.legacy.succession.majorSpendLog;
    for (var i = 0; i < 20000; i++) {
      log.push({ day: 214 - (i % 30), kind: i % 2 ? 'contingent' : 'invest', amountYuan: 100 });
    }`);
  const t0 = performance.now();
  const win = J(g, "fdr2MajorSpendWindow('invest')");
  const ms = performance.now() - t0;
  expect(ms).toBeLessThan(100);
  /* 近 30 天窗口：day>184 的 invest 笔（i 偶数、i%30<30 全在窗内一半） */
  expect(win.count).toBe(10000);
  expect(win.sumYuan).toBe(1000000);
  const len = ev(g, 'GAME.state.founderLife.legacy.succession.majorSpendLog.length');
  expect(len).toBeLessThanOrEqual(200);
  const t1 = performance.now();
  const win2 = J(g, "fdr2MajorSpendWindow('invest')");
  expect(performance.now() - t1).toBeLessThan(100);
  expect(win2).toEqual(win);
  const winC = J(g, "fdr2MajorSpendWindow('contingent')");
  expect(winC.count).toBe(10000);
  expect(winC.sumYuan).toBe(1000000);
});

test('B1 聚合账折叠保记号：超上限折叠后凭记号撤一笔只减那笔', () => {
  const g = founderGame();
  ev(g, `GAME.state.founderLife = { legacy: { succession: { majorSpendLog: [] } } };
    var log = GAME.state.founderLife.legacy.succession.majorSpendLog;
    for (var i = 0; i < 500; i++) {
      log.push({ day: 214, kind: 'invest', amountYuan: 1000,
        ticket: i === 499 ? 'tk-last' : undefined });
    }`);
  const win = J(g, "fdr2MajorSpendWindow('invest')");
  expect(win.count).toBe(500);
  expect(win.sumYuan).toBe(500000);
  expect(ev(g, 'GAME.state.founderLife.legacy.succession.majorSpendLog.length'))
    .toBeLessThanOrEqual(200);
  const rb = J(g, "fdr2RollbackMajorSpend('tk-last')");
  expect(rb.removed).toBe(true);
  expect(rb.amountYuan).toBe(1000);
  expect(rb.windowSumYuan).toBe(499000);
  expect(rb.windowCount).toBe(499);
});

/* ---------------- B2 加盟子表 + 恢复吞错 ---------------- */
test('B2 加盟六表 null/字符串条目：franchiseState 不抛、坏条目滤掉、seq/settlements/deposits 自愈', () => {
  const g = createGame(); load(g, 'franchise/franchise.js');
  ev(g, `GAME.state.franchise = { enabled: true, seq: NaN, settlements: 'corrupt',
    deposits: [1, 2], candidates: [null, 'x'], partners: [null],
    stores: [null, 'x'], conferences: [null], agents: [null], transfers: [null],
    quota: [null], ledger: [null], disputes: [null], regionConflicts: [null] };`);
  const r = J(g, `(function () { var st = franchiseState();
    return { seq: st.seq, settlements: st.settlements, deposits: st.deposits,
      lens: [st.candidates.length, st.partners.length, st.stores.length,
        st.conferences.length, st.agents.length, st.transfers.length] }; })()`);
  expect(r.seq).toBe(0);
  expect(r.settlements).toEqual({});
  expect(r.deposits).toEqual({});
  expect(r.lens).toEqual([0, 0, 0, 0, 0, 0]);
});

test('B2 读档加盟毒档：恢复后 franchiseState 不抛、再构建不写回 null 条目', () => {
  const g = saveGame(); load(g, 'franchise/franchise.js');
  const p = bootPayload(g);
  p.game.franchise = { enabled: true, stores: [null], candidates: [null],
    partners: [null], conferences: [null], agents: [null], transfers: [null] };
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(ev(g, 'franchiseState().stores.length')).toBe(0);
  const rebuilt = J(g, 'twinSaveBuildPayload().game.franchise');
  expect(rebuilt.stores).toEqual([]);
});

test('B2 恢复回调抛错：标 partial 明说哪一域、毒域清掉懒种子，不再 ok+无 partial 掩盖', () => {
  const g = saveGame(); load(g, 'franchise/franchise.js');
  const p = bootPayload(g);
  p.game.franchise = { enabled: true, stores: [] };
  ev(g, 'franchiseRestore = function () { throw new Error("boom"); };');
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(r.partial).toBe(true);
  expect(r.partialReasons).toContain('domain:franchise:restore-threw');
  expect(ev(g, 'GAME.state.franchise')).toBeUndefined();
});

/* ---------------- B3 未来日期一族 ---------------- */
test('B3 派人盯未来日期：active/lastSettle 串档丢弃、history 数值封顶，名额与冷却不软锁', () => {
  const g = createGame(); load(g, 'databoard.js');
  ev(g, `GAME.state.databoard = { follow: { seq: 3,
    active: {
      food: { id: 'a', acct: 'food', startDay: 1000000000, baselineAvgC: 100, anomalyC: 200, excessC: 100, cost: 4000 },
      labor: { id: 'b', acct: 'labor', startDay: 1000000000, baselineAvgC: 100, anomalyC: 200, excessC: 100, cost: 4000 } },
    history: [{ acct: 'food', startDay: 200, settleDay: 207, cost: 4000,
      followAvgYuan: 1e308, outcome: '改出样子', satDelta: 1, people: 1e15 }],
    lastSettle: { util: 1000000000 } } };
    dbRestore();`);
  const f = J(g, 'GAME.state.databoard.follow');
  expect(Object.keys(f.active)).toEqual([]);
  expect(f.lastSettle).toEqual({});
  expect(f.history[0].followAvgYuan).toBeLessThanOrEqual(1e12);
  expect(f.history[0].people).toBeLessThanOrEqual(1000000);
});

function franchiseStoreGame() {
  const g = createGame(); load(g, 'franchise/franchise.js');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.franchise = { enabled: true, seq: 2,
      partners: [{ id: 'P1', storeId: 'FRS1', tier: 'T1', signedDay: 100,
        abilityK: 1, satisfaction: 60, renewIntent: 50 }],
      stores: [{ id: 'FRS1', partnerId: 'P1', name: '行无疆·天河加盟店',
        city: '广州', zone: '天河', tier: 'T1', state: '营业中', estRev: 230000 }] };`);
  return g;
}

test('B3 加盟帮扶/辅导未来日期：帮扶不永久生效、冷却不软锁、辅导洗净封顶', () => {
  const g = franchiseStoreGame();
  ev(g, `var s = GAME.state.franchise.stores[0];
    s.help = { state: '进行中', startDay: 1000000000, endDay: 1000000010, revK: 99, inspectAdj: 99 };
    s.lastHelpDay = 1000000000;
    s.helpHistory = [null, 'x', { startDay: 100, endDay: 110 }];
    s.coach = { state: '进行中', tier: 'special', label: '专项整改辅导',
      startDay: 1000000000, endDay: 1000000000, revK: 99, inspectAdj: 99, abilityBonus: 99 };`);
  const plan = J(g, "franchiseHelpPlan('FRS1')");
  expect(plan.ok).toBe(true);
  const s = J(g, 'franchiseState().stores[0]');
  expect(s.help).toBeNull();
  expect(s.coach).toBeNull();
  expect(s.lastHelpDay).toBe(100); /* 未来值丢弃后按帮扶历史复算 */
  expect(s.helpHistory.length).toBe(1);
  expect(ev(g, 'frHelpActive(franchiseState().stores[0], 100000)')).toBeNull();
});

test('B3 加盟辅导残缺数值：revK/inspectAdj/abilityBonus 按档位复算，不刷天价', () => {
  const g = franchiseStoreGame();
  ev(g, `var s = GAME.state.franchise.stores[0];
    s.coach = { state: '进行中', tier: 'remote', label: '远程辅导',
      startDay: 214, endDay: 228, revK: 99, inspectAdj: 99, abilityBonus: 99, fee: 1 };`);
  const s = J(g, 'franchiseState().stores[0]');
  expect(s.coach.revK).toBe(1.03);
  expect(s.coach.inspectAdj).toBe(3);
  expect(s.coach.abilityBonus).toBe(0.01);
});

test('B3 宵夜/店庆/团餐未来日期：冷却与在途串档丢弃、seq 封顶、history note 限长，plan 可开', () => {
  const g = createGame(); load(g, 'storeops/storeops.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      mgr: '何丽娜', area: 160, seats: 50, health: 86, rating: 4.5,
      status: '营业中', cert: '齐全', revenue: 5000 }];
    GAME.mut.money.earn(1000000, '注资');
    GAME.state.storeops = { seq: 0, log: [], _day: 214,
      night: { seq: 1e308, active: { '1': { storeId: 1, tier: 'late',
          startDay: 1000000000, endDay: 1000000006 } },
        lastStart: { '1': 1000000000 },
        history: [{ note: 'x'.repeat(1000000) }] },
      anniv: { seq: 0, active: { '1': { storeId: 1, tier: 'simple',
          startDay: 1000000000, endDay: 1000000002 } },
        lastStart: { '1': 1000000000 }, history: [] },
      banquet: { seq: 0, active: { '1': { storeId: 1, tier: 'half',
          bookDay: 1000000000, eventDay: 1000000002 } },
        lastBook: { '1': 1000000000 }, history: [] } };
    storeOpsRestore();`);
  const night = J(g, "storeNightPlan(1, 'late')");
  expect(night.ok).toBe(true);
  expect(night.cooldownLeft).toBe(0);
  const anniv = J(g, "storeAnnivPlan(1, 'simple')");
  expect(anniv.ok).toBe(true);
  const banquet = J(g, "storeBanquetPlan(1, 'half')");
  expect(banquet.ok).toBe(true);
  const st = J(g, 'GAME.state.storeops');
  expect(st.night.seq).toBeLessThanOrEqual(1000000);
  expect(st.night.history[0].note.length).toBeLessThanOrEqual(256);
  expect(ev(g, '_soNightPendingOf(1)')).toBeNull();
});

/* ---------------- B4 供应商审核子状态 ---------------- */
function kitchenGame() {
  const g = createGame(); load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js');
  ev(g, 'GAME.state.money.cash = 5000000; kitchenSupplierAudits();');
  return g;
}

test('B4 v248 数组子域：ensure 重建普通对象，开关存得进档', () => {
  const g = kitchenGame();
  ev(g, 'kitchenState().v248 = [1, 2];');
  expect(ev(g, 'kitchenSetSupplierAuditAuto(true).autoAudit')).toBe(true);
  const round = J(g, 'kitchenState().v248');
  expect(Array.isArray(round)).toBe(false);
  expect(round.autoAudit).toBe(true);
  ev(g, `var v = kitchenState().v248; v.supAudit = [1]; v.stars = [null]; v.trace = [1];`);
  const v2 = J(g, 'kitchenV248Ensure(kitchenState())');
  expect(Array.isArray(v2.supAudit)).toBe(false);
  expect(Array.isArray(v2.stars)).toBe(false);
  expect(Array.isArray(v2.trace)).toBe(false);
  expect(v2.trace.level).toBe(0);
});

test('B4 v248 残缺数值：audits/servings 截断、level/stars 钳、_day 不吃 tick', () => {
  const g = kitchenGame();
  ev(g, `var v = kitchenState().v248;
    v.audits = Array.from({ length: 100000 }, function () { return { day: 1 }; });
    v.trace.servings = Array.from({ length: 100000 }, function () { return { day: 1 }; });
    v.trace.level = NaN; v._day = NaN;
    var sid = Object.keys(v.stars)[0];
    if (sid) { v.stars[sid].stars = NaN; v.stars[sid].baseStars = NaN; }
    kitchenV248Ensure(kitchenState());`);
  const r = J(g, `(function () { var v = kitchenState().v248;
    var sid = Object.keys(v.stars)[0];
    return { audits: v.audits.length, servings: v.trace.servings.length,
      level: v.trace.level, day: v._day,
      stars: sid ? v.stars[sid].stars : null,
      baseStars: sid ? v.stars[sid].baseStars : null }; })()`);
  expect(r.audits).toBeLessThanOrEqual(200);
  expect(r.servings).toBeLessThanOrEqual(800);
  expect(r.level).toBe(0);
  expect(Number.isFinite(r.day)).toBe(true);
  if (r.stars != null) {
    expect(r.stars).toBeGreaterThanOrEqual(1);
    expect(r.stars).toBeLessThanOrEqual(5);
    expect(r.baseStars).toBeGreaterThanOrEqual(1);
    expect(r.baseStars).toBeLessThanOrEqual(5);
  }
});

test('B4 finding 残缺：整改价/工期/回补按等级复算，不免费整改不天价回补', () => {
  const g = kitchenGame();
  const supId = ev(g, 'kitchenState().suppliers[0].id');
  ev(g, `var v = kitchenState().v248, sup = kitchenState().suppliers[0];
    sup.qualityScore = 50; sup.strikes = 1;
    v.supAudit[sup.id].finding = { level: '严重', score: 50, day: 214,
      state: '待整改', rectifyCost: -5000, rectifyDays: -3, restore: 999, dueDay: 0 };
    v.supAudit[sup.id].suspendedUntil = 1000000000;`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `kitchenRectifySupplierAudit(${JSON.stringify(supId)})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(25000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 25000);
  expect(r.dueDay).toBe(224);
  ev(g, `var v = kitchenState().v248; v._day = 223; qualityV248Tick(224);`);
  const sup = J(g, 'kitchenState().suppliers[0]');
  expect(sup.qualityScore).toBe(70); /* 50 + 严重档回补 20，不是 999 */
  expect(sup.strikes).toBe(0);
});

test('B4 supAudit 缺 nextDueDay：按等级间隔补排，自动审核真触发', () => {
  const g = kitchenGame();
  ev(g, `var v = kitchenState().v248, day = kitchenDay();
    Object.keys(v.supAudit).forEach(function (id, i) {
      if (i === 0) { delete v.supAudit[id].nextDueDay; v.supAudit[id].lastDay = day - 100; }
      else v.supAudit[id].nextDueDay = day + 60;
    });
    v._day = day - 1;
    kitchenSetSupplierAuditAuto(true);`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'qualityV248Tick(kitchenDay())');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 4000);
  expect(J(g, 'kitchenState().v248.audits').length).toBe(1);
});

/* ---------------- B5 journalDaily + 总账标量 ---------------- */
test('B5 journalDaily 10 万天：恢复截到保留窗、标 partial、构建不再背 7MB', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.money.journalDaily = {};
  for (let d = 1; d <= 100000; d++) {
    p.game.money.journalDaily[d] = { inC: 100, outC: 50,
      byAcct: { rev_store: { inC: 100, outC: 0 } } };
  }
  p.game.time.day = 214;
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(r.partial).toBe(true);
  const keys = ev(g, 'Object.keys(GAME.state.money.journalDaily).length');
  expect(keys).toBeLessThanOrEqual(400);
  const bytes = ev(g, 'JSON.stringify(twinSaveBuildPayload()).length');
  expect(bytes).toBeLessThan(2000000);
});

test('B5 总账标量钳：openingC/dropped/条目坏数清洗后对账恒等成立、现金不动', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.money.cash = 100000;
  p.game.money.openingC = 1e308;
  p.game.money.journalDroppedC = 1e308;
  p.game.money.journal = [
    { day: 214, acct: 'misc', amountC: 'x', balanceAfterC: 1e308 },
    { day: 214, acct: 'rev_store', amountC: 500000, balanceAfterC: 1e308 },
  ];
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  expect(r.partial).toBe(true);
  const m = J(g, `(function () { var m = GAME.state.money;
    var sum = m.journal.reduce(function (n, e) { return n + e.amountC; }, 0);
    return { cash: m.cash, openingC: m.openingC, dropped: m.journalDroppedC,
      journal: m.journal, identity: m.openingC + m.journalDroppedC + sum,
      cashC: Math.round(m.cash * 100) }; })()`);
  expect(m.cash).toBe(100000);
  expect(Math.abs(m.openingC)).toBeLessThanOrEqual(1e14);
  expect(Math.abs(m.dropped)).toBeLessThanOrEqual(1e14);
  expect(m.journal.length).toBe(1);
  expect(Math.abs(m.journal[0].balanceAfterC)).toBeLessThanOrEqual(1e14);
  expect(m.identity).toBe(m.cashC);
});

/* ---------------- B6 先截断后清洗 ---------------- */
test('B6 跟进账超长 history/active：清洗先截断，20 万条不秒级卡顿', () => {
  const g = createGame(); load(g, 'databoard.js');
  ev(g, `__rawFollow = { seq: 1, active: {}, lastSettle: {},
      history: Array.from({ length: 200000 }, function (_, i) {
        return { acct: 'food', startDay: 100, settleDay: 107, cost: 4000,
          followAvgYuan: i, outcome: '改出样子', satDelta: 1, people: 3 }; }) };
    for (var i = 0; i < 100000; i++) __rawFollow.active['fake' + i] = { startDay: 1 };`);
  const t0 = performance.now();
  const f = J(g, '_dbCleanFollow(__rawFollow)');
  const ms = performance.now() - t0;
  expect(ms).toBeLessThan(200);
  expect(f.history.length).toBe(12);
  expect(f.history[11].followAvgYuan).toBe(199999);
  expect(Object.keys(f.active)).toEqual([]);
});

/* ---------------- B7 积分批次 ---------------- */
test('B7 积分批次封顶：left/issued/liability 不到天文数，恒等成立', () => {
  const g = createGame(); load(g, 'member/member.js');
  ev(g, `memberState();
    GAME.state.member.pointsLots = [
      { day: 214, points: 1e308, left: 1e308 },
      { day: 214, points: 100, left: 100 } ];
    GAME.state.member.points = { issued: 1e308, redeemed: 0, expired: 0, liabilityYuan: 1e306 };
    memberRestore();`);
  const r = J(g, `(function () { var st = GAME.state.member;
    return { lots: st.pointsLots, points: st.points,
      recon: membReconcile().ok }; })()`);
  expect(r.lots[0].left).toBeLessThanOrEqual(1e11);
  expect(r.points.issued).toBeLessThanOrEqual(1e13);
  expect(r.points.liabilityYuan).toBeLessThanOrEqual(1e10);
  expect(r.recon).toBe(true);
});

test('B7 积分批次截断留最新：3 万批截到 12000 且最新批次在、恒等不破', () => {
  const g = createGame(); load(g, 'member/member.js');
  ev(g, `memberState();
    GAME.state.member.pointsLots = Array.from({ length: 30000 }, function (_, i) {
      return { day: 1 + (i % 214), points: 10, left: 10, tag: i }; });
    GAME.state.member.pointsLots[29999].day = 214;
    GAME.state.member.points = { issued: 300000, redeemed: 0, expired: 0, liabilityYuan: 3000 };
    memberRestore();`);
  const r = J(g, `(function () { var st = GAME.state.member;
    return { n: st.pointsLots.length,
      hasNewest: st.pointsLots.some(function (l) { return l.tag === 29999; }),
      recon: membReconcile().ok }; })()`);
  expect(r.n).toBe(12000);
  expect(r.hasNewest).toBe(true);
  expect(r.recon).toBe(true);
});

/* ---------------- B8 创始人导出只读 ---------------- */
test('B8 创始人导出残缺 founderLife：导出不播种写状态、金额封顶', () => {
  const g = founderGame();
  ev(g, `GAME.state.founderLife = { legacy: { succession: { majorConfirmLog: [
    { day: 214, kind: 'acquire', label: '收购', amountYuan: 1e308, note: 'x', mode: 'backstage' },
    null, { day: 'bad', kind: 'acquire' } ] } } };`);
  const before = ev(g, 'JSON.stringify(GAME.state.founderLife)');
  const exp = J(g, "fdr2MajorConfirmExport('csv')");
  expect(exp.ok).toBe(true);
  expect(exp.count).toBe(1);
  expect(exp.content).not.toContain('e+308');
  expect(exp.content).toContain('1000000000000');
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(before);
  const exp2 = J(g, "fdr2MajorConfirmExport('text')");
  expect(exp2.ok).toBe(true);
  expect(ev(g, 'JSON.stringify(GAME.state.founderLife)')).toBe(before);
});

/* ---------------- B9 未登记顶层键 ---------------- */
test('B9 未登记顶层键：恢复清 live 残留、存档未知键不进、构建不写回', () => {
  const g = saveGame();
  const p = bootPayload(g);
  p.game.uiDensity = 'compact';
  p.game.__futureDomain = { x: 1 };
  ev(g, `GAME.state.uiDensity = 'cozy'; GAME.state.sortPref = 'rev';
    GAME.state.__liveOnly = 42;`);
  const r = restore(g, p);
  expect(r.ok).toBe(true);
  const after = J(g, `(function () { return {
    uiDensity: GAME.state.uiDensity, sortPref: GAME.state.sortPref,
    liveOnly: GAME.state.__liveOnly, future: GAME.state.__futureDomain }; })()`);
  expect(after).toEqual({});
  const built = J(g, 'twinSaveBuildPayload().game');
  expect(built.uiDensity).toBeUndefined();
  expect(built.__futureDomain).toBeUndefined();
  /* 构建侧：同会话挂的未知键也不进档 */
  ev(g, "GAME.state.uiDensity = 'compact';");
  expect(J(g, 'twinSaveBuildPayload().game').uiDensity).toBeUndefined();
});

test('B9 源码赋值点与已知键集对齐：GAME.state.<域>= 都在恢复清单内', () => {
  const g = saveGame();
  const known = new Set(J(g, '_SAVE_KNOWN_KEYS'));
  const files = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === 'tests') continue;
      const fp = path.join(dir, e.name);
      if (e.isDirectory()) walk(fp);
      else if (e.name.endsWith('.js')) files.push(fp);
    }
  })(SB);
  const assigned = new Set();
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/GAME\.state\.([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)/g)) {
      assigned.add(m[1]);
    }
  }
  const missing = [...assigned].filter(k => !known.has(k));
  expect(missing).toEqual([]);
});

/* ---------------- S1 databoard 数组形 ---------------- */
test('S1 databoard 数组形：dbSetLayout/dbSetBenchStore 不把字段挂数组上', () => {
  const g = createGame(); load(g, 'databoard.js');
  ev(g, `GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州',
      health: 88, revenue: 9000, seats: 60, rating: 4.6 }];
    GAME.state.databoard = [1, 2];`);
  expect(J(g, "dbSetLayout(['cash'])").ok).toBe(true);
  expect(ev(g, 'Array.isArray(GAME.state.databoard)')).toBe(false);
  expect(J(g, 'JSON.parse(JSON.stringify(GAME.state.databoard))').layout).toEqual(['cash']);
  ev(g, 'GAME.state.databoard = [1, 2];');
  expect(J(g, 'dbSetBenchStore(1)').ok).toBe(true);
  expect(ev(g, 'Array.isArray(GAME.state.databoard)')).toBe(false);
  expect(J(g, 'JSON.parse(JSON.stringify(GAME.state.databoard))').benchStoreId).toBe(1);
});
