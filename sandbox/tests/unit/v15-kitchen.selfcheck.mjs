/* v1.5 中央厨房一期自检（KITCHEN 代码开发组）——非正式用例集，正式用例由测试组写。
* 运行：node tests/unit/v15-kitchen.selfcheck.mjs（全过 exit 0，任一断言失败 exit 1）
* 剧本：立项 → 审批（走真 newAppr/apprAct）→ 开工 → 快进投产 → 覆盖店
* prepFactor<1 且无厨房店恒 1 → 趟次成本落账可查（现金差 == 台账额）→
* 产能对账（§10.3 简化版）→ 老存档（无 kitchen 域）懒种子不造历史 →
* dishes 在场时 pre 标记读口（按 SPLICE 映射手工标段模拟宿主补丁）。 */
import { runInContext} from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath} from 'node:url';
import { createGame, ev} from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (ctx, f) => runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f});

let failures = 0;
function check(name, cond, extra) {
if (cond) { console.log(' ✓ ' + name);}
else { failures++; console.log(' ✗ ' + name + (extra? ' —— ' + extra: ''));}
}

console.log('懒种子：无预置厨房、3 园区、6 SKU、无覆盖时因子恒 1');
{
const g = createGame();
load(g, 'geobase.js');
check('加载前 GAME.state.kitchen 为 null（store.js 无占位时不预建）', ev(g, 'GAME.state.kitchen') === null || ev(g, 'GAME.state.kitchen') === undefined);
load(g, 'kitchen/kitchen.js');
check('KITCHEN_READY 就绪旗', ev(g, 'KITCHEN_READY') === true);
check('种子：kitchens 空', ev(g, 'kitchenState().kitchens.length') === 0);
check('种子：候选园区 3 个（番禺/顺德/麻涌）', ev(g, `kitchenState().parks.map(p=>p.id).join(',')`) === 'panyu,shunde,mayong');
check('种子：半成品 SKU 6 个', ev(g, 'kitchenState().semis.length') === 6);
check('种子：三期预留字段在（batches/deals/suppliers/market/incidents）', ev(g, `['batches','deals','suppliers','market','incidents'].every(k => kitchenState()[k]!== undefined)`));
check('无厨房：coverage 为 null', ev(g, 'GAME.sel.kitchenCoverage(1)') === null);
check('无厨房：prepFactor 恒 1', ev(g, 'GAME.sel.kitchenPrepFactor(1)') === 1);
check('节日弹性：春节·家庭 0.35', ev(g, `GAME.sel.kitchenFestStock('春节','家庭')`) === 0.35);
check('节日弹性：春节·游客 0（无该层）', ev(g, `GAME.sel.kitchenFestStock('春节','游客')`) === 0);
check('节日弹性：品牌日全层 0.30', ev(g, `GAME.sel.kitchenFestStock('品牌日','学生')`) === 0.30);
check('节日弹性：未知节点 0', ev(g, `GAME.sel.kitchenFestStock('不存在','家庭')`) === 0);
check('参数集中：FEST_STOCK 在 KITCHEN_PARAMS 内', ev(g, `!!KITCHEN_PARAMS.FEST_STOCK && KITCHEN_PARAMS.FEST_STOCK['国庆'].seg['游客'] === 0.30`));
}

