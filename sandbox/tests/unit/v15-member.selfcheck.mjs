/* v1.5 会员与私域 MEMBER 一期自检（不依赖 vitest，node 直接跑）。
 * 用法：node tests/unit/v15-member.selfcheck.mjs
 * 剧本（MEMBER-DESIGN §15 一期验收）：迁移初值一致 → 充值 ¥500 赠 60 现金/
 * 负债同增 → 消费按本金占比转收入两式对账（容差 0）→ 退款本金出账赠额
 * 注销 → 积分发放/抵现/过期台账恒等 → 赠额不计成长 → 红线三条各拦一次
 * → 关域跑 7 天营收与基线一致。 */
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUST_SRC = fs.readFileSync(path.join(ROOT, 'customer/customers.js'), 'utf8');
const MEMB_SRC = fs.readFileSync(path.join(ROOT, 'member/member.js'), 'utf8');

let pass = 0, fail = 0;
function chk(name, cond, extra) {
  if (cond) { pass++; console.log('  ✔ ' + name + (extra ? '（' + extra + '）' : '')); }
  else { fail++; console.log('  ✘ ' + name + (extra ? '（' + extra + '）' : '')); }
}
function newGame(withMember) {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()'); // 物化 customers 域（store.js 里只是 null 占位）
  if (withMember) runInContext(MEMB_SRC, g, { filename: 'member.js' });
  return g;
}

console.log('== 1) 接管迁移初值一致 ==');
{
  const g = newGame(true);
  chk('MEMBER_READY 就绪', ev(g, 'MEMBER_READY') === true);
  const st = ev(g, 'memberState()');
  chk('total 迁入 124380', st.total === 124380, '' + st.total);
  chk('stored 迁入 3860000', st.stored.balance === 3860000, '' + st.stored.balance);
  chk('bySeg 迁入一致', st.bySeg.office === 0.42 && st.bySeg.student === 0.13 && st.bySeg.family === 0.38 && st.bySeg.tourist === 0.07, JSON.stringify(st.bySeg));
  chk('种子 stored 整体标 historyEstimated、principal/gift 为 0', st.stored.historyEstimated === true && st.stored.principal === 0 && st.stored.gift === 0 && st.stored.seedEstimated === 3860000);
  const bt = ev(g, 'GAME.sel.memberByTier()');
  chk('四级种子占比 62/24/11/3（合计 = total）', bt.normal + bt.silver + bt.gold + bt.black === 124380 &&
    Math.abs(bt.normal / 124380 - 0.62) < 0.01 && Math.abs(bt.silver / 124380 - 0.24) < 0.01 &&
    Math.abs(bt.gold / 124380 - 0.11) < 0.01 && Math.abs(bt.black / 124380 - 0.03) < 0.01, JSON.stringify(bt));
  chk('customers.members 已回填为派生展示（同值）', ev(g, 'GAME.state.customers.members.total') === 124380 && ev(g, 'GAME.state.customers.members.stored') === 3860000);
  chk('宽容垫公式一字不改、只换数据源：sel.memberShare(office) = 0.42', ev(g, 'GAME.sel.memberShare(null, "office")') === 0.42);
  chk('宽容垫数值接管前后一致（-10 → -7.9）', ev(g, '_custPad(custState(), "office", -10)') === -7.9);
}

