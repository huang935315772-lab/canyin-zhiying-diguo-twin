/* twin v2.50 · 集团化治理（sandbox/governance.js）。
 * 董事会（席位/独董年薪按月摊扣/任期改选/季度会议/议案表决/重大事项
 * 拦截）与监事会（设立运营费/定期查账/整改/报告留档）：默认开局零
 * 变化、只读不落键、表决按席位立场确定性演算、旧档自愈。
 * 加载方式同 v249-digital.test.js（createGame + vm 直载模块）；
 * 决策历史读 history/history.js 的 histRecord，持股读 capital 域
 * equityStruct（测试里直接摆好该状态，不加载 capital 全文件）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame() {
  const g = createGame();
  load(g, 'history/history.js');
  load(g, 'governance.js');
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.capital = { equityStruct: { founderPct: 78, investorPct: 10, platformPct: 12 } };`);
  return g;
}
function boardWithInd(g) {
  ev(g, `GAME.mut.governance.establishBoard();
         GAME.mut.governance.appointIndependent('chen');`);
}

test('开局零变化：只读与渲染不落键，重大事项不拦，融资估值不受影响', () => {
  const g = newGame();
  const ov = J(g, 'GAME.sel.governanceOverview()');
  expect(ov.started).toBe(false);
  expect(ov.board).toBeNull();
  expect(ov.supervisory).toBeNull();
  expect(ov.arrears).toBe(0);
  const fin = J(g, 'GAME.sel.governanceFinanceEffect()');
  expect(fin).toMatchObject({ started: false, score: 0, rateBp: 0, valuationMult: 1 });
  // 没立董事会：收购/分红照旧由玩家拍板，gate 一律放行
  expect(J(g, `GAME.sel.governanceMajorGate('acquire', 5000000)`)).toMatchObject({ allowed: true, required: false });
  expect(J(g, `GAME.mut.governance.consumeMajor('dividend', 100000)`).ok).toBe(true);
  expect(J(g, 'governanceV250Tick(300)').changed).toBe(false);
  const html = ev(g, 'governanceHTML()');
  expect(html).toContain('董事会');
  expect(html).toContain('监事会');
  expect(ev(g, 'GAME.state.governance')).toBeUndefined(); // 读不落键
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000);
  // 没立董事会不能提议案/任命/开会，零副作用
  expect(J(g, `GAME.mut.governance.propose('invest', '扩店', 600000)`).ok).toBe(false);
  expect(J(g, `GAME.mut.governance.appointIndependent('chen')`).ok).toBe(false);
  expect(J(g, 'GAME.mut.governance.holdMeeting()').ok).toBe(false);
  expect(ev(g, 'GAME.state.governance')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000);
});

test('立董事会：真扣、席位就座、持股只读；现金不够零副作用', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.governance.establishBoard()');
  expect(r).toMatchObject({ ok: true, cost: 60000, termEndDay: 214 + 1095, nextMeetingDay: 214 + 90 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 60000);
  const ov = J(g, 'GAME.sel.governanceOverview()');
  expect(ov.board.seats.map(s => s.type)).toEqual(['founder', 'investor', 'employee']);
  expect(ov.board.seats.every(s => !s.vacant)).toBe(true); // 投资人持股 10%，代表就座
  expect(ov.equity).toEqual({ founderPct: 78, investorPct: 10, platformPct: 12 });
  expect(ov.candidates.map(c => c.id)).toEqual(['chen', 'zhou', 'wu']);
  expect(J(g, 'GAME.mut.governance.establishBoard()').ok).toBe(false); // 不能立两次
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 60000);
  // 现金不够：不落键、不扣钱
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 10000;');
  expect(J(g2, 'GAME.mut.governance.establishBoard()').reason).toContain('现金不够');
  expect(ev(g2, 'GAME.state.governance')).toBeUndefined();
  expect(ev(g2, 'GAME.state.money.cash')).toBe(10000);
  // 持股读不到：投资人席位空着、如实标暂无，不编持股
  const g3 = newGame();
  ev(g3, 'delete GAME.state.capital; GAME.mut.governance.establishBoard();');
  const ov3 = J(g3, 'gvOverview()');
  expect(ov3.board.seats.find(s => s.type === 'investor').vacant).toBe(true);
  expect(ov3.equity.founderPct).toBeNull();
  expect(ev(g3, 'governanceHTML()')).toContain('持股暂无记录');
});

test('任命独立董事：首月真扣、按月摊扣、欠费补交、离席补薪', () => {
  const g = newGame();
  ev(g, 'GAME.mut.governance.establishBoard();');
  const r = J(g, `GAME.mut.governance.appointIndependent('chen')`);
  // 陈守正年薪 ¥180,000，首月 ¥15,000 当场真扣
  expect(r).toMatchObject({ ok: true, seatId: 'ind-chen', monthlyYuan: 15000, nextPayDay: 214 + 30 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 60000 - 15000);
  expect(J(g, `GAME.mut.governance.appointIndependent('chen')`).ok).toBe(false); // 一人一席
  expect(J(g, `GAME.mut.governance.appointIndependent('不存在')`).ok).toBe(false);
  // 到月摊扣；同一天重复 tick 不重复扣（幂等）
  const t = J(g, 'governanceV250Tick(244)');
  expect(t).toMatchObject({ changed: true, due: 15000, paid: 15000, arrears: 0 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 60000 - 30000);
  expect(J(g, 'governanceV250Tick(244)').changed).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 60000 - 30000);
  // 跨两个月一次补齐
  expect(J(g, 'governanceV250Tick(304)').due).toBe(30000);
  // 付不齐记欠费，补交清账
  ev(g, 'GAME.state.money.cash = 5000;');
  const t2 = J(g, 'governanceV250Tick(334)');
  expect(t2).toMatchObject({ due: 15000, paid: 5000, arrears: 10000 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(0);
  expect(J(g, 'GAME.mut.governance.payArrears()').ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 50000;');
  expect(J(g, 'GAME.mut.governance.payArrears()')).toEqual({ ok: true, paid: 10000, arrears: 0 });
  // 离席补一个月薪水，席位空出、候选人名单里回来
  expect(J(g, `GAME.mut.governance.removeIndependent('ind-chen')`)).toMatchObject({ ok: true, cost: 15000 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(50000 - 10000 - 15000);
  expect(J(g, 'gvOverview()').candidates.map(c => c.id)).toContain('chen');
  expect(J(g, `GAME.mut.governance.removeIndependent('ind-chen')`).ok).toBe(false);
});

test('表决通过：重大事项先拦后放，执行销账，进决策历史', () => {
  const g = newGame();
  boardWithInd(g); // 现金 2000000-60000-15000=1925000
  const p = J(g, `GAME.mut.governance.propose('invest', '在成都再开三家店', 600000)`);
  expect(p.ok).toBe(true);
  expect(p.proposal.major).toBe(true); // 满 ¥50 万算重大事项
  // 表决前拦下，说清下一步
  const gate0 = J(g, `governanceMajorGate('invest', 600000)`);
  expect(gate0).toMatchObject({ allowed: false, required: true });
  expect(gate0.reason).toContain('须先上董事会表决通过');
  expect(J(g, `GAME.mut.governance.consumeMajor('invest', 600000)`).ok).toBe(false);
  // 开会真扣 ¥30,000；会后现金 1895000，60 万约占 32%：四席全赞成
  const m = J(g, 'GAME.mut.governance.holdMeeting()');
  expect(m.ok).toBe(true);
  expect(m.cost).toBe(30000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(1925000 - 30000);
  expect(m.decided.length).toBe(1);
  expect(m.decided[0]).toMatchObject({ status: 'approved', approve: 4, oppose: 0, validUntilDay: 214 + 90 });
  expect(m.decided[0].votes.map(v => v.seatType)).toEqual(['founder', 'investor', 'employee', 'independent']);
  expect(m.nextMeetingDay).toBe(214 + 90);
  // 通过后放行，执行销账，一事一议用过作废
  expect(J(g, `governanceMajorGate('invest', 600000)`)).toMatchObject({ allowed: true, required: true });
  expect(J(g, `GAME.mut.governance.consumeMajor('invest', 600000)`).ok).toBe(true);
  expect(J(g, `governanceMajorGate('invest', 600000)`).allowed).toBe(false);
  // 本域留一份，决策历史也进了一条
  expect(J(g, 'GAME.state.governance.decisions').length).toBe(1);
  const hist = J(g, 'GAME.state.history.decisions');
  expect(hist.length).toBe(1);
  expect(hist[0].kind).toBe('投资');
  expect(hist[0].title).toContain('董事会表决「在成都再开三家店」通过');
  expect(hist[0].amountYuan).toBe(600000);
  // 没到线的投资不拦
  expect(J(g, `governanceMajorGate('invest', 499999)`)).toMatchObject({ allowed: true, required: false });
});

test('表决否决：花光现金的收购只有创始人赞成；分红各席立场不同、平票不过', () => {
  const g = newGame();
  boardWithInd(g);
  ev(g, `GAME.mut.governance.propose('acquire', '整吞一家区域连锁', 1800000);`);
  const m = J(g, 'GAME.mut.governance.holdMeeting()');
  // 会后现金 1895000，180 万约占 95%：投资人/独董/员工代表全反对
  expect(m.decided[0]).toMatchObject({ status: 'rejected', approve: 1, oppose: 3 });
  expect(m.decided[0].votes.find(v => v.seatType === 'independent').why).toContain('伤筋动骨');
  expect(J(g, `governanceMajorGate('acquire', 1800000)`).allowed).toBe(false);
  expect(J(g, 'GAME.state.history.decisions')[0].kind).toBe('收购');
  // 分红 70 万约占现金 37%：投资人赞成（≤50%）、独董反对（>35%）、
  // 员工代表反对（>20%）、创始人赞成 → 2:2 平票未过半，不通过
  ev(g, `GAME.mut.governance.propose('dividend', '今年分红', 700000);`);
  const m2 = J(g, 'GAME.mut.governance.holdMeeting()');
  const d = m2.decided[0];
  expect(d).toMatchObject({ status: 'rejected', approve: 2, oppose: 2 });
  const bySeat = Object.fromEntries(d.votes.map(v => [v.seatType, v.vote]));
  expect(bySeat).toEqual({ founder: 'approve', investor: 'approve', employee: 'oppose', independent: 'oppose' });
  expect(J(g, `governanceMajorGate('dividend', 700000)`).allowed).toBe(false);
  // 小额分红也算重大事项（无论金额都要上会）
  expect(ev(g, `gvIsMajor('dividend', 1000)`)).toBe(true);
  expect(ev(g, `gvIsMajor('equity', 0)`)).toBe(true);
  expect(ev(g, `gvIsMajor('other', 9999999)`)).toBe(false);
});

test('季度例会与任期改选：到期提醒、过期不能表决、改选真扣续届', () => {
  const g = newGame();
  ev(g, 'GAME.mut.governance.establishBoard();');
  expect(J(g, 'GAME.mut.governance.reelectBoard()').reason).toContain('还没到期');
  // 没议案也能开季度例会，真扣会议费
  const m = J(g, 'GAME.mut.governance.holdMeeting()');
  expect(m).toMatchObject({ ok: true, cost: 30000, decided: [] });
  expect(m.text).toContain('季度例会');
  // 任期满（第 1309 天）：tick 提醒，开会表决被拦
  const t = J(g, 'governanceV250Tick(1309)');
  expect(t.events.join('')).toContain('任期满了');
  expect(J(g, 'gvOverview()').board.termExpired).toBe(true);
  ev(g, `GAME.mut.governance.propose('invest', '扩店', 600000);`);
  const cash1 = ev(g, 'GAME.state.money.cash');
  expect(J(g, 'GAME.mut.governance.holdMeeting()').reason).toContain('先改选');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1); // 没开成会不扣钱
  const r = J(g, 'GAME.mut.governance.reelectBoard()');
  expect(r).toMatchObject({ ok: true, cost: 20000, termEndDay: 1309 + 1095 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1 - 20000);
  expect(J(g, 'GAME.mut.governance.holdMeeting()').ok).toBe(true); // 改选后能表决
});

test('监事会：设立真扣、查账干净留档、定期节奏、运营费按月扣', () => {
  const g = newGame();
  const r = J(g, 'GAME.mut.governance.establishSupervisory()');
  expect(r).toMatchObject({ ok: true, cost: 92000, monthlyYuan: 12000 }); // 设立 8 万 + 首月 1.2 万
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 92000);
  expect(J(g, 'GAME.mut.governance.establishSupervisory()').ok).toBe(false);
  const c1 = J(g, 'GAME.mut.governance.runCheck()');
  expect(c1).toMatchObject({ ok: true, cost: 25000, findings: [], openCount: 0, nextCheckDay: 214 + 90 });
  expect(c1.text).toContain('都干净');
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 92000 - 25000);
  // 没到日子不能提前翻账
  expect(J(g, 'GAME.mut.governance.runCheck()').reason).toContain('下次定期查账');
  // 90 天里运营费扣 3 个月（第 244/274/304 天），tick 幂等
  const t = J(g, 'governanceV250Tick(304)');
  expect(t).toMatchObject({ due: 36000, paid: 36000 });
  expect(t.events.join('')).toContain('定期查账');
  expect(J(g, 'governanceV250Tick(304)').changed).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 92000 - 25000 - 36000);
  const c2 = J(g, 'GAME.mut.governance.runCheck()');
  expect(c2.ok).toBe(true);
  expect(J(g, 'gvOverview()').supervisory.reports.length).toBe(2); // 报告留档
  // 现金不够立监事会：零副作用
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 10000;');
  expect(J(g2, 'GAME.mut.governance.establishSupervisory()').ok).toBe(false);
  expect(ev(g2, 'GAME.state.governance')).toBeUndefined();
});

test('监事查出问题立整改：关联往来/欠费/借债，整改真扣，不碰审计状态', () => {
  const g = newGame();
  ev(g, `GAME.state.founder = { related: [{ id: 'r1', amountYuan: 100000, status: '待交代' }],
           relatedWarnings: [{ id: 'w1', amountYuan: 5000, status: '已拦截' }] };
         GAME.state.digital = { arrears: 350 };
         GAME.state.money.loan = 5000000;
         GAME.state.cross = { ictrl: { sentinel: '审计那边原样' } };
         GAME.mut.governance.establishSupervisory();`);
  const c = J(g, 'GAME.mut.governance.runCheck()');
  expect(c.ok).toBe(true);
  // 已拦截的不算未了结；三类问题各立一项
  expect(c.findings.map(f => f.kind).sort()).toEqual(['arrears', 'debt', 'related']);
  const related = c.findings.find(f => f.kind === 'related');
  expect(related.title).toContain('1 笔没了结');
  expect(related.fixCost).toBe(17000); // 15000 + 10 万 × 2%
  expect(c.findings.find(f => f.kind === 'arrears').fixCost).toBe(5000);
  expect(c.findings.find(f => f.kind === 'debt').fixCost).toBe(20000);
  expect(c.openCount).toBe(3);
  // 审计/内控状态原样没动
  expect(J(g, 'GAME.state.cross.ictrl')).toEqual({ sentinel: '审计那边原样' });
  // 整改真扣、销账；重复整改拦下
  const cash1 = ev(g, 'GAME.state.money.cash');
  expect(J(g, `GAME.mut.governance.fixFinding('${related.id}')`)).toMatchObject({ ok: true, cost: 17000, openCount: 2 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1 - 17000);
  expect(J(g, `GAME.mut.governance.fixFinding('${related.id}')`).reason).toContain('已经整改完');
  expect(J(g, `GAME.mut.governance.fixFinding('没有')`).ok).toBe(false);
  // 现金不够整改：问题原样留着
  const debt = c.findings.find(f => f.kind === 'debt');
  ev(g, 'GAME.state.money.cash = 100;');
  expect(J(g, `GAME.mut.governance.fixFinding('${debt.id}')`).ok).toBe(false);
  expect(J(g, 'gvOverview()').supervisory.openFindings.length).toBe(2);
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
});

test('现金不够开会：议案留桌上、零副作用；独董也请不起', () => {
  const g = newGame();
  ev(g, `GAME.mut.governance.establishBoard();
         GAME.mut.governance.propose('acquire', '收购邻街粉面馆', 800000);
         GAME.state.money.cash = 10000;`);
  expect(J(g, 'GAME.mut.governance.holdMeeting()').reason).toContain('议案先留桌上');
  expect(ev(g, 'GAME.state.money.cash')).toBe(10000);
  const ov = J(g, 'gvOverview()');
  expect(ov.pendingProposals.length).toBe(1);
  expect(ov.board.meetingsHeld).toBe(0);
  expect(J(g, `GAME.mut.governance.appointIndependent('zhou')`).ok).toBe(false);
  expect(J(g, 'gvOverview()').board.seats.length).toBe(3);
  expect(ev(g, 'GAME.state.money.cash')).toBe(10000);
});

test('治理齐整融资更便宜、估值更被看好；只立董事会反而更贵（单一出口封顶）', () => {
  const g = newGame();
  ev(g, 'GAME.mut.governance.establishBoard();');
  let fin = J(g, 'governanceFinanceEffect()');
  // 只立董事会没开过会：25+5=30 分 → 利率 +20bp 封顶、估值倍率 0.99 封底
  expect(fin).toMatchObject({ started: true, score: 30, rateBp: 20, valuationMult: 0.99 });
  ev(g, `GAME.mut.governance.appointIndependent('chen');
         GAME.mut.governance.appointIndependent('zhou');
         GAME.mut.governance.appointIndependent('wu');
         GAME.mut.governance.establishSupervisory();
         GAME.mut.governance.holdMeeting();
         GAME.mut.governance.runCheck();`);
  fin = J(g, 'governanceFinanceEffect()');
  // 25 董事会 + 30 三位独董 + 10 按季开会 + 20 监事会 + 5 按期查账 = 90 分
  expect(fin.score).toBe(90);
  expect(fin.rateBp).toBe(-28); // (55-90)×0.8=-28，未超 -30 封顶
  expect(fin.valuationMult).toBe(1.0245);
  expect(fin.text).toContain('低约 0.28 个百分点');
  // 本文件不直接改银行报价：现金只少了明面上的真扣
  // 60000+15000+20000+13000+92000+30000+25000=255000
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 255000);
});

test('持久化：状态整体克隆往返保得住，旧档无键/残缺字段自愈', () => {
  const g = newGame();
  boardWithInd(g);
  ev(g, `GAME.mut.governance.propose('dividend', '今年分红', 200000);
         GAME.mut.governance.holdMeeting();
         GAME.mut.governance.establishSupervisory();`);
  const saved = J(g, 'GAME.state.governance');
  const g2 = newGame();
  ev(g2, `GAME.state.governance = ${JSON.stringify(saved)}; governanceRestore();`);
  const ov = J(g2, 'gvOverview()');
  expect(ov.board.seats.length).toBe(4);
  expect(ov.decidedProposals[0]).toMatchObject({ kind: 'dividend', status: 'approved' });
  expect(ov.supervisory).not.toBeNull();
  expect(J(g2, `governanceMajorGate('dividend', 200000)`).allowed).toBe(true);
  // 旧档没有这个键
  const g3 = newGame();
  expect(ev(g3, 'governanceRestore()')).toBe(false);
  expect(J(g3, 'gvOverview()').started).toBe(false);
  // 残缺字段自愈：坏席位/坏议案/坏问题清掉，合法的留住
  ev(g3, `GAME.state.governance = {
      board: { termEndDay: '坏了', seats: [
        { id: 'founder', type: 'founder', name: '创始人（你）' },
        { id: 'x', type: '外星人', name: '?' },
        { id: 'ind-chen', type: 'independent', candidateId: 'chen', name: '陈守正' }] },
      supervisory: { monthlyYuan: -1, findings: [
        { id: 'f1', title: '真问题', fixCost: 5000, status: 'open' },
        { id: 'f2', title: '坏问题', fixCost: 0, status: 'open' }], reports: [{ text: '报告' }, null] },
      proposals: [{ id: 'p1', kind: 'dividend', title: '分红', amount: 1000, status: 'approved' },
                  { id: 'p2', kind: '不存在', title: '坏', status: 'pending' }],
      meetings: '坏了', decisions: [{ title: '留痕' }], arrears: -3, lastDay: '坏了' };
    governanceRestore();`);
  const d = J(g3, 'GAME.state.governance');
  expect(d.board.seats.map(s => s.type)).toEqual(['founder', 'independent']);
  expect(d.board.seats[1].monthlyYuan).toBe(15000); // 按候选人年薪补齐
  expect(d.supervisory.monthlyYuan).toBe(12000);
  expect(d.supervisory.findings.map(f => f.id)).toEqual(['f1']);
  expect(d.supervisory.reports.length).toBe(1);
  expect(d.proposals.map(p => p.id)).toEqual(['p1']);
  expect(d.meetings).toEqual([]);
  expect(d.arrears).toBe(0);
  ev(g3, `GAME.state.governance = '坏了'; governanceRestore();`);
  expect(ev(g3, 'GAME.state.governance')).toBeUndefined();
});

test('界面：入口齐全，文案只写游戏世界的事、无禁用词', () => {
  const g = newGame();
  boardWithInd(g);
  ev(g, `GAME.state.founder = { related: [{ id: 'r1', amountYuan: 100000, status: '待交代' }] };
         GAME.mut.governance.propose('acquire', '收购邻街粉面馆', 800000);
         GAME.mut.governance.holdMeeting();
         GAME.mut.governance.establishSupervisory();
         GAME.mut.governance.runCheck();`);
  const html = ev(g, 'governanceHTML()');
  for (const s of ['董事会', '创始人（你）', '投资人代表', '员工代表', '独立董事', '陈守正',
    '持股：创始人 78%', '请独立董事', '周明澜', '上会议案', '把议案放上桌', '开董事会',
    '收购邻街粉面馆', '赞成', '反对', '监事会', '请监事会查账', '关联往来有 1 笔没了结', '整改',
    '审计风控中心', 'data-gv-appoint="zhou"', 'data-gv-remove="ind-chen"', 'data-gv-propose="1"',
    'data-gv-meeting="1"', 'data-gv-check="1"', 'id="gvKind"', 'id="gvTitle"', 'id="gvAmount"',
    'min-height:44px']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  expect(html).toMatch(/data-gv-fix="gvf-\d+"/);
  for (const w of ['AI', '数据中台', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因', '对标', '指标',
    '看板', '口径', '数据治理', '驾驶舱', '系统', 'selector', 'bp']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
});
