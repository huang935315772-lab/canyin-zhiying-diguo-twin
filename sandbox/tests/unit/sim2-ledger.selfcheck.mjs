/* SIM V2 阶段 0 地基自检（S0 系统组）——非正式用例集，正式用例由测试组写。
 * 运行：node tests/unit/sim2-ledger.selfcheck.mjs（全过 exit 0，任一断言失败 exit 1）
 * 覆盖：① 随机 spend/earn/borrowOp385/repay/计息/直写后总账恒等式逐分成立；
 *       ② dispatch 数 == evlog 落账数（抽样场景）且事件带 seq/causeSeq；
 *       ③ 老存档形状（无 journal/evlog/sim2 的 state）接管不崩且恒等式成立；
 *       ④ bridge 包装叠加：v24 拦截不落账、非 v24 经包装 addCash 只落账一次。 */
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (ctx, f) => runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f });

let failures = 0;
function check(name, cond, extra) {
  if (cond) { console.log('  ✓ ' + name); }
  else { failures++; console.log('  ✗ ' + name + (extra ? ' —— ' + extra : '')); }
}
/* 确定性 RNG（mulberry32），自检可复现 */
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

console.log('【1】总账恒等式：随机资金操作序列');
{
  const g = createGame();
  load(g, 'ledger.js');
  const r = rng(20261205);
  ev(g, 'LEDGER.ensure()');
  check('opening 接管：openingC == 种子现金×100', ev(g, 'GAME.state.money.openingC') === 26570000);
  check('opening 记录存在且 amountC=0', ev(g, `GAME.state.money.journal.length === 1 && GAME.state.money.journal[0].acct === 'opening' && GAME.state.money.journal[0].amountC === 0`));
  const ACCTS = ['rev_store', 'food', 'labor', 'rent', 'tax', 'capex', 'refund', 'misc'];
  for (let i = 0; i < 240; i++) {
    const pick = r();
    const amt = 1 + Math.floor(r() * 50000);
    if (pick < 0.35) {
      ev(g, `GAME.mut.money.earn(${amt}, '自检入账', { acct: '${ACCTS[Math.floor(r() * ACCTS.length)]}', bizRef: { type: 'selfcheck', id: ${i} }, memo: 'rnd' })`);
    } else if (pick < 0.65) {
      ev(g, `GAME.mut.money.spend(${amt}, '自检支出')`); // 无 opts → misc/legacy
    } else if (pick < 0.75) {
      ev(g, `GAME.mut.money.borrowOp385(${amt})`);
    } else if (pick < 0.85) {
      ev(g, `GAME.mut.money.repay(${amt})`);
    } else if (pick < 0.92) {
      ev(g, `GAME.mut.time.advanceDays(3); GAME.mut.money.accrueOp385Interest()`);
    } else if (pick < 0.96) {
      ev(g, `GAME_CASH = GAME_CASH + ${Math.floor(r() * 2000) - 1000}`); // 代理直写也应落账
    } else {
      ev(g, `LEDGER.post({ acct: 'rev_dlv', amountC: ${Math.floor(r() * 200000) - 100000}, bizRef: { type: 'selfcheck', id: 'dlv' }, memo: 'direct post' })`);
    }
    if (i % 60 === 59) {
      const v = ev(g, 'LEDGER.verify()');
      check('第 ' + (i + 1) + ' 步后 verify ok（cashC=' + v.cashC + '）', v.ok === true, JSON.stringify(v));
    }
  }
  const v = ev(g, 'LEDGER.verify()');
  check('终局 verify ok', v.ok === true, JSON.stringify(v));
  check('独立复算：cash == openingC + Σjournal（逐分）', ev(g, `
    Math.round(GAME.state.money.cash * 100) === GAME.state.money.openingC + (GAME.state.money.journalDroppedC || 0) +
    GAME.state.money.journal.reduce((n, e) => n + e.amountC, 0)`));
  check('journalDaily 与 journal 一致', ev(g, `
    Object.values(GAME.state.money.journalDaily).reduce((n, d) => n + d.inC - d.outC, 0) ===
    GAME.state.money.journal.reduce((n, e) => n + e.amountC, 0)`));
  check('balanceAt(今日) == 当前现金（分）', ev(g, 'SIM2.balanceAt(GAME.state.time.day)') === Math.round(ev(g, 'GAME.state.money.cash') * 100));
  check('无 opts 的旧调用落 misc/legacy', ev(g, `GAME.state.money.journal.some(e => e.acct === 'misc' && e.bizRef && e.bizRef.type === 'legacy')`));
  check('borrowOp385 落 loan_in、repay 落 loan_out、计息落 interest', ev(g, `
    ['loan_in', 'loan_out', 'interest'].every(a => GAME.state.money.journal.some(e => e.acct === a))`));
  check('seq 全局唯一且递增', ev(g, `
    (() => { const js = GAME.state.money.journal; for (let i = 1; i < js.length; i++) if (!(js[i].seq > js[i - 1].seq)) return false; return true; })()`));
  const snap = ev(g, 'SIM2.snapshot()');
  check('snapshot 可用且环 ≤5', !!snap && ev(g, 'GAME.state.sim2.snapshots.length') <= 5);
}

