/* 资本市场中心（capital）模块级深测 · 2026-12-04 测试组
 * 依据：CAPITAL-DESIGN.md §7.3 十二条不变量（A1–A12，见 team-prep/testing/
 * invariants-checklist.md）+ §3 双账户隔离三通道 + §4 A股规则表 + §8.3 集团
 * 证券仓位护栏 + §14 存档往返 + CAPITAL-SPLICE.md §5 冒烟清单。
 * 加载走 newmods-harness 的 createGameWithNewMods()（旧九文件 + 新模块），
 * 不改 harness.js。时间固定在开局第 214 天 10:30（交易时段内）。
 * A10（汇率）一期无外币标的：以「成交记录汇率快照不可变 + 汇率漂移不动现金」
 * 的适配版覆盖，港/美股正式版待二期。A11（融资负债）三期未启用，只断言未启用状态。
 */
import { test, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

let g;
beforeEach(() => { g = createGameWithNewMods(); });

/* 在创始人证券账户入场并买入，返回成交对象（vm 内对象） */
function buyFounder(sym, qty) {
  return ev(g, `(function(){
    capBankSecTransfer('in', 5000000);
    var po = capPlaceOrder('founder', '${sym}', 'buy', ${qty}, {});
    if (!po.ok) return { err: po.reason };
    var made = capProcessOrders();
    if (!made.length) return { err: 'no-fill' };
    return made[0];
  })()`);
}
function secOf(acct) {
  return ev(g, `JSON.parse(JSON.stringify(capState().accounts.${acct}.sec))`);
}
function secTotal(acct) {
  const s = secOf(acct);
  return s.availC + s.frozenC + s.unsettledC;
}
function ledgerReplay(acctName) {
  return ev(g, `(function(){ var st=capState(), s=0;
    st.ledger.filter(function(e){return e.acct==='${acctName}';}).forEach(function(e){ s+=e.deltaC; });
    return s; })()`);
}
function advanceTo(day) {
  ev(g, `GAME.state.time.day = ${day}`);
  ev(g, 'capTick()');
}

/* ================= 种子与注册（SPLICE §1/§5） ================= */

test('种子自洽：CAP_READY、31 个标的、创始人银行 ¥150 万、股权 78/12/10 合计 100', () => {
  expect(ev(g, 'CAP_READY')).toBe(true);
  expect(ev(g, 'Object.keys(capState().inst).length')).toBe(31);
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(150000000);
  expect(ev(g, 'capState().accounts.founder.sec.availC')).toBe(0);
  expect(ev(g, 'capState().accounts.corp.sec.availC')).toBe(0);
  const eq = ev(g, 'capState().equityStruct');
  expect(eq.founderPct).toBe(78); expect(eq.platformPct).toBe(12); expect(eq.investorPct).toBe(10);
  expect(eq.founderPct + eq.platformPct + eq.investorPct).toBe(100);
  expect(ev(g, 'typeof GAME.mut.capital.transfer')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.capital.placeOrder')).toBe('function');
  expect(ev(g, 'typeof GAME.sel.capSummary')).toBe('function');
  expect(ev(g, 'capState().ipo')).toBe(null); // 四期未启用
  expect(ev(g, 'capState().accounts.founder.fut')).toBe(null); // 三期未启用
});

test('SPLICE §5 冒烟全程：分红/薪酬/注资/调拨数字逐项对上', () => {
  const cash0 = ev(g, 'GAME.state.money.cash');
  const div = ev(g, `capTransfer('dividend', 10000000, { approved: true, profitC: 30000000 })`);
  expect(div.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 78000); // v2.93：现金只划创始人毛额¥7.8万，其余¥2.2万记应付留账
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(150000000 + 6240000); // 78% 扣 20% 税
  const sal = ev(g, 'capPayFounderSalary({})');
  expect(sal.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 78000 - 60000);
  expect(ev(g, 'capPayFounderSalary({})').ok).toBe(false); // 同月防重
  const inj = ev(g, `capTransfer('inject', 5000000, {})`);
  expect(inj.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 78000 - 60000 + 50000);
  expect(ev(g, 'capState().equityStruct.founderPct')).toBeGreaterThan(78);
  expect(ev(g, `capState().equityStruct.history.some(function(h){return h.kind==='注资';})`)).toBe(true);
  // 此时公司现金 ¥187,700：划 ¥6 万后仓位 32.0% 超三成 → 按定案「或」口径未批必拒（冒烟预期已同步新口径，旧 AND 口径下此步可直过）
  expect(ev(g, `capTransfer('internal', 6000000, { dir: 'in' })`).ok).toBe(false);
  const internal = ev(g, `capTransfer('internal', 6000000, { dir: 'in', approved: true })`);
  expect(internal.ok).toBe(true);
  expect(ev(g, 'capState().accounts.corp.sec.availC')).toBe(6000000);
});

/* ================= A1 买入必扣资金 ================= */

test('A1 定点：买入成交后现金减少 = 成交额 + 全部费用，逐分相等（股票与 ETF 各一笔）', () => {
  for (const sym of ['601101.SH', '510300.SH']) {
    const gg = createGameWithNewMods();
    const r = ev(gg, `(function(){
      capBankSecTransfer('in', 5000000);
      var sec = capState().accounts.founder.sec;
      var before = sec.availC + sec.frozenC + sec.unsettledC;
      capPlaceOrder('founder', '${sym}', 'buy', 100, {});
      var made = capProcessOrders();
      var after = sec.availC + sec.frozenC + sec.unsettledC;
      return { n: made.length, diff: before - after, expect: made.length ? made[0].amtC + made[0].fees.totalC : -1,
               costC: capState().accounts.founder.pos['${sym}'] ? capState().accounts.founder.pos['${sym}'].costC : -1 };
    })()`);
    expect(r.n).toBe(1);
    expect(r.diff).toBe(r.expect);
    expect(r.costC).toBe(r.expect); // 持仓成本 = 成交额 + 费用（含费成本）
  }
});

test('A1/A9 fast-check：随机标的与手数下买入扣款逐分相等且当日 availQty 不增', () => {
  fc.assert(fc.property(
    fc.constantFrom('601101.SH', '510300.SH', '510880.SH', '603901.SH'),
    fc.integer({ min: 1, max: 20 }),
    (sym, lots) => {
      const gg = createGameWithNewMods();
      const r = ev(gg, `(function(){
        capBankSecTransfer('in', 20000000);
        var sec = capState().accounts.founder.sec;
        var before = sec.availC + sec.frozenC + sec.unsettledC;
        var po = capPlaceOrder('founder', '${sym}', 'buy', ${lots * 100}, {});
        if (!po.ok) return { skip: po.reason };
        var made = capProcessOrders();
        if (!made.length) return { skip: 'no-fill' };
        var after = sec.availC + sec.frozenC + sec.unsettledC;
        var pos = capState().accounts.founder.pos['${sym}'];
        var sumFees = made.reduce(function(s,t){return s+t.amtC+t.fees.totalC;},0);
        return { diff: before - after, expect: sumFees, qty: pos.qty, avail: pos.availQty };
      })()`);
      if (r.skip) return true; // 涨跌停排队等合法无成交情形不计
      return r.diff === r.expect && r.avail === 0 && r.qty >= 100; // T+1：当日买入当日不可卖
    }), { numRuns: 40 });
});

/* ================= A2 结算幂等 ================= */

test('A2 定点 + fast-check：同一 tid 重复结算 N 次状态与 1 次完全一致', () => {
  const tr = buyFounder('510300.SH', 100);
  expect(tr.tid).toBeTruthy();
  const snap = () => ev(g, `JSON.stringify([capState().accounts.founder.sec, capState().accounts.founder.pos, capState().accounts.founder.bankC])`);
  const s1 = snap();
  fc.assert(fc.property(fc.integer({ min: 1, max: 5 }), (n) => {
    for (let i = 0; i < n; i++) {
      const r = ev(g, `capSettleTrade('${tr.tid}')`);
      if (!(r.ok && r.already)) return false;
    }
    return snap() === s1;
  }), { numRuns: 20 });
});

/* ================= A3 三桶恒等式与流水复算 ================= */

test('A3 定点：买卖全程三桶恒 ≥0 且三桶之和 = ledger 复算值（双账户）', () => {
  buyFounder('601101.SH', 200);
  advanceTo(215);
  ev(g, `capPlaceOrder('founder', '601101.SH', 'sell', 100, {}); capProcessOrders();`);
  for (const [acct, ledgerName] of [['founder', 'founderSec'], ['corp', 'corpSec']]) {
    const s = secOf(acct);
    expect(s.availC).toBeGreaterThanOrEqual(0);
    expect(s.frozenC).toBeGreaterThanOrEqual(0);
    expect(s.unsettledC).toBeGreaterThanOrEqual(0);
    expect(s.availC + s.frozenC + s.unsettledC).toBe(ledgerReplay(ledgerName));
  }
  // 个人银行侧同样可复算（种子 + 薪酬/分红/划转类流水）
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(ledgerReplay('founderBank'));
});

test('A3 fast-check：随机操作序列后三桶非负且流水复算恒等', () => {
  fc.assert(fc.property(
    fc.array(fc.constantFrom('buy', 'sell', 'in', 'out', 'day'), { minLength: 3, maxLength: 10 }),
    (ops) => {
      const gg = createGameWithNewMods();
      ev(gg, `capBankSecTransfer('in', 20000000)`);
      let day = 214;
      for (const op of ops) {
        if (op === 'buy') ev(gg, `capPlaceOrder('founder','510300.SH','buy',100,{}); capProcessOrders();`);
        else if (op === 'sell') ev(gg, `capPlaceOrder('founder','510300.SH','sell',100,{}); capProcessOrders();`);
        else if (op === 'in') ev(gg, `capBankSecTransfer('in', 100000)`);
        else if (op === 'out') ev(gg, `capBankSecTransfer('out', 100000)`);
        else { day = Math.min(day + 1, 230); ev(gg, `GAME.state.time.day=${day}`); ev(gg, 'capTick()'); }
        const s = ev(gg, `capState().accounts.founder.sec`);
        if (s.availC < 0 || s.frozenC < 0 || s.unsettledC < 0) return false;
        const replay = ev(gg, `(function(){var st=capState(),x=0; st.ledger.filter(function(e){return e.acct==='founderSec';}).forEach(function(e){x+=e.deltaC;}); return x;})()`);
        if (s.availC + s.frozenC + s.unsettledC !== replay) return false;
      }
      return true;
    }), { numRuns: 30 });
});

/* ================= A4 未交收不当可用 ================= */

test('A4 定点：卖出款在 unsettledC 时不可转出；交收日（下一交易日）后自动进 availC', () => {
  buyFounder('510300.SH', 100);
  advanceTo(215); // 周五：T+1 解冻
  expect(ev(g, `capState().accounts.founder.pos['510300.SH'].availQty`)).toBe(100);
  ev(g, `capPlaceOrder('founder', '510300.SH', 'sell', 100, {}); capProcessOrders();`);
  const s = secOf('founder');
  expect(s.unsettledC).toBeGreaterThan(0);
  const bankBefore = ev(g, 'capState().accounts.founder.bankC');
  const out = ev(g, `capBankSecTransfer('out', ${s.availC + s.unsettledC})`);
  expect(out.ok).toBe(false); // 超过已交收可用必拒
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bankBefore);
  expect(secTotal('founder')).toBe(s.availC + s.frozenC + s.unsettledC); // 余额不变
  advanceTo(218); // 周一 = 交收日（周末不是交易日）
  const s2 = secOf('founder');
  expect(s2.unsettledC).toBe(0);
  expect(s2.availC).toBe(s.availC + s.unsettledC);
  // 集团账户划回同理只认 availC
  const outCorp = ev(g, `capTransfer('internal', 100000, { dir: 'out' })`);
  expect(outCorp.ok).toBe(false); // corp availC=0
});

/* ================= A5 股价不动现金 ================= */

test('A5 定点：任意改现价/昨收后两套账户全部现金类字段逐一不变', () => {
  buyFounder('601101.SH', 100);
  const cashSnap = () => ev(g, `JSON.stringify([capState().accounts.founder.bankC,
    capState().accounts.founder.sec, capState().accounts.corp.sec, GAME.state.money.cash])`);
  const before = cashSnap();
  ev(g, `GAME.state.time.min = 1000;`); // 收盘后现价 = 昨收口径，使改价可观测（盘中现价走分钟线推演）
  ev(g, `capState().inst['601101.SH'].lastCloseC = 99999; capState().inst['601101.SH'].openC = 1;
         capState().inst['510300.SH'].lastCloseC = 50;`);
  expect(cashSnap()).toBe(before);
  // 市值确实变了（证明改价生效，不是没改动）
  expect(ev(g, `capPosValueC(capState(), 'founder')`)).toBe(100 * 99999);
});

test('A5b 定点：日线生成与状态机评估本身不直接改现金（推进 10 个交易日对账）', () => {
  buyFounder('510300.SH', 100);
  const cashBefore = secTotal('founder');
  const bankBefore = ev(g, 'capState().accounts.founder.bankC');
  advanceTo(228);
  // 期间只有交收挪桶（三桶总额不变）与 T+1 解冻（不动钱）
  expect(secTotal('founder')).toBe(cashBefore);
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bankBefore);
});

