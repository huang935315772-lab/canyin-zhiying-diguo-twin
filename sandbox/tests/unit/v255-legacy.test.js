/* twin v2.55 · D 组遗留收尾：
 * 1) 信托分红自动跟随公司真实分红：只认资本账里公司一侧那条
 *    分红总额记录，设立后新分红日界自动按信托份额真扣进池分配，
 *    同一笔只发一次，设立前/旧档已有分红不回头补发，现金不够
 *    先记着往后自动补发；手填补记保留，与真实记录对上不双发；
 *    分红账读不到不编数、不误发。
 * 2) 收单快进逐日营收修正：补跑旧日子只读那天的真实营收记录，
 *    读不到标暂无不收费，不拿推进当刻读数填旧日子；正常逐日
 *    推进记录口径不变。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGameWithNewMods } from './newmods-harness.js';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

/* ---------------- 信托分红自动跟随 ---------------- */
function trustGame() {
  const g = createGame(); // 开局第 214 天
  load(g, 'scfinance.js');
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.employees.list = [
      { name: '张三' }, { name: '李四' }, { name: '王五' }, { name: '赵六' } ];
    GAME.state.capital = {
      equityStruct: { founderPct: 78, platformPct: 12, investorPct: 10,
        familyPct: 0, optionPoolPct: 1, employeePct: 0.5 },
      ledger: [] };`);
  return g;
}
/* 往资本账里记一笔公司分红（与 capital.js 执行分红时同一口径：
 * 公司一侧一条总额，创始人/家族到账另记，不算信托跟随的数） */
function addDividend(g, seq, day, totalYuan) {
  ev(g, `GAME.state.capital.ledger.push(
    { lid: 'L${seq}', day: ${day}, acct: 'company', kind: '分红',
      deltaC: ${-totalYuan * 100}, note: '公司分红总额', ref: 'dividend' },
    { lid: 'L${seq + 100}', day: ${day}, acct: 'founderBank', kind: '分红',
      deltaC: ${Math.round(totalYuan * 78)}, note: '公司分红到账（已代扣个税）', ref: 'dividend' });`);
}

test('自动跟随真实分红：设立后新分红日界自动进池分配，只发一次', () => {
  const g = trustGame();
  addDividend(g, 5, 210, 500000); // 设立之前的分红，不回头补发
  J(g, 'GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })');
  expect(cash(g)).toBe(950000); // 只扣设立费
  ev(g, 'scfinanceV254Tick(215)');
  expect(cash(g)).toBe(950000); // 旧分红没补发
  expect(J(g, 'scfinanceOverview()').trust.totalDividendInYuan).toBe(0);
  addDividend(g, 9, 215, 1000000); // 公司真分红 100 万
  // 家族到账与股票分红到账都不是公司分红总额，不算、免双计
  ev(g, `GAME.state.capital.ledger.push(
    { lid: 'L50', day: 215, acct: 'familyBank', kind: '家族分红', deltaC: 8000000 },
    { lid: 'L51', day: 215, acct: 'corpSec', kind: '分红', deltaC: 1234500 });`);
  ev(g, 'scfinanceV254Tick(216)');
  expect(cash(g)).toBe(950000 - 20000); // 信托 2% 真扣进池再分出
  let t = J(g, 'scfinanceOverview()').trust;
  expect(t.totalDividendInYuan).toBe(20000);
  expect(t.members.map(m => m.paidTotalYuan)).toEqual([5000, 5000, 5000, 5000]);
  expect(t.poolYuan).toBe(0);
  expect(t.pendingDividendCount).toBe(0);
  // 同一笔不发第二遍：再推进几天、重复 tick 都不动
  ev(g, 'scfinanceV254Tick(220); scfinanceV254Tick(220);');
  expect(cash(g)).toBe(930000);
  t = J(g, 'scfinanceOverview()').trust;
  expect(t.totalDividendInYuan).toBe(20000);
  const log = J(g, 'scfinanceOverview()').log;
  expect(log.filter(e => e.text.includes('自动跟随')).length).toBe(1);
});

test('跟随 capital 真执行分红：分红记录一落账，信托那份自动到池', () => {
  const g = createGameWithNewMods(); // 含 capital 真模块
  load(g, 'scfinance.js');
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.employees.list = [
      { name: '张三' }, { name: '李四' }, { name: '王五' }, { name: '赵六' } ];`);
  J(g, 'GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })');
  // 公司真分红 100 万（走资本通道，账上落公司一侧总额记录）
  const r = J(g, "capTransfer('dividend', 100000000, { approved: true, profitC: 200000000 })");
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(2000000 - 50000 - 780000); // 现金只划创始人毛额，其余记应付（v2.93）
  ev(g, 'scfinanceV254Tick(215)');
  expect(cash(g)).toBe(1150000); // 信托 2% = 20000 自动真扣分配
  const t = J(g, 'scfinanceOverview()').trust;
  expect(t.members.map(m => m.paidTotalYuan)).toEqual([5000, 5000, 5000, 5000]);
  ev(g, 'scfinanceV254Tick(216)');
  expect(cash(g)).toBe(1150000); // 不双发（创始人到账记录不算第二笔）
});