console.log('== 2) 充值 ¥500 赠 60：现金只进本金、负债 += 560 ==');
{
  const g = newGame(true);
  ev(g, 'memberState()');
  ev(g, 'GAME.mut.money.earn(10000000, "自检注资")'); // 覆盖倍数 ≥0.8 的前提（种子现金盖不住 386 万储值，红线③本就会拦）
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, 'GAME.mut.member.storedCharge(500, 60)');
  chk('充值成功', r.ok === true, JSON.stringify(r));
  chk('现金 +500（只有本金进现金）', ev(g, 'GAME.sel.cash()') === cash0 + 500, '' + (ev(g, 'GAME.sel.cash()') - cash0));
  const st = ev(g, 'memberState()');
  chk('负债 +560（本金+赠额）', st.stored.balance === 3860560, '' + st.stored.balance);
  chk('本金账 500 / 赠额账 60', st.stored.principal === 500 && st.stored.gift === 60);
  chk('存管冻结 = 余额 × 30%', ev(g, 'GAME.sel.storedEscrowFrozen()') === Math.round(3860560 * 0.3 * 100) / 100, '' + ev(g, 'GAME.sel.storedEscrowFrozen()'));

  console.log('== 3) 消费转收入：本金占比两式对账（容差 0） ==');
  const c = ev(g, 'GAME.mut.member.storedConsume(560)');
  chk('消费成功', c.ok === true, JSON.stringify(c));
  chk('转收入 + 赠额核销 = 消费额（逐分恒等）', Math.round((c.revenue + c.giftWrittenOff) * 100) === 56000, c.revenue + '+' + c.giftWrittenOff);
  const share = (500 + (3860000 - 0)) / 3860560; // 本金池（含估算）÷ 余额
  chk('转收入 = 消费 × 本金占比', c.revenue === Math.round(560 * share * 100) / 100, c.revenue + ' vs ' + Math.round(560 * share * 100) / 100);
  const st2 = ev(g, 'memberState()');
  chk('余额恒等：余额 = 估算剩余 + 本金 + 赠额', Math.round(st2.stored.balance * 100) === Math.round((st2.stored.seedEstimated + st2.stored.principal + st2.stored.gift) * 100), '' + st2.stored.balance);
  chk('余额回到 3860000', st2.stored.balance === 3860000, '' + st2.stored.balance);
  const rec = ev(g, 'membReconcile()');
  chk('membReconcile 全过', rec.ok === true, rec.checks.filter(x => !x.ok).map(x => x.name).join(';'));

  console.log('== 4) 退款：本金出账、赠额注销、5 日到账 ==');
  ev(g, 'GAME.mut.member.storedCharge(500, 60)');
  const cashB = ev(g, 'GAME.sel.cash()');
  const rf = ev(g, 'GAME.mut.member.storedRefund(200)');
  chk('退款受理', rf.ok === true && rf.principal === 200, JSON.stringify(rf));
  chk('赠额按比例注销 > 0', rf.giftVoid > 0, '' + rf.giftVoid);
  const st3 = ev(g, 'memberState()');
  chk('负债即时减少（本金+注销赠额）', Math.round(st3.stored.balance * 100) === Math.round((3860560 - 200 - rf.giftVoid) * 100), '' + st3.stored.balance);
  chk('现金未动（5 日才到账）', ev(g, 'GAME.sel.cash()') === cashB);
  ev(g, 'GAME.mut.time.advanceDays(5)');
  chk('5 日后现金 −200（本金真出账）', ev(g, 'GAME.sel.cash()') === cashB - 200, '' + (cashB - ev(g, 'GAME.sel.cash()')));
  const rec2 = ev(g, 'membReconcile()');
  chk('退款后 membReconcile 全过', rec2.ok === true, rec2.checks.filter(x => !x.ok).map(x => x.name).join(';'));
}

console.log('== 5) 积分三笔账：发放 / 抵现 / 过期台账恒等 ==');
{
  const g = newGame(true);
  ev(g, 'memberState()');
  ev(g, 'GAME.mut.member.pointsIssue(10000)');
  let st = ev(g, 'memberState()');
  chk('发放后负债 = 10000/100 = ¥100', st.points.liabilityYuan === 100, '' + st.points.liabilityYuan);
  const over = ev(g, 'GAME.mut.member.pointsRedeem(3000, { billYuan: 100 })');
  chk('抵现超单笔 20% 被拦（3000 分 = ¥30 > ¥100×20%）', over.ok === false, JSON.stringify(over));
  const rd = ev(g, 'GAME.mut.member.pointsRedeem(2000, { billYuan: 100 })');
  chk('抵现 ¥20（= 应付 20%）放行', rd.ok === true && rd.valueYuan === 20, JSON.stringify(rd));
  ev(g, 'memberState().pointsLots[0].day -= 731'); // 把首批积分推到 24 个月前
  const ex = ev(g, 'GAME.mut.member.pointsExpire()');
  st = ev(g, 'memberState()');
  chk('过期冲减 8000 分', ex === 8000 && st.points.expired === 8000, '' + ex);
  chk('台账恒等：未用 = 发放 − 核销 − 过期 = 0，负债归 0', (st.points.issued - st.points.redeemed - st.points.expired) === 0 && st.points.liabilityYuan === 0);
  const rec = ev(g, 'membReconcile()');
  chk('积分对账全过', rec.ok === true, rec.checks.filter(x => !x.ok).map(x => x.name).join(';'));
}

