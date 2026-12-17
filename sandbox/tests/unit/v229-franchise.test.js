/* v2.29 加盟深水区：经营辅导 / 巡检五维与整改任务复检 / 整改逾期后果 /
 * 续约与到期退出 / 区域保护冲突协商。桩注入方式同 v219-franchise.test.js。 */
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
const storeOf = (g, sid) => ev(g, `franchiseState().stores.find(s => s.id === '${sid}')`);
const partnerOf = (g, pid) => ev(g, `franchiseState().partners.find(p => p.id === '${pid}')`);
function readyCandidates(g) {
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  adv(g, 15);
  return ev(g, 'franchiseState().candidates');
}
function setCand(g, id, patch) {
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${id}'); Object.assign(c, ${JSON.stringify(patch)}); })()`);
}
function signAndOpen(g, candId) {
  const sign = ev(g, `GAME.mut.franchise.signContract('${candId}')`);
  expect(sign.ok).toBe(true);
  const pid = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  return { sign, pid, os, sid: os.store && os.store.id };
}
function openedStore(g, zone) {
  const cands = readyCandidates(g);
  const cand = cands.find(c => c.funds >= 1100000 * 1.2) || cands[0];
  setCand(g, cand.id, { funds: 3000000, zone: zone || cand.zone });
  const r = signAndOpen(g, cand.id);
  expect(r.os.ok).toBe(true);
  return { cand, ...r };
}