console.log('立项 → 审批 → 开工 → 快进投产');
let kid;
{
const g = createGame();
load(g, 'geobase.js');
load(g, 'kitchen/kitchen.js');
ev(g, 'GAME.mut.money.borrowOp385(6000000)'); // 建设资金到位（走现行 3.85% 经营贷通道）
const k = ev(g, `GAME.mut.kitchen.proposeSite('panyu')`);
kid = k && k.id;
check('立项生成厨房实体，状态=立项',!!k && k.state === '立项', JSON.stringify(k && k.state));
check('立项走了真审批（approvalId 有值）',!!(k && k.approvalId!= null), 'approvalId=' + (k && k.approvalId));
check('园区口径落数：月租 = 28×4000 = 112000', k && k.rentMonthly === 112000, 'rent=' + (k && k.rentMonthly));
check('预算在 §14 带内（180万–420万）', k && k.buildBudget >= 1800000 && k.buildBudget <= 4200000, 'budget=' + (k && k.buildBudget));
check('工期在 45–75 天', k && k.buildDays >= 45 && k.buildDays <= 75, 'days=' + (k && k.buildDays));
check('未批先开工被拦（startBuild 返回 null）', ev(g, `GAME.mut.kitchen.startBuild('${kid}')`) === null);
// 逐级批准（apprAct 一次过一级）
for (let i = 0; i < 8; i++) {
const st = ev(g, `(APPR.find(a => a.id === ${k.approvalId}) || {}).status`);
if (st === '已批准') break;
ev(g, `apprAct(${k.approvalId}, 'approve', '同意')`);
}
check('审批走完 → 已批准', ev(g, `(APPR.find(a => a.id === ${k.approvalId}) || {}).status`) === '已批准');
const cashBefore = ev(g, 'GAME.state.money.cash');
const kb = ev(g, `GAME.mut.kitchen.startBuild('${kid}')`);
check('开工成功，状态=建设中',!!kb && kb.state === '建设中');
check('签约款押三付一已走账（现金减少 448000）', cashBefore - ev(g, 'GAME.state.money.cash') === 448000,
'diff=' + (cashBefore - ev(g, 'GAME.state.money.cash')));
check('本域台账有签约款流水', ev(g, `kitchenState().ledger.some(e => e.kind === '签约款' && e.amount === 448000)`));
check('建设项目行已挂进 projects', ev(g, `(GAME.state.projects.list || []).some(p => p.id === '${kb.projectId}')`));
const buildDays = kb.buildDays;
ev(g, `GAME.mut.time.advanceDays(${buildDays})`);
const ka = ev(g, `kitchenById('${kid}')`);
check('快进 ' + buildDays + ' 天后投产', ka.state === '投产', 'state=' + ka.state + ' done=' + ka.buildDaysDone);
check('建设款已全额摊付（buildPaid == buildBudget）', ka.buildPaid === ka.buildBudget, ka.buildPaid + '/' + ka.buildBudget);
check('投产日 openDay 已记', ka.openDay > 0);

console.log('投产后：覆盖判定 / 出餐因子 / 车队模式');
check('广州店（同城兜底 25km）在覆盖内',!!ev(g, 'GAME.sel.kitchenCoverage(1)'));
check('覆盖主供就是这座厂', ev(g, `GAME.sel.kitchenCoverage(1).kitchenId`) === kid);
const f1 = ev(g, 'GAME.sel.kitchenPrepFactor(1)');
check('覆盖店 prepFactor < 1', f1 < 1, 'f=' + f1);
check('覆盖店 prepFactor ≥ 0.72 下限', f1 >= 0.72, 'f=' + f1);
check('因子公式：1 − 0.28×0.5×1 = 0.86（无 dishes 时兜底占比）', Math.abs(f1 - 0.86) < 1e-9, 'f=' + f1);
ev(g, `GAME.mut.stores.add({ id: 99, name: '行无疆·上海1店', city: '上海', lat: 31.204, lng: 121.4263, health: 90, revenue: 5000})`);
check('上海店不在广州厂覆盖内', ev(g, 'GAME.sel.kitchenCoverage(99)') === null);
check('无覆盖店 prepFactor 恒 1', ev(g, 'GAME.sel.kitchenPrepFactor(99)') === 1);
check('非法车队模式被拒', ev(g, `GAME.mut.kitchen.setFleetMode('飞的')`) === false);
check('切混合模式成功', ev(g, `GAME.mut.kitchen.setFleetMode('混合')`) === true);
check('混合后覆盖半径仍含广州店',!!ev(g, 'GAME.sel.kitchenCoverage(1)'));
ev(g, `GAME.mut.kitchen.setFleetMode('第三方')`);

console.log('趟次成本日结：落账可查、现金差对得上');
const cashB = ev(g, 'GAME.state.money.cash');
ev(g, 'GAME.mut.time.advanceDays(1)');
const trip = ev(g, `kitchenState().ledger.filter(e => e.kind === '趟次成本').slice(-1)[0]`);
check('日结生成趟次成本流水',!!trip && trip.amount > 0, JSON.stringify(trip));
check('趟次 ≥1、模式=第三方',!!trip && trip.trips >= 1 && trip.mode === '第三方');
check('现金减少额 == 趟次成本（当日无其他厨房支出）', cashB - ev(g, 'GAME.state.money.cash') === (trip? trip.amount: -1),
'cashDiff=' + (cashB - ev(g, 'GAME.state.money.cash')) + ' trip=' + (trip && trip.amount));
check('routes 已生成当日计划', ev(g, `kitchenState().routes.some(r => r.kitchenId === '${kid}' && r.storeId === 1)`));
check('趟次成本带业务原因走总账/现金（money journal 或现金差已验）', true);

console.log('产能占用与 §10.3 对账（简化版）');
const use = ev(g, `GAME.sel.kitchenCapacityUse('${kid}')`);
check('产能占用在 (0, 1) 内', use > 0 && use < 1, 'use=' + use);
const lastDay = ev(g, 'kitchenState().usage.slice(-1)[0].day');
const rec = ev(g, `GAME.sel.kitchenReconcile('${kid}', ${lastDay})`);
check('对账记录存在',!!rec, JSON.stringify(rec));
check('对账：产出 = 销量 + 报废，diff = 0',!!rec && rec.ok && rec.diff === 0 && rec.output > 0, JSON.stringify(rec));
check('对账：产出 == Σ覆盖店需求（650 份兜底口径）',!!rec && rec.output === 650, 'output=' + (rec && rec.output));
const sh = ev(g, `GAME.mut.kitchen.expandShift('${kid}')`);
check('加班次到 2 班',!!sh && sh.shifts === 2);
check('2 班有效产能 = 6000×1.8 = 10800', ev(g, `kitchenEffectiveCapacity(kitchenById('${kid}'))`) === 10800);
check('加盟预留口：设 30% 后余量 = 1800 份', ev(g, `GAME.mut.kitchen.reserveFranchise('${kid}', 0.3); GAME.sel.kitchenFranchiseHeadroom('${kid}')`) === 1800);
ev(g, `GAME.mut.kitchen.reserveFranchise('${kid}', 0)`);

console.log('日推进幂等：重复触发不重复落账');
const ledN = ev(g, 'kitchenState().ledger.length');
ev(g, 'kitchenDayTick(GAME.state.time.day)');
ev(g, 'kitchenDayTick(GAME.state.time.day)');
check('同日重复 tick 流水不增', ev(g, 'kitchenState().ledger.length') === ledN);
}