/* ================= A6 编号唯一 / A8 流水只追加 ================= */

test('A6/A8 定点：tid/oid/lid 全程无重复；ledger 只追加且旧条目逐字段不变', () => {
  buyFounder('510300.SH', 100);
  buyFounder('601101.SH', 100);
  const prefix = ev(g, 'JSON.stringify(capState().ledger)');
  const counts = ev(g, `(function(){ var st=capState();
    return { ledger: st.ledger.length, trades: st.trades.length }; })()`);
  advanceTo(215);
  ev(g, `capPayFounderSalary({})`);
  const after = ev(g, 'capState().ledger');
  expect(after.length).toBeGreaterThan(counts.ledger);
  expect(JSON.stringify(after.slice(0, counts.ledger))).toBe(prefix); // 前缀逐条不变
  const uniq = ev(g, `(function(){ var st=capState();
    var tids = st.trades.map(function(t){return t.tid;});
    var lids = st.ledger.map(function(e){return e.lid;});
    return { tidOk: new Set(tids).size === tids.length, lidOk: new Set(lids).size === lids.length,
             tradeSeq: st.tradeSeq, trades: st.trades.length }; })()`);
  expect(uniq.tidOk).toBe(true);
  expect(uniq.lidOk).toBe(true);
  expect(uniq.tradeSeq).toBe(uniq.trades);
});

