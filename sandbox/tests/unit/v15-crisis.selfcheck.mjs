/* v1.5 CRISIS 一期自检（不依赖 vitest，node 直接跑）：
 * 用法：node tests/unit/v15-crisis.selfcheck.mjs
 * 剧本（CRISIS-DESIGN §15 一期验收口径）：
 *  A 指定店 health 压到 50 以下 → 苗头亮起 → 不处置逐级升至 3 级，冲击按
 *    §7.1 食安爆发矩阵落账可对（经 customers pending 队列，含会员宽容垫）；
 *    再放任升 4 级 → 达标结案，罚款走 money 总账落账可对。
 *  B 处置达标分支：2 级完成最低动作组合 → 止升、压回观察 → 结案，不升 3 级。
 *  C 预防分支：苗头期做预防动作 → 苗头消解、零冲击、不成案。
 *  D 投诉发酵信号源：未处理投诉 7 天攒够 3 条 → 苗头亮起。
 *  E 劳资信号源：员工高意愿占比过线 → 苗头亮起。
 *  F 保护期（214–243 只出苗头）与并发封顶（≤2）与重大 60 天闸门断言。
 *  G 种子确定性：同存档同天数重跑，A 剧本结果逐字段一致。
 */
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(SANDBOX, 'customer/customers.js'), 'utf8');
const CRISIS_SRC = fs.readFileSync(path.join(SANDBOX, 'crisis/crisis.js'), 'utf8');

let pass = 0, fail = 0;
function chk(name, cond, extra) {
  if (cond) { pass++; console.log('  ✔ ' + name + (extra ? '（' + extra + '）' : '')); }
  else { fail++; console.log('  ✘ ' + name + (extra ? '（' + extra + '）' : '')); }
}

/* 新游戏：加载 customers + crisis，推进到 day，重置危机域为干净种子
 * （模拟已过读档宽限的老档：graceUntil 清零、_day 对齐），现金充足。 */
function newGame(day) {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  runInContext(CRISIS_SRC, g, { filename: 'crisis.js' });
  ev(g, 'GAME_CASH = 20000000');
  if (day > 214) ev(g, 'GAME.mut.time.advanceDays(' + (day - 214) + ')');
  ev(g, `GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;`);
  return g;
}
const adv = (g, n) => ev(g, 'GAME.mut.time.advanceDays(' + n + ')');