test('手填补记仍可用：与真实记录对上记为已发，日界不双发', () => {
  const g = trustGame();
  J(g, 'GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })');
  addDividend(g, 3, 214, 1000000);
  const r = J(g, 'GAME.mut.scfinance.trustDividend(1000000)');
  expect(r.ok).toBe(true);
  expect(r.trustShareYuan).toBe(20000);
  expect(r.matchedDividendDay).toBe(214);
  expect(cash(g)).toBe(930000);
  ev(g, 'scfinanceV254Tick(216)');
  expect(cash(g)).toBe(930000); // 已对上，不再自动发一遍
  // 手填一笔账上还没有的数照常能发（补记口径不变）
  const r2 = J(g, 'GAME.mut.scfinance.trustDividend(500000)');
  expect(r2.ok).toBe(true);
  expect(r2.trustShareYuan).toBe(10000);
  expect(cash(g)).toBe(920000);
  // 之后真来一笔新分红，自动跟随照常
  addDividend(g, 20, 216, 500000);
  ev(g, 'scfinanceV254Tick(217)');
  expect(cash(g)).toBe(910000);
});

test('现金不够先记着：明说一次，宽裕后自动补发且不重复', () => {
  const g = trustGame();
  J(g, 'GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })');
  ev(g, 'GAME.state.money.cash = 10000;');
  addDividend(g, 3, 215, 1000000); // 信托那份要 20000，现金不够
  ev(g, 'scfinanceV254Tick(215)');
  expect(cash(g)).toBe(10000); // 一分没动、不假装付了
  let ov = J(g, 'scfinanceOverview()');
  expect(ov.trust.pendingDividendCount).toBe(1);
  expect(ov.trust.pendingDividendTotalYuan).toBe(1000000);
  expect(ov.log.filter(e => e.text.includes('先记着')).length).toBe(1);
  ev(g, 'scfinanceV254Tick(216)');
  expect(cash(g)).toBe(10000);
  ov = J(g, 'scfinanceOverview()');
  expect(ov.log.filter(e => e.text.includes('先记着')).length).toBe(1); // 只说一次
  ev(g, 'GAME.state.money.cash = 100000; scfinanceV254Tick(217);');
  expect(cash(g)).toBe(80000); // 宽裕了自动补发 20000
  expect(J(g, 'scfinanceOverview()').trust.pendingDividendCount).toBe(0);
  ev(g, 'scfinanceV254Tick(218)');
  expect(cash(g)).toBe(80000); // 补发只一次
});

