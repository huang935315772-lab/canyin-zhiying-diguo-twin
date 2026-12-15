/* v1.5 PLATFORM 一期自检：不依赖 vitest，node 直接跑。
 * 用法：node tests/unit/v15-platform.selfcheck.mjs
 * 剧本：签约美团 B 档 → 出单 → 逐单账目与批次增量相等 → T+7 到账现金逐分对账 →
 * 曝光钳制断言 → 关平台域跑 7 天外卖单量与基线一致 → 确定性重跑一致。 */
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });

let pass = 0, fail = 0;
function chk(name, cond, extra) {
  if (cond) { pass++; console.log('  ✔ ' + name + (extra ? '（' + extra + '）' : '')); }
  else { fail++; console.log('  ✘ ' + name + (extra ? '（' + extra + '）' : '')); }
}
function newGame() {
  const g = createGame();
  load(g, 'delivery.js');
  load(g, 'competition/rivals.js');
  load(g, 'platform/platforms.js');
  return g;
}

console.log('== 0) 种子与关域回归口 ==');
{
  const g = newGame();
  chk('PLATFORM_READY', ev(g, 'PLATFORM_READY') === true);
  const ch = ev(g, `platformState().channels.map(c=>c.id+':'+c.state).join(',')`);
  chk('两家平台种子为未入驻', ch === 'meituan:未入驻,eleme:未入驻', ch);
  chk('未签约曝光分项恒 1', ev(g, 'GAME.sel.platExposureFactor()') === 1 && ev(g, 'GAME.sel.platExposureFactor(1)') === 1);
  chk('未签约对手分项恒 1', ev(g, 'GAME.sel.platRivalPromoFactor()') === 1);
  chk('未签约渠道份额 0', ev(g, 'GAME.sel.platChannelShare()') === 0);
  const split = ev(g, 'GAME.sel.platSplitCounts(1, 20)');
  chk('未签约分流全走自有', split.own === 20 && split.byPlatform.meituan === 0 && split.byPlatform.eleme === 0, JSON.stringify(split));
  // 关域跑 7 天：外卖需求因子（delivDemandFactor 基线）与跑前一致
  const f0 = ev(g, 'delivDemandFactor()');
  ev(g, 'GAME.mut.time.advanceDays(7)');
  const f1 = ev(g, 'delivDemandFactor()');
  chk('关平台域跑 7 天 delivDemandFactor 与基线一致', f0 === f1, f0 + ' → ' + f1);
  chk('关域 7 天无平台单无批次', ev(g, 'platformState().orders.length') === 0 && ev(g, 'platformState().settlements.length') === 0);
}

console.log('== 1) 签约美团 B 档（定死公式） ==');
let main;
{
  const g = newGame(); main = g;
  ev(g, 'GAME_STORES = 40'); // 门店数落 B 档（≥24 且 <60），单量 0 落 C 档，取较优 → B
  const nego = ev(g, `GAME.sel.platNegotiate('meituan', {})`);
  chk('谈判预览 B 档', nego.tier === 'B', JSON.stringify(nego));
  chk('B 档 12 个月费率 = 6.8−0.4 = 6.4%', nego.commission === 6.4, String(nego.commission));
  const c = ev(g, `GAME.mut.platforms.signContract('meituan', {})`);
  chk('签约成功且非独家 12 个月', !!c && c.exclusive === false && c.termMonths === 12 && c.status === '生效', c && c.id);
  chk('合同锁定字段齐（到期/重谈提示预留）', !!c && c.expireDay === c.signedDay + 360 && c.renewHintDay === c.expireDay - 30 && c.renewHinted === false);
  chk('重复签约被拒', ev(g, `GAME.mut.platforms.signContract('meituan', {})`) === null);
  chk('独家一期不开', ev(g, `GAME.mut.platforms.signContract('eleme', {exclusive:true})`) === null);
  chk('线上店已建（门店 1）', ev(g, `!!platStorefront(1, 'meituan')`) === true);
}

