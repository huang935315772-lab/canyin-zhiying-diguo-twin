/* 加盟体系一期自检（FRANCHISE-DESIGN §17 一期验收口径）：
 * 未开放零生成 → 四门槛逐项 → 抽掉厨房覆盖签约被拦 → 签约 → 五站开业 →
 * 首月结与总账逐笔相等 → 双压共享下限 0.72 → 巡店评分与整改/罚款落账。
 * 用法：node tests/unit/v15-franchise.selfcheck.mjs（全过 exit 0）
 * 厨房覆盖用桩注入 GAME.sel.kitchenCoverage（KITCHEN 同批框架，集成期联调真口）。 */
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'franchise', 'franchise.js'), 'utf8');
let pass = 0, fail = 0;
function chk(name, cond, extra) {
  if (cond) { pass++; console.log('  ✔ ' + name + (extra ? '（' + extra + '）' : '')); }
  else { fail++; console.log('  ✘ ' + name + (extra ? '（' + extra + '）' : '')); }
}
function newGame() {
  const g = createGame();
  runInContext(SRC, g, { filename: 'franchise.js' });
  ev(g, `
    __moneyEv = [];
    GAME.on('money', function (p) { __moneyEv.push(p); });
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

console.log('== 1) 未开放跑 30 天：零生成、零现金差 ==');
{
  const g = newGame();
  const cash0 = ev(g, 'GAME_CASH');
  adv(g, 30);
  const st = ev(g, 'franchiseState()');
  chk('enabled 仍 false 且候选/合同/门店/流水全空', st.enabled === false && st.candidates.length === 0 && st.partners.length === 0 && st.stores.length === 0 && st.ledger.length === 0);
  chk('现金与基线一致', ev(g, 'GAME_CASH') === cash0, 'cash=' + ev(g, 'GAME_CASH'));
  chk('franchisePressure 恒 1', ev(g, `GAME.sel.franchisePressure({ city: '广州', zone: '天河' })`) === 1);
}

console.log('== 2) 四门槛逐项 + 立项审批 + 备案 15 天 ==');
{
  const g = newGame();
  let gates = ev(g, `GAME.sel.franchiseGates('广州')`);
  chk('四门槛全亮（直营68/口碑达标/信用B级梯度0/广州有厨房覆盖）', gates.length === 4 && gates.every(x => x.ok), JSON.stringify(gates.map(x => [x.key, x.ok])));
  ev(g, `__covered = []`);
  gates = ev(g, `GAME.sel.franchiseGates('广州')`);
  chk('抽掉厨房覆盖 → kitchen 门槛灭灯且立项被拦', gates.find(x => x.key === 'kitchen').ok === false && ev(g, `GAME.mut.franchise.openFranchise({}).ok`) === false);
  ev(g, `__covered = ['广州']`);
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  chk('门槛齐 → 立项提交 appr 审批链', open.ok === true && !!open.approvalId, 'approvalId=' + open.approvalId);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  chk('审批通过 → enabled 且备案未完（filed=false）', ev(g, 'franchiseState().enabled') === true && ev(g, 'franchiseState().filed') === false);
  const quota = ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  chk('备案前可开招商期次（洽谈）', quota.ok === true && quota.candidates.length === 6);
  const candId = quota.candidates[0].id;
  const early = ev(g, `GAME.mut.franchise.signContract('${candId}')`);
  chk('备案前签约被拦', early.ok === false && /备案/.test(early.reason || ''), early.reason);
  adv(g, 15);
  chk('15 天后备案完成 filed=true', ev(g, 'franchiseState().filed') === true);
  global.__g2 = g; global.__candId = candId;
}

console.log('== 3) 背调/签约：抽掉厨房覆盖被拦；费用与保证金专户 ==');
{
  const g = global.__g2;
  const cands = ev(g, 'franchiseState().candidates');
  const good = cands.find(c => c.funds >= 1100000 * 1.2) || cands[0];
  const chkR = ev(g, `GAME.mut.franchise.checkCandidate('${good.id}', 1)`);
  chk('基础背调 ¥2,000 给结论', chkR.ok === true && chkR.cand.checked === 1 && !!chkR.note, chkR.note);
  chk('深度背调二期未开放', ev(g, `GAME.mut.franchise.checkCandidate('${good.id}', 2).ok`) === false);
  ev(g, `__covered = []`);
  const blocked = ev(g, `GAME.mut.franchise.signContract('${good.id}')`);
  chk('抽掉厨房覆盖 → 签约被拦', blocked.ok === false && /中央厨房/.test(blocked.reason || ''), blocked.reason);
  ev(g, `__covered = ['广州']`);
  const cash0 = ev(g, 'GAME_CASH');
  const sign = ev(g, `GAME.mut.franchise.signContract('${good.id}')`);
  chk('签约成功（广州 T1 档）', sign.ok === true, JSON.stringify(sign));
  chk('现金 += 加盟费 20 万 + 保证金 15 万', ev(g, 'GAME_CASH') - cash0 === 350000, 'Δ=' + (ev(g, 'GAME_CASH') - cash0));
  chk('保证金专户记账（deposits）且不计入月收入口径', ev(g, `franchiseState().deposits['${sign.partner.id}']`) === 150000);
  chk('乐观披露一期不开放', ev(g, `GAME.mut.franchise.setDisclosure('${good.id}', '乐观').ok`) === false);
  global.__partnerId = sign.partner.id;
}

console.log('== 4) 五站管线：选址→装修→培训→开业 ==');
{
  const g = global.__g2, pid = global.__partnerId;
  chk('选址 55 分不过（可换点）', ev(g, `GAME.mut.franchise.approveSite('${pid}', 55).ok`) === false);
  chk('选址 85 分通过', ev(g, `GAME.mut.franchise.approveSite('${pid}', 85).ok`) === true);
  chk('装修验收通过', ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true).ok`) === true);
  chk('培训考核通过', ev(g, `GAME.mut.franchise.completeTraining('${pid}', true).ok`) === true);
  const open = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  chk('开业落加盟店记录（督导期 90 天）', open.ok === true && open.store.state === '营业中' && open.store.superviseUntil - open.store.openDay === 90, open.store && open.store.name);
  chk('地图第三标记数据口有此店（菱形）', ev(g, 'GAME.sel.franchiseMapMarkers().length') === 1 && ev(g, 'GAME.sel.franchiseMapMarkers()[0].shape') === 'diamond');
  global.__storeId = open.store.id;
}