test('分红账读不到不编数不误发；旧档信托已有分红不回头补发', () => {
  const g = trustGame();
  ev(g, 'GAME.state.capital = { equityStruct: { founderPct: 78 } };'); // 没有分红账
  J(g, 'GAME.mut.scfinance.setupTrust({ monthlyYuan: 30000, sharePct: 2 })');
  ev(g, 'scfinanceV254Tick(220)');
  expect(cash(g)).toBe(950000);
  expect(J(g, 'scfinanceOverview()').dividendRecordsReadable).toBe(false);
  expect(J(g, 'scfinanceOverview()').trust.pendingDividendCount).toBeNull();
  ev(g, 'GAME.state.capital = null; scfinanceV254Tick(221);');
  expect(cash(g)).toBe(950000);
  // 旧档信托（没有水位字段）：已有分红算作已处理，只跟随新分红
  const g2 = trustGame();
  addDividend(g2, 3, 213, 1000000);
  ev(g2, `GAME.state.scfinance = { notes: [], guarantees: [], log: [], seq: 0,
    lastDay: 214, lastTickDay: 214,
    trust: { setupDay: 200, monthlyYuan: 30000, sharePct: 2, poolYuan: 0,
      totalAccrued: 0, totalDividendIn: 0, totalPaidOut: 0, lastAccrualDay: 214,
      unallocatedUnits: 0, leftCount: 0,
      members: [{ name: '张三', units: 100, paidTotal: 0 }] } };`);
  expect(ev(g2, 'scfinanceRestore()')).toBe(true);
  ev(g2, 'scfinanceV254Tick(215)');
  expect(cash(g2)).toBe(1000000); // 旧分红不补发（可能已手填发过）
  addDividend(g2, 30, 215, 1000000);
  ev(g2, 'scfinanceV254Tick(216)');
  expect(cash(g2)).toBe(980000); // 新分红自动跟随，20000 全给张三
  expect(J(g2, 'scfinanceOverview()').trust.members[0].paidTotalYuan).toBe(20000);
  const html = ev(g2, 'scfinanceHTML()');
  expect(html).toContain('自动领自己那份进池');
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', 'LLM', 'GOAP']) {
    expect(html).not.toContain(banned);
  }
});

/* ---------------- 收单快进逐日营收修正 ---------------- */
function bankGame() {
  const g = createGameWithNewMods();
  load(g, 'geobase.js');
  return g;
}
function setRevenue(g, yuan) {
  ev(g, `GAME.state.stores.list.forEach((s, i) => s.revenue = i === 0 ? ${yuan} : 0)`);
}

test('快进多天有逐日真数：各按那天真实营收记与结，不拿当刻读数填', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')"); // 第 214 天签
  ev(g, `SIM = { cashHistory: [
      { day: 215, rev: 100000, profit: 12000, cash: 300000 },
      { day: 216, rev: 50000, profit: 6000, cash: 306000 } ],
    lastSettle: { day: 216, rev: 50000,
      perStore: [{ store: '行无疆·广州1店', rev: 50000 }] } };`);
  setRevenue(g, 200000); // 推进当刻（第 217 天）读数
  ev(g, 'GAME.state.time.day = 217; bankDailyTick()'); // 一次快进补跑三天
  const hist = J(g, 'bankAcquireView()').revHistory;
  expect(hist.map(r => [r.day, r.revenue])).toEqual(
    [[215, 100000], [216, 50000], [217, 200000]]); // 旧日子用真数，不是 20 万填三天
  expect(hist[1].stores).toEqual([{ id: null, name: '行无疆·广州1店', revenue: 50000 }]);
  // 手续费各按那天营收：10 万→305，5 万→153，20 万→610
  expect(cash(g)).toBe(12665700 - 305 - 153 - 610);
  expect(J(g, 'bankAcquireView()').totalFee).toBe(1068);
});

