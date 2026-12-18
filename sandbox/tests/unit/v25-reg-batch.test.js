/* v2.5 监管类全量 + 批次污染 + save.js 入 BLOCKS：验收剧本 R1–R8 常驻测试。
 * 依据：sandbox/v25-scope.md §4（验收剧本）、v25-impl-notes.md §4（11 处偏离）。
 * 加载：newmods-harness（credit + bank + rivals + customers + capital + finance）
 * 再加 geobase + kitchen + crisis；R8 另加 sim + twinsave + save（只加载库部分，
 * 见 loadSaveLib 的注释）。
 *
 * 隔离说明（测试只驱动本批系统，不测随机触发）：抹黑触发关掉（smearDailyChance=0，
 * 同 v23）；食安/监管基线权重清零、投诉发酵阈值抬到 99——监管与批次苗头一律直调
 * raiseOmen / 台账预置，不靠概率撞；投诉发酵、劳资、抹黑系统不在本文件覆盖范围。
 * 种子结论（检测/应诉胜负/律师函）由 case id 预先定死：垫苗头调 seq 取到要的分支，
 * 用例内断言 case id，种子漂移时 loud 失败而不是静默跑错分支。
 * 已知偏离（实现笔记 §4，测试按实现口径断言，偏离点在注释与汇报里标出）：
 *  (a) 打假私了单动作即 L2 达标（规格 §1.7 公式另写需监管沟通，执行取 R2 为准）；
 *  (b) 一年内私了 ≥3 次打假权重 ×2 被阈值 1 钳制，无额外可观测效果，只断言计数；
 *  (c) 批次污染亮苗头是确定性触发（规格未给概率）；
 *  (f) 批次 L2 只封存不够质量线 30（封存 25），须再做声明等才止升；
 *  (h) 监管信号存续只看触发源，不看基线 0.01；
 * 另：v2.5 修复后批次污染苗头信号存续只看台账（crisisSignalAlive 批次分支），
 *  R5 已改回自然路径，无需额外卫生投诉即可成案。
 * 另：公共记录无自动到期流转（已知问题，留待后续版本）——R7 的回落经修复线走；
 *  v2.5 修复后履行标记由结案扣款真实写入（addPublic opts.fulfilled），不再状态直写。
 * 界面文案断言：本文件只断言 log/feed 文案中的游戏世界事实，不含架构术语。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CRISIS_SRC = fs.readFileSync(path.join(SB, 'crisis', 'crisis.js'), 'utf8');
const KITCHEN_SRC = fs.readFileSync(path.join(SB, 'kitchen', 'kitchen.js'), 'utf8');
const GEO_SRC = fs.readFileSync(path.join(SB, 'geobase.js'), 'utf8');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
const SAVE_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');
/* save.js 只加载库部分：末尾启动尾行是页面引导代码，在 vm 里加载即自启并以
 * 默认 storage（vm 里为 null）占住自动保存订阅，测试注入的 storage 再也绑不上
 * （save.test.js「自动保存」用例同款原因，见该文件注释）。 */
const SAVE_LIB_SRC = SAVE_SRC.split('/* v2.5：以下启动尾行')[0];

function newGame(day) {
  const g = createGameWithNewMods();
  runInContext(GEO_SRC, g, { filename: 'geobase.js' });
  runInContext(KITCHEN_SRC, g, { filename: 'kitchen.js' });
  runInContext(CRISIS_SRC, g, { filename: 'crisis.js' });
  ev(g, 'GAME_CASH = 20000000');
  ev(g, 'CRISIS_PARAMS.smearDailyChance = 0');
  ev(g, `CRISIS_PARAMS.baseWeight['食安'] = 0; CRISIS_PARAMS.baseWeight['监管'] = 0; CRISIS_PARAMS.complaintOpenCount = 99;`);
  if (day > 214) ev(g, 'GAME.mut.time.advanceDays(' + (day - 214) + ')');
  ev(g, 'GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;');
  return g;
}
function loadSaveLib(g) {
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  runInContext(TWIN_SRC, g, { filename: 'twinsave.js' });
  runInContext(SAVE_LIB_SRC, g, { filename: 'save.js' });
}
const adv = (g, n) => ev(g, 'GAME.mut.time.advanceDays(' + n + ')');
const dayOf = (g) => ev(g, 'GAME.state.time.day');
const j = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const caseById = (g, id) => j(g, `crisisState().active.find(x => x.id === '${id}')`);
const caseBySub = (g, sub) => j(g, `crisisState().active.find(x => x.sub === '${sub}' && x.state === '进行中')`);
const pubActive = (g) => j(g, 'GAME.sel.creditPublicActive()');
const tierOf = (g) => ev(g, 'GAME.sel.creditTier()');
function setTaxD(g) {
  ev(g, `GAME.mut.credit.record('纳税', '税务处罚', 'tax-v25-test', {})`);
  expect(ev(g, 'GAME.sel.creditTaxGrade()')).toBe('D');
}
function seedComplaints(g, storeId, kind, n) {
  const d = dayOf(g);
  ev(g, `for (var i = 0; i < ${n}; i++) custAddComplaint(${storeId}, '家庭', '${kind}', ${d});`);
}
function padOmens(g, n) {
  for (let i = 0; i < n; i++) ev(g, `GAME.mut.crisis.raiseOmen('劳资', { storeId: ${2 + i}, sub: '员工维权爆料' })`);
}
function raiseReg(g, sub, storeId) {
  const o = j(g, `GAME.mut.crisis.raiseOmen('监管', { storeId: ${storeId || 1}, sub: '${sub}' })`);
  expect(o).toBeTruthy();
  return o;
}
/* 监管案开局：直调苗头 → 5 天窗口到期自然成案（信号存续：市监靠纳税 D 级；
 * 消防靠验收临近；环保/打假靠 3 起未处理投诉——调用方先布好信号）。 */