test('A6 fast-check：随机买卖序列下 tid 恒唯一', () => {
  fc.assert(fc.property(fc.integer({ min: 2, max: 6 }), (n) => {
    const gg = createGameWithNewMods();
    ev(gg, `capBankSecTransfer('in', 30000000)`);
    const syms = ['510300.SH', '601101.SH', '510880.SH', '603901.SH'];
    for (let i = 0; i < n; i++) {
      ev(gg, `capPlaceOrder('founder','${syms[i % syms.length]}','buy',100,{}); capProcessOrders();`);
    }
    return ev(gg, `(function(){ var t=capState().trades.map(function(x){return x.tid;});
      return new Set(t).size === t.length && t.length > 0; })()`);
  }), { numRuns: 25 });
});

/* ================= A7 通道封闭 / A12 来源封闭 ================= */

test('A7 定点：四种合法 kind 之外全部拒绝且余额不变', () => {
  const snap = () => ev(g, `JSON.stringify([capState().accounts.founder.bankC, capState().accounts.corp.sec, GAME.state.money.cash])`);
  const before = snap();
  for (const kind of ['loan', 'borrow', 'direct', 'companyToFounderSec', 'founderToCorpSec', 'gift', '', 'DIVIDEND']) {
    const r = ev(g, `capTransfer('${kind}', 100000, { approved: true, profitC: 99999999 })`);
    expect(r.ok).toBe(false);
  }
  expect(snap()).toBe(before);
  expect(ev(g, 'JSON.stringify(CAP_CHANNEL_KINDS)')).toBe(JSON.stringify(['dividend', 'salary', 'inject', 'internal']));
  // mut 层不存在公司现金→个人证券等直达函数：写入口只有 transfer/bankSecTransfer 等既定面
  expect(ev(g, 'Object.keys(GAME.mut.capital).sort().join(",")')).toBe(
    'addAlert,addWatch,bankSecTransfer,cancelOrder,esopExercise,esopGrant,esopReclaimLeavers,esopSetupPool,ipoCompleteCoach,ipoFixRectify,ipoPause,ipoPrepareDoc,ipoReply,ipoResume,ipoSetPrice,ipoStart,ipoSubmit,ipoTerminate,irStart,mafundDistribute,mafundExit,mafundInvest,mafundLiquidate,mafundScreen,mafundSetup,payFounderSalary,placeOrder,processOrders,requestChannel,settleTrade,transfer');
});