console.log('== 6) 赠额不计成长（+ 升降级与让利） ==');
{
  const g = newGame(true);
  ev(g, 'memberState()');
  const cell0 = ev(g, 'memberState().cells["family|gold"].growth12');
  const s = ev(g, 'GAME.mut.member.settleSpend("family", "gold", 1000, { giftYuan: 400, pointsYuan: 100 })');
  chk('实付口径拆分：1000 − 赠额 400 − 抵现 100 = 500', s && s.realPaid === 500, JSON.stringify(s));
  const cell1 = ev(g, 'memberState().cells["family|gold"].growth12');
  chk('成长只 +500（赠额与抵现部分不计）', cell1 - cell0 === 500, '' + (cell1 - cell0));
  const pts = ev(g, 'memberState().points.issued');
  chk('积分按实付 × 金卡倍率 1.5 发放 = 750', pts === 750, '' + pts);
  chk('让利按折前还原记账（1000/0.92 − 1000 ≈ 86.96）', s.concession === Math.round((1000 / 0.92 - 1000) * 100) / 100, '' + s.concession);
  const mv = ev(g, 'GAME.mut.member.tierMove("family", "normal", "silver", 10)');
  const bt = ev(g, 'GAME.sel.memberByTier()');
  chk('tierMove 批次移动后人数恒等', mv === true && bt.normal + bt.silver + bt.gold + bt.black === 124380);
}

console.log('== 7) 红线三条各拦一次（+ 单卡限额） ==');
{
  const g = newGame(true);
  ev(g, 'memberState()');
  ev(g, 'GAME.mut.money.earn(10000000, "自检注资")');
  const r1 = ev(g, 'GAME.mut.member.storedCharge(500, 150)'); // 赠送率 30% > 20%
  chk('红线① 赠送率 >20% 拦', r1.ok === false && r1.code === 'giftCap', JSON.stringify(r1));
  ev(g, 'GAME.mut.member.setRev12m(5000000)'); // 386 万 ÷ 500 万 = 77% > 40%
  const r2 = ev(g, 'GAME.mut.member.storedCharge(300, 30)');
  chk('红线② 余额/近12月营收 >40% 拦充返', r2.ok === false && r2.code === 'revenueCap', JSON.stringify(r2));
  ev(g, 'GAME.mut.member.setRev12m(null)');
  ev(g, 'GAME.mut.money.spend(GAME.sel.cash() - 100000, "自检抽资", { escrowExempt: true })'); // 现金降到盖不住储值 0.8（存管冻结拦截落地后，抽资须走 escrowExempt 合规出账口径，否则被正确拦截）
  const r3 = ev(g, 'GAME.mut.member.storedCharge(300, 30)');
  chk('红线③ 覆盖倍数 <0.8 暂停新充值', r3.ok === false && r3.code === 'coverage', JSON.stringify(r3));
  ev(g, 'GAME.mut.money.earn(10000000, "自检注资")');
  const r4 = ev(g, 'GAME.mut.member.storedCharge(4900, 200)'); // 卡面 5100 > 5000
  chk('单卡限额 ¥5,000 拦', r4.ok === false && r4.code === 'cardLimit', JSON.stringify(r4));
  const okCharge = ev(g, 'GAME.mut.member.storedCharge(1000, 150)'); // 封顶档 15%，应放行
  chk('正常档位（1000 赠 150）放行', okCharge.ok === true, JSON.stringify(okCharge));
}

console.log('== 8) 关域跑 7 天：营收与现金基线一致 ==');
{
  const base = newGame(false); // 不加载 member.js
  const withM = newGame(true);
  ev(withM, 'memberState()');
  const rev0 = ev(base, 'GAME.sel.storeRevenueTotal()'), rev1 = ev(withM, 'GAME.sel.storeRevenueTotal()');
  const cash0 = ev(base, 'GAME.sel.cash()'), cash1 = ev(withM, 'GAME.sel.cash()');
  for (let i = 0; i < 7; i++) { ev(base, 'GAME.mut.time.advanceDays(1)'); ev(withM, 'GAME.mut.time.advanceDays(1)'); }
  chk('7 天后营收一致', ev(base, 'GAME.sel.storeRevenueTotal()') === rev0 && ev(withM, 'GAME.sel.storeRevenueTotal()') === rev1 && rev0 === rev1);
  chk('7 天后现金一致（member 日结缺省不动钱）', ev(withM, 'GAME.sel.cash()') === cash1 && cash0 === cash1, '' + ev(withM, 'GAME.sel.cash()'));
  chk('7 天后会员台账无凭空变动（余额仍 3860000）', ev(withM, 'memberState().stored.balance') === 3860000);
  chk('宽限期内不触发降级（四级人数不变）', JSON.stringify(ev(withM, 'GAME.sel.memberByTier()')) === JSON.stringify(ev(newGame(true), 'memberState(), GAME.sel.memberByTier()')));
}

console.log('\n结果：' + pass + ' 过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