function openRegCase(g, sub) {
  const o = raiseReg(g, sub);
  adv(g, 5);
  const c = caseBySub(g, sub);
  expect(c).toBeTruthy();
  expect(c.level).toBe(2);
  expect(c.kind).toBe('监管');
  return c;
}
/* 无处置升到 4 级：L2 窗口 2 天 → L3，L3 窗口 1 天 → L4。 */
function driveToL4(g, id) {
  adv(g, 2);
  expect(caseById(g, id).level).toBe(3);
  adv(g, 1);
  expect(caseById(g, id).level).toBe(4);
  return caseById(g, id);
}
/* 4 级结案动作：监管沟通 + 整改（L4 达标组合，质量 30+30=60 ≥ 50）。 */
function closeL4(g, id) {
  expect(ev(g, `GAME.mut.crisis.act('${id}', 'regulatorComm')`).ok).toBe(true);
  const r = ev(g, `GAME.mut.crisis.act('${id}', 'rectify')`);
  expect(r.ok).toBe(true);
  const c = caseById(g, id);
  expect(c.state).toBe('已结案');
  return c;
}
function fineExpect(g, id, lo, hi) {
  return Math.round(lo + ev(g, `crisisSeedRand(0, 'fine|' + '${id}')`) * (hi - lo));
}
function seedFireTask(g) {
  ev(g, 'seedProj()');
  const end = dayOf(g) + 7;
  ev(g, `XPROJ2[0].tasks.push({ name: '开业筹备与验收', dept: '拓展建设中心', owner: '刘志强', start: ${dayOf(g)}, end: ${end}, pr: 50 });`);
}
function seedBatch(g) {
  ev(g, `kitchenState().batches.push(
    { id: 'LOT-20261203-顺德01-001', kind: 'LOT', ingredient: '五花肉（冷鲜）', supplier: '顺德食材供应', qty: 100, leftQty: 100, day: 251, qa: '不合格', expiresDay: 281, status: '正常', storeId: null },
    { id: 'PROC-20261203-K1-001', kind: 'PROC', lots: ['LOT-20261203-顺德01-001'], sku: 'semi-pork', qty: 50, leftQty: 50, day: 251, expiresDay: 254, status: '正常', deliveries: [{ storeId: 1, qty: 20, day: 251 }, { storeId: 2, qty: 15, day: 251 }] }
  );`);
}

/* ================= R1 · 市监突击 → 处罚落账 → credit 读数变化 ================= */

test('R1 市监：苗头挂法律类 → 不处置升 4 级结案 → 罚款扣款 + 落账 食品安全处罚/严重/180天 → 首条公示 1 档', () => {
  const g = newGame(251);
  setTaxD(g);
  const omen = raiseReg(g, '市监突击检查');
  expect(omen.id).toBe('OM1');
  const warn = j(g, `crisisWarnEntry(crisisState().omens.find(o => o.id === 'OM1'), false)`);
  expect(warn.cat).toBe('法律');
  expect(warn.dept).toBe('法务合规中心');
  const c0 = openRegCase(g, '市监突击检查');
  expect(c0.id).toBe('CX2');
  expect(c0.storeId).toBe(1);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const c = driveToL4(g, c0.id);
  expect(c.level).toBe(4);
  const closed = closeL4(g, c.id);
  expect(closed.finePaid).toBe(true);
  expect(closed.fineAmount).toBeGreaterThanOrEqual(20000);
  expect(closed.fineAmount).toBeLessThanOrEqual(100000);
  expect(closed.fineAmount).toBe(fineExpect(g, c.id, 20000, 100000));
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - closed.fineAmount);
  expect(closed.creditFiled).toBe(true);
  expect(closed.creditRef).toBeTruthy();
  const pub = j(g, `GAME.state.credit.public.find(p => p.id === '${closed.creditRef}')`);
  expect(pub.kind).toBe('食品安全处罚');
  expect(pub.level).toBe('严重');
  expect(pub.status).toBe('公示中');
  expect(pub.publicUntil).toBe(closed.closedDay + 180);
  const led = j(g, `GAME.state.credit.ledger.filter(e => e.cat === '公共' && e.ref === '${closed.creditRef}')`);
  expect(led.length).toBe(1);
  expect(led[0].kind).toBe('食品安全处罚');
  expect(led[0].level).toBe('严重');
  expect(led[0].amount).toBe(closed.fineAmount);
  expect(ev(g, `crisisState().log.some(l => l.text.indexOf('处罚已记入信用记录') >= 0)`)).toBe(true);
  adv(g, 1); // 日界重算梯度
  expect(tierOf(g)).toBe(1);
  const rep = j(g, 'GAME.sel.creditReport()');
  expect(rep.basic.tier).toBe(1);
  expect(rep.publicInfo.active.some(p => p.id === closed.creditRef)).toBe(true);
});

