/* 体积实测：seed 一份完整 twin 状态量字节数，对照 localStorage 5MB 上限，
 * 再叠加一份合成的典型游戏 G（方法见下）看总量，并实测 compact 前后对比。
 * 用法：cd ~/workspace/game-dev/sandbox && node measure-twinsave.mjs
 * 典型 G 的合成方法（非真实存档，估算用）：
 *   defaultState() 从 ~/workspace/game-repo/index.html 原样抽出求值
 *   （纯字面量，无外部引用）；再叠加 8 家门店（字段按 createStoreObj，
 *   每家 recentDays 30 条 + 员工 10 人 + 评价 5 条）、logs 50 条、
 *   history 60 条、financialMarket 20 只股票（kline 60 点 / intraday 8 点 /
 *   news 5 条，按 compactSaveState 的上限取）、talentPool 12 人。
 * 打包体积按 saveGame 的实际形式算：
 *   '{"v":3,"sig":"<64 hex>","body":' + JSON.stringify(G) + '}'。
 */
import fs from 'node:fs';
import path from 'node:path';
import { createContext, runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const GAME_HTML = '/home/hatch/workspace/game-repo/index.html';
const LS_LIMIT = 5 * 1024 * 1024; // localStorage 约 5MB（按字节计）
const KB = n => (n / 1024).toFixed(1) + ' KB';
const MB = n => (n / 1024 / 1024).toFixed(2) + ' MB';

function dummyEl() {
  return {
    textContent: '', innerHTML: '', value: '',
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    style: {}, dataset: {},
    addEventListener() {}, removeEventListener() {},
    querySelector: () => dummyEl(), querySelectorAll: () => [],
    appendChild() {}, setAttribute() {}, getAttribute: () => null, click() {},
  };
}

function loadGameCtx() {
  const ctx = {
    console,
    gDay: 214, gMin: 630,
    toastTimer: null, hideToast: () => {}, toastMsg: () => {},
    fmt: n => '¥' + Math.round(n).toLocaleString(),
    $: () => dummyEl(),
    document: {
      getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
      addEventListener: () => {}, removeEventListener: () => {}, createElement: () => dummyEl(),
    },
    window: { MOCK: { stores: [] } },
    BIZ: {
      storesX: [{ id: 1, name: '天河城店', city: '广州', health: 80, revenue: 5200 }],
      pos: [], cand: { '投递': [], '面试': [], '录用': [], '入职': [] },
    },
    setTimeout: () => 0, clearTimeout: () => {},
    DICON: {}, ic: () => '',
    renderClock: () => {}, renderPlanList: () => {}, renderSection: () => {},
  };
  createContext(ctx);
  for (const f of ['store.js', 'hq.js', 'wb.js', 'talent.js', 'expand.js', 'appr.js', 'cross.js', 'proj.js', 'life.js', 'twinsave.js']) {
    runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), ctx, { filename: f });
  }
  return ctx;
}

function ev(ctx, code) { return runInContext(code, ctx); }

/* ---- 1) seed 一份完整 twin 状态，量体积 ---- */
const ctx = loadGameCtx();
ev(ctx, `globalThis.__G = { day: 214, cash: 265700, debt: 1800000, brandName: '行无疆', companyName: '行无疆餐饮管理有限公司', stores: [] };
  twinSaveSeed(__G);`);
const twinJson = ev(ctx, 'JSON.stringify(__G.twin)');
console.log('== 1) G.twin 体积（seed 后，第 214 天，188 名员工含 life 全量字段）==');
console.log('G.twin 总计：' + twinJson.length + ' 字节（' + KB(twinJson.length) + '），占 5MB 上限 ' + (twinJson.length / LS_LIMIT * 100).toFixed(2) + '%');
for (const sec of ['employees', 'approvals', 'held', 'projects', 'cross', 'eco', 'plans', 'depts', 'seq']) {
  console.log('  twin.' + sec + '：' + ev(ctx, `JSON.stringify(__G.twin.${sec}).length`) + ' 字节');
}
console.log('  员工数：' + ev(ctx, '__G.twin.employees.list.length') + '，审批数：' + ev(ctx, '__G.twin.approvals.length') +
  '，项目数：' + ev(ctx, '__G.twin.projects.length') + '，扩张计划：' + ev(ctx, '__G.twin.plans.length') + '，部门增量：' + ev(ctx, '__G.twin.depts.length'));