test('经营辅导：三档可选真扣费、辅导期月报数与巡店变好、重复派拒绝不重复收费、期满本事留下来', () => {
  const g = newGame();
  const { pid, sid } = openedStore(g);
  // 入口文案
  let h = html(g);
  for (const label of ['远程辅导', '驻店辅导', '专项整改辅导', '续约 3 年', '续约 5 年', '合同到']) expect(h).toContain(label);
  // 辅导前巡店抽分与月报数
  const before = ev(g, `GAME.mut.franchise.inspect('${sid}')`);
  const rev0 = storeOf(g, sid).estRev;
  const ability0 = partnerOf(g, pid).abilityK;
  const cash0 = ev(g, 'GAME_CASH');
  const coach = ev(g, `GAME.mut.franchise.coachStore('${sid}', 'resident')`);
  expect(coach.ok).toBe(true);
  expect(coach.fee).toBe(18000);
  expect(coach.coach.label).toBe('驻店辅导');
  expect(coach.endDay).toBe(ev(g, 'GAME.state.time.day') + 30);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 18000);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '经营辅导费').length`)).toBe(1);
  // 月报数带辅导加成（+6%）
  const rev1 = storeOf(g, sid).estRev;
  expect(rev1).toBeGreaterThan(rev0);
  expect(Math.abs(rev1 / rev0 - 1.06)).toBeLessThan(0.01);
  // 同一天同种子巡店，辅导加 6 分（封顶 100）
  const during = ev(g, `GAME.mut.franchise.inspect('${sid}')`);
  expect(during.score).toBe(Math.min(100, before.score + 6));
  // 重复派辅导拒绝、零扣费；档位不对拒绝
  const again = ev(g, `GAME.mut.franchise.coachStore('${sid}', 'special')`);
  expect(again.ok).toBe(false); expect(again.reason).toContain('不重复收费');
  expect(ev(g, `GAME.mut.franchise.coachStore('${sid}', '豪华辅导').ok`)).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 18000);
  expect(html(g)).toContain('驻店辅导进行中');
  // 月结按辅导期月报数收权利金+供货款
  const settle = ev(g, `GAME.mut.franchise.settleMonth(209902)`);
  expect(settle.rows[0].rev).toBe(rev1);
  expect(settle.rows[0].paid).toBe(settle.rows[0].royalty + settle.rows[0].supply);
  // 先把巡店立的整改销项，免得逾期停业把辅导期顺延
  ev(g, `GAME.mut.franchise.reinspect('${sid}', { score: 90 })`);
  // 期满：辅导完成、本事永久涨、可以再派下一轮
  adv(g, 30);
  const s = storeOf(g, sid);
  expect(s.coach.state).toBe('已完成');
  expect(s.coachHistory.length).toBeGreaterThanOrEqual(1);
  expect(partnerOf(g, pid).abilityK).toBe(Math.round(Math.min(1.25, ability0 + 0.02) * 100) / 100);
  expect(ev(g, `GAME.mut.franchise.coachStore('${sid}', '远程辅导')`).ok).toBe(true);
  expect(storeOf(g, sid).coach.fee).toBe(6000);
}, 30000);

test('经营辅导拒绝路：现金不够零副作用、停业与摘牌不能派', () => {
  const g = newGame();
  const { sid } = openedStore(g);
  ev(g, 'GAME_CASH = 5000');
  const ledgerLen = ev(g, 'franchiseState().ledger.length');
  const fail = ev(g, `GAME.mut.franchise.coachStore('${sid}', 'resident')`);
  expect(fail.ok).toBe(false); expect(fail.reason).toContain('现金不够');
  expect(ev(g, 'GAME_CASH')).toBe(5000);
  expect(storeOf(g, sid).coach).toBe(null);
  expect(ev(g, 'franchiseState().ledger.length')).toBe(ledgerLen);
  ev(g, 'GAME_CASH = 5000000');
  ev(g, `GAME.mut.franchise.suspendStore('${sid}')`);
  expect(ev(g, `GAME.mut.franchise.coachStore('${sid}', 'remote').ok`)).toBe(false);
  adv(g, 7);
  ev(g, `GAME.mut.franchise.terminate('${sid}')`);
  expect(ev(g, `GAME.mut.franchise.coachStore('${sid}', 'remote').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.coachStore('不存在', 'remote').ok`)).toBe(false);
}, 30000);

test('巡检五维：逐维打分留历史、弱项立整改任务、复检销项；没整改时复检拒绝', () => {
  const g = newGame();
  const { pid, sid } = openedStore(g);
  expect(ev(g, `GAME.mut.franchise.reinspect('${sid}').ok`)).toBe(false);
  const day0 = ev(g, 'GAME.state.time.day');
  const insp = ev(g, `GAME.mut.franchise.inspect('${sid}', { dims: { foodSafety: 50, standard: 80, service: 80, hygiene: 80, records: 80 } })`);
  expect(insp.ok).toBe(true);
  expect(insp.score).toBe(71); // 15+20+16+12+8
  expect(insp.parts).toEqual({ foodSafety: 15, standard: 20, service: 16, hygiene: 12, records: 8 });
  expect(insp.dimensions.map(d => d.label)).toEqual(['食品安全', '出品标准', '服务', '卫生', '台账记录']);
  expect(insp.disposition).toBe('合格');
  // 总分合格但食品安全一维弱，照样立一项整改任务
  expect(insp.tasks.length).toBe(1);
  expect(insp.tasks[0].dim).toBe('foodSafety');
  expect(insp.tasks[0].dueDay).toBe(day0 + 15);
  expect(storeOf(g, sid).rectifyDue).toBe(day0 + 15);
  expect(partnerOf(g, pid).state).toBe('整改中');
  expect(html(g)).toContain('待整改');
  expect(html(g)).toContain('整改复检');
  expect(html(g)).toContain('食品安全 15/30');
  // 复检改好了：任务销项、历史留两条
  const re = ev(g, `GAME.mut.franchise.reinspect('${sid}', { dims: { foodSafety: 80, standard: 80, service: 80, hygiene: 80, records: 80 } })`);
  expect(re.ok).toBe(true); expect(re.passed).toBe(true); expect(re.score).toBe(80);
  expect(re.openTasks.length).toBe(0);
  const s = storeOf(g, sid);
  expect(s.rectifyDue).toBe(0);
  expect(s.rectifyTasks[0].state).toBe('已完成');
  expect(partnerOf(g, pid).state).toBe('履约中');
  const hist = ev(g, `GAME.sel.franchiseInspectHistory('${sid}')`);
  expect(hist.length).toBe(2);
  expect(hist[0].score).toBe(71); expect(hist[1].reinspect).toBe(true);
}, 30000);

test('巡检罚款不重复收：同轮复检没过不再罚、任务不重复立', () => {
  const g = newGame();
  const { sid } = openedStore(g);
  const cash0 = ev(g, 'GAME_CASH');
  const insp = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 55 })`);
  expect(insp.disposition).toBe('罚款整改');
  expect(insp.fine).toBe(20000);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 20000);
  expect(insp.tasks.length).toBe(5); // 五维都在 70 分线下
  const re = ev(g, `GAME.mut.franchise.reinspect('${sid}', { score: 55 })`);
  expect(re.ok).toBe(true); expect(re.passed).toBe(false);
  expect(re.fine).toBe(0); // 同一轮整改不重复罚
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 20000);
  expect(storeOf(g, sid).rectifyTasks.filter(t => t.state === '待整改').length).toBe(5);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '罚款').length`)).toBe(1);
}, 30000);

test('整改逾期后果：逾期罚金记欠款封顶、月结记欠缴、拖久了停业整顿、复业后复检销项', () => {
  const g = newGame();
  const { sid } = openedStore(g);
  ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 55 })`);
  expect(storeOf(g, sid).arrears).toBe(0);
  adv(g, 16); // 整改限期 15 天已过
  let s = storeOf(g, sid);
  expect(s.rectifyTasks.every(t => t.state === '已逾期')).toBe(true);
  expect(s.rectifyOverdueCount).toBe(5);
  expect(s.arrears).toBe(10000); // 5 项 × ¥5,000 封顶 ¥10,000，记欠款不进现金
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '整改逾期罚金欠缴').length`)).toBe(1);
  // 月结：整改逾期未改，本月权利金+供货款记欠缴
  const cash0 = ev(g, 'GAME_CASH');
  const settle = ev(g, `GAME.mut.franchise.settleMonth(209903)`);
  expect(settle.rows[0].paid).toBe(0);
  expect(settle.rows[0].arrears).toBe(settle.rows[0].royalty + settle.rows[0].supply);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(storeOf(g, sid).arrears).toBe(10000 + settle.rows[0].arrears);
  // 再拖满 7 天：下令停业整顿
  adv(g, 7);
  s = storeOf(g, sid);
  expect(s.state).toBe('停业整顿');
  expect(ev(g, `GAME.mut.franchise.reinspect('${sid}').ok`)).toBe(false);
  adv(g, 7); // 整顿期满复业，整改任务还在
  s = storeOf(g, sid);
  expect(s.state).toBe('营业中');
  expect(s.rectifyTasks.some(t => t.state === '已逾期')).toBe(true);
  const re = ev(g, `GAME.mut.franchise.reinspect('${sid}', { score: 88 })`);
  expect(re.passed).toBe(true);
  expect(storeOf(g, sid).rectifyTasks.every(t => t.state === '已完成')).toBe(true);
}, 30000);

test('续约：窗口外拒绝、欠款挡续约、续约费与保证金补足真进账、续完不能马上再续', () => {
  const g = newGame();
  const { pid, sid } = openedStore(g);
  // 刚签约，离到期还远
  const early = ev(g, `GAME.mut.franchise.renewContract('${sid}', { years: 5 })`);
  expect(early.ok).toBe(false); expect(early.reason).toContain('太早');
  expect(ev(g, `GAME.mut.franchise.renewContract('${sid}', { years: 4 }).ok`)).toBe(false);
  const status0 = ev(g, `GAME.sel.franchiseContractStatus('${sid}')`);
  expect(status0.inRenewWindow).toBe(false);
  expect(status0.protectionScope).toBe('同商圈');
  // 把到期日挪到 90 天后（模拟合同临近到期），保证金先被扣掉一部分
  ev(g, `(function(){ var p = franchiseState().partners[0];
    p.contractEndDay = GAME.state.time.day + 90;
    franchiseState().deposits[p.id] = 100000; })()`);
  const end0 = partnerOf(g, pid).contractEndDay;
  expect(ev(g, `GAME.sel.franchiseContractStatus('${sid}')`).inRenewWindow).toBe(true);
  // 有欠款不能续
  ev(g, `GAME.mut.franchise.penalize('${sid}', 20000, '违规罚款')`);
  const blocked = ev(g, `GAME.mut.franchise.renewContract('${sid}', { years: 5 })`);
  expect(blocked.ok).toBe(false); expect(blocked.reason).toContain('欠款');
  ev(g, `GAME.mut.franchise.collectArrears('${sid}')`);
  const cash0 = ev(g, 'GAME_CASH');
  const renew = ev(g, `GAME.mut.franchise.renewContract('${sid}', { years: 5 })`);
  expect(renew.ok).toBe(true);
  expect(renew.fee).toBe(100000); // 广州加盟费 20 万 × 50%
  expect(renew.depositTopup).toBe(50000); // 保证金 10 万补到 15 万
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 100000 + 50000);
  expect(ev(g, `franchiseState().deposits['${pid}']`)).toBe(150000);
  expect(renew.contractEndDay).toBe(end0 + 5 * 365);
  expect(partnerOf(g, pid).renewCount).toBe(1);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '续约费').length`)).toBe(1);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '保证金补足').length`)).toBe(1);
  // 续完到期日推远，马上再续被窗口拦下，不重复收费
  const cash1 = ev(g, 'GAME_CASH');
  expect(ev(g, `GAME.mut.franchise.renewContract('${sid}', { years: 5 }).ok`)).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash1);
}, 30000);

test('合同到期不续：宽限期内还能续，过了宽限自然退出、保证金抵欠款余款退还不扣处置费', () => {
  const g = newGame();
  const { pid, sid } = openedStore(g);
  ev(g, `franchiseState().partners[0].contractEndDay = GAME.state.time.day + 2`);
  adv(g, 3); // 到期后第 1 天，进宽限期
  expect(partnerOf(g, pid).contractState).toBe('宽限期');
  expect(storeOf(g, sid).state).toBe('营业中');
  const renew = ev(g, `GAME.mut.franchise.renewContract('${sid}', { years: 3 })`);
  expect(renew.ok).toBe(true);
  expect(renew.fee).toBe(60000); // 20 万 × 50% × 3/5
  expect(partnerOf(g, pid).contractState).toBe('');
  // 另一局：到期拖过宽限，自然退出
  const g2 = newGame();
  const r2 = openedStore(g2);
  ev(g2, `GAME.mut.franchise.penalize('${r2.sid}', 20000, '违规罚款')`);
  ev(g2, `franchiseState().partners[0].contractEndDay = GAME.state.time.day - 31`);
  const cash0 = ev(g2, 'GAME_CASH');
  adv(g2, 1);
  const s2 = storeOf(g2, r2.sid);
  const p2 = partnerOf(g2, r2.pid);
  expect(s2.state).toBe('已摘牌');
  expect(s2.disposition).toBe('合同到期');
  expect(p2.state).toBe('已解约');
  expect(p2.contractState).toBe('已到期退出');
  // 保证金 15 万抵欠款 2 万，余 13 万退还，不扣摘牌处置费
  expect(ev(g2, 'GAME_CASH')).toBe(cash0 - 130000);
  expect(ev(g2, `franchiseState().deposits['${r2.pid}']`)).toBe(0);
  expect(ev(g2, `GAME.mut.franchise.renewContract('${r2.sid}', { years: 5 }).ok`)).toBe(false);
  expect(html(g2)).toContain('合同到期，已退出加盟');
}, 30000);

test('区域保护：同商圈新加盟撞保护范围，协商补偿后才能开业，重复协商不重复收费', () => {
  const g = newGame();
  const first = openedStore(g, '天河');
  const cands = ev(g, 'franchiseState().candidates').filter(c => c.state !== '已签约');
  const second = cands[0];
  setCand(g, second.id, { funds: 3000000, zone: '天河' });
  const sign = ev(g, `GAME.mut.franchise.signContract('${second.id}')`);
  expect(sign.ok).toBe(true);
  expect(sign.regionConflicts.length).toBe(1);
  expect(sign.regionConflicts[0].state).toBe('待协商');
  expect(sign.regionConflicts[0].compensation).toBe(30000);
  const pid2 = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid2}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid2}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid2}', true)`);
  const blocked = ev(g, `GAME.mut.franchise.openStore('${pid2}')`);
  expect(blocked.ok).toBe(false); expect(blocked.reason).toContain('保护范围');
  const h = html(g);
  expect(h).toContain('区域保护协商');
  expect(h).toContain('给老加盟商补偿');
  expect(h).toContain('把老加盟商的保护范围缩小');
  expect(h).toContain('这家新店不开了');
  const conflictId = sign.regionConflicts[0].id;
  const cash0 = ev(g, 'GAME_CASH');
  const resolved = ev(g, `GAME.mut.franchise.resolveRegionConflict('${conflictId}', '补偿')`);
  expect(resolved.ok).toBe(true); expect(resolved.amount).toBe(30000);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 30000);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '区域保护补偿').length`)).toBe(1);
  // 重复协商拒绝、零扣费；老加盟商保护范围不变
  expect(ev(g, `GAME.mut.franchise.resolveRegionConflict('${conflictId}', '补偿').ok`)).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 30000);
  expect(partnerOf(g, first.pid).protectionScope).toBe('同商圈');
  // 协商完新店开业
  const os = ev(g, `GAME.mut.franchise.openStore('${pid2}')`);
  expect(os.ok).toBe(true);
  expect(ev(g, 'GAME.sel.franchiseStoreCount()')).toBe(2);
  expect(ev(g, 'GAME.sel.franchiseRegionConflicts(true)').length).toBe(0);
}, 30000);

test('区域保护：缩小保护范围放行、拒绝开店退费了结、直营新店同样要协商', () => {
  // 缩小保护范围
  const g = newGame();
  const first = openedStore(g, '海珠');
  const cands = ev(g, 'franchiseState().candidates').filter(c => c.state !== '已签约');
  setCand(g, cands[0].id, { funds: 3000000, zone: '海珠' });
  const sign = ev(g, `GAME.mut.franchise.signContract('${cands[0].id}')`);
  const conflictId = sign.regionConflicts[0].id;
  const cash0 = ev(g, 'GAME_CASH');
  const adj = ev(g, `GAME.mut.franchise.resolveRegionConflict('${conflictId}', '调整保护范围')`);
  expect(adj.ok).toBe(true); expect(adj.resolved).toBe(true);
  expect(adj.scope).toBe('本店周边'); expect(adj.amount).toBe(10000);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 10000);
  expect(partnerOf(g, first.pid).protectionScope).toBe('本店周边');
  const pid2 = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid2}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid2}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid2}', true)`);
  expect(ev(g, `GAME.mut.franchise.openStore('${pid2}')`).ok).toBe(true);
  // 直营新店撞保护范围：同商圈撞、同城不同商圈不撞（保护范围是同商圈）
  const direct = ev(g, `GAME.mut.franchise.checkRegionConflict({ kind: '直营', city: '广州', zone: '海珠', name: '海珠直营新店' })`);
  expect(direct.ok).toBe(true);
  // 第一家保护范围已缩小到本店周边，只剩第二家（同商圈）拦
  expect(direct.conflicts.length).toBe(1);
  expect(direct.conflicts[0].kind).toBe('直营');
  const noHit = ev(g, `GAME.mut.franchise.checkRegionConflict({ kind: '直营', city: '广州', zone: '番禺', name: '番禺直营新店' })`);
  expect(noHit.hasConflict).toBe(false);
  const cash1 = ev(g, 'GAME_CASH');
  const refused = ev(g, `GAME.mut.franchise.resolveRegionConflict('${direct.conflicts[0].id}', '拒绝开店')`);
  expect(refused.ok).toBe(true); expect(refused.amount).toBe(0);
  expect(ev(g, 'GAME_CASH')).toBe(cash1);
  // 拒绝新加盟开店：退加盟费+保证金，合同了结
  const g2 = newGame();
  openedStore(g2, '越秀');
  const c2 = ev(g2, 'franchiseState().candidates').filter(c => c.state !== '已签约')[0];
  setCand(g2, c2.id, { funds: 3000000, zone: '越秀' });
  const sign2 = ev(g2, `GAME.mut.franchise.signContract('${c2.id}')`);
  const cash2 = ev(g2, 'GAME_CASH');
  const rej = ev(g2, `GAME.mut.franchise.resolveRegionConflict('${sign2.regionConflicts[0].id}', '拒绝开店')`);
  expect(rej.ok).toBe(true);
  expect(rej.refundFee).toBe(200000); expect(rej.refundDeposit).toBe(150000);
  expect(ev(g2, 'GAME_CASH')).toBe(cash2 - 350000);
  expect(partnerOf(g2, sign2.partner.id).state).toBe('已解约');
  expect(ev(g2, `franchiseState().deposits['${sign2.partner.id}']`)).toBe(0);
  expect(ev(g2, `GAME.mut.franchise.openStore('${sign2.partner.id}').ok`)).toBe(false);
}, 30000);

