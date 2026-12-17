/* twin v3.19 A 组（供应商日常货款账期与现金流错配，scfinance.js）：
 * 三档（现结享折扣/30 天标准默认/60 天长账期）、应付台账到期真扣、
 * 逾期罚息+关系受损、现结折扣单处封顶、长账期关系/供货优先代价、
 * 改档冷却、大额敞口聚合门、与承兑票据/三单应付防双计；
 * 开局默认标准档零变化、只读渲染不落键、坏数据清洗原型键防护。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\s*\d+\s*天/;

function newGame(cashAmt = 2000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'scfinance.js');
  ev(g, `GAME.state.money.cash = ${cashAmt};
    GAME.state.kitchen = { suppliers: [
      { id: 'sup1', name: '华南食材', rel: 70, priceIdx: 1 },
      { id: 'sup2', name: '珠江冷链', rel: 60, priceIdx: 1 } ] };`);
  return g;
}
const info = g => J(g, 'scfPayTermsInfo()');

test('开局零变化：默认 30 天标准，只看总览/渲染/日界不落键不动现金', () => {
  const g = newGame();
  const ov = J(g, 'scfinanceOverview()');
  expect(ov.payTerms.tier).toBe('standard');
  expect(ov.payTerms.days).toBe(30);
  expect(ov.payTerms.outstandingYuan).toBe(0);
  expect(ov.payTerms.next14Days.length).toBe(14);
  expect(ov.payTerms.foodCostFactor).toBe(1);
  expect(ov.payTerms.supplyFactor).toBe(1);
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('日常货款账期');
  expect(html).toContain('现结 · 当天付清享折扣');
  expect(html).toContain('aria-pressed="true"');
  expect(html).not.toMatch(ARCH);
  expect(J(g, 'scfinanceV254Tick(300)').changed).toBe(false);
  expect(ev(g, 'scfinanceRestore()')).toBe(false);
  // 定回默认标准档也不落键
  expect(J(g, `GAME.mut.scfinance.setPayTermsTier('standard')`).unchanged).toBe(true);
  expect(ev(g, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g)).toBe(2000000);
});

test('标准档挂账到期真扣：30 天后整笔付清，幂等不重扣', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 120000, { ref: 'PO-1' })`);
  expect(r.ok).toBe(true);
  expect(r.dueDay).toBe(244);
  expect(r.discountYuan).toBe(0);
  expect(cash(g)).toBe(2000000); // 挂账当场不动现金，现金晚出
  expect(info(g).outstandingYuan).toBe(120000);
  ev(g, 'scfinanceV254Tick(243)');
  expect(cash(g)).toBe(2000000);
  ev(g, 'scfinanceV254Tick(244)');
  expect(cash(g)).toBe(1880000);
  expect(info(g).entries[0].status).toBe('已付');
  expect(J(g, 'scfinanceV254Tick(244)').changed).toBe(false);
  expect(cash(g)).toBe(1880000);
});

test('现结折扣只经一处封顶：2% 单笔封顶、近30天合计封顶、净额真扣', () => {
  const g = newGame(20000000);
  expect(J(g, `GAME.mut.scfinance.setPayTermsTier('cash')`).ok).toBe(true);
  expect(ev(g, 'scfPayTermsFoodCostFactor()')).toBeCloseTo(0.98, 6);
  // 报价与食材成本入口是同一处算法
  expect(ev(g, 'scfPayTermsFoodCostQuote === scfPayTermsQuote')).toBe(true);
  const q = J(g, 'scfPayTermsQuote(100000)');
  expect(q.discountYuan).toBe(2000);
  expect(q.netYuan).toBe(98000);
  const r = J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 100000, { ref: 'PO-C1' })`);
  expect(r.paidNowYuan).toBe(98000);
  expect(cash(g)).toBe(20000000 - 98000);
  expect(info(g).entries[0].status).toBe('已付');
  // 单笔封顶：200 万货款 2% 本是 4 万，只折 2 万
  const big = J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 2000000, { ref: 'PO-C2' })`);
  expect(big.discountYuan).toBe(20000);
  // 近 30 天合计封顶 10 万：已享 22000，再三笔各折 2 万到 82000，
  // 第四笔只剩 18000 额度，之后折扣为零
  for (let i = 3; i <= 5; i++) {
    expect(J(g, `GAME.mut.scfinance.recordDailyPayable('sup2', 2000000, { ref: 'PO-C${i}' })`).discountYuan).toBe(20000);
  }
  expect(J(g, `GAME.mut.scfinance.recordDailyPayable('sup2', 2000000, { ref: 'PO-C6' })`).discountYuan).toBe(18000);
  expect(info(g).discountUsed30Yuan).toBe(100000);
  expect(info(g).discountRoom30Yuan).toBe(0);
  expect(J(g, 'scfPayTermsQuote(100000)').discountYuan).toBe(0);
});

test('现结现金不够整笔拒绝零副作用；坏金额/坏档/无此供应商拒绝不落键', () => {
  const g = newGame(50000);
  ev(g, `GAME.mut.scfinance.setPayTermsTier('cash')`);
  const before = ev(g, 'JSON.stringify(GAME.state.scfinance)');
  const r = J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 100000, { ref: 'PO-X' })`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够');
  expect(cash(g)).toBe(50000);
  expect(ev(g, 'JSON.stringify(GAME.state.scfinance)')).toBe(before);
  const g2 = newGame();
  expect(J(g2, `GAME.mut.scfinance.setPayTermsTier('weekly')`).ok).toBe(false);
  expect(J(g2, `GAME.mut.scfinance.recordDailyPayable('sup9', 10000)`).ok).toBe(false);
  expect(J(g2, `GAME.mut.scfinance.recordDailyPayable('sup1', -5)`).ok).toBe(false);
  expect(J(g2, `GAME.mut.scfinance.recordDailyPayable('sup1', 'abc')`).ok).toBe(false);
  expect(ev(g2, 'GAME.state.scfinance')).toBeUndefined();
  expect(cash(g2)).toBe(2000000);
});

test('长账期代价明说：关系-2、供货优先0.97、60天到期；已挂账到期不变', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 80000, { ref: 'PO-S1' })`); // 标准档到期 244
  const r = J(g, `GAME.mut.scfinance.setPayTermsTier('long')`);
  expect(r.ok).toBe(true);
  expect(r.text).toContain('关系');
  expect(r.text).toContain('排在现结');
  expect(ev(g, 'GAME.state.kitchen.suppliers[0].rel')).toBe(68);
  expect(ev(g, 'GAME.state.kitchen.suppliers[1].rel')).toBe(58);
  expect(ev(g, 'scfPayTermsSupplyFactor()')).toBeCloseTo(0.97, 6);
  const r2 = J(g, `GAME.mut.scfinance.recordDailyPayable('sup2', 90000, { ref: 'PO-L1' })`);
  expect(r2.dueDay).toBe(274); // 214+60
  expect(info(g).entries[0].dueDay).toBe(244); // 已挂账不追溯
  ev(g, 'scfinanceV254Tick(244)');
  expect(cash(g)).toBe(2000000 - 80000);
  ev(g, 'scfinanceV254Tick(274)');
  expect(cash(g)).toBe(2000000 - 170000);
});

test('改档冷却30天：冷却内拒绝零副作用，到日子可再改', () => {
  const g = newGame();
  expect(J(g, `GAME.mut.scfinance.setPayTermsTier('cash')`).ok).toBe(true);
  const before = ev(g, 'JSON.stringify(GAME.state.scfinance)');
  const r = J(g, `GAME.mut.scfinance.setPayTermsTier('long')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('以后再改');
  expect(r.reason).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(ev(g, 'JSON.stringify(GAME.state.scfinance)')).toBe(before);
  expect(info(g).tier).toBe('cash');
  expect(info(g).canChange).toBe(false);
  ev(g, 'GAME.state.time.day = 244; scfinanceV254Tick(244);');
  expect(info(g).canChange).toBe(true);
  expect(J(g, `GAME.mut.scfinance.setPayTermsTier('standard')`).ok).toBe(true);
});

test('逾期罚息+关系受损：到期付不上记逾期，罚息先真扣，宽裕整笔了结', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 100000, { ref: 'PO-O1' });
    GAME.state.money.cash = 10000;`);
  ev(g, 'scfinanceV254Tick(244)'); // 到期现金不够
  let e = info(g).entries[0];
  expect(e.status).toBe('逾期');
  expect(e.penaltyOwedYuan).toBe(0);
  expect(ev(g, 'GAME.state.kitchen.suppliers[0].rel')).toBe(68); // 关系-2 明说
  expect(ev(g, 'scfinanceHTML()')).toContain('关系已经受了损');
  expect(cash(g)).toBe(10000);
  ev(g, 'scfinanceV254Tick(245)'); // 罚息 100000×万分之五=50，先真扣
  e = info(g).entries[0];
  expect(e.penaltyPaidYuan).toBe(50);
  expect(cash(g)).toBe(9950);
  expect(ev(g, 'GAME.state.kitchen.suppliers[0].rel')).toBe(68); // 只损一次
  ev(g, 'GAME.state.money.cash = 200000; scfinanceV254Tick(246);');
  e = info(g).entries[0]; // 又一天罚息 50，整笔 100050 了结
  expect(e.status).toBe('已付');
  expect(e.penaltyPaidYuan).toBe(100);
  expect(cash(g)).toBe(99950);
});

test('防双计：同单号重复、已开票单号、中央厨房已挂应付单号都拒绝', () => {
  const g = newGame();
  expect(J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 50000, { ref: 'PO-D1' })`).ok).toBe(true);
  const dup = J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 50000, { ref: 'PO-D1' })`);
  expect(dup.ok).toBe(false);
  expect(dup.reason).toContain('不重复');
  // 开一张承兑票据，拿票据号来记日常货款：拒绝
  const note = J(g, `GAME.mut.scfinance.issueNote('sup1', 100000, 90)`);
  expect(note.ok).toBe(true);
  const clash = J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 100000, { ref: '${note.note.id}' })`);
  expect(clash.ok).toBe(false);
  expect(clash.reason).toContain('承兑票据');
  // 中央厨房已挂应付（走三单审核）的单号：拒绝
  ev(g, `GAME.state.supply = { payables: [{ id: 'CK-9', amount: 60000, state: '待付' }] };`);
  const ck = J(g, `GAME.mut.scfinance.recordDailyPayable('sup2', 60000, { ref: 'CK-9' })`);
  expect(ck.ok).toBe(false);
  expect(ck.reason).toContain('三单');
  expect(info(g).entries.length).toBe(1);
  // 两本账到期各付各的：日常 5 万（244）+ 票据 10 万（304），不重不漏
  ev(g, 'scfinanceV254Tick(304)');
  expect(cash(g)).toBe(2000000 - 50000 - 100000);
});

test('大额敞口过大额聚合门：未付合计送门，被拦零副作用，确认后放行', () => {
  const g = newGame(5000000);
  ev(g, `var gateCalls = [];
    governanceMajorExecuteGate = function (kind, amount, opts) {
      gateCalls.push([kind, amount]);
      if (amount >= 500000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          reason: '这件大事须你亲手拍板' };
      }
      return null;
    };`);
  expect(J(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 300000, { ref: 'PO-G1' })`).ok).toBe(true);
  const before = ev(g, 'JSON.stringify(GAME.state.scfinance)');
  // 单笔 30 万没到线，但未付合计 60 万满线，聚合敞口送门被拦
  const blocked = J(g, `GAME.mut.scfinance.recordDailyPayable('sup2', 300000, { ref: 'PO-G2' })`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(ev(g, 'JSON.stringify(GAME.state.scfinance)')).toBe(before);
  expect(cash(g)).toBe(5000000);
  const calls = J(g, 'gateCalls');
  expect(calls[calls.length - 1]).toEqual(['contingent', 600000]);
  const ok = J(g, `GAME.mut.scfinance.recordDailyPayable('sup2', 300000, { ref: 'PO-G2', founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(info(g).outstandingYuan).toBe(600000);
});

test('未来14天到期条：逐日金额与笔数对得上，界面摆日期与金额', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.recordDailyPayable('sup1', 70000, { ref: 'PO-N1' });`);
  // 把到期挪到未来第 3 天与第 3 天再加一笔（模拟多笔同日到期）
  ev(g, `GAME.state.scfinance.payTerms.entries[0].dueDay = 217;
    GAME.mut.scfinance.recordDailyPayable('sup2', 30000, { ref: 'PO-N2' });
    GAME.state.scfinance.payTerms.entries[1].dueDay = 217;`);
  const n14 = info(g).next14Days;
  expect(n14.length).toBe(14);
  expect(n14[3].amountYuan).toBe(100000);
  expect(n14[3].count).toBe(2);
  expect(n14[3].dateText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(n14.filter(d => d.amountYuan > 0).length).toBe(1);
  const html = ev(g, 'scfinanceHTML()');
  expect(html).toContain('¥100,000');
  expect(html).toContain('2 笔到期');
  expect(html).not.toMatch(ARCH);
});

test('坏数据清洗与原型键防护：坏档回标准、坏行剔除、重复单号只认一笔', () => {
  const g = newGame();
  ev(g, `GAME.state.scfinance = { notes: [], guarantees: [], trust: null,
    log: [], lastDay: 214, lastTickDay: 214, seq: 0,
    payTerms: { tier: '__proto__', lastChangeDay: 999999, entries: [
      { id: 'pay-1', ref: '__proto__', supName: '华南食材', grossYuan: 50000,
        discountYuan: 999999, bookedDay: 214, dueDay: 244, status: '待付' },
      { id: 'pay-2', ref: '__proto__', supName: '华南食材', grossYuan: 50000,
        bookedDay: 214, dueDay: 244, status: '待付' },
      { id: 'pay-3', ref: 'constructor', supName: '珠江冷链', grossYuan: -1 },
      '坏行', { grossYuan: 'x' } ] } };`);
  expect(ev(g, 'scfinanceRestore()')).toBe(true);
  const pt = info(g);
  expect(pt.tier).toBe('standard');
  expect(pt.entries.length).toBe(1);
  expect(pt.entries[0].discountYuan).toBe(20000); // 折扣封顶重算
  expect(pt.entries[0].amountYuan).toBe(30000);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'Object.prototype.polluted')).toBeUndefined();
  ev(g, 'scfinanceV254Tick(244)');
  expect(cash(g)).toBe(2000000 - 30000);
  // payTerms 样子坏透整项清掉回默认，不落新键
  const g2 = newGame();
  ev(g2, `GAME.state.scfinance = { notes: [], guarantees: [], trust: null,
    log: [], lastDay: 214, lastTickDay: 214, seq: 0, payTerms: '坏的' };`);
  ev(g2, 'scfinanceRestore()');
  expect(info(g2).tier).toBe('standard');
  expect(ev(g2, 'GAME.state.scfinance.payTerms')).toBeUndefined();
});

test('旧档无账期项照常读：已有票据的档渲染/推进不添账期键', () => {
  const g = newGame();
  ev(g, `GAME.mut.scfinance.issueNote('sup1', 100000, 90);`);
  expect(ev(g, 'GAME.state.scfinance.payTerms')).toBeUndefined();
  expect(ev(g, 'scfinanceHTML()')).toContain('日常货款账期');
  expect(info(g).tier).toBe('standard');
  ev(g, 'scfinanceV254Tick(304)');
  expect(cash(g)).toBe(1900000);
  expect(ev(g, 'GAME.state.scfinance.payTerms')).toBeUndefined();
});