/* ================= R2 · 打假私了分支 ================= */

test('R2 打假私了：单动作止升结案，信用不落账，留「被打假成功」痕；一年内 3 次私了后打假计数 3', () => {
  const g = newGame(251);
  const settleOnce = (omenDay) => {
    seedComplaints(g, 1, '宣传不符投诉', 3);
    const c0 = openRegCase(g, '职业打假');
    const cash0 = ev(g, 'GAME.state.money.cash');
    const pubBefore = pubActive(g).length;
    const tierBefore = tierOf(g);
    const r = ev(g, `GAME.mut.crisis.act('${c0.id}', 'fakeSettle')`);
    expect(r.ok).toBe(true);
    expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 20000);
    const c = caseById(g, c0.id);
    expect(c.fakeSettled).toBe(true);
    expect(c.level).toBe(1); // 偏离 (a)：私了成功即视为 L2 达标，单动作压回 1 级观察
    expect(c.observing).toBe(true);
    expect(pubActive(g).length).toBe(pubBefore); // 信用不落账
    expect(tierOf(g)).toBe(tierBefore);
    expect(ev(g, `GAME.state.credit.ledger.some(e => e.cat === '公共' && e.kind === '广告处罚')`)).toBe(false);
    expect(ev(g, `crisisState().log.some(l => l.text.indexOf('被打假成功') >= 0)`)).toBe(true);
    adv(g, 3); // 观察期满平息
    expect(caseById(g, c0.id).state).toBe('已平息');
    return c0.id;
  };
  settleOnce(251);
  expect(j(g, 'crisisState().counters.fakeSettleDays')).toHaveLength(1);
  // 再私了两次（每次成案日间隔 30 天，避开「一般危机 30 天 ≤2」的频率闸门）
  adv(g, 22); // 到 281
  settleOnce(281);
  adv(g, 22); // 到 311
  settleOnce(311);
  expect(j(g, 'crisisState().counters.fakeSettleDays')).toHaveLength(3);
  // 权重 ×2 断言：阈值权重已为 1，×2 后钳制仍为 1（偏离 (b)），只断言计数与权重值
  seedComplaints(g, 1, '宣传不符投诉', 3);
  const w = j(g, `crisisSignalWeights(crisisStoreById(1), GAME.state.time.day)`);
  expect(w._detail.reg.fakeSettleCount).toBe(3);
  expect(w._detail.reg.fakeN).toBe(3);
  expect(w['监管']).toBe(1);
});

/* ================= R3 · 打假应诉分支（胜 / 败） ================= */

