/* v2.19 加盟管线入口 + 停业整顿/解约摘牌/欠款催收做实（代码开发组 B）。
 * 桩注入方式同 v15-franchise.test.js。 */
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
    GAME_CASH = 5000000;
  `);
  return g;
}
const adv = (g, n) => { for (let i = 0; i < n; i++) ev(g, 'GAME.mut.time.advanceDays(1)'); };
const html = (g) => ev(g, `(function(){ var el = { innerHTML: '', querySelector: function(){ return null; }, querySelectorAll: function(){ return []; } }; franchiseCenterHome(el, null, null); return el.innerHTML; })()`);
/* 开放 + 招商 + 备案完成，返回够格候选人 */
function readyCandidate(g) {
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  const cands = ev(g, 'franchiseState().candidates');
  return cands.find(c => c.funds >= 1100000 * 1.2) || cands[0];
}
function openedStore(g) {
  const cand = readyCandidate(g);
  adv(g, 15);
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  const pid = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  return { pid, sid: os.store.id };
}

test('完整链：候选背调→面谈→披露→签约→批址→装修→培训→开业，逐步断言 + 每步入口文案', () => {
  const g = newGame();
  const cand = readyCandidate(g);
  // 备案未完不能签
  const early = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(early.ok).toBe(false); expect(early.reason).toContain('备案');
  adv(g, 15);
  // 候选人行入口
  let h = html(g);
  for (const label of ['查他的底细', '约他面谈', '按如实披露谈', '签加盟合同']) expect(h).toContain(label);
  const cash0 = ev(g, 'GAME_CASH');
  const chk = ev(g, `GAME.mut.franchise.checkCandidate('${cand.id}', 1)`);
  expect(chk.ok).toBe(true); expect(chk.cand.checked).toBe(1);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 2000);
  const iv = ev(g, `GAME.mut.franchise.interview('${cand.id}')`);
  expect(iv.ok).toBe(true); expect(['A', 'B', 'C']).toContain(iv.grade);
  expect(iv.cand.state).toBe('面谈中');
  expect(ev(g, `GAME.mut.franchise.setDisclosure('${cand.id}', '乐观').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.setDisclosure('${cand.id}', '如实').ok`)).toBe(true);
  const sign = ev(g, `GAME.mut.franchise.signContract('${cand.id}')`);
  expect(sign.ok).toBe(true);
  const pid = sign.partner.id;
  expect(sign.partner.stage).toBe('选址审核');
  expect(ev(g, `franchiseState().candidates.find(c => c.id === '${cand.id}').state`)).toBe('已签约');
  expect(ev(g, `franchiseState().deposits['${pid}']`)).toBe(150000);
  // 阶段不对拒绝：没批址不能验收/培训/开业
  expect(ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.completeTraining('${pid}', true).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.openStore('${pid}').ok`)).toBe(false);
  expect(html(g)).toContain('审他的选址点位');
  // 批址：低分不过、阶段不变；高分通过进装修
  expect(ev(g, `GAME.mut.franchise.approveSite('${pid}', 30).ok`)).toBe(false);
  expect(ev(g, `franchiseState().partners[0].stage`)).toBe('选址审核');
  expect(ev(g, `GAME.mut.franchise.approveSite('${pid}', 85).ok`)).toBe(true);
  expect(ev(g, `franchiseState().partners[0].stage`)).toBe('装修验收');
  h = html(g);
  expect(h).toContain('装修验收通过'); expect(h).toContain('验收不通过');
  // 装修验收不通过留原地，通过进培训
  expect(ev(g, `GAME.mut.franchise.acceptFitout('${pid}', false).ok`)).toBe(false);
  expect(ev(g, `franchiseState().partners[0].stage`)).toBe('装修验收');
  expect(ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true).ok`)).toBe(true);
  expect(ev(g, `franchiseState().partners[0].stage`)).toBe('培训考核');
  h = html(g);
  expect(h).toContain('培训考核通过'); expect(h).toContain('考核不通过');
  // 培训不通过留原地，通过待开业
  expect(ev(g, `GAME.mut.franchise.completeTraining('${pid}', false).ok`)).toBe(false);
  expect(ev(g, `franchiseState().partners[0].stage`)).toBe('培训考核');
  expect(ev(g, `GAME.mut.franchise.completeTraining('${pid}', true).ok`)).toBe(true);
  expect(ev(g, `franchiseState().partners[0].stage`)).toBe('待开业');
  expect(html(g)).toContain('正式开业');
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true); expect(os.store.state).toBe('营业中');
  expect(os.store.arrears).toBe(0);
  expect(ev(g, `franchiseState().partners[0].stage`)).toBe('已开业');
  // 加盟店行入口：巡店/罚款/停业/解约齐，无欠款时无催收
  h = html(g);
  for (const label of ['派人巡店打分', '罚款', '下令停业整顿', '解约摘牌']) expect(h).toContain(label);
  expect(h).not.toContain('催收欠款');
}, 30000);

test('停业整顿：停业期不计数不巡店不罚款，7 天后自动复业；重复下令拒绝', () => {
  const g = newGame();
  const { pid, sid } = openedStore(g);
  expect(ev(g, 'GAME.sel.franchiseStoreCount()')).toBe(1);
  const r = ev(g, `GAME.mut.franchise.suspendStore('${sid}')`);
  expect(r.ok).toBe(true); expect(r.store.state).toBe('停业整顿');
  expect(r.suspendUntil).toBe(ev(g, 'GAME.state.time.day') + 7);
  expect(ev(g, `franchiseState().partners[0].state`)).toBe('停业整顿');
  expect(ev(g, 'GAME.sel.franchiseStoreCount()')).toBe(0);
  expect(html(g)).toContain('停业整顿中');
  // 阶段不对拒绝
  expect(ev(g, `GAME.mut.franchise.suspendStore('${sid}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.inspect('${sid}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.penalize('${sid}', 20000).ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.suspendStore('不存在').ok`)).toBe(false);
  adv(g, 7);
  const s = ev(g, `franchiseState().stores[0]`);
  expect(s.state).toBe('营业中'); expect(s.suspendCount).toBe(1); expect(s.suspendUntil).toBe(0);
  expect(ev(g, `franchiseState().partners[0].state`)).toBe('履约中');
  expect(pid).toBeTruthy();
}, 30000);

test('欠款催收：罚款记欠款不进现金，催收回款进现金并结清纠纷；无欠款拒绝', () => {
  const g = newGame();
  const { sid } = openedStore(g);
  expect(ev(g, `GAME.mut.franchise.collectArrears('${sid}').ok`)).toBe(false);
  const cash0 = ev(g, 'GAME_CASH');
  const pen = ev(g, `GAME.mut.franchise.penalize('${sid}', 20000, '违规罚款')`);
  expect(pen.ok).toBe(true); expect(pen.arrears).toBe(20000);
  expect(ev(g, 'GAME_CASH')).toBe(cash0); // 罚款先记欠款，现金未动
  expect(html(g)).toContain('催收欠款');
  const col = ev(g, `GAME.mut.franchise.collectArrears('${sid}')`);
  expect(col.ok).toBe(true); expect(col.amount).toBe(20000); expect(col.arrearsLeft).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 20000);
  const st = ev(g, 'franchiseState()');
  expect(st.stores[0].arrears).toBe(0); expect(st.stores[0].arrearsSinceDay).toBe(0);
  expect(st.disputes.every(x => x.state === '已结清')).toBe(true);
  expect(st.ledger.filter(e => e.kind === '欠款催收').reduce((n, e) => n + e.amount, 0)).toBe(20000);
  expect(ev(g, `GAME.mut.franchise.collectArrears('${sid}').ok`)).toBe(false);
}, 30000);

test('月结欠缴：整改逾期未改的店月结记欠款不进现金，催收后结清', () => {
  const g = newGame();
  const { sid } = openedStore(g);
  const insp = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 55 })`);
  expect(insp.disposition).toBe('罚款整改');
  adv(g, 16); // 整改限期 15 天已过
  const arrears0 = ev(g, 'franchiseState().stores[0].arrears');
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.franchise.settleMonth(209901)`);
  expect(r.ok).toBe(true); expect(r.rows).toHaveLength(1);
  expect(r.rows[0].paid).toBe(0); expect(r.rows[0].arrears).toBe(r.rows[0].royalty + r.rows[0].supply);
  expect(r.total).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'franchiseState().stores[0].arrears')).toBe(arrears0 + r.rows[0].arrears);
  const owed = ev(g, 'franchiseState().stores[0].arrears');
  const col = ev(g, `GAME.mut.franchise.collectArrears('${sid}')`);
  expect(col.amount).toBe(owed);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + owed);
  expect(ev(g, 'franchiseState().stores[0].arrears')).toBe(0);
}, 30000);

test('解约摘牌：保证金先抵欠款、再扣处置费、余款退还；重复解约与摘牌后巡店拒绝', () => {
  const g = newGame();
  const { pid, sid } = openedStore(g);
  ev(g, `GAME.mut.franchise.penalize('${sid}', 20000, '违规罚款')`);
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.franchise.terminate('${sid}')`);
  expect(r.ok).toBe(true);
  expect([r.deposit, r.offset, r.cost, r.refund, r.arrearsLeft]).toEqual([150000, 20000, 30000, 100000, 0]);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 100000);
  const st = ev(g, 'franchiseState()');
  expect(st.stores[0].state).toBe('已摘牌'); expect(st.stores[0].arrears).toBe(0);
  expect(st.partners[0].state).toBe('已解约'); expect(st.partners[0].stage).toBe('已终止');
  expect(st.deposits[pid]).toBe(0);
  expect(ev(g, 'GAME.sel.franchiseStoreCount()')).toBe(0);
  expect(html(g)).toContain('已解约摘牌');
  expect(ev(g, `GAME.mut.franchise.terminate('${sid}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.inspect('${sid}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.suspendStore('${sid}').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.collectArrears('${sid}').ok`)).toBe(false);
}, 30000);