test('区域保护同城档：保护范围同城时异商圈也撞，补偿更高，缩小一档还罩着要再谈', () => {
  const g = newGame();
  const first = openedStore(g, '天河');
  ev(g, `franchiseState().partners[0].protectionScope = '同城'`);
  const check = ev(g, `GAME.mut.franchise.checkRegionConflict({ kind: '加盟', city: '广州', zone: '白云', name: '白云新加盟店' })`);
  expect(check.hasConflict).toBe(true);
  expect(check.conflicts[0].compensation).toBe(50000);
  // 缩小到同商圈后，白云不在天河商圈里，不再罩着
  const adj = ev(g, `GAME.mut.franchise.resolveRegionConflict('${check.conflicts[0].id}', '调整保护范围')`);
  expect(adj.ok).toBe(true); expect(adj.scope).toBe('同商圈'); expect(adj.resolved).toBe(true);
  expect(partnerOf(g, first.pid).protectionScope).toBe('同商圈');
  // 现金不够补偿时零副作用
  const check2 = ev(g, `GAME.mut.franchise.checkRegionConflict({ kind: '直营', city: '广州', zone: '天河', name: '天河直营新店' })`);
  expect(check2.hasConflict).toBe(true);
  ev(g, 'GAME_CASH = 1000');
  const fail = ev(g, `GAME.mut.franchise.resolveRegionConflict('${check2.conflicts[0].id}', '补偿')`);
  expect(fail.ok).toBe(false); expect(fail.reason).toContain('现金不够');
  expect(ev(g, 'GAME_CASH')).toBe(1000);
  expect(ev(g, 'GAME.sel.franchiseRegionConflicts(true)').length).toBe(1);
}, 30000);