test('R3 打假应诉胜诉：7 天内不升级，期满胜诉免索赔、无公示、结案', () => {
  const g = newGame(251);
  seedComplaints(g, 1, '宣传不符投诉', 3);
  const c0 = openRegCase(g, '职业打假');
  expect(c0.id).toBe('CX2'); // CX2 的应诉种子 0.446 < 0.5 → 胜
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = ev(g, `GAME.mut.crisis.act('${c0.id}', 'fakeLitigate')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 20000);
  expect(caseById(g, c0.id).litigateUntil).toBe(256 + 7);
  adv(g, 3); // 259：等待期内不升级
  let c = caseById(g, c0.id);
  expect(c.level).toBe(2);
  expect(c.state).toBe('进行中');
  adv(g, 4); // 263：期满结算
  c = caseById(g, c0.id);
  expect(c.litigateWon).toBe(true);
  expect(c.litigateResolved).toBe(true);
  expect(c.state).toBe('已平息');
  expect(pubActive(g)).toHaveLength(0); // 免索赔，信用不落账
  expect(tierOf(g)).toBe(0);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 20000); // 只花了应诉费
  expect(ev(g, `crisisState().log.some(l => l.text.indexOf('打假的官司打赢了') >= 0)`)).toBe(true);
  expect(ev(g, `LIFE.feed.some(f => f.text.indexOf('打假的官司打赢了') >= 0)`)).toBe(true);
});

test('R3 打假应诉败诉：期满按索赔定额扣款 + 落账 广告处罚/一般/90天，梯度 1 档', () => {
  const g = newGame(251);
  padOmens(g, 4); // 垫 4 条苗头，取 CX6：应诉种子 0.799 ≥ 0.5 → 败
  seedComplaints(g, 1, '宣传不符投诉', 3);
  const c0 = openRegCase(g, '职业打假');
  expect(c0.id).toBe('CX6');
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, `GAME.mut.crisis.act('${c0.id}', 'fakeLitigate')`).ok).toBe(true);
  adv(g, 7); // 263：期满结算（败诉后案件继续，L2 组合未达标升 3 级）
  const c = caseById(g, c0.id);
  expect(c.litigateLost).toBe(true);
  expect(c.fineAmount).toBeGreaterThanOrEqual(10000);
  expect(c.fineAmount).toBeLessThanOrEqual(30000);
  expect(c.fineAmount).toBe(fineExpect(g, c0.id, 10000, 30000));
  expect(c.finePaid).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 20000 - c.fineAmount);
  expect(c.creditFiled).toBe(true);
  const pub = j(g, `GAME.state.credit.public.find(p => p.id === '${c.creditRef}')`);
  expect(pub.kind).toBe('广告处罚');
  expect(pub.level).toBe('一般');
  expect(pub.status).toBe('公示中');
  expect(pub.publicUntil).toBe(263 + 90);
  adv(g, 1);
  expect(tierOf(g)).toBe(1);
});

/* ================= R4 · 消防 / 环保罚款量级 ================= */

test('R4 消防 + 环保：罚款各 ∈ [5000,30000]，kind/公示期分明，第二条公示 → 2 档', () => {
  const g = newGame(251);
  // 消防：验收临近（任务 end 在苗头窗口内）→ 信号存续
  seedFireTask(g);
  const fire = openRegCase(g, '消防检查');
  const fireCash0 = ev(g, 'GAME.state.money.cash');
  driveToL4(g, fire.id);
  const fireClosed = closeL4(g, fire.id);
  expect(fireClosed.fineAmount).toBeGreaterThanOrEqual(5000);
  expect(fireClosed.fineAmount).toBeLessThanOrEqual(30000);
  expect(fireClosed.fineAmount).toBe(fineExpect(g, fire.id, 5000, 30000));
  expect(ev(g, 'GAME.state.money.cash')).toBe(fireCash0 - fireClosed.fineAmount);
  const firePub = j(g, `GAME.state.credit.public.find(p => p.id === '${fireClosed.creditRef}')`);
  expect(firePub.kind).toBe('消防/安全处罚');
  expect(firePub.level).toBe('一般');
  expect(firePub.publicUntil).toBe(fireClosed.closedDay + 90);
  adv(g, 1);
  expect(tierOf(g)).toBe(1);
  // 环保：3 起油烟投诉 → 信号存续；重大频率闸门（60 天 ≤1）会把 L3 升级拦到 318 天
  seedComplaints(g, 1, '油烟投诉', 3);
  const env = openRegCase(g, '环保油烟');
  let guard = 0;
  while (caseBySub(g, '环保油烟').level === 2 && guard++ < 70) adv(g, 1);
  const envL3 = caseBySub(g, '环保油烟');
  expect(envL3.level).toBe(3);
  expect(dayOf(g) - 258).toBeGreaterThanOrEqual(60); // 消防案升 3 级之日 258 起满 60 天
  adv(g, 1);
  expect(caseBySub(g, '环保油烟').level).toBe(4);
  const envClosed = closeL4(g, env.id);
  expect(envClosed.fineAmount).toBeGreaterThanOrEqual(5000);
  expect(envClosed.fineAmount).toBeLessThanOrEqual(30000);
  expect(envClosed.fineAmount).toBe(fineExpect(g, env.id, 5000, 30000));
  const envPub = j(g, `GAME.state.credit.public.find(p => p.id === '${envClosed.creditRef}')`);
  expect(envPub.kind).toBe('环保处罚');
  expect(envPub.level).toBe('一般');
  expect(envPub.publicUntil).toBe(envClosed.closedDay + 90);
  adv(g, 1);
  expect(pubActive(g)).toHaveLength(2);
  expect(tierOf(g)).toBe(2); // 第二条公示 → 2 档
});

/* ================= R5 · 批次剧本 ================= */

test('R5 批次污染（检出）：圈定清单与台账一致 → 检测检出 → 封存 → 召回止升，损失 = 批值 ×1.08', () => {
  const g = newGame(251);
  seedBatch(g);
  adv(g, 1); // 252：批次污染苗头亮起（确定性触发）
  const omen = j(g, `crisisState().omens.find(o => !o.resolved && o.sub === '批次污染')`);
  expect(omen).toBeTruthy();
  expect(omen.id).toBe('OM1');
  expect(omen.sourceRef).toBe('LOT-20261203-顺德01-001');
  expect(omen.storeId).toBe(1);
  // v2.5 修复 · 自然路径：批次苗头信号存续只看台账（LOT-A 仍不合格未处置），
  // 无需额外卫生投诉，5 天窗口到期即成案 L2
  adv(g, 5); // 257：成案 L2
  const c0 = caseBySub(g, '批次污染');
  expect(c0).toBeTruthy();
  expect(c0.id).toBe('CX2'); // CX2 的检测种子 0.778 ≥ 0.5 → 检出
  expect(c0.testResult).toBe('检出');
  expect(c0.sourceRef).toBe('LOT-20261203-顺德01-001');
  // ① 圈定清单与台账一致：门店 {S1, S2}，S3 不在；菜品与 PROC-P 的 sku 映射一致
  const trace = j(g, `GAME.sel.kitchenBatchTrace('LOT-20261203-顺德01-001')`);
  expect(trace.lots).toEqual(['LOT-20261203-顺德01-001']);
  expect(trace.procs).toEqual(['PROC-20261203-K1-001']);
  expect(trace.stores).toEqual([{ storeId: 1, qty: 20 }, { storeId: 2, qty: 15 }]);
  expect(trace.dishes).toEqual(['时令小炒拼盘']);
  expect(trace.dishIds).toEqual(['dish5']);
  // 升 3 级再处置（L3 达标线：声明 + 调查 + 封存 + 召回）
  adv(g, 2); // 259：L3
  expect(caseBySub(g, '批次污染').level).toBe(3);
  expect(ev(g, `GAME.mut.crisis.act('${c0.id}', 'statement')`).ok).toBe(true);
  expect(ev(g, `GAME.mut.crisis.act('${c0.id}', 'investigation')`).ok).toBe(true);
  const heatBefore = caseById(g, c0.id).heat;
  expect(ev(g, `GAME.mut.crisis.act('${c0.id}', 'thirdTest')`).ok).toBe(true);
  expect(caseById(g, c0.id).heat).toBe(heatBefore + 5); // 检出 heat +5
  // ② 封存：目标批次封存，相关菜品按缺料口径停售；供应链无权解封
  expect(ev(g, `GAME.mut.crisis.act('${c0.id}', 'batchSeal')`).ok).toBe(true);
  expect(caseById(g, c0.id).batchSealed).toBe(true);
  const lot = j(g, `kitchenBatchById('LOT-20261203-顺德01-001')`);
  expect(lot.status).toBe('封存');
  // v2.5 修复 · 级联封存：一次 batchSeal 封 LOT-A 的同时，含该 LOT 的 PROC-P 一并封存（规格 R5 ②）
  expect(j(g, `kitchenBatchById('PROC-20261203-K1-001')`).status).toBe('封存');
  expect(ev(g, `GAME.mut.kitchen.unsealBatch('LOT-20261203-顺德01-001', { by: 'supply' })`).ok).toBe(false);
  const dishes = j(g, 'GAME.state.dishes');
  expect(dishes._soldout['dish5']).toBe(true);
  expect(dishes._soldoutCause['dish5']).toBe('批次封存');
  // ③ 召回：损失 = 报废批值 ×1.08，现算扣款，台账记 recall 流水
  const lotU = ev(g, `kitchenBatchUnitPrice(kitchenBatchById('LOT-20261203-顺德01-001'), 259)`);
  const procU = ev(g, `kitchenBatchUnitPrice(kitchenBatchById('PROC-20261203-K1-001'), 259)`);
  const value = Math.round(100 * lotU) + Math.round(50 * procU);
  expect(value).toBeGreaterThan(0);
  const loss = value + Math.round(value * 0.08);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, `GAME.mut.crisis.act('${c0.id}', 'batchRecall')`).ok).toBe(true);
  const c = caseById(g, c0.id);
  expect(c.recallDone).toBe(true);
  expect(c.recallLoss).toBe(loss);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - loss);
  const rec = j(g, `kitchenState().recalls.find(r => r.batchId === 'LOT-20261203-顺德01-001')`);
  expect(rec).toBeTruthy();
  expect(rec.scrappedValue).toBe(value);
  expect(rec.reverseFee).toBe(Math.round(value * 0.08));
  expect(j(g, `kitchenBatchById('LOT-20261203-顺德01-001')`).status).toBe('销毁');
  expect(j(g, `kitchenBatchById('PROC-20261203-K1-001')`).status).toBe('销毁');
  expect(j(g, `kitchenBatchById('LOT-20261203-顺德01-001')`).leftQty).toBe(0);
  // ④ 召回处置止升：L3 达标线含封存 + 召回 → 已平息；⑥ 涉事菜仍停售，未涉事菜不受影响
  expect(c.state).toBe('已平息');
  expect(j(g, 'GAME.state.dishes._soldout')['dish5']).toBe(true);
  expect(j(g, 'GAME.state.dishes._soldoutCause')['dish5']).toBe('批次封存');
  const otherId = ev(g, `GAME.state.dishes.library.find(d => d.name === '炭火烤鱼（小份）').id`);
  expect(j(g, 'GAME.state.dishes._soldoutCause')[otherId] || '').not.toBe('批次封存');
});

test('R5 批次污染（未检出）：heat −30，批次 qa 回写「合格」，不自动解封', () => {
  const g = newGame(251);
  padOmens(g, 3); // 垫 3 条苗头，取 CX5：检测种子 0.246 < 0.5 → 未检出
  seedBatch(g);
  adv(g, 1);
  const omen = j(g, `crisisState().omens.find(o => !o.resolved && o.sub === '批次污染')`);
  expect(omen).toBeTruthy();
  // v2.5 修复 · 自然路径：无需额外卫生投诉，窗口到期即成案
  adv(g, 5);
  const c0 = caseBySub(g, '批次污染');
  expect(c0).toBeTruthy();
  expect(c0.id).toBe('CX5');
  expect(c0.testResult).toBe('未检出');
  const heatBefore = c0.heat;
  expect(ev(g, `GAME.mut.crisis.act('${c0.id}', 'thirdTest')`).ok).toBe(true);
  expect(caseById(g, c0.id).heat).toBe(Math.max(0, heatBefore - 30)); // 未检出最强澄清
  expect(j(g, `kitchenBatchById('LOT-20261203-顺德01-001')`).qa).toBe('合格');
  expect(j(g, `kitchenBatchById('LOT-20261203-顺德01-001')`).status).toBe('正常'); // 不自动解封
  expect(caseById(g, c0.id).recallDone).toBe(false);
});

test('R5 封存级联（PROC 只封自身）：封 PROC-P 时 LOT-A 保持正常', () => {
  const g = newGame(251);
  seedBatch(g);
  const r = ev(g, `GAME.mut.kitchen.sealBatch('PROC-20261203-K1-001', { by: 'qa' })`);
  expect(r.ok).toBe(true);
  expect(j(g, `kitchenBatchById('PROC-20261203-K1-001')`).status).toBe('封存');
  expect(j(g, `kitchenBatchById('LOT-20261203-顺德01-001')`).status).toBe('正常');
  expect(j(g, `kitchenBatchById('LOT-20261203-顺德01-001')`).qa).toBe('不合格'); // LOT 未动，仍可触发批次苗头
});

/* ================= R6 · 种子确定性 ================= */

function runDeterminismScript(g) {
  setTaxD(g);
  const m = openRegCase(g, '市监突击检查');
  driveToL4(g, m.id);
  closeL4(g, m.id);
  seedComplaints(g, 1, '宣传不符投诉', 3);
  const f = openRegCase(g, '职业打假'); // CX4：应诉种子 0.251 → 胜
  expect(ev(g, `GAME.mut.crisis.act('${f.id}', 'fakeLitigate')`).ok).toBe(true);
  adv(g, 7);
  const fc = caseById(g, f.id);
  expect(fc.litigateWon).toBe(true);
  return JSON.parse(ev(g, `JSON.stringify({
    day: GAME.state.time.day,
    cash: GAME.state.money.cash,
    tier: GAME.sel.creditTier(),
    cases: crisisState().active.map(c => ({ id: c.id, kind: c.kind, sub: c.sub, level: c.level, state: c.state, fineAmount: c.fineAmount, creditRef: c.creditRef || '' })),
    public: GAME.sel.creditPublicActive().map(p => ({ id: p.id, kind: p.kind, level: p.level, status: p.status, publicUntil: p.publicUntil })),
    ledgerPub: GAME.state.credit.ledger.filter(e => e.cat === '公共').map(e => ({ kind: e.kind, ref: e.ref, level: e.level, amount: e.amount || 0 }))
  })`));
}

test('R6 种子确定性：同一 fixture 两次运行，苗头/case id、罚款额、落账条目、梯度逐项相等', () => {
  const snap1 = runDeterminismScript(newGame(251));
  const snap2 = runDeterminismScript(newGame(251));
  expect(snap2).toEqual(snap1);
  expect(snap1.cases.map(c => c.id)).toEqual(['CX2', 'CX4']);
  expect(snap1.public).toHaveLength(1);
  expect(snap1.public[0].kind).toBe('食品安全处罚');
  expect(snap1.tier).toBe(1);
});

/* ================= R7 · 梯度联动与回落（含修复线与再犯翻倍） ================= */

test('R7 梯度：90 天内两条监管处罚 → 2 档；修复后观察期回落 1 档 → 0；90 天内再犯同类公示期翻倍', () => {
  const g = newGame(251);
  // 第一条：消防（一般，90 天），258 升 3 级、259 结案
  seedFireTask(g);
  const fire = openRegCase(g, '消防检查');
  driveToL4(g, fire.id);
  const fireClosed = closeL4(g, fire.id);
  const firePub = j(g, `GAME.state.credit.public.find(p => p.id === '${fireClosed.creditRef}')`);
  expect(firePub.publicUntil).toBe(fireClosed.closedDay + 90);
  adv(g, 1);
  expect(tierOf(g)).toBe(1);
  // 第二条：打假应诉败诉（一般，90 天）——垫 2 条苗头取 CX6（败诉种子 0.799）
  padOmens(g, 2);
  seedComplaints(g, 1, '宣传不符投诉', 3);
  const fake = openRegCase(g, '职业打假');
  expect(fake.id).toBe('CX6');
  expect(ev(g, `GAME.mut.crisis.act('${fake.id}', 'fakeLitigate')`).ok).toBe(true);
  adv(g, 7); // 272：败诉落账
  const fc = caseById(g, fake.id);
  expect(fc.litigateLost).toBe(true);
  const fakePub = j(g, `GAME.state.credit.public.find(p => p.id === '${fc.creditRef}')`);
  expect(fakePub.kind).toBe('广告处罚');
  expect(fakePub.publicUntil).toBe(272 + 90);
  adv(g, 1);
  expect(pubActive(g)).toHaveLength(2);
  expect(tierOf(g)).toBe(2);
  // 公示期满自动流转（v2.16）：两条均已履行（fulfilled），到期日翻转撤下公示
  adv(g, 90); // 363：两条均已过 publicUntil（349 / 362）
  expect(pubActive(g)).toHaveLength(0);
  expect(tierOf(g)).toBe(1); // 原 2 档 → 30 天观察期，_observeUntil === 393
  expect(j(g, 'GAME.state.credit._observeUntil')).toBe(393);
  // 修复线：v2.5 修复 · 真实路径——结案扣款时 public 记录已记 fulfilled 标记
  // （罚款已缴），不再状态直写；公示期满后申请修复 → 审核 10 天 → 已修复
  expect(j(g, `GAME.state.credit.public.find(p => p.id === '${fireClosed.creditRef}')`).fulfilled).toBe(true);
  expect(j(g, `GAME.state.credit.public.find(p => p.id === '${fc.creditRef}')`).fulfilled).toBe(true);
  expect(j(g, `GAME.state.credit.public.find(p => p.id === '${fireClosed.creditRef}')`).status).toBe('已履行');
  const r1 = ev(g, `GAME.mut.credit.applyRepair('${fireClosed.creditRef}')`);
  const r2 = ev(g, `GAME.mut.credit.applyRepair('${fc.creditRef}')`);
  expect(r1).toBeTruthy();
  expect(r2).toBeTruthy();
  expect(tierOf(g)).toBe(1); // 缓存仍为 363 日界的观察期 1 档；修复审核中要到下一日界重算才计入梯度（见 v216 C5）
  adv(g, 10); // 373：审核通过
  expect(j(g, `GAME.state.credit.public.find(p => p.id === '${fireClosed.creditRef}')`).status).toBe('已修复');
  expect(j(g, `GAME.state.credit.public.find(p => p.id === '${fc.creditRef}')`).status).toBe('已修复');
  expect(pubActive(g)).toHaveLength(0);
  expect(tierOf(g)).toBe(1); // 2 档结清后 30 天观察 → 1 档
  adv(g, 30); // 403：观察期满
  expect(tierOf(g)).toBe(0);
  // 修复后 90 天内再犯同类 → 公示期翻倍（90 → 180）
  const rep = j(g, `GAME.mut.credit.addPublic('广告处罚', '再犯测试', { level: '一般' })`);
  expect(rep.publicUntil).toBe(403 + 180);
  adv(g, 1);
  expect(tierOf(g)).toBe(1);
});

/* ================= 裁决 1(b) · 读档宽限内外的梯度语义 ================= */

test('裁决 1(b)：宽限期内结案的处罚期满后不进梯度（公示仍可见），宽限期外结案的处罚正常进梯度', () => {
  // 宽限期内：读档后 7 天宽限内落账 → _neverTier，宽限期满后梯度仍 0，公示仍可见
  const g1 = newGame(251);
  ev(g1, 'creditRestore()'); // 模拟读档：graceUntil = 251 + 7 = 258
  const rec1 = j(g1, `GAME.mut.credit.addPublic('食品安全处罚', '宽限内处罚', { level: '严重' })`);
  expect(rec1._noTier).toBe(true);
  expect(rec1._neverTier).toBe(true);
  expect(rec1.publicUntil).toBe(251 + 180);
  const led1 = j(g1, `GAME.state.credit.ledger.filter(e => e.cat === '公共' && e.ref === '${rec1.id}')`);
  expect(led1.length).toBe(1);
  expect(led1[0].level).toBe('提示'); // 宽限内负面事实只记提示级
  adv(g1, 39); // 290：宽限期满后 30 多天
  expect(tierOf(g1)).toBe(0);
  expect(pubActive(g1).some(p => p.id === rec1.id)).toBe(true); // 公示仍可见
  // 宽限期外：同一天落账 → 正常进梯度
  const g2 = newGame(251);
  const rec2 = j(g2, `GAME.mut.credit.addPublic('食品安全处罚', '宽限期外处罚', { level: '严重' })`);
  expect(rec2._noTier || false).toBe(false);
  adv(g2, 1);
  expect(tierOf(g2)).toBe(1);
  expect(pubActive(g2).some(p => p.id === rec2.id)).toBe(true);
});

/* ================= R8 · save.js 与老档 ================= */

test('R8 save.js 老档恢复：v2.4 导出档读入 v2.26，进行中危机按剩余天数恢复、无 byCity 重建、版本 v2.26、格式仍 1', () => {
  // —— 上下文 A：造一份 v2.4 口径的导出档（进行中 L3 危机 + 空台账）——
  const a = newGame(251);
  loadSaveLib(a);
  setTaxD(a);
  const m = openRegCase(a, '市监突击检查');
  adv(a, 2); // 258：刚升 L3，窗口至 259（L3 窗口只有 1 天，次日即到期）
  const caseBefore = caseById(a, m.id);
  expect(caseBefore.level).toBe(3);
  expect(caseBefore.state).toBe('进行中');
  expect(caseBefore.deadlineDay).toBe(259);
  expect(ev(a, 'GAME.state.kitchen.batches.length')).toBe(0);
  const snapBefore = JSON.parse(ev(a, `JSON.stringify({
    day: GAME.state.time.day, cash: GAME.state.money.cash,
    total: GAME.state.stores.total, gz: GAME.state.stores.gz,
    tier: GAME.sel.creditTier(), taxGrade: GAME.sel.creditTaxGrade(),
    batches: GAME.state.kitchen.batches.length,
    crisis: crisisState().active.map(c => ({ id: c.id, kind: c.kind, sub: c.sub, level: c.level, state: c.state, deadlineDay: c.deadlineDay }))
  })`));
  // 内存 storage：Node 侧闭包，不用 this，跨 realm 调用安全（save.test.js 同款）
  const stA = (() => {
    const m = {};
    return {
      _map: m,
      getItem(k) { return k in m ? m[k] : null; },
      setItem(k, v) { m[k] = String(v); },
      removeItem(k) { delete m[k]; },
    };
  })();
  put(a, '__st', stA);
  ev(a, `twinSaveBoot(__st); globalThis.__w = twinSaveNow(__st);`);
  expect(ev(a, '__w.ok')).toBe(true);
  const raw = JSON.parse(stA._map['twin_save_v1']);
  expect(raw.format).toBe(1);
  expect(raw.gameVersion).toMatch(/^v\d+\.\d{2}$/); // 版本断言跟常量走
  expect(raw.savedDay).toBe(258);
  // 降级为 v2.4 导出档：版本号改回 v2.4，删掉 v2.4 才有的 byCity（老档口径）
  raw.gameVersion = 'v2.4';
  delete raw.game.stores.byCity;
  const fixtureRaw = JSON.stringify(raw);
  // —— 上下文 B：新局读入老档 ——
  const b = newGame(214);
  loadSaveLib(b);
  put(b, '__raw', fixtureRaw);
  ev(b, `globalThis.__toasts = [];
    globalThis.toastMsg = function (m) { globalThis.__toasts.push(m); };
    globalThis.__st = {
      getItem: function (k) { return globalThis.__raw; },
      setItem: function (k, v) { globalThis.__raw = String(v); },
      removeItem: function (k) { globalThis.__raw = null; }
    };`);
  ev(b, `globalThis.__r = twinSaveBoot(__st);`);
  expect(ev(b, '__r.ok')).toBe(true);
  expect(ev(b, '__r.restored')).toBe(true);
  expect(ev(b, '__r.format')).toBe(1);
  expect(ev(b, 'TWIN_SAVE_FORMAT')).toBe(1);
  expect(ev(b, 'TWIN_GAME_VERSION')).toMatch(/^v\d+\.\d{2}$/); // 版本断言跟常量走
  // ① 进行中危机窗口按剩余天数恢复，不立即判到期
  const caseAfter = caseById(b, m.id);
  expect(caseAfter).toBeTruthy();
  expect(caseAfter.level).toBe(3);
  expect(caseAfter.state).toBe('进行中');
  expect(caseAfter.deadlineDay).toBe(259);
  // ② 台账缺字段补空，不报错；无 byCity 按门店表重建
  expect(ev(b, 'GAME.state.kitchen.batches.length')).toBe(0);
  expect(ev(b, 'Array.isArray(GAME.state.kitchen.recalls)')).toBe(true);
  expect(ev(b, 'GAME.state.stores.byCity && typeof GAME.state.stores.byCity === "object"')).toBe(true);
  expect(ev(b, 'GAME.state.stores.gz')).toBe(8);
  // ⑤ 恢复后逐域数值与恢复前一致
  const snapAfter = JSON.parse(ev(b, `JSON.stringify({
    day: GAME.state.time.day, cash: GAME.state.money.cash,
    total: GAME.state.stores.total, gz: GAME.state.stores.gz,
    tier: GAME.sel.creditTier(), taxGrade: GAME.sel.creditTaxGrade(),
    batches: GAME.state.kitchen.batches.length,
    crisis: crisisState().active.map(c => ({ id: c.id, kind: c.kind, sub: c.sub, level: c.level, state: c.state, deadlineDay: c.deadlineDay }))
  })`));
  expect(snapAfter).toEqual(snapBefore);
  // ③ 版本显示 v2.26、手动保存 toast 为「· v2.26」；④ 格式仍为 1
  ev(b, `globalThis.__w2 = twinSaveManual(__st);`);
  expect(ev(b, '__w2.ok')).toBe(true);
  expect(ev(b, '__w2.gameVersion')).toBe(ev(b, 'TWIN_GAME_VERSION'));
  expect(ev(b, '__w2.format')).toBe(1);
  const savedNow = JSON.parse(ev(b, '__raw'));
  expect(savedNow.gameVersion).toBe(ev(b, 'TWIN_GAME_VERSION'));
  expect(savedNow.format).toBe(1);
  expect(savedNow.savedDay).toBe(258);
  expect(ev(b, `globalThis.__toasts.some(t => t.indexOf('· ' + TWIN_GAME_VERSION) >= 0)`)).toBe(true); // toast 读 TWIN_GAME_VERSION，断言跟常量走、不写死版本号
  // 恢复的窗口是活的，但 7 天读档宽限内不升级（规格 §1.1）：次日只顺延窗口
  adv(b, 1); // 259
  expect(caseById(b, m.id).level).toBe(3);
  expect(caseById(b, m.id).deadlineDay).toBe(260);
  // 宽限期满（258 + 7 = 265）后，窗口到期无处置 → 升 4 级
  adv(b, 7); // 266
  expect(caseById(b, m.id).level).toBe(4);
});