test('A7 fast-check：随机 kind 字符串只有四种合法 kind 可能成功', () => {
  fc.assert(fc.property(
    fc.string({ minLength: 0, maxLength: 12 }),
    fc.integer({ min: 1, max: 100000 }),
    (kind, amt) => {
      const gg = createGameWithNewMods();
      const before = ev(gg, `JSON.stringify([capState().accounts.founder.bankC, capState().accounts.corp.sec, GAME.state.money.cash])`);
      const r = ev(gg, `capTransfer(${JSON.stringify(kind)}, ${amt}, { approved: true, profitC: 99999999, dir: 'in' })`);
      if (['dividend', 'salary', 'inject', 'internal'].includes(kind)) return true;
      const after = ev(gg, `JSON.stringify([capState().accounts.founder.bankC, capState().accounts.corp.sec, GAME.state.money.cash])`);
      return r.ok === false && after === before;
    }), { numRuns: 60 });
});

test('A12 定点：创始人个人账户流水 kind 只来自封闭来源集合', () => {
  buyFounder('510300.SH', 100);
  advanceTo(215);
  ev(g, `capPlaceOrder('founder','510300.SH','sell',100,{}); capProcessOrders();`);
  ev(g, `capTransfer('dividend', 10000000, { approved: true, profitC: 30000000 })`);
  ev(g, `capPayFounderSalary({})`);
  ev(g, `capTransfer('inject', 1000000, {})`);
  const kinds = ev(g, `(function(){ var s={}; capState().ledger.forEach(function(e){
    if (e.acct==='founderBank' || e.acct==='founderSec') s[e.kind]=1; }); return Object.keys(s).sort(); })()`);
  const allowed = ['开局', '划转', '冻结', '解冻', '成交', '费用', '交收', '分红', '薪酬', '注资'];
  for (const k of kinds) expect(allowed).toContain(k);
  // 个人爆仓不波及公司：个人持仓现价打到 1 分，公司现金分文不动
  const cashBefore = ev(g, 'GAME.state.money.cash');
  ev(g, `capState().inst['601101.SH'].lastCloseC = 1;`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cashBefore);
});

/* ================= 通道细则 ================= */

