/* v2.83 加盟店临时帮扶（代码组 C）：派临时人手+周边发券 10 天，
 * 花 ¥5,000 真扣、现金不够整笔拒绝零副作用、确认框取消零副作用；
 * 帮扶期月报数 ×1.05、巡店 +4，与经营辅导共用封顶（月报数 ×1.09、
 * 巡店 +10）不叠加刷数；期满满意度 +3/续约意愿 +2（封顶 100）留痕、
 * 月报数回落；每店 75 天冷却、全公司同时至多 2 家；停业顺延、
 * 解约终止；旧档懒补齐、坏档洗净、开局无加盟店零变化。
 * 桩注入方式同 v229-franchise.test.js。 */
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
function signAndOpen(g, candId, zone) {
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${candId}'); c.funds = 3000000; c.zone = '${zone}'; })()`);
  const sign = ev(g, `GAME.mut.franchise.signContract('${candId}')`);
  expect(sign.ok).toBe(true);
  const pid = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true);
  return { pid, sid: os.store.id };
}
function openedStores(g, n) {
  const cands = readyCandidates(g);
  const zones = ['天河', '海珠', '越秀', '番禺'];
  return cands.slice(0, n).map((c, i) => signAndOpen(g, c.id, zones[i]));
}

test('开局无加盟店零变化：预检/派帮扶都拒绝不动钱，界面无帮扶按钮', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME_CASH');
  expect(ev(g, `franchiseHelpPlan('不存在').ok`)).toBe(false);
  expect(ev(g, `GAME.mut.franchise.helpStore('不存在').ok`)).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'franchiseState().stores.length')).toBe(0);
  expect(ev(g, 'franchiseState().ledger.length')).toBe(0);
  expect(html(g)).not.toContain('临时帮扶');
  expect(ev(g, 'typeof GAME.mut.franchise.helpStore')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.franchiseHelpPlan')).toBe('function');
}, 30000);

test('成功派帮扶：真扣 ¥5,000、月报数 ×1.05、巡店 +4、台账留痕、重复派拒绝不重复收费', () => {
  const g = newGame();
  const [{ sid }] = openedStores(g, 1);
  expect(html(g)).toContain('临时帮扶 10 天，花 ¥5,000，派临时人手、周边发券带客');
  const before = ev(g, `GAME.mut.franchise.inspect('${sid}')`);
  ev(g, `GAME.mut.franchise.reinspect('${sid}', { score: 90 })`); // 销整改，免逾期干扰
  const rev0 = storeOf(g, sid).estRev;
  const cash0 = ev(g, 'GAME_CASH');
  const plan = ev(g, `franchiseHelpPlan('${sid}')`);
  expect(plan.ok).toBe(true);
  expect(plan.fee).toBe(5000); expect(plan.days).toBe(10);
  expect(plan.revBefore).toBe(rev0);
  expect(Math.abs(plan.revDuring / rev0 - 1.05)).toBeLessThan(0.01);
  expect(plan.note).toContain('¥5,000');
  expect(plan.note).toContain('75 天才能帮扶一回');
  // 预检只读：不动钱、不建帮扶单
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(storeOf(g, sid).help).toBe(null);

  const r = ev(g, `GAME.mut.franchise.helpStore('${sid}')`);
  expect(r.ok).toBe(true);
  expect(r.fee).toBe(5000);
  expect(r.endDay).toBe(ev(g, 'GAME.state.time.day') + 10);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 5000);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '临时帮扶费').length`)).toBe(1);
  expect(Math.abs(storeOf(g, sid).estRev / rev0 - 1.05)).toBeLessThan(0.01);
  expect(html(g)).toContain('临时帮扶进行中');
  // 同一天同种子巡店，帮扶 +4 分（封顶 100）
  const during = ev(g, `GAME.mut.franchise.inspect('${sid}')`);
  expect(during.score).toBe(Math.min(100, before.score + 4));
  // 月结按帮扶期月报数收权利金+供货款（后果落真实账）
  const settle = ev(g, `GAME.mut.franchise.settleMonth(209903)`);
  expect(settle.rows[0].rev).toBe(storeOf(g, sid).estRev);
  expect(settle.rows[0].paid).toBe(settle.rows[0].royalty + settle.rows[0].supply);
  // 重复派拒绝、零扣费（巡店罚款/月结都已落账，快照后比）
  const cashBeforeAgain = ev(g, 'GAME_CASH');
  const again = ev(g, `GAME.mut.franchise.helpStore('${sid}')`);
  expect(again.ok).toBe(false); expect(again.reason).toContain('不重复收费');
  expect(ev(g, 'GAME_CASH')).toBe(cashBeforeAgain);
}, 30000);

test('确认框：摆清花费与预计后果，取消零副作用，确认才扣钱', () => {
  const g = newGame();
  const [{ sid }] = openedStores(g, 1);
  const cash0 = ev(g, 'GAME_CASH');
  ev(g, `__confirmText = ''; confirm = function (t) { __confirmText = t; return false; };`);
  ev(g, `frHandleAct('help', '${sid}')`);
  const ct = ev(g, '__confirmText');
  expect(ct).toContain('¥5,000');
  expect(ct).toContain('加盟店月报数预计从');
  expect(ct).toContain('满意度涨 3 分');
  expect(ct).toContain('续约意愿涨 2 分');
  expect(ct).toContain('取消不会花钱');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(storeOf(g, sid).help).toBe(null);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '临时帮扶费').length`)).toBe(0);
  ev(g, `confirm = function () { return true; };`);
  ev(g, `frHandleAct('help', '${sid}')`);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - 5000);
  expect(storeOf(g, sid).help.state).toBe('进行中');
}, 30000);