console.log('【2】evlog 落账覆盖：dispatch 数 == 落账数');
{
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'sim.js');
  ev(g, 'SIM.reset(); SIM.bind()');
  ev(g, `SIM.handlers['selfcheck.ping'] = function () {};`);
  const before = ev(g, 'GAME.state.evlog.length');
  for (let i = 0; i < 7; i++) ev(g, `SIM.schedule({ day: SIM.day, min: SIM.min, kind: 'selfcheck.ping', payload: { i: ${i} } })`);
  ev(g, `SIM.schedule({ day: SIM.day, min: SIM.min, kind: 'selfcheck.unknown' })`); // 未知类型也落账
  ev(g, `SIM.schedule({ day: SIM.day, min: SIM.min, kind: 'selfcheck.ping', causeSeq: 42, payload: {} })`);
  const fired = ev(g, 'SIM.runDue()');
  const after = ev(g, 'GAME.state.evlog.length');
  check('dispatch 9 个事件', fired === 9, 'fired=' + fired);
  check('evlog 新增 == dispatch 数', after - before === fired, 'added=' + (after - before));
  check('落账事件带 seq>0 与 causeSeq 字段', ev(g, `
    GAME.state.evlog.slice(${before}).every(e => e.seq > 0 && typeof e.causeSeq === 'number')`));
  check('causeSeq=42 被保留', ev(g, `GAME.state.evlog.some(e => e.causeSeq === 42)`));
  check('队列事件对象本身带 seq/causeSeq', ev(g, `
    (() => { const id = SIM.schedule({ day: SIM.day + 1, min: 0, kind: 'selfcheck.ping' });
      const e = SIM.queue.find(x => x.id === id); return e && e.seq > 0 && e.causeSeq === 0; })()`));
  check('SIM._ev 的 seq:0 占位被 EVLOG.record 回填真序号', ev(g, `
    (() => { const e2 = SIM._ev('store.pay', 1, { count: 1, amountC: 100 }); return e2.seq > 0; })()`));
}

console.log('【3】老存档形状接管：无 journal/evlog/sim2 不崩');
{
  const g = createGame();
  load(g, 'ledger.js');
  /* 模拟老存档读入后的 state：删掉全部新域、现金拨到老档数值 */
  ev(g, `
    delete GAME.state.money.journal; delete GAME.state.money.journalDaily;
    delete GAME.state.money.openingC; delete GAME.state.money.journalDroppedC;
    delete GAME.state.evlog; delete GAME.state.sim2;
    GAME.state.money.cash = 123456;`);
  let threw = false;
  try {
    ev(g, `GAME.mut.money.spend(10000, '老档首笔支出')`);
    ev(g, `GAME.mut.money.earn(5000, '老档首笔入账', { acct: 'rev_store' })`);
  } catch (e) { threw = true; }
  check('老档形状下 spend/earn 不抛错', !threw);
  check('接管 openingC == 老档现金×100', ev(g, 'GAME.state.money.openingC') === 12345600);
  check('接管后恒等式成立', ev(g, 'LEDGER.verify().ok') === true);
  check('evlog/sim2 已懒补齐', ev(g, `Array.isArray(GAME.state.evlog) && GAME.state.sim2 && typeof GAME.state.sim2.seqNext === 'number'`));
}