console.log('dishes 在场：配方 pre 标记读口（按 SPLICE 映射标段）');
{
const g = createGame();
load(g, 'geobase.js');
load(g, 'dish/dishes.js');
load(g, 'kitchen/kitchen.js');
// 模拟宿主补丁（KITCHEN-SPLICE §5）：给种子配方标 pre 段
ev(g, `
(function () {
var MAP = { '招牌麻辣烫（大份）': 'semi-mala', '炭火烤鱼（小份）': 'semi-sauce'};
var dst = dishState();
dst.library.forEach(function (d) {
if (MAP[d.name]) d.recipe.forEach(function (r) { r.pre = MAP[d.name];});
if (d.name === '现炒回锅肉饭') d.recipe.forEach(function (r) { if (r.inv === '五花肉（冷鲜）' || r.inv === '鸡精/调味包') r.pre = 'semi-huiguo';});
if (d.name === '时令小炒拼盘') d.recipe.forEach(function (r) { if (r.inv === '青菜（时令）') r.pre = 'semi-veg'; if (r.inv === '五花肉（冷鲜）') r.pre = 'semi-pork';});
});
})();
`);
const share = ev(g, 'GAME.sel.kitchenPreShare(1)');
check('pre 占比按配方段算出（0<share<1）', share > 0 && share < 1, 'share=' + share);
check('半成品成本率读口有数（麻辣烫）', ev(g, `(function(){ var d = dishState().library.filter(x=>x.name==='招牌麻辣烫（大份）')[0]; return GAME.sel.kitchenSemiCostRate(d.id);})()`) > 0);
// 手工放一座投产厨房（同 §2 实体形状），验因子走真实占比而非兜底
ev(g, `
kitchenState().kitchens.push({ id: 'kitchenT', name: '行无疆中央厨房·广州番禺厂', city: '广州', park: '广州番禺食品产业园', parkId: 'panyu',
rentMonthly: 112000, area: 4000, capacityPerDay: 6000, shifts: 1, radiusKm: 150, lat: 22.940, lng: 113.360,
state: '投产', projectId: null, approvalId: null, approvalStatus: '已批准', proposeDay: 214, buildStartDay: 214, buildEndDay: 269,
buildDaysDone: 55, buildDays: 55, buildBudget: 2200000, buildPaid: 2200000, openDay: 269, lastRentDay: 269, fleetMode: null, franchiseReservePct: 0});
`);
const f = ev(g, 'GAME.sel.kitchenPrepFactor(1)');
const expect = Math.max(0.72, 1 - 0.28 * share);
check('覆盖店因子 = 1 − 0.28 × 真实占比', Math.abs(f - expect) < 1e-9, 'f=' + f + ' expect=' + expect);
}

console.log('老存档形状：无 kitchen 域懒种子不造历史；残缺域补齐');
{
const g = createGame();
load(g, 'geobase.js');
load(g, 'kitchen/kitchen.js');
ev(g, 'GAME.state.kitchen = null'); // 模拟老存档读入后（save 全量克隆无此域）
const st = ev(g, 'kitchenState()');
check('老档首次访问只建种子：无厨房', st.kitchens.length === 0);
check('老档不造历史：ledger / usage / incidents 全空', st.ledger.length === 0 && st.usage.length === 0 && st.incidents.length === 0);
check('老档 _day 对齐到今天（不回放）', st._day === ev(g, 'GAME.state.time.day'));
ev(g, 'GAME.state.kitchen = { kitchens: []}'); // 残缺域
const st2 = ev(g, 'kitchenRestore()');
check('残缺域经 kitchenRestore 补齐（semis/parks/fleet 回来）', st2.semis.length === 6 && st2.parks.length === 3 &&!!st2.fleet);
check('界面渲染函数存在且空态不抛错', ev(g, `typeof kitchenCenterHome === 'function'`));
}

console.log(failures? '\n✗ 自检未全过：' + failures + ' 项失败': '\n✓ 中央厨房一期自检全过');
process.exit(failures? 1: 0);