console.log('== 5) 首月结：权利金+供货款与总账逐笔相等 ==');
{
  const g = global.__g2;
  ev(g, '__moneyEv = []');
  const cash0 = ev(g, 'GAME_CASH');
  const m0 = ev(g, 'GAME.sel.dateStr().slice(0, 7)');
  for (let i = 0; i < 40 && ev(g, 'GAME.sel.dateStr().slice(0, 7)') === m0; i++) ev(g, 'GAME.mut.time.advanceDays(1)');
  const st = ev(g, 'franchiseState()');
  const rows = Object.values(st.settlements).flatMap(s => s.rows);
  chk('跨月自动月结一次', rows.length === 1, JSON.stringify(rows));
  const led = st.ledger.filter(e => e.kind === '权利金' || e.kind === '供货款');
  const ledSum = led.reduce((n, e) => n + e.amount, 0);
  const evSum = ev(g, `__moneyEv.filter(function(p){ return p.type === 'earn' && (p.why === '特许权使用费收入' || p.why === '供货收入'); }).reduce(function(n,p){ return n + p.amount; }, 0)`);
  chk('ledger 索引逐笔合计 == 总账 earn 事件合计', led.length === 2 && ledSum === evSum, ledSum + ' vs ' + evSum);
  chk('现金增量 == 月结总额', ev(g, 'GAME_CASH') - cash0 === ledSum, 'Δ=' + (ev(g, 'GAME_CASH') - cash0));
  const row = rows[0];
  chk('权利金 = 月报数 × 5%（T1）', row.royalty === Math.round(row.rev * 0.05), row.royalty + ' / rev ' + row.rev);
  chk('供货款 ledger 标明聚合口径', st.ledger.some(e => e.kind === '供货款' && /聚合口径/.test(e.ref)));
  chk('重复月结幂等（同月不再入账）', ev(g, `GAME.mut.franchise.settleMonth(${Object.keys(st.settlements)[0]}).already`) === true);
}

console.log('== 6) 双压共享下限 0.72 ==');
{
  const g = global.__g2, sid = global.__storeId;
  const store = ev(g, `franchiseState().stores.find(function(s){ return s.id === '${sid}'; })`);
  const probe = { city: '广州', zone: store.zone };
  const p1 = ev(g, `GAME.sel.franchisePressure(${JSON.stringify(probe)})`);
  chk('督导期单家分流 0.92', p1 === 0.92, 'p=' + p1);
  const comb = ev(g, `GAME.sel.franchiseCombinedFactor(${JSON.stringify(probe)}, 0.75)`);
  chk('双压连乘 0.75×0.92=0.69 → 共享下限钳到 0.72（不穿底）', comb === 0.72, 'combined=' + comb);
  const comb2 = ev(g, `GAME.sel.franchiseCombinedFactor(${JSON.stringify(probe)}, 0.95)`);
  chk('轻压场景不钳：0.95×0.92=0.874', comb2 === 0.874, 'combined=' + comb2);
}

console.log('== 7) 巡店评分与整改/罚款落账 ==');
{
  const g = global.__g2, sid = global.__storeId;
  const cash0 = ev(g, 'GAME_CASH');
  const r1 = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 55 })`);
  chk('55 分 → 罚款整改档，罚款 ¥20,000 落账', r1.ok === true && r1.disposition === '罚款整改' && r1.fine === 20000 && ev(g, 'GAME_CASH') - cash0 === 20000);
  chk('罚款进 franchise.ledger 索引', ev(g, `franchiseState().ledger.some(function(e){ return e.kind === '罚款' && e.amount === 20000; })`) === true);
  const r2 = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 65 })`);
  chk('65 分 → 整改档（限期，无罚款）', r2.ok === true && r2.disposition === '整改' && r2.fine === 0 && ev(g, `franchiseState().stores[0].rectifyDue`) > 0);
  const r3 = ev(g, `GAME.mut.franchise.inspect('${sid}', { score: 88 })`);
  chk('88 分 → 优秀档，巡店均分已更新', r3.ok === true && r3.disposition === '优秀' && ev(g, `franchiseState().stores[0].inspectCount`) === 3);
  chk('停业整顿/解约属二期（一期守卫不执行）', ev(g, 'GAME.mut.franchise.suspendStore().ok') === false && ev(g, 'GAME.mut.franchise.terminate().ok') === false);
}

console.log('\n自检结果：' + pass + ' 过 / ' + fail + ' 败');
process.exit(fail ? 1 : 0);