test('旧档容忍：删掉 v2.29 新字段后懒补齐，存量店照常辅导/巡检/续约入口齐', () => {
  const g = newGame();
  const { pid, sid } = openedStore(g);
  ev(g, `(function(){ var st = franchiseState();
    delete st.regionConflicts;
    var p = st.partners[0];
    delete p.contractEndDay; delete p.renewCount; delete p.lastRenewDay;
    delete p.renewWarnedFor; delete p.contractState; delete p.protectionScope; delete p.regionWaivers;
    var s = st.stores[0];
    delete s.coach; delete s.coachHistory; delete s.inspectHistory; delete s.rectifyTasks;
    delete s.rectifyOverdueCount; delete s.lastFineDay; delete s.rectifyEscalatedFor;
    s.disposition = '整改'; s.rectifyDue = GAME.state.time.day + 10;
    franchiseRestore(); })()`);
  const st = ev(g, 'franchiseState()');
  expect(st.regionConflicts).toEqual([]);
  expect(st.partners[0].protectionScope).toBe('同商圈');
  expect(st.partners[0].contractEndDay).toBe(st.partners[0].signedDay + 5 * 365);
  expect(st.stores[0].coach).toBe(null);
  expect(st.stores[0].inspectHistory).toEqual([]);
  // 旧档只有整改期限的，补出一项整改任务
  expect(st.stores[0].rectifyTasks.length).toBe(1);
  expect(st.stores[0].rectifyTasks[0].state).toBe('待整改');
  const h = html(g);
  for (const label of ['派人巡店打分', '整改复检', '驻店辅导', '续约 5 年']) expect(h).toContain(label);
  expect(ev(g, `GAME.mut.franchise.coachStore('${sid}', 'remote')`).ok).toBe(true);
  const re = ev(g, `GAME.mut.franchise.reinspect('${sid}', { score: 90 })`);
  expect(re.passed).toBe(true);
  expect(pid).toBeTruthy();
}, 30000);