test('通道一分红：无审批拒、超可分配利润拒、个税 20% 代扣、其他股东份额进应付不进个人', () => {
  expect(ev(g, `capTransfer('dividend', 1000000, { profitC: 30000000 })`).ok).toBe(false); // 无 approved/channelId
  expect(ev(g, `capTransfer('dividend', 40000000, { approved: true, profitC: 30000000 })`).ok).toBe(false); // 超利润
  expect(ev(g, `capTransfer('dividend', 1000000, { approved: true, profitC: 0 })`).ok).toBe(false); // 无利润
  const r = ev(g, `capTransfer('dividend', 10000000, { approved: true, profitC: 30000000 })`);
  expect(r.ok).toBe(true);
  expect(r.founderGrossC).toBe(7800000);
  expect(r.taxC).toBe(1560000); // 20%
  expect(r.founderNetC).toBe(6240000);
  expect(r.othersPayableC).toBe(2200000);
  expect(ev(g, 'capState().payablesC')).toBe(2200000);
  expect(ev(g, 'capState().taxPayableC')).toBe(1560000);
  // pendingChannels 已批准路径：先发起、置已批准、再按 channelId 执行
  const rec = ev(g, `capRequestChannel('dividend', 5000000, '测试分红')`);
  expect(ev(g, `capTransfer('dividend', 5000000, { channelId: '${rec.id}', profitC: 30000000 })`).ok).toBe(false); // 未批准
  ev(g, `(function(){ capState().pendingChannels.forEach(function(x){ if(x.id==='${rec.id}') x.status='已批准'; }); })()`);
  expect(ev(g, `capTransfer('dividend', 5000000, { channelId: '${rec.id}', profitC: 30000000 })`).ok).toBe(true);
  expect(ev(g, `(function(){ var x=null; capState().pendingChannels.forEach(function(r){ if(r.id==='${rec.id}') x=r; }); return x.status; })()`)).toBe('已执行');
});

test('通道二薪酬：月度去重、个税预扣表、公司现金按整元扣', () => {
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = ev(g, 'capPayFounderSalary({})');
  expect(r.ok).toBe(true);
  expect(r.grossC).toBe(6000000);
  expect(r.taxC).toBe(1359000); // 6,000,000×30% − 441,000（简化预扣表顶档）
  expect(r.netC).toBe(4641000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 60000);
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(150000000 + 4641000);
  expect(ev(g, 'capPayFounderSalary({})').ok).toBe(false); // 同月防重
  expect(ev(g, 'capSalaryTaxC(300000)')).toBe(9000); // ≤¥3,000 档 3%
  expect(ev(g, 'capSalaryTaxC(1200000)')).toBe(99000); // 10% − 21,000
});

test('通道三注资：不可逆、稀释留痕、三方占比恒和 100、余额不足拒', () => {
  expect(ev(g, `capTransfer('inject', 99999999999, {})`).ok).toBe(false);
  const bank0 = ev(g, 'capState().accounts.founder.bankC');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = ev(g, `capTransfer('inject', 5000050, {})`); // 含 50 分零头：按整元划转
  expect(r.ok).toBe(true);
  expect(r.paidC).toBe(5000000); // 零头分不划转（稿 §2.3 元口径）
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bank0 - 5000000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + 50000);
  const eq = ev(g, 'capState().equityStruct');
  expect(eq.founderPct).toBeCloseTo(78.11, 2);
  expect(Math.round((eq.founderPct + eq.platformPct + eq.investorPct) * 100) / 100).toBe(100);
  expect(eq.regCapitalC).toBe(1000000000 + 5000000);
  expect(eq.history[eq.history.length - 1].kind).toBe('注资');
  // 不可逆：不存在反向 kind
  expect(ev(g, `capTransfer('withdraw', 100000, {})`).ok).toBe(false);
  expect(ev(g, `capTransfer('uninject', 100000, {})`).ok).toBe(false);
});