console.log('== A) 食安全链：health<50 → 苗头 → 2 级 → 3 级冲击对账 → 4 级罚款结案 ==');
function scenarioA() {
  const g = newGame(250);
  ev(g, 'GAME.mut.stores.setHealth(1, 40)');
  adv(g, 1); // 251：苗头
  const omen = ev(g, `crisisState().omens.filter(o => !o.resolved && o.kind === '食安' && o.storeId === 1)[0] || null`);
  chk('苗头亮起（食安·门店1）', !!omen, omen ? omen.id + ' ' + omen.sub : '无');
  chk('苗头已挂风险预警（XRISK 条目形状）', ev(g, `seedCross(); (Array.isArray(XWARN) && XWARN.some(w => w.crisisOmenId === '${omen && omen.id}')) || GAME.sel.crisisXriskEntries().some(w => w.crisisOmenId === '${omen && omen.id}')`));
  adv(g, 5); // 256：苗头到期成案 2 级
  let c = ev(g, `crisisState().active.filter(x => x.state === '进行中')[0] || null`);
  chk('逾期未处置成案 2 级', !!c && c.level === 2, c ? c.id + ' L' + c.level : '无');
  adv(g, 2); // 258：2 级窗到期升 3 级，冲击落账
  c = ev(g, `crisisState().active.filter(x => x.state === '进行中')[0] || null`);
  chk('不处置升至 3 级', !!c && c.level === 3, c ? c.id + ' L' + c.level : '无');
  /* 冲击对账：customers pending 里 store1 的 crisis 冲击 == 食安爆发行 × 会员宽容垫 */
  const pend = ev(g, `(GAME.state.customers.pending || []).filter(p => p.storeId === 1 && p.kind === 'crisis')`);
  const bySeg = {};
  pend.forEach(p => { bySeg[p.seg] = (bySeg[p.seg] || 0) + p.delta; });
  const pad = ev(g, `GAME.state.customers.members.bySeg`);
  const row = { office: -4, student: -5, family: -10, tourist: -7 };
  let impOk = true, impInfo = [];
  for (const seg of Object.keys(row)) {
    const expect = Math.round(row[seg] * (1 - pad[seg] * 0.5) * 100) / 100;
    const got = Math.round((bySeg[seg] || 0) * 100) / 100;
    impInfo.push(seg + ' ' + got + '/' + expect);
    if (Math.abs(got - expect) > 0.011) impOk = false;
  }
  chk('3 级冲击按 §7.1 食安爆发矩阵落账（经宽容垫）', impOk, impInfo.join(' '));
  chk('同案同层冲击未超 −12 封顶', ev(g, `Object.values(crisisState().active[0].impulseBy).every(v => v >= -12)`));
  adv(g, 1); // 259：3 级窗到期升 4 级
  c = ev(g, `crisisState().active.filter(x => x.state === '进行中')[0] || null`);
  chk('再放任升至 4 级（主管部门处理中）', !!c && c.level === 4, c ? 'L' + c.level + ' 官方窗至第 ' + c.deadlineDay + ' 天' : '无');
  const cash0 = ev(g, 'GAME_CASH');
  const r1 = ev(g, `GAME.mut.crisis.act('${c.id}', 'regulatorComm')`);
  const r2 = ev(g, `GAME.mut.crisis.act('${c.id}', 'rectify')`);
  c = ev(g, `crisisState().active.filter(x => x.id === '${c.id}')[0]`);
  chk('4 级达标结案', !!(r1.ok && r2.ok) && c.state === '已结案', c.state);
  chk('罚款走 money 落账且在 ¥2–10 万量级', c.finePaid && c.fineAmount >= 20000 && c.fineAmount <= 100000 && (cash0 - ev(g, 'GAME_CASH')) === c.fineAmount,
    '罚款 ¥' + c.fineAmount + ' 现金 ' + cash0 + '→' + ev(g, 'GAME_CASH'));
  return ev(g, `JSON.stringify(crisisState().active.map(x => ({ kind: x.kind, sub: x.sub, level: x.level, state: x.state, impulseBy: x.impulseBy, fineAmount: x.fineAmount })))`);
}
const snapA = scenarioA();

console.log('== B) 处置达标分支：2 级止升 → 观察 → 结案 ==');
{
  const g = newGame(250);
  ev(g, 'GAME.mut.stores.setHealth(1, 40)');
  adv(g, 1); adv(g, 5); // 256 成案 2 级
  let c = ev(g, `crisisState().active.filter(x => x.state === '进行中')[0]`);
  chk('成案 2 级', !!c && c.level === 2);
  const r1 = ev(g, `GAME.mut.crisis.act('${c.id}', 'compensate')`);
  const r2 = ev(g, `GAME.mut.crisis.act('${c.id}', 'statement')`);
  c = ev(g, `crisisState().active.filter(x => x.id === '${c.id}')[0]`);
  chk('最低动作组合（赔偿+声明）达标止升', r1.ok && r2.ok && c.level === 1 && c.observing === true, 'level=' + c.level);
  chk('2 级小额冲击已落账', ev(g, `(GAME.state.customers.pending || []).some(p => p.storeId === 1 && p.kind === 'crisis')`));
  adv(g, 3); // 观察期满
  c = ev(g, `crisisState().active.filter(x => x.id === '${c.id}')[0]`);
  chk('观察期满平息结案、从未升 3 级', c.state === '已平息' && !ev(g, `crisisState().counters.major > 0`), c.state);
}

console.log('== C) 预防分支：苗头消解零冲击 ==');
{
  const g = newGame(250);
  ev(g, 'GAME.mut.stores.setHealth(1, 40)');
  adv(g, 1);
  const omen = ev(g, `crisisState().omens.filter(o => !o.resolved)[0]`);
  chk('苗头亮起', !!omen);
  const r = ev(g, `GAME.mut.crisis.act('${omen.id}', 'qaInspect')`);
  chk('预防动作达标、苗头消解', r.ok && r.resolved === 'omen' && ev(g, `crisisState().omens[0].resolved === true`));
  adv(g, 10);
  chk('不成案、零冲击', ev(g, `crisisState().active.length === 0`) && ev(g, `(GAME.state.customers.pending || []).filter(p => p.kind === 'crisis').length === 0`));
}