console.log('  单名员工平均：' + (ev(ctx, 'JSON.stringify(__G.twin.employees.list[0]).length')) + ' 字节（首名总监，含 rels ' +
  ev(ctx, '__G.twin.employees.list[0].rels.length') + ' 条）；rels 合计 ' + ev(ctx, '__G.twin.employees.list.reduce((n,e)=>n+e.rels.length,0)') + ' 条');

/* ---- 2) 确定性：第二份全新上下文同天种子，字节级一致 ---- */
const ctx2 = loadGameCtx();
ev(ctx2, `globalThis.__G2 = { day: 214, cash: 265700, debt: 1800000, brandName: '行无疆', companyName: '行无疆餐饮管理有限公司', stores: [] };
  twinSaveSeed(__G2);`);
const twinJson2 = ev(ctx2, 'JSON.stringify(__G2.twin)');
console.log('\n== 2) 确定性 ==');
console.log('两次种子 JSON 完全一致：' + (twinJson === twinJson2));

/* ---- 3) 典型游戏 G 合成 + 总量 ---- */
const html = fs.readFileSync(GAME_HTML, 'utf8');
const m = html.match(/function defaultState\(\) \{[\s\S]*?\n\}\n/);
if (!m) { console.error('未找到 defaultState'); process.exit(1); }
const dsCtx = {
  // defaultState 唯一的外部引用：AI_RIVALS（游戏 index.html:1600 原样复制）
  AI_RIVALS: [
    { id: 'r1', name: '瑞霸全国直营巨头', baseStores: 260, baseRev: 4200000 },
    { id: 'r2', name: '金拱门西式连锁', baseStores: 185, baseRev: 3600000 },
    { id: 'r3', name: '海捞家精品火锅', baseStores: 58, baseRev: 2200000 },
    { id: 'r4', name: '乡味鸡中式快餐', baseStores: 95, baseRev: 1900000 },
    { id: 'r5', name: '鲜味坊区域连锁', baseStores: 36, baseRev: 680000 },
  ],
};
createContext(dsCtx);
runInContext(m[0] + '\nglobalThis.__def = defaultState();', dsCtx);
const G = dsCtx.__def;
const baseBytes = JSON.stringify(G).length;
console.log('\n== 3) 典型游戏 G（合成估算）==');
console.log('defaultState() 空档：' + baseBytes + ' 字节（' + KB(baseBytes) + '）');