test('内部调拨：整元划转零头留存、划回只认 availC、审批门槛「金额>¥50万 或 仓位>三成」任一满足即触发（§3.2/§8.3 定案）', () => {
  ev(g, 'GAME.state.money.cash = 1500000'); // fixture：总资金 ¥150 万，使 ¥60 万调拨仓位恰 40%
  const r1 = ev(g, `capTransfer('internal', 10000050, { dir: 'in' })`); // ¥100,000.50 → 只划整元；金额与仓位（约 7%）均不触发门槛
  expect(r1.ok).toBe(true);
  expect(r1.movedC).toBe(10000000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(1500000 - 100000);
  // ¥60 万调拨：金额 >¥50 万且划后仓位约 43% >三成（两 prong 同触发）→ 未批必拒、已批可过
  expect(ev(g, `capTransfer('internal', 60000000, { dir: 'in' })`).ok).toBe(false);
  expect(ev(g, `capTransfer('internal', 60000000, { dir: 'in', approved: true })`).ok).toBe(true);
  // 划回：只认 availC
  const avail = ev(g, 'capState().accounts.corp.sec.availC');
  expect(ev(g, `capTransfer('internal', ${(avail / 100 + 1000) * 100}, { dir: 'out' })`).ok).toBe(false);
  expect(ev(g, `capTransfer('internal', 10000000, { dir: 'out' })`).ok).toBe(true);
  // 单 prong·金额：总资金 ¥500 万时划 ¥60 万，仓位仅 12% ≤三成，但金额 >¥50 万 → 未批必拒、已批可过
  ev(g, 'GAME.state.money.cash = 5000000; capState().accounts.corp.sec.availC = 0');
  expect(ev(g, `capTransfer('internal', 60000000, { dir: 'in' })`).ok).toBe(false);
  expect(ev(g, `capTransfer('internal', 60000000, { dir: 'in', approved: true })`).ok).toBe(true);
  // 单 prong·仓位：总资金 ¥265,700 时划 ¥10 万，金额 ≤¥50 万，但仓位 37.6% >三成 → 未批必拒、已批可过
  ev(g, 'GAME.state.money.cash = 265700; capState().accounts.corp.sec.availC = 0');
  expect(ev(g, `capTransfer('internal', 10000000, { dir: 'in' })`).ok).toBe(false);
  expect(ev(g, `capTransfer('internal', 10000000, { dir: 'in', approved: true })`).ok).toBe(true);
});

test('集团证券红线：仓位 >50% 总资金直接禁止（已批也不行）', () => {
  // 默认公司现金 ¥265,700：划入 ¥100,000（仓位 37.6% >三成）——按定案「或」口径需审批，
  // 本条带 approved:true 可过；未批必拒已由上一条单 prong 用例锁定。此处只锁 >50% 硬线
  expect(ev(g, `capTransfer('internal', 10000000, { dir: 'in', approved: true })`).ok).toBe(true);
  // 再划 ¥100,000 → 仓位 200,000/265,700 ≈ 75% >50%，已批也禁
  const r2 = ev(g, `capTransfer('internal', 10000000, { dir: 'in', approved: true })`);
  expect(r2.ok).toBe(false);
  expect(ev(g, 'capState().accounts.corp.sec.availC')).toBe(10000000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(265700 - 100000);
});

test('三方存管：个人银行↔证券精确到分、转出超 availC 拒、集团与个人互不串户', () => {
  const r = ev(g, `capBankSecTransfer('in', 1234567)`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'capState().accounts.founder.sec.availC')).toBe(1234567);
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(150000000 - 1234567);
  expect(ev(g, `capBankSecTransfer('out', 1234568)`).ok).toBe(false);
  expect(ev(g, `capBankSecTransfer('out', 1234567)`).ok).toBe(true);
  expect(ev(g, 'capState().accounts.corp.sec.availC')).toBe(0); // 集团账户分文未动
  expect(ev(g, `capBankSecTransfer('sideways', 100)`).ok).toBe(false);
});

/* ================= A9 持仓守恒与市场规则 ================= */

test('市场规则：100 股一手、卖出超可卖拒、零股一次性卖出、指数不可交易、停牌拒、休市拒', () => {
  ev(g, `capBankSecTransfer('in', 5000000)`);
  expect(ev(g, `capPlaceOrder('founder','601101.SH','buy',150,{})`).ok).toBe(false); // 非整手
  expect(ev(g, `capPlaceOrder('founder','601101.SH','buy',99,{})`).ok).toBe(false);
  expect(ev(g, `capPlaceOrder('founder','000001.SH','buy',100,{})`).ok).toBe(false); // 指数
  expect(ev(g, `capPlaceOrder('founder','601101.SH','sell',100,{})`).ok).toBe(false); // 无持仓
  ev(g, `capState().inst['601101.SH'].status = '停牌'`);
  expect(ev(g, `capPlaceOrder('founder','601101.SH','buy',100,{})`).ok).toBe(false);
  ev(g, `capState().inst['601101.SH'].status = '上市'`);
  ev(g, 'GAME.state.time.day = 216'); // 周六休市
  expect(ev(g, `capPlaceOrder('founder','601101.SH','buy',100,{})`).ok).toBe(false);
  ev(g, 'GAME.state.time.day = 214');
  // 零股：构造 150 股持仓（100 可卖 + 50 已解冻零股场景以直接置仓模拟送股后零股）
  ev(g, `(function(){ var p = capState().accounts.founder.pos['601101.SH'] =
    { qty: 150, availQty: 150, costC: 100000, realizedC: 0, buyDayLast: 200, lotsBuy: [{day:200,qty:150}] }; })()`);
  expect(ev(g, `capPlaceOrder('founder','601101.SH','sell',50,{})`).ok).toBe(false); // 零股不得拆卖（150 中卖 50）
  expect(ev(g, `capPlaceOrder('founder','601101.SH','sell',150,{})`).ok).toBe(true); // 一次卖完可
});

test('费用分项：佣金双边最低 ¥5、印花税仅卖出 0.05%、过户费双边 0.001%、ETF 无印花无过户', () => {
  const buy = ev(g, `capFeesFor(capState().inst['601101.SH'],'buy',100000)`);
  expect(buy).toEqual({ commissionC: 500, stampC: 0, transferC: 1, totalC: 501 });
  const sell = ev(g, `capFeesFor(capState().inst['601101.SH'],'sell',100000)`);
  expect(sell).toEqual({ commissionC: 500, stampC: 50, transferC: 1, totalC: 551 });
  const etfSell = ev(g, `capFeesFor(capState().inst['510300.SH'],'sell',100000)`);
  expect(etfSell).toEqual({ commissionC: 500, stampC: 0, transferC: 0, totalC: 500 });
  const big = ev(g, `capFeesFor(capState().inst['601101.SH'],'buy',10000000)`);
  expect(big.commissionC).toBe(2500); // 0.025% 超过最低后按比例
});

test('涨跌停：主板 ±10%、ST ±5%，按昨收取整到分；交易日历周末与法定假日休市', () => {
  expect(ev(g, `capLimitPrice(1000, capState().inst['601101.SH'], true)`)).toBe(1100);
  expect(ev(g, `capLimitPrice(1000, capState().inst['601101.SH'], false)`)).toBe(900);
  expect(ev(g, `capLimitPrice(1000, capState().inst['600701.SH'], true)`)).toBe(1050); // *ST丰禾
  expect(ev(g, `capLimitPrice(1000, capState().inst['600701.SH'], false)`)).toBe(950);
  expect(ev(g, 'capIsTradingDay(214)')).toBe(true); // 2026-12-03 周四
  expect(ev(g, 'capIsTradingDay(216)')).toBe(false); // 周六
  expect(ev(g, 'capIsTradingDay(243)')).toBe(false); // 2027-01-01 元旦（周五，假日表）
  expect(ev(g, 'capAddTradingDays(215, 1)')).toBe(218); // 周五下一交易日 = 周一
});

test('撮合不动钱：未成交限价单只冻结不扣款，撤单后冻结全额还原', () => {
  ev(g, `capBankSecTransfer('in', 5000000)`);
  const total0 = secTotal('founder');
  const po = ev(g, `capPlaceOrder('founder','601101.SH','buy',100,{ type:'limit', priceC: 100 })`); // 远低于现价
  expect(po.ok).toBe(true);
  expect(secTotal('founder')).toBe(total0); // 冻结只是桶间挪动，总额不变
  const s = secOf('founder');
  expect(s.frozenC).toBeGreaterThan(0);
  expect(ev(g, 'capProcessOrders().length')).toBe(0); // 价格未穿越，不成交
  expect(secTotal('founder')).toBe(total0);
  expect(ev(g, `capCancelOrder('${po.order.oid}').ok`)).toBe(true);
  const s2 = secOf('founder');
  expect(s2.frozenC).toBe(0);
  expect(s2.availC + s2.unsettledC).toBe(total0);
});

test('持仓守恒：公司行动送股后股数增、总成本不变；现金分红入 availC 并对创始人扣股息税', () => {
  buyFounder('601101.SH', 100);
  const costBefore = ev(g, `capState().accounts.founder.pos['601101.SH'].costC`);
  ev(g, `(function(){ var st=capState();
    st.corpActions.push({ sym:'601101.SH', kind:'送股', ratio: 1, exDay: 214, announcedDay: 213, done:false });
    capExecuteCorpActions(st, 214); })()`);
  const pos = ev(g, `capState().accounts.founder.pos['601101.SH']`);
  expect(pos.qty).toBe(200);
  expect(pos.costC).toBe(costBefore); // 总成本不变，单位成本摊薄
  const availBefore = ev(g, 'capState().accounts.founder.sec.availC');
  ev(g, `(function(){ var st=capState();
    st.corpActions.push({ sym:'601101.SH', kind:'分红', dpsC: 100, exDay: 214, announcedDay: 213, done:false });
    capExecuteCorpActions(st, 214); })()`);
  // 持股 200 股 × ¥1.00 = 20,000 分；买入当日持股期 <1 月 → 股息税 20%
  expect(ev(g, 'capState().accounts.founder.sec.availC')).toBe(availBefore + 20000 - 4000);
});

/* ================= A10 汇率（一期适配）/ A11 未启用 ================= */

test('A10 适配：成交记录汇率快照事后不变；汇率日漂移不动任何现金与持仓数量', () => {
  const tr = buyFounder('510300.SH', 100);
  expect(tr.fx).toEqual({ HKD: 92, USD: 718 });
  const snap = () => ev(g, `JSON.stringify([capState().accounts.founder.bankC, capState().accounts.founder.sec,
    capState().accounts.corp.sec, GAME.state.money.cash,
    capState().accounts.founder.pos['510300.SH'].qty])`);
  const before = snap();
  advanceTo(220); // fxHist 逐日漂移
  expect(ev(g, 'capState().fxHist.length')).toBeGreaterThan(0);
  expect(snap()).toBe(before);
  const trNow = ev(g, `capState().trades.filter(function(t){return t.tid==='${tr.tid}';})[0]`);
  expect(trNow.fx).toEqual({ HKD: 92, USD: 718 }); // 历史快照不重算
});

test('A11 未启用记录：三期融资负债/期货账户在一期不存在，净资产口径不含负债项', () => {
  expect(ev(g, 'capState().accounts.founder.fut')).toBe(null);
  expect(ev(g, 'capState().accounts.corp.fut')).toBe(null);
  expect(ev(g, 'capState().accounts.corp.bondLiabC')).toBe(0);
  const nw = ev(g, 'capFounderNetWorthC(capState())');
  expect(nw.liabC).toBe(0);
  expect(nw.netC).toBe(nw.bankC + nw.secCashC + nw.posValueC + nw.equityValueC);
});

/* ================= 行情确定性与状态机 ================= */

test('确定性：双上下文同种子日线逐根一致；capRestore 清缓存后重演仍一致；分钟线收盘必合且不出高低界', () => {
  const pick = (gg) => ev(gg, `capBars(capState(),'601101.SH',30,240).map(function(b){return [b.d,b.o,b.h,b.l,b.c,b.v];})`);
  const a = pick(g);
  const gg2 = createGameWithNewMods();
  expect(pick(gg2)).toEqual(a);
  ev(g, 'capRestore()');
  expect(pick(g)).toEqual(a); // 缓存清掉后按种子重演
  const chk = ev(g, `(function(){ var st=capState(); var bar=capBar(st,'601101.SH',214);
    var atClose = capMinutePrice(st,'601101.SH',214,900);
    var mid = capMinutePrice(st,'601101.SH',214,630);
    return { closeOk: atClose === bar.c, midIn: mid >= bar.l && mid <= bar.h }; })()`);
  expect(chk.closeOk).toBe(true);
  expect(chk.midIn).toBe(true);
});

test('状态机迟滞：连续推进 90 天内任何两次状态切换间隔 ≥20 天（minUntil 驻留）', () => {
  advanceTo(304);
  const tl = ev(g, 'capState().regime.timeline');
  expect(tl[0].state).toBe('震荡');
  for (let i = 1; i < tl.length; i++) expect(tl[i].fromDay - tl[i - 1].fromDay).toBeGreaterThanOrEqual(20);
  expect(ev(g, 'capState().regime.minUntil - capState().regime.sinceDay')).toBeGreaterThanOrEqual(20);
});

/* ================= 存档往返 ================= */

test('存档往返：capital 域序列化→恢复→capRestore 后三桶/持仓/流水/股权逐项等价', () => {
  buyFounder('510300.SH', 100);
  advanceTo(215);
  ev(g, `capPlaceOrder('founder','510300.SH','sell',100,{}); capProcessOrders();`); // 留一笔待交收 lot
  ev(g, `capTransfer('dividend', 10000000, { approved: true, profitC: 30000000 })`);
  const snapOf = (gg) => ev(gg, `JSON.stringify({ a: capState().accounts, eq: capState().equityStruct,
    trades: capState().trades.length, ledger: capState().ledger.length,
    pay: capState().payablesC, tax: capState().taxPayableC })`);
  const before = snapOf(g);
  const payload = ev(g, 'JSON.stringify(GAME.state.capital)');
  const gg2 = createGameWithNewMods();
  ev(gg2, `GAME.state.capital = JSON.parse(${JSON.stringify(payload)})`);
  ev(gg2, 'capRestore()');
  expect(snapOf(gg2)).toBe(before);
  // 恢复后 T+1 口径重对齐不破坏待交收
  const s = ev(gg2, `capState().accounts.founder.sec`);
  expect(s.unsettledC).toBeGreaterThan(0);
});

test('旧档无 capital 域：懒种子新建、不凭空造流水（只有开局一笔）', () => {
  ev(g, 'GAME.state.capital = null');
  const st = ev(g, 'capState()');
  expect(st.accounts.founder.bankC).toBe(150000000);
  expect(st.ledger.length).toBe(1);
  expect(st.ledger[0].kind).toBe('开局');
  expect(st.trades.length).toBe(0);
});

/* ================= 渲染冒烟（SPLICE §5 界面项，node 假元素） ================= */

test('渲染冒烟：七页签轮渲零报错，股票/基金页带「模拟行情」、个股页带推演标注', () => {
  const r = ev(g, `(function(){
    function mkEl(){ var el = { innerHTML: '', dataset: {}, style: {},
      querySelector: function(){ return mkEl(); },
      querySelectorAll: function(){ return []; },
      addEventListener: function(){}, setAttribute: function(){}, getAttribute: function(){ return null; } };
      return el; }
    var root = mkEl(); var bodyEl = mkEl(); var detailEl = mkEl();
    root.querySelector = function(sel){ return sel === '#capBody' ? bodyEl : mkEl(); };
    bodyEl.querySelector = function(){ return detailEl; }; // 个股详情渲染进 #capDetail 子元素
    var tabs = ['overview','stocks','funds','futures','derivatives','primary','bankassets'];
    var out = {};
    for (var i = 0; i < tabs.length; i++) {
      capUiTab = tabs[i]; bodyEl.innerHTML = ''; detailEl.innerHTML = '';
      try { capCapitalHome(root); out[tabs[i]] = bodyEl.innerHTML + detailEl.innerHTML; }
      catch (e) { out[tabs[i]] = 'ERR:' + (e && e.message); }
    }
    return out;
  })()`);
  for (const t of ['overview', 'stocks', 'funds', 'futures', 'derivatives', 'primary', 'bankassets']) {
    expect(r[t], t).not.toMatch(/^ERR:/);
    expect(r[t].length, t).toBeGreaterThan(0);
  }
  expect(r.stocks).toContain('模拟行情');
  expect(r.funds).toContain('模拟行情');
  expect(r.stocks).toContain('盘中走势由当日行情推演');
  expect(r.futures).toContain('暂无可交易合约');
  expect(r.primary).toContain('尚未上市');
});
