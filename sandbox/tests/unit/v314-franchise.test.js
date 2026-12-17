/* v3.14 加盟闭环深化：三项审核 / 双人培训 / 开业督导 / 摘牌警告 /
 * 巡检→招募吸引力因果 / 近况卡。桩注入同 v244。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'franchise', 'franchise.js'), 'utf8');
function newGame() {
  const g = createGame();
  runInContext(SRC, g, { filename: 'franchise.js' });
  ev(g, `
    __covered = ['广州'];
    GAME.sel.kitchenCoverage = function (x) {
      var city = (typeof x === 'string') ? x : (x && x.city) || null;
      if (!city && typeof x === 'number') { var s = GAME.sel.storeById(x); city = s && s.city; }
      return (city && __covered.indexOf(city) >= 0) ? { id: 'K-GZ', city: city } : null;
    };
    GAME.sel.brandRep = function (seg) { return { office: 72, student: 68, family: 70, tourist: 66 }[seg] || 70; };
    GAME.sel.creditTaxGrade = function () { return 'B'; };
    GAME.sel.creditTier = function () { return 0; };
    GAME_CASH = 8000000;
  `);
  return g;
}
const adv = (g, n) => { for (let i = 0; i < n; i++) ev(g, 'GAME.mut.time.advanceDays(1)'); };
const html = (g) => ev(g, `(function(){ var el = { innerHTML: '', querySelector: function(){ return null; }, querySelectorAll: function(){ return []; } }; franchiseCenterHome(el, null, null); return el.innerHTML; })()`);
function ready(g) {
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  adv(g, 15);
  return ev(g, 'franchiseState().candidates');
}
function makeStrong(g, candId) {
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${candId}');
    c.funds = 3000000; c.exp = 80; c.discipline = 80; c.siteScore = 90; })()`);
}
function signOnly(g, candId) {
  makeStrong(g, candId);
  const sign = ev(g, `GAME.mut.franchise.signContract('${candId}')`);
  expect(sign.ok).toBe(true);
  return sign.partner.id;
}
function opened(g) {
  const cands = ready(g);
  const pid = signOnly(g, cands[0].id);
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true);
  return { pid, sid: os.store.id, cands };
}

test('开局零变化：没开放加盟时吸引力为 1、近况全零、现金不动', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME_CASH');
  const appeal = ev(g, 'GAME.sel.franchiseRecruitAppeal()');
  expect(appeal.factor).toBe(1); expect(appeal.inspected).toBe(0);
  const card = ev(g, 'GAME.sel.franchiseNearCard()');
  expect(card.operating).toBe(0); expect(card.training).toEqual([]);
  expect(card.rectify).toEqual([]); expect(card.renewDue).toEqual([]);
  expect(ev(g, 'franchiseState().enabled')).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
});

test('三项审核：经验与选址不过线拒绝签约零副作用，过线才收加盟费与保证金', () => {
  const g = newGame();
  const cands = ready(g);
  const weak = cands[0];
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${weak.id}');
    c.funds = 3000000; c.exp = 10; c.siteScore = 40; })()`);
  const review = ev(g, `GAME.mut.franchise.reviewCandidate('${weak.id}')`);
  expect(review.ok).toBe(false);
  expect(review.review.pass).toBe(false);
  expect(review.reason).toContain('三项审核没过线');
  const cash0 = ev(g, 'GAME_CASH');
  const partners0 = ev(g, 'franchiseState().partners.length');
  const ledger0 = ev(g, 'franchiseState().ledger.length');
  const sign = ev(g, `GAME.mut.franchise.signContract('${weak.id}')`);
  expect(sign.ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'franchiseState().partners.length')).toBe(partners0);
  expect(ev(g, 'franchiseState().ledger.length')).toBe(ledger0);
  expect(ev(g, `franchiseState().candidates.find(x => x.id === '${weak.id}').state`)).not.toBe('已淘汰');
  // 换一位底子好的：审核过线，签约真收钱且成绩随合同留档
  const strong = cands[1];
  makeStrong(g, strong.id);
  const review2 = ev(g, `GAME.mut.franchise.reviewCandidate('${strong.id}')`);
  expect(review2.ok).toBe(true); expect(review2.review.total).toBeGreaterThanOrEqual(60);
  const sign2 = ev(g, `GAME.mut.franchise.signContract('${strong.id}')`);
  expect(sign2.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + sign2.partner.fee + sign2.partner.deposit);
  expect(sign2.partner.review.pass).toBe(true);
}, 30000);

test('双人培训：店长没过线整体通过也开不了业，补考过线两人齐了才待开业', () => {
  const g = newGame();
  const cands = ready(g);
  const pid = signOnly(g, cands[0].id);
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  const mgr = ev(g, `GAME.mut.franchise.trainTeam('${pid}', 'manager', { score: 50 })`);
  expect(mgr.ok).toBe(true); expect(mgr.passed).toBe(false);
  const whole = ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  expect(whole.ok).toBe(false); expect(whole.reason).toContain('店长');
  expect(ev(g, `GAME.mut.franchise.openStore('${pid}').ok`)).toBe(false);
  const chef = ev(g, `GAME.mut.franchise.trainTeam('${pid}', 'chef', { score: 82 })`);
  expect(chef.passed).toBe(true); expect(chef.bothPassed).toBe(false);
  const mgr2 = ev(g, `GAME.mut.franchise.trainTeam('${pid}', '店长', { score: 76 })`);
  expect(mgr2.passed).toBe(true); expect(mgr2.bothPassed).toBe(true);
  expect(ev(g, `franchiseState().partners.find(x => x.id === '${pid}').stage`)).toBe('待开业');
  expect(ev(g, `GAME.mut.franchise.openStore('${pid}').ok`)).toBe(true);
  // 已通过的重复考拒绝，不改成绩
  const g2 = newGame(); const c2 = ready(g2); const pid2 = signOnly(g2, c2[0].id);
  ev(g2, `GAME.mut.franchise.approveSite('${pid2}', 85)`);
  ev(g2, `GAME.mut.franchise.acceptFitout('${pid2}', true)`);
  ev(g2, `GAME.mut.franchise.trainTeam('${pid2}', 'chef', { score: 90 })`);
  expect(ev(g2, `GAME.mut.franchise.trainTeam('${pid2}', 'chef', { score: 10 }).ok`)).toBe(false);
  expect(ev(g2, `franchiseState().partners.find(x => x.id === '${pid2}').teamTrain.chef.score`)).toBe(90);
}, 30000);

test('旧入口整体培训通过补齐双人成绩，老路子照常开业', () => {
  const g = newGame();
  const { pid } = opened(g);
  const p = ev(g, `franchiseState().partners.find(x => x.id === '${pid}')`);
  expect(p.teamTrain.manager.pass).toBe(true);
  expect(p.teamTrain.chef.pass).toBe(true);
  expect(p.stage).toBe('已开业');
}, 30000);

test('开业督导驻店：真扣钱记一笔账、重复派拒绝零扣费、期满满意度涨', () => {
  const g = newGame();
  const { pid, sid } = opened(g);
  const cash0 = ev(g, 'GAME_CASH');
  const sat0 = ev(g, `franchiseState().partners.find(x => x.id === '${pid}').satisfaction`);
  const r = ev(g, `GAME.mut.franchise.dispatchOpeningSupervision('${sid}')`);
  expect(r.ok).toBe(true); expect(r.fee).toBe(12000);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '开业督导驻店').length`)).toBe(1);
  const again = ev(g, `GAME.mut.franchise.dispatchOpeningSupervision('${sid}')`);
  expect(again.ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 12000);
  adv(g, 14);
  expect(ev(g, `franchiseState().stores.find(x => x.id === '${sid}').openingSupervision.state`)).toBe('已完成');
  expect(ev(g, `franchiseState().partners.find(x => x.id === '${pid}').satisfaction`)).toBe(sat0 + 2);
}, 30000);

test('开业督导被大事门拦下时零副作用：不扣钱、不记督导单', () => {
  const g = newGame();
  const { sid } = opened(g);
  ev(g, `governanceMajorExecuteGate = function () {
    return { ok: false, needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
  };`);
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.franchise.dispatchOpeningSupervision('${sid}')`);
  expect(r.ok).toBe(false); expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, `franchiseState().stores.find(x => x.id === '${sid}').openingSupervision`)).toBeNull();
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '开业督导驻店').length`)).toBe(0);
}, 30000);

test('摘牌警告阶梯：低分逐级升、同日不刷级、2 级拦续约、高分逐级解除', () => {
  const g = newGame();
  const { pid, sid } = opened(g);
  let r = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 40 })`);
  expect(r.warnLevel).toBe(1);
  r = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 40 })`);
  expect(r.warnLevel).toBe(1); // 同一天不刷级
  adv(g, 1);
  r = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 40 })`);
  expect(r.warnLevel).toBe(2);
  expect(r.warnNote).toContain('摘牌警告');
  ev(g, `(function(){ var p = franchiseState().partners.find(x => x.id === '${pid}');
    p.contractEndDay = GAME.state.time.day + 100; })()`);
  const renew = ev(g, `GAME.mut.franchise.renewContract('${pid}', { years: 3 })`);
  expect(renew.ok).toBe(false); expect(renew.reason).toContain('摘牌警告');
  adv(g, 1);
  r = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 92 })`);
  expect(r.warnLevel).toBe(1);
  adv(g, 1);
  r = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 92 })`);
  expect(r.warnLevel).toBe(0); expect(r.warnNote).toBe('');
}, 30000);

test('因果封顶：巡检均分经单一出口影响招募吸引力，封顶 0.85–1.15 并进招商', () => {
  const g = newGame();
  const { sid } = opened(g);
  ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 100 })`);
  let appeal = ev(g, 'GAME.sel.franchiseRecruitAppeal()');
  expect(appeal.avg).toBe(100); expect(appeal.factor).toBe(1.15);
  // 坏档把均分写到天上也封顶
  ev(g, `(function(){ var s = franchiseState().stores.find(x => x.id === '${sid}'); s.inspectAvg = 1000; })()`);
  expect(ev(g, 'GAME.sel.franchiseRecruitAppeal().factor')).toBe(1.15);
  ev(g, `(function(){ var s = franchiseState().stores.find(x => x.id === '${sid}');
    s.inspectAvg = 20; s.warnLevel = 3; })()`);
  appeal = ev(g, 'GAME.sel.franchiseRecruitAppeal()');
  expect(appeal.factor).toBe(0.85); expect(appeal.warned).toBe(1);
  // 招商记录当期吸引力，人数随之变
  ev(g, `(function(){ var s = franchiseState().stores.find(x => x.id === '${sid}');
    s.inspectAvg = 100; s.warnLevel = 0; })()`);
  adv(g, 45);
  const quota = ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  expect(quota.ok).toBe(true);
  expect(quota.quota.recruitAppeal).toBe(1.15);
  expect(quota.candidates.length).toBeGreaterThanOrEqual(6);
}, 30000);

test('坏档清洗：原型键、假通过、未来督导单与超限警告都被洗回安全值', () => {
  const g = newGame();
  ev(g, `
    GAME.state.franchise = JSON.parse(JSON.stringify({
      enabled: true, filed: true, openDay: 1,
      quota: [], disputes: [], regionConflicts: [], conferences: [], agents: [], transfers: [],
      candidates: [{ id: 'FRCX', name: '坏档候选人', city: '广州', zone: '天河', state: '待面谈',
        funds: '很多', exp: 999, siteScore: -5, review: { fundsScore: '高' } }],
      partners: [{ id: 'FRPX', candId: 'FRCX', city: '广州', zone: '天河', tier: 'T1',
        stage: '培训考核', state: '履约中', signedDay: 1, contractEndDay: 99999,
        teamTrain: { manager: { score: 10, pass: true, attempts: 1 }, chef: '已通过' } }],
      stores: [{ id: 'FRSX', partnerId: 'FRPX', name: '行无疆·天河加盟店', city: '广州', zone: '天河',
        state: '营业中', tier: 'T1', openDay: 1, superviseUntil: 99999, warnLevel: 99, warnDay: 99999,
        openingSupervision: { startDay: 99999, endDay: 100100, state: '进行中', revK: 99 } }],
      ledger: [], settlements: {}, deposits: {}, seq: 5, _day: -1, _monthKey: 0
    }));
    GAME.state.franchise.deposits = JSON.parse('{"__proto__": 999999, "FRPX": 150000}');
    GAME.state.franchise.settlements = JSON.parse('{"__proto__": {"total": 1}}');
  `);
  const st = ev(g, 'franchiseState()');
  expect(Object.keys(st.deposits)).not.toContain('__proto__');
  expect(st.deposits.FRPX).toBe(150000);
  expect(Object.keys(st.settlements)).not.toContain('__proto__');
  expect(st.candidates[0].review).toBeNull();
  expect(st.candidates[0].funds).toBe(0);
  expect(st.candidates[0].exp).toBe(100);
  expect(st.partners[0].teamTrain.manager.pass).toBe(false); // 10 分写假通过被复算
  expect(st.partners[0].teamTrain.chef).toBeNull();
  expect(st.stores[0].warnLevel).toBe(3);
  expect(st.stores[0].warnDay).toBe(0);
  expect(st.stores[0].openingSupervision).toBeNull();
  // 假通过混不过开业门
  ev(g, `franchiseState().partners[0].stage = '待开业'`);
  expect(ev(g, `GAME.mut.franchise.openStore('FRPX').ok`)).toBe(false);
});

test('近况卡与加盟页：待整改/续约到期/待派督导齐全，文案只写店里的事', () => {
  const g = newGame();
  const { pid, sid } = opened(g);
  ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 40 })`);
  ev(g, `(function(){ var p = franchiseState().partners.find(x => x.id === '${pid}');
    p.contractEndDay = GAME.state.time.day + 100; })()`);
  const card = ev(g, 'GAME.sel.franchiseNearCard()');
  expect(card.operating).toBe(1);
  expect(card.rectify.length).toBe(1);
  expect(card.renewDue.length).toBe(1);
  expect(card.needSupervision.length).toBe(1);
  const h = html(g);
  for (const t of ['加盟近况', '在营加盟店', '等着整改的加盟店', '合同快到期的', '派开业督导驻店', '做三项审核']) {
    expect(h).toContain(t);
  }
  expect(h).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['状态机', '引擎', '模型口径', '工作台皮肤', '单一出口', '封顶']) {
    expect(h).not.toContain(bad);
  }
}, 30000);

test('月结钱只走既有加盟账一处：权利金与供货款各记一笔、重复月结不双计', () => {
  const g = newGame();
  opened(g);
  const cash0 = ev(g, 'GAME_CASH');
  const settle = ev(g, 'GAME.mut.franchise.settleMonth(209901)');
  expect(settle.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + settle.total);
  expect(settle.total).toBe(settle.rows[0].royalty + settle.rows[0].supply);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '权利金').length`)).toBe(1);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '供货款').length`)).toBe(1);
  const again = ev(g, 'GAME.mut.franchise.settleMonth(209901)');
  expect(again.already).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + settle.total);
}, 30000);