// 8 家门店：字段按 createStoreObj，recentDays 30 条、员工 10 人、评价 5 条
function synthStore(i, cityId, zoneId) {
  const st = {
    id: 'st_synth_' + i, name: '城市 ' + (i + 1) + '号店', zoneId, area: 120, renoId: 'standard',
    regionId: 'east', cityId, plotId: 'plot_' + i,
    shifts: { morning: 1, lunch: 3, dinner: 2, night: 1 }, openHour: 10,
    inventory: { fresh: 3800, dry: 2800, pack: 1400, bev: 1800, tea: 1400 },
    purchasePlan: { fresh: 3200, dry: 1200, pack: 700, bev: 900, tea: 700 },
    lastDay: { revenue: 8200, foodCost: 3100, wasteCost: 120, laborCost: 2400, rentCost: 900, utilCost: 300, platformFee: 600, promoCost: 200, deprCost: 150, netProfit: 1430, orders: 260, stockoutOrders: 2, badReviews: 1, queueDrop: 3, prepMinutes: 4.5, turnoverRate: 2.1, errorOrders: 0, overtimeHours: 0, overtimePay: 0, overtimeMult: 1.5, openHour: 10, otReason: '标准8h无加班', otCompOff: false, pingXiao: 0, renXiao: 0 },
    platforms: { meituan: { active: true, bid: 100, discountRate: 0.12 }, douyin: { active: false, bid: 0, discountRate: 0.2 }, dianping: { active: true, bid: 60, discountRate: 0.05 } },
    employees: [], recentDays: [], reviews: [],
    rating: 4.35, morale: 78, hygieneScore: 85, sopScore: 82, equipHealth: 90,
    open: true, closedForever: false, totalProfit: 120000, consecutiveProfitDays: 12,
  };
  for (let k = 0; k < 10; k++) st.employees.push({ id: 'e' + i + '_' + k, name: '员工' + k, roleId: 'cook', salary: 6500, loyalty: 70, fatigue: 30, skill: 60, tlHistory: [{ day: 200, text: '培训' }] });
  for (let d = 0; d < 30; d++) st.recentDays.push({ day: 185 + d, revenue: 8000 + d * 10, netProfit: 1400, orders: 250 });
  for (let r = 0; r < 5; r++) st.reviews.push({ day: 210, stars: 4, text: '味道不错，服务也可以，下次再来。' });
  return st;
}
G.stores = [0, 1, 2, 3, 4, 5, 6, 7].map(i => synthStore(i, ['shanghai', 'shanghai', 'guangzhou', 'shenzhen', 'beijing', 'hangzhou', 'shanghai', 'beijing'][i], ['office', 'commercial', 'cbd_mall', 'residential', 'hub', 'school', 'commercial', 'office'][i]));
G.day = 214; G.cash = 265700; G.debt = 1800000; G.started = true;
G.brandName = '行无疆'; G.companyName = '行无疆餐饮管理有限公司';
for (let i = 0; i < 50; i++) G.logs.push({ day: 200 + (i % 14), text: '经营日志第 ' + i + ' 条：今日营收正常，客流稳定。', kind: 'info' });
for (let i = 0; i < 60; i++) G.history.push({ day: 155 + i, rev: 64000, profit: 11000 });
G.talentPool = Array.from({ length: 12 }, (_, i) => ({ id: 'tp' + i, name: '候选人' + i, salary: 8000, ability: 70 }));
G.financialMarket = {
  stocks: Array.from({ length: 20 }, (_, i) => ({
    code: 'ST' + i, name: '股票' + i, price: 12.5,
    intraday: Array.from({ length: 8 }, (_, k) => ({ t: k, p: 12 + k * 0.1 })),
    kline: Array.from({ length: 60 }, (_, k) => ({ d: 155 + k, o: 12, h: 12.8, l: 11.9, c: 12.4, v: 120000 })),
    news: Array.from({ length: 5 }, (_, k) => ({ title: '公告' + k + '：业绩说明会纪要', day: 210 })),
  })),
  logs: Array.from({ length: 30 }, (_, i) => ({ day: 200 + i, text: '交易日志 ' + i })),
};
const gNoTwin = JSON.stringify(G).length;
console.log('合成 G（不含 twin）：' + gNoTwin + ' 字节（' + MB(gNoTwin) + '）');
G.twin = JSON.parse(twinJson);
const packed = (g) => '{"v":3,"sig":"' + 'a'.repeat(64) + '","body":' + JSON.stringify(g) + '}';
const totalNoCompact = packed(G).length;
console.log('打包存档（含 twin，未压缩）：' + totalNoCompact + ' 字节（' + MB(totalNoCompact) + '），占 5MB 上限 ' + (totalNoCompact / LS_LIMIT * 100).toFixed(1) + '%');
console.log('其中 twin 占比：' + (twinJson.length / totalNoCompact * 100).toFixed(1) + '%');