console.log('== 2) 出单 → 逐单账目与批次增量相等 ==');
{
  const g = main;
  const cash0 = ev(g, 'GAME_CASH');
  const orders = ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 10, { amount: 100, distKm: 2 })`);
  chk('生成 10 单', orders.length === 10);
  // 逐单：应收 100，技术服务费 round(100×6.4%)=6，履约费 clamp(3.5+1.2×2)=6（取整），净应收 88
  const allOk = orders.every(o => o.merchantReceivable === 100 && o.techFee === 6 && o.fulfillFee === 6 && o.netReceivable === 88);
  chk('逐单账目公式（应收/技术服务费/履约费/净应收）', allOk, JSON.stringify(orders[0]));
  chk('签收确认应收不进现金', ev(g, 'GAME_CASH') === cash0, '现金 ' + cash0);
  const sumNet = orders.reduce((n, o) => n + o.netReceivable, 0);
  const batchSum = ev(g, `platformState().settlements.reduce((n,s)=>n+s.amount,0)`);
  chk('Σ逐单净应收 == Σ批次增量', sumNet === batchSum && sumNet === 880, sumNet + ' / ' + batchSum);
  chk('待结金额 == 880', ev(g, 'GAME.sel.platPendingSettle()') === 880);
  chk('实际综合抽佣率（近30天）', Math.abs(ev(g, `GAME.sel.platTakeRate('meituan')`) - 0.12) < 1e-9, String(ev(g, `GAME.sel.platTakeRate('meituan')`)));
}

console.log('== 3) T+7 到账现金逐分对账 ==');
{
  const g = main;
  const cash0 = ev(g, 'GAME_CASH');
  ev(g, 'GAME.mut.time.advanceDays(6)');
  chk('T+6 未到账', ev(g, 'GAME_CASH') === cash0 && ev(g, 'GAME.sel.platPendingSettle()') === 880);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const cash1 = ev(g, 'GAME_CASH');
  chk('T+7 现金增量 == 批次金额（逐分）', Math.round((cash1 - cash0) * 100) === 880 * 100, '增量 ¥' + (cash1 - cash0));
  chk('批次已结、待结清零', ev(g, `platformState().settlements.every(s=>s.status==='已结')`) && ev(g, 'GAME.sel.platPendingSettle()') === 0);
  const again = ev(g, 'GAME_CASH');
  ev(g, 'GAME.mut.time.advanceDays(3)');
  chk('重复推进不重结', ev(g, 'GAME_CASH') === again);
}

console.log('== 4) 曝光钳制与分流 ==');
{
  const g = main;
  // 高履约分：出餐样本快 + 全准时 → 分 ≥90 → 单店曝光 1.25×扶持，聚合钳到 1.20
  ev(g, `platStorefront(1,'meituan')._hist = []; for (let i=0;i<10;i++) platStorefront(1,'meituan')._hist.push({day: platDay(), cookMin: 8, onTime: true, bad: false, cancelled: false}); platformDayTick(platDay()+0);`);
  // dayTick 幂等同日不重算：直接调用重算函数验证钳制
  const hi = ev(g, `platRecomputeAll(platformState(), platDay()); GAME.sel.platExposureFactor(1)`);
  chk('曝光分项上限钳制 1.20', hi === 1.2, String(hi));
  // 低履约分：出餐慢 + 全差评/取消 → 单店曝光 0.5，聚合钳到 0.85
  ev(g, `platStorefront(1,'meituan')._hist = []; for (let i=0;i<10;i++) platStorefront(1,'meituan')._hist.push({day: platDay(), cookMin: 30, onTime: false, bad: true, cancelled: true});`);
  const lo = ev(g, `platRecomputeAll(platformState(), platDay()); GAME.sel.platExposureFactor(1)`);
  chk('曝光分项下限钳制 0.85', lo === 0.85, String(lo));
  const split = ev(g, 'GAME.sel.platSplitCounts(1, 30)');
  const tot = split.own + split.byPlatform.meituan + split.byPlatform.eleme;
  chk('渠道分流总量不变', tot === 30 && split.byPlatform.meituan > 0, JSON.stringify(split));
}

console.log('== 5) 自有骑手回落 delivery 池 ==');
{
  const g = newGame();
  ev(g, 'GAME_STORES = 40');
  ev(g, `GAME.mut.platforms.signContract('eleme', {})`);
  ev(g, `GAME.mut.platforms.setFulfillMode(1, 'eleme', 'self')`);
  const orders = ev(g, `GAME.mut.platforms.generateOrders(1, 'eleme', 3, { amount: 80, distKm: 2 })`);
  chk('自有骑手单已回落 delivery 池且标渠道', orders.every(o => o.deliveryOrderId && o.fulfillMode === 'self' && o.fulfillFee === 0), JSON.stringify(orders[0]));
  const marked = ev(g, `(GAME.state.delivery.orders||[]).filter(o=>o.channel==='platform' && o.platformId==='eleme').length`);
  chk('delivery 订单标 channel=platform', marked === 3, String(marked));
  // 饿了么 B 档费率 6.0−0.4=5.6%：逐单净应收 = 80 − round(80×5.6%)=76，批次 = 3×76 = 228
  const batchSum = ev(g, `platformState().settlements.reduce((n,s)=>n+s.amount,0)`);
  chk('饿了么批次金额 == Σ逐单净应收（228）', batchSum === 228 && batchSum === orders.reduce((n, o) => n + o.netReceivable, 0), String(batchSum));
}

console.log('== 6) 确定性重跑一致 ==');
{
  const run = () => {
    const g = newGame();
    ev(g, 'GAME_STORES = 40');
    ev(g, `GAME.mut.platforms.signContract('meituan', {})`);
    ev(g, `GAME.mut.platforms.generateOrders(1, 'meituan', 12, {})`);
    ev(g, 'GAME.mut.time.advanceDays(10)');
    return {
      cash: ev(g, 'GAME_CASH'),
      orders: ev(g, `JSON.stringify(platformState().orders.map(o=>[o.id,o.amount,o.techFee,o.fulfillFee,o.netReceivable]))`),
      batches: ev(g, `JSON.stringify(platformState().settlements.map(s=>[s.id,s.amount,s.status]))`),
      score: ev(g, `platStorefront(1,'meituan').score`),
    };
  };
  const a = run(), b = run();
  chk('两跑现金/账目/批次/履约分全一致', JSON.stringify(a) === JSON.stringify(b), '现金 ' + a.cash);
}

console.log(`\n结果：${pass} 过 / ${fail} 失败`);
process.exit(fail ? 1 : 0);