test('现金不够：整笔拒绝零副作用（钱/店/台账/满意度都不动）', () => {
  const g = newGame();
  const [{ pid, sid }] = openedStores(g, 1);
  ev(g, 'GAME_CASH = 4999');
  const storeBefore = ev(g, `JSON.stringify(franchiseState().stores)`);
  const ledgerLen = ev(g, 'franchiseState().ledger.length');
  const sat0 = partnerOf(g, pid).satisfaction;
  const plan = ev(g, `franchiseHelpPlan('${sid}')`);
  expect(plan.ok).toBe(false); expect(plan.reason).toContain('现金不够');
  const r = ev(g, `GAME.mut.franchise.helpStore('${sid}')`);
  expect(r.ok).toBe(false); expect(r.reason).toContain('没扣钱');
  expect(ev(g, 'GAME_CASH')).toBe(4999);
  expect(ev(g, `JSON.stringify(franchiseState().stores)`)).toBe(storeBefore);
  expect(ev(g, 'franchiseState().ledger.length')).toBe(ledgerLen);
  expect(partnerOf(g, pid).satisfaction).toBe(sat0);
}, 30000);

test('期满结算+冷却：满意度/续约意愿涨、月报数回落留痕，75 天内不能再派，满 75 天可以', () => {
  const g = newGame();
  const [{ pid, sid }] = openedStores(g, 1);
  const rev0 = storeOf(g, sid).estRev;
  const sat0 = partnerOf(g, pid).satisfaction;
  const renew0 = partnerOf(g, pid).renewIntent;
  const day0 = ev(g, 'GAME.state.time.day');
  expect(ev(g, `GAME.mut.franchise.helpStore('${sid}').ok`)).toBe(true);
  adv(g, 9);
  expect(storeOf(g, sid).help.state).toBe('进行中');
  expect(partnerOf(g, pid).satisfaction).toBe(sat0); // 没到期不提前涨
  adv(g, 1); // 第 10 天到期结算
  const s = storeOf(g, sid);
  expect(s.help.state).toBe('已完成');
  expect(s.helpHistory.length).toBe(1);
  expect(s.help.satGainApplied).toBe(3);
  expect(s.help.renewGainApplied).toBe(2);
  expect(partnerOf(g, pid).satisfaction).toBe(Math.min(100, sat0 + 3));
  expect(partnerOf(g, pid).renewIntent).toBe(Math.min(100, renew0 + 2));
  // 月报数回落（满意度 +3 只带 0.3% 的 satK，远小于帮扶的 5%）
  expect(s.estRev).toBeLessThan(rev0 * 1.02);
  // 重复推进不重复涨
  adv(g, 5);
  expect(partnerOf(g, pid).satisfaction).toBe(Math.min(100, sat0 + 3));
  expect(storeOf(g, sid).helpHistory.length).toBe(1);
  // 冷却中：拒绝零扣费，界面写明还要等几天
  const cash0 = ev(g, 'GAME_CASH');
  const plan = ev(g, `franchiseHelpPlan('${sid}')`);
  expect(plan.ok).toBe(false);
  expect(plan.cooldownLeft).toBe(75 - (ev(g, 'GAME.state.time.day') - day0));
  expect(ev(g, `GAME.mut.franchise.helpStore('${sid}').ok`)).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(html(g)).toContain('临时帮扶还要等');
  // 满 75 天（按上一回派出的日子算）可以再派
  adv(g, plan.cooldownLeft - 1);
  expect(ev(g, `franchiseHelpPlan('${sid}').ok`)).toBe(false);
  adv(g, 1);
  expect(ev(g, 'GAME.state.time.day')).toBe(day0 + 75);
  expect(ev(g, `GAME.mut.franchise.helpStore('${sid}').ok`)).toBe(true);
}, 30000);

