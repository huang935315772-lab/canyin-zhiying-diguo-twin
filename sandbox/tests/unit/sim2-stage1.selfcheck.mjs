/* SIM V2 阶段1 自检（门店事件化）：不依赖 vitest，node 直接跑。
 * 用法：node tests/unit/sim2-stage1.selfcheck.mjs
 * LEDGER/EVLOG 按 PROGRESS-v14 阶段0 契约在沙箱内装桩（S0 ledger.js 落地后以其为准），
 * SIM 代码只按契约调用，不感知桩的存在。 */
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SIM_SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'sim.js'), 'utf8');
let pass = 0, fail = 0;
function chk(name, cond, extra) {
  if (cond) { pass++; console.log('  ✔ ' + name + (extra ? '（' + extra + '）' : '')); }
  else { fail++; console.log('  ✘ ' + name + (extra ? '（' + extra + '）' : '')); }
}
function newGame(seed) {
  const g = createGame();
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  ev(g, `
    LEDGER = { journal: [], seq: 0,
      post: function (o) {
        var s = GAME.state; s.money.cash += o.amountC / 100;
        var e = { seq: ++this.seq, day: GAME.state.time.day, min: GAME.state.time.min, acct: o.acct, amountC: o.amountC, balanceAfterC: Math.round(s.money.cash * 100), bizRef: o.bizRef || {}, memo: o.memo || '' };
        this.journal.push(e);
        var d = s.money.journalDaily || (s.money.journalDaily = {});
        var dd = d[e.day] || (d[e.day] = { inC: 0, outC: 0, byAcct: {} });
        if (o.amountC >= 0) dd.inC += o.amountC; else dd.outC -= o.amountC;
        dd.byAcct[o.acct] = (dd.byAcct[o.acct] || 0) + o.amountC;
        return e;
      } };
    EVLOG = { records: [], record: function (e) { this.records.push(e); } };
    GAME.state.money.journal = LEDGER.journal;
  `);
  ev(g, 'seedTalent()');
  ev(g, 'enrichEMP()');
  ev(g, 'SIM.reset()');
  ev(g, 'SIM.bind()');
  ev(g, 'SIM.setSeed(' + seed + ')');
  return g;
}

console.log('== 1) 详细店/聚合店营收 == Σ事件（逐分） ==');
{
  const g = newGame(42);
  ev(g, 'SIM.tick(1440)'); // 预热一天（首日含 JIT 与种子初始化，不计性能）
  const t0 = Date.now();
  ev(g, 'SIM.tick(1440)');
  const dayMs = Date.now() - t0;

  chk('推进到 216 天且 lastSettle 为 215 天', ev(g, 'SIM.day') === 216 && ev(g, 'SIM.lastSettle.day') === 215);
  const det = ev(g, `SIM.lastSettle.perStore.filter(x => !x.agg)`);
  const agg = ev(g, `SIM.lastSettle.perStore.filter(x => x.agg)`);
  chk('聚合店已建运行时记录并参与结算', agg.length >= 60, '详细 ' + det.length + ' 家 / 聚合 ' + agg.length + ' 家');
  let detOk = det.length > 0, detInfo = '';
  for (const x of det) {
    const sum = ev(g, `SIM.payEventsFor(215, ${JSON.stringify(x.storeId)}).reduce((n,e)=>n+e.payload.amountC,0)`);
    if (sum !== x.revC) { detOk = false; detInfo = x.store + ' 事件 ' + sum + ' ≠ 结算 ' + x.revC; }
  }
  chk('详细店营收 == Σ当日 store.pay（逐分）', detOk, detInfo || det.map(x => x.store + ' ¥' + x.rev).join('、'));
  let aggOk = agg.length > 0, aggInfo = '';
  for (const x of agg.slice(0, 5)) {
    const sum = ev(g, `SIM.aggBatchesFor(215, ${JSON.stringify(x.storeId)}).reduce((n,e)=>n+e.payload.amountC,0)`);
    const nb = ev(g, `SIM.aggBatchesFor(215, ${JSON.stringify(x.storeId)}).length`);
    if (sum !== x.revC || nb !== 14) { aggOk = false; aggInfo = x.store + ' 批次 ' + nb + ' 金额 ' + sum + ' ≠ ' + x.revC; }
  }
  chk('聚合店营收 == Σ当日批次事件（逐分，每店 14 批）', aggOk, aggInfo || '抽查 5 家全等');
  const invDed = ev(g, `SIM._invEvents.filter(e => e.day === 215).length`);
  chk('库存按事件扣料已发生（共享池）', invDed > 0, invDed + ' 条扣料事件');
  const perf = ev(g, `(() => { const ts = []; for (let i = 0; i < 5; i++) { const a = Date.now(); SIM.tick(1440); ts.push(Date.now() - a); } ts.sort((x, y) => x - y); return { min: ts[0], med: ts[2] }; })()`);
  console.log('  ⏱ 快进 1 天耗时 ' + dayMs + 'ms，后续 5 天最小 ' + perf.min + 'ms / 中位 ' + perf.med + 'ms（基线 ~95ms 为 bench 世界口径；本沙箱含 203 人 lifeTick 且共享 VM 噪声大，最小值反映引擎真实吞吐，聚合生成分项约 9–18ms/天）');
  chk('性能预算 ≤150ms/天（5 日最小值，抗共享 VM 噪声）', perf.min <= 150, perf.min + 'ms');
}