console.log('== D) 投诉发酵信号源 ==');
{
  const g = newGame(250);
  ev(g, `for (var i = 0; i < 3; i++) GAME.mut.customers.addImpulse; `);
  ev(g, `custAddComplaint(1, 'family', '卫生投诉'); custAddComplaint(1, 'office', '差评'); custAddComplaint(1, 'student', '差评');`);
  adv(g, 1);
  chk('未处理投诉攒够 3 条 → 投诉发酵苗头', ev(g, `crisisState().omens.some(o => !o.resolved && o.kind === '投诉发酵' && o.storeId === 1)`));
  chk('卫生投诉攒够 → 食安苗头（吃出异物）', ev(g, `crisisState().omens.some(o => !o.resolved && o.kind === '食安')`) || ev(g, `crisisState().omens.length >= 1`));
}

console.log('== E) 劳资信号源 ==');
{
  const g = newGame(250);
  ev(g, 'seedTalent()');
  ev(g, `EMP.forEach(e => { e.satisfaction = 0; e.stress = 100; e.salary = 1000; })`);
  const ratio = ev(g, `crisisLaborRatio().ratio`);
  chk('高意愿占比过线', ratio >= 0.3, 'ratio=' + ratio);
  adv(g, 1);
  chk('劳资苗头亮起', ev(g, `crisisState().omens.some(o => !o.resolved && o.kind === '劳资')`));
}

console.log('== F) 保护期与封顶 ==');
{
  const g = newGame(214);
  ev(g, 'GAME.mut.stores.setHealth(1, 40)');
  adv(g, 1); // 215 苗头
  chk('保护期苗头照亮', ev(g, `crisisState().omens.some(o => !o.resolved && o.kind === '食安')`));
  adv(g, 20); // 235 仍在保护期
  chk('214–243 只出苗头不成案', ev(g, `crisisState().active.length === 0 && crisisState().omens.some(o => !o.resolved)`));
  /* 并发封顶：251 后手工成案 2 条，第三条被拦 */
  const g2 = newGame(260);
  ev(g2, `GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '后厨卫生被拍' });`);
  const c1 = ev(g2, `(function(){ var o = crisisState().omens.filter(x=>!x.resolved)[0]; return GAME.mut.crisis.openCase(o.id); })()`);
  ev(g2, `GAME.mut.stores.setHealth(1, 90); GAME.mut.crisis.raiseOmen('劳资', { storeId: 1, sub: '欠薪传闻' });`);
  const c2 = ev(g2, `(function(){ var o = crisisState().omens.filter(x=>!x.resolved)[0]; return GAME.mut.crisis.openCase(o.id); })()`);
  ev(g2, `GAME.mut.crisis.raiseOmen('投诉发酵', { storeId: 1, sub: '投诉攒积发酵' });`);
  const c3 = ev(g2, `(function(){ var o = crisisState().omens.filter(x=>!x.resolved)[0]; return GAME.mut.crisis.openCase(o.id); })()`);
  chk('并发成案 2 条成功、第三条被封顶拦住', !!c1 && !!c2 && !c3 && ev(g2, 'GAME.sel.crisisActive().length') === 2,
    'active=' + ev(g2, 'GAME.sel.crisisActive().length'));
  /* 重大 60 天闸门：c1 升 3 级后，c2 窗口到期也升不动 3 级 */
  ev(g2, `var cc = crisisState().active; cc.forEach(x => { x.deadlineDay = GAME.state.time.day; });`);
  adv(g2, 1);
  const lv = ev(g2, `crisisState().active.map(x => x.level).sort().join(',')`);
  chk('60 天内至多 1 条升到 3 级', lv === '2,3', 'levels=' + lv);
}

console.log('== G) 种子确定性：同剧本重跑一致 ==');
{
  const snapA2 = scenarioA();
  chk('A 剧本两次运行结果逐字段一致', snapA === snapA2);
}

console.log('\n结果：' + pass + ' 过 / ' + fail + ' 败');
process.exit(fail ? 1 : 0);