test('全公司上限：同时至多帮扶 2 家，第 3 家被拦零副作用，一家结束可派', () => {
  const g = newGame();
  const shops = openedStores(g, 3);
  expect(ev(g, `GAME.mut.franchise.helpStore('${shops[0].sid}').ok`)).toBe(true);
  expect(ev(g, `GAME.mut.franchise.helpStore('${shops[1].sid}').ok`)).toBe(true);
  const cash0 = ev(g, 'GAME_CASH');
  const plan = ev(g, `franchiseHelpPlan('${shops[2].sid}')`);
  expect(plan.ok).toBe(false);
  expect(plan.activeCount).toBe(2);
  expect(plan.reason).toContain('同时至多帮扶 2 家');
  expect(ev(g, `GAME.mut.franchise.helpStore('${shops[2].sid}').ok`)).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(storeOf(g, shops[2].sid).help).toBe(null);
  adv(g, 10); // 前两家到期
  expect(ev(g, `GAME.mut.franchise.helpStore('${shops[2].sid}').ok`)).toBe(true);
}, 30000);

test('与经营辅导共用封顶：月报数合计 ×1.09、巡店合计 +10，不叠加刷数', () => {
  const g = newGame();
  const [{ sid }] = openedStores(g, 1);
  const before = ev(g, `GAME.mut.franchise.inspect('${sid}')`);
  ev(g, `GAME.mut.franchise.reinspect('${sid}', { score: 90 })`);
  const rev0 = storeOf(g, sid).estRev;
  expect(ev(g, `GAME.mut.franchise.coachStore('${sid}', 'special').ok`)).toBe(true); // ×1.09 / +10
  const revCoach = storeOf(g, sid).estRev;
  expect(Math.abs(revCoach / rev0 - 1.09)).toBeLessThan(0.01);
  const plan = ev(g, `franchiseHelpPlan('${sid}')`);
  expect(plan.ok).toBe(true);
  expect(plan.revDuring).toBe(revCoach); // 已到封顶，帮扶不再抬月报数
  expect(ev(g, `GAME.mut.franchise.helpStore('${sid}').ok`)).toBe(true);
  expect(storeOf(g, sid).estRev).toBe(revCoach);
  const during = ev(g, `GAME.mut.franchise.inspect('${sid}')`);
  expect(during.score).toBe(Math.min(100, before.score + 10)); // 不是 +14
}, 30000);