console.log('【4】bridge 包装叠加：addCash 经 bridge 后仍只落账一次');
{
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'sim.js');
  load(g, 'bridge.js');
  ev(g, 'seedTalent()');
  ev(g, 'SIM.reset(); SIM.bind()');
  ev(g, `
    globalThis.__CITIES = [{ id: 'guangzhou', name: '广州', regionId: 'south', lng: 113.26, lat: 23.13 }];
    globalThis.__ZONES = [{ id: 'hub', name: '交通枢纽' }];
    globalThis.__G = { day: 214, cash: 300000, debt: 150000, brandName: '行无疆', companyName: '行无疆餐饮管理有限公司', companyFounded: true, modelId: 'fastfood',
      stores: [{ id: 'st_a', name: '广州 1号店（交通枢纽）', zoneId: 'hub', area: 200, renoId: 'standard', regionId: 'south', cityId: 'guangzhou', open: true, closedForever: false, suspendedDays: 0, renoDaysLeft: 0, leaseDaysLeft: 90, dailyRent: 4400, rating: 4.3, hygieneScore: 82, sopScore: 80, morale: 76, employees: [{}], lastDay: { revenue: 7182, netProfit: 231, orders: 210 }, totalProfit: 12000, monthRev: 200000, monthProfit: 8000 }],
      totals: { monthRev: 120000, monthProfit: 15000, monthHqCost: 5000, lastDayHqCost: 1200, monthBd: { food: 43000, labor: 28000, rent: 15000, plat: 9000, deprTax: 5000, hqInt: 5000 }, monthlyReports: [] } };
    globalThis.__RT = { minute: 630, speed: 1, running: true };
    globalThis.__installRes = Bridge.install(GAME, SIM, {
      getG: function () { return globalThis.__G; },
      getRt: function () { return globalThis.__RT; },
      CITIES: globalThis.__CITIES, ZONES: globalThis.__ZONES,
      createStoreObj: function (o) { return null; },
      advanceDays: function () {},
      setSpeed: function () {}, pause: function () {}, resume: function () {}
    });`);
  check('Bridge.install 成功且 v24 开启', ev(g, '__installRes.ok') === true && ev(g, 'SIM.v24') === true);
  const jlen0 = ev(g, 'GAME.state.money.journal ? GAME.state.money.journal.length : 0');
  const cash0 = ev(g, '__G.cash');
  const r0 = ev(g, 'SIM.data.addCash(5000)');
  check('v24 下包装层拦截：addCash 返回 0、现金不动、不落账',
    r0 === 0 && ev(g, '__G.cash') === cash0 && ev(g, 'GAME.state.money.journal.length') === jlen0);
  ev(g, 'SIM.v24 = false');
  const r1 = ev(g, 'SIM.data.addCash(5000)');
  check('非 v24 经包装调用本体：现金只 +5000 一次', r1 === 5000 && ev(g, '__G.cash') === cash0 + 5000,
    'r1=' + r1 + ' cash=' + ev(g, '__G.cash'));
  check('非 v24 落账：addCash 条目恰好一条（amountC=500000，另含首次接管的 opening 条目）', ev(g, `
    GAME.state.money.journal.filter(e => e.memo === 'SIM.data.addCash').length === 1 &&
    GAME.state.money.journal[GAME.state.money.journal.length - 1].amountC === 500000 &&
    LEDGER.verify().ok`));
}

console.log(failures === 0 ? '\n自检全过 ✓' : '\n自检失败 ' + failures + ' 项 ✗');
process.exit(failures === 0 ? 0 : 1);