/* ---- 4) compact 实测：先把可再生字段填满，再压 ---- */
ev(ctx, `
// 把可再生字段填到上限，模拟跑了一段时间的档
__G.twin.eco.feed = Array.from({length: 40}, (_, i) => ({ day: 214, time: '10:30', dept: '运营管理中心', actor: '王建国', text: '企业动态第 ' + i + ' 条：门店经营情况汇总与复盘。', kind: '经营' }));
__G.twin.employees.list.forEach((e, i) => { e.memory = Array.from({length: 8}, (_, k) => ({ day: 200 + k, text: '记忆 ' + k + '：完成了重要工作事项。', kind: '工作' })); });
__G.twin.employees.flows = Array.from({length: 30}, (_, i) => ({ day: 200 + i, kind: '入职', text: '员工入职记录第 ' + i + ' 条' }));
__G.twin.eco.trend = { store: { name: '天河城店', id: 1 }, pct: 18, days: 3, handled: true };
__G.twin.eco.plans = [
  { id: 1, owner: 1, store: '天河城店', pct: 18, steps: ['a','b'], ix: 2, status: '已完成', kind: 'A', created: 200 },
  { id: 2, owner: 2, store: '天河城店', pct: 15, steps: ['a'], ix: 1, status: '进行中', kind: 'B', created: 213 },
  { id: 3, owner: 3, store: '天河城店', pct: 20, steps: ['a'], ix: 1, status: '已升级', kind: 'C', created: 205 },
];
__G.twin.approvals.forEach(a => { a.history = Array.from({length: 12}, (_, k) => ({ time: '第 200 天 10:00', who: '张三', action: '批准', opinion: '同意，意见内容 ' + k })); });
globalThis.__fullBytes = JSON.stringify(__G.twin).length;
globalThis.__c1 = twinSaveCompact(__G, false);
globalThis.__c1Bytes = JSON.stringify(__G.twin).length;
globalThis.__c2 = twinSaveCompact(__G, true);
globalThis.__c2Bytes = JSON.stringify(__G.twin).length;`);
console.log('\n== 4) compact 实测（可再生字段填满后）==');
console.log('填满后 twin：' + ev(ctx, '__fullBytes') + ' 字节（' + KB(ev(ctx, '__fullBytes')) + '）');
console.log('第 1 级后：' + ev(ctx, '__c1Bytes') + ' 字节，裁剪：' + ev(ctx, '__c1.applied.join("；")'));
console.log('第 2 级后：' + ev(ctx, '__c2Bytes') + ' 字节，裁剪：' + ev(ctx, '__c2.applied.join("；")'));
console.log('两级合计节省：' + (ev(ctx, '__fullBytes') - ev(ctx, '__c2Bytes')) + ' 字节（' +
  ((ev(ctx, '__fullBytes') - ev(ctx, '__c2Bytes')) / ev(ctx, '__fullBytes') * 100).toFixed(1) + '%）');

/* ---- 5) 压缩后 restore 仍可用 ---- */
const ctx3 = loadGameCtx();
const compactedTwin = ev(ctx, 'JSON.stringify(__G.twin)');
ev(ctx3, 'globalThis.__G3 = { day: 214, cash: 265700, debt: 1800000, brandName: "行无疆", companyName: "行无疆餐饮管理有限公司", stores: [] };');
ctx3.__twinJson = compactedTwin;
ev(ctx3, '__G3.twin = JSON.parse(__twinJson); twinSaveRestore(__G3);');
console.log('\n== 5) 压缩后 restore ==');
console.log('员工数：' + ev(ctx3, 'EMP.length') + '，审批数：' + ev(ctx3, 'APPR.length') +
  '，项目进度（首项目）：' + ev(ctx3, 'projPr(XPROJ2[0])') + '%，部门数：' + ev(ctx3, 'DEPTS.length') +
  '，feed 余量：' + ev(ctx3, 'LIFE.feed.length') + ' 条');
console.log('\n结论：' + (totalNoCompact < LS_LIMIT
  ? '未压缩总量已低于 5MB 上限，compact 仅作配额失败时的兜底，不常驻。'
  : '总量超限，保存路径必须常驻 compact（见汇报）。'));