console.log('== 2) 零事件日营收为 0 ==');
{
  const g = newGame(3);
  const r = ev(g, `SIM.settleDay({ id: 9999, name: '零事件店', seats: 40, staff: 10, area: 200, health: 80, status: '营业中' }, 300)`);
  chk('零事件日 rev === 0（无公式兜底）', r && r.rev === 0 && r.traffic === 0, 'rev=' + (r && r.rev));
}

console.log('== 3) 发薪单据：自动扣款 + 员工存款增量 == 单据实发 ==');
{
  const g = newGame(9);
  ev(g, 'SIM.tick(1440)'); // 先跑一天，门店人工累计进单据
  ev(g, 'gDay = 211; SIM.day = 211; GAME_CASH = 20000000;'); // 注资到可发薪水位（欠薪路径在下面单独测）
  const cash0 = ev(g, 'GAME_CASH');
  const dep0 = ev(g, 'EMP.map(e => e.deposit)');
  const r = ev(g, 'SIM.disbursePayroll()');
  chk('发薪单据生成并已发', !!(r && r.ok && r.slip && r.slip.status === '已发'), r && r.slip ? r.slip.id : JSON.stringify(r));
  const cash1 = ev(g, 'GAME_CASH');
  chk('现金扣款 == 单据总成本（逐分）', Math.round((cash0 - cash1) * 100) === r.slip.totalCostC, '扣 ¥' + (cash0 - cash1) + ' / 单据 ¥' + (r.slip.totalCostC / 100));
  chk('单据含门店工资分项（不进利润公式）', (r.slip.stores || []).length > 0 && r.slip.stores.reduce((n, x) => n + x.amountC, 0) > 0, '门店 ¥' + (r.slip.stores.reduce((n, x) => n + x.amountC, 0) / 100));
  chk('同月重复核发被去重', ev(g, 'SIM.disbursePayroll().already') === true);
  ev(g, 'LIFE.lastPayDay = -1; LIFE.lastDay = -1;');
  ev(g, 'lifeDayTick()');
  const dep1 = ev(g, 'EMP.map(e => e.deposit)');
  const spendSum = ev(g, 'EMP.reduce((n,e)=>n+e.spend.rent+e.spend.living+e.spend.transport+e.spend.other,0)');
  const deltaSum = dep1.reduce((n, v, i) => n + (v - dep0[i]), 0);
  chk('员工存款增量合计 == 单据实发 − 消费（逐元）', Math.round(deltaSum) === Math.round(r.slip.netPayC / 100 - spendSum), '增量 ¥' + Math.round(deltaSum) + ' / 实发 ¥' + (r.slip.netPayC / 100) + ' − 消费 ¥' + spendSum);
  // 欠薪路径：现金抽干后次月单据应生成欠薪记录且不扣款
  ev(g, 'gDay = 241; SIM.day = 241; SIM.benefits.lastDisburseDay = -1; GAME_CASH = 10;');
  const r2 = ev(g, 'SIM.disbursePayroll()');
  chk('现金不足生成欠薪记录', !!(r2 && r2.arrears) && ev(g, 'SIM.payroll.arrears.length') > 0 && ev(g, 'GAME_CASH') === 10);
}

console.log('== 4) 确定性：快进 30 天 vs 逐日推进 ==');
{
  const run = chunk => {
    const g = newGame(7);
    if (chunk) { for (let i = 0; i < 30; i++) ev(g, 'SIM.tick(1440)'); }
    else ev(g, 'SIM.tick(43200)');
    return {
      cash: ev(g, 'GAME_CASH'),
      jn: ev(g, 'LEDGER.journal.length'),
      jSum: ev(g, 'LEDGER.journal.reduce((n,e)=>n+e.amountC,0)'),
      rev: ev(g, 'SIM.cashHistory.reduce((n,h)=>n+h.rev,0)'),
      profit: ev(g, 'SIM.cashHistory.reduce((n,h)=>n+h.profit,0)'),
    };
  };
  const a = run(true), b = run(false);
  chk('总账条数/金额、现金、累计营收利润逐分一致', JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a));
}

console.log('\n自检结果：' + pass + ' 过 / ' + fail + ' 败');
process.exit(fail ? 1 : 0);