test('解约欠款超过保证金：余款留追偿，解约后仍可催收；合同 id 入参兼容', () => {
  const g = newGame();
  const { pid, sid } = openedStore(g);
  ev(g, `GAME.mut.franchise.penalize('${sid}', 200000, '重大违规罚款')`);
  const cash0 = ev(g, 'GAME_CASH');
  const r = ev(g, `GAME.mut.franchise.terminate('${pid}')`); // 用合同 id 解约
  expect(r.ok).toBe(true);
  expect([r.offset, r.cost, r.refund, r.arrearsLeft]).toEqual([150000, 0, 0, 50000]);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  const col = ev(g, `GAME.mut.franchise.collectArrears('${sid}')`);
  expect(col.ok).toBe(true); expect(col.amount).toBe(50000); expect(col.arrearsLeft).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 50000);
}, 30000);

test('旧档容忍：删掉 v2.19 新字段后 restore 补默认值，存量店照常营业', () => {
  const g = newGame();
  openedStore(g);
  ev(g, `(function(){ var st = franchiseState();
    delete st.stores[0].arrears; delete st.stores[0].arrearsSinceDay;
    delete st.stores[0].suspendUntil; delete st.stores[0].suspendCount; delete st.stores[0].terminatedDay;
    delete st.partners[0].terminatedDay;
    franchiseRestore(); })()`);
  const st = ev(g, 'franchiseState()');
  expect(st.stores[0].state).toBe('营业中');
  expect([st.stores[0].arrears, st.stores[0].suspendUntil, st.stores[0].suspendCount, st.partners[0].terminatedDay]).toEqual([0, 0, 0, 0]);
  expect(html(g)).toContain('派人巡店打分');
}, 30000);