test('快进多天读不到逐日真数：标暂无不收费，只结今天这一天', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')");
  ev(g, 'SIM = { cashHistory: [], lastSettle: null };');
  setRevenue(g, 100000);
  ev(g, 'GAME.state.time.day = 217; bankDailyTick()');
  const view = J(g, 'bankAcquireView()');
  expect(view.revHistory.map(r => [r.day, r.revenue])).toEqual([[217, 100000]]);
  expect(cash(g)).toBe(12665700 - 305); // 只收今天的，215/216 不拿 10 万顶替收费
  const hist = J(g, 'bankStateData().acquire.history');
  expect(hist.map(h => [h.day, h.revenue, h.fee])).toEqual(
    [[215, null, 0], [216, null, 0], [217, 100000, 305]]);
  expect(hist[0].missing).toBe(true);
  expect(hist[0].note).toContain('暂无');
  // 部分日子有真数：216 有、215 没有
  const g2 = bankGame();
  J(g2, "bankSignAcquire('icbc')");
  ev(g2, `SIM = { cashHistory: [{ day: 216, rev: 50000 }], lastSettle: null };`);
  setRevenue(g2, 100000);
  ev(g2, 'GAME.state.time.day = 217; bankDailyTick()');
  expect(J(g2, 'bankAcquireView()').revHistory.map(r => [r.day, r.revenue]))
    .toEqual([[216, 50000], [217, 100000]]);
  expect(cash(g2)).toBe(12665700 - 153 - 305);
});

test('直接结算补跑旧日子同样读真数；补记旧日子读不到不落记录', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')");
  ev(g, `SIM = { cashHistory: [
      { day: 215, rev: 100000 }, { day: 216, rev: 50000 } ], lastSettle: null };
    GAME.state.time.day = 217;`);
  setRevenue(g, 200000);
  const r = J(g, 'bankAcquireSettle(217)');
  expect(r.missingDays).toEqual([]);
  expect(r.fee).toBe(305 + 153 + 610);
  expect(cash(g)).toBe(12665700 - 1068);
  // 单独补记旧日子：有真数按真数记，没有真数不记
  const g2 = bankGame();
  J(g2, "bankSignAcquire('icbc')");
  ev(g2, `SIM = { cashHistory: [{ day: 216, rev: 50000 }], lastSettle: null };
    GAME.state.time.day = 217;`);
  setRevenue(g2, 999999);
  expect(J(g2, 'bankRecordStoreRevenue(215)').missing).toBe(true);
  const rec = J(g2, 'bankRecordStoreRevenue(216)');
  expect(rec.recorded).toBe(true);
  expect(rec.revenue).toBe(50000);
  expect(rec.fromDailyRecord).toBe(true);
  expect(J(g2, 'bankAcquireView()').revHistory.map(x => x.day)).toEqual([216]);
});

test('正常逐日游玩不变：每天记当天读数，结算记录不干扰', () => {
  const g = bankGame();
  J(g, "bankSignAcquire('icbc')");
  // 每日结算记录里就算有别的数，逐日推进记的还是当天各店读数
  ev(g, `SIM = { cashHistory: [{ day: 215, rev: 1 }, { day: 216, rev: 2 }],
    lastSettle: { day: 215, rev: 1, perStore: [] } };`);
  setRevenue(g, 100000);
  ev(g, 'GAME.state.time.day = 215; bankDailyTick()');
  setRevenue(g, 50000);
  ev(g, 'GAME.state.time.day = 216; bankDailyTick()');
  expect(J(g, 'bankAcquireView()').revHistory.map(r => [r.day, r.revenue]))
    .toEqual([[215, 100000], [216, 50000]]);
  expect(cash(g)).toBe(12665700 - 305 - 153);
  // 没签收单快进多天：不记不扣、零变化
  const g2 = bankGame();
  setRevenue(g2, 100000);
  ev(g2, 'SIM = { cashHistory: [{ day: 215, rev: 100000 }], lastSettle: null };');
  ev(g2, 'GAME.state.time.day = 220; bankDailyTick()');
  expect(cash(g2)).toBe(12665700);
  expect(J(g2, 'bankAcquireView()').revHistory).toEqual([]);
});