test('满意度封顶：99 分帮扶到期只涨到 100，实际涨幅留痕', () => {
  const g = newGame();
  const [{ pid, sid }] = openedStores(g, 1);
  ev(g, `(function(){ var p = franchiseState().partners.find(x => x.id === '${pid}'); p.satisfaction = 99; p.renewIntent = 99; })()`);
  expect(ev(g, `GAME.mut.franchise.helpStore('${sid}').ok`)).toBe(true);
  adv(g, 10);
  expect(partnerOf(g, pid).satisfaction).toBe(100);
  expect(partnerOf(g, pid).renewIntent).toBe(100);
  expect(storeOf(g, sid).help.satGainApplied).toBe(1);
  expect(storeOf(g, sid).help.renewGainApplied).toBe(1);
}, 30000);

test('停业不能派、帮扶中停业顺延、解约终止不涨满意度', () => {
  const g = newGame();
  const [{ pid, sid }] = openedStores(g, 1);
  ev(g, `GAME.mut.franchise.suspendStore('${sid}')`);
  expect(ev(g, `GAME.mut.franchise.helpStore('${sid}').ok`)).toBe(false);
  adv(g, 7); // 复业
  const r = ev(g, `GAME.mut.franchise.helpStore('${sid}')`);
  expect(r.ok).toBe(true);
  ev(g, `GAME.mut.franchise.suspendStore('${sid}')`);
  expect(storeOf(g, sid).help.endDay).toBe(r.endDay + 7); // 停业 7 天顺延，不白花帮扶费
  const sat0 = partnerOf(g, pid).satisfaction;
  ev(g, `GAME.mut.franchise.terminate('${sid}')`);
  expect(storeOf(g, sid).help.state).toBe('已终止');
  adv(g, 20);
  expect(partnerOf(g, pid).satisfaction).toBe(sat0);
  expect(ev(g, `GAME.mut.franchise.helpStore('${sid}').ok`)).toBe(false);
}, 30000);

test('旧档兼容：无帮扶字段懒补齐照常派；坏帮扶单洗净不刷月报数', () => {
  const g = newGame();
  const [{ sid }] = openedStores(g, 1);
  // 模拟旧档：删掉全部帮扶字段
  ev(g, `(function(){ var s = franchiseState().stores[0]; delete s.help; delete s.helpHistory; delete s.lastHelpDay; })()`);
  const rev0 = storeOf(g, sid).estRev;
  expect(ev(g, `franchiseHelpPlan('${sid}').ok`)).toBe(true);
  expect(storeOf(g, sid).help).toBe(null);
  expect(storeOf(g, sid).helpHistory).toEqual([]);
  expect(storeOf(g, sid).lastHelpDay).toBe(0);
  expect(storeOf(g, sid).estRev).toBe(rev0);
  expect(ev(g, `GAME.mut.franchise.helpStore('${sid}').ok`)).toBe(true);
  // 坏档：帮扶单写坏/加成写天价，读口洗净钳回参数内
  const h = newGame();
  const [{ sid: sid2 }] = openedStores(h, 1);
  ev(h, `(function(){ var s = franchiseState().stores[0];
    s.help = { state: '进行中', startDay: GAME.state.time.day, endDay: GAME.state.time.day + 10, revK: 99, inspectAdj: 99 };
    s.helpHistory = 'junk'; s.lastHelpDay = 'x'; })()`);
  const s2 = storeOf(h, sid2);
  expect(s2.help.revK).toBe(1.05);
  expect(s2.help.inspectAdj).toBe(4);
  expect(s2.helpHistory).toEqual([]);
  expect(s2.lastHelpDay).toBe(ev(h, 'GAME.state.time.day')); // 按帮扶单起始日补回，冷却不被绕开
  ev(h, `(function(){ franchiseState().stores[0].help = { state: '进行中', endDay: 'x' }; })()`);
  expect(storeOf(h, sid2).help).toBe(null);
}, 30000);
