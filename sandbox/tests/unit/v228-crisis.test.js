/* v2.28 危机公关深水区（系统组）：舆情监测 / 媒体关系 / 声明三档 / 对手落井下石。
 * 加载口径同 v23-crisis-phase2：newmods-harness + crisis.js；抹黑触发、记者来访、
 * 对手落井下石的随机触发默认关掉，只在对应线里打开，避免干扰其他断言。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CRISIS_SRC = fs.readFileSync(path.join(SB, 'crisis', 'crisis.js'), 'utf8');
function newGame(day) {
  const g = createGameWithNewMods();
  runInContext(CRISIS_SRC, g, { filename: 'crisis.js' });
  ev(g, 'GAME_CASH = 20000000');
  ev(g, 'CRISIS_PARAMS.smearDailyChance = 0; CRISIS_PARAMS.mediaVisitChance = 0; CRISIS_PARAMS.rivalPileChance = 0;');
  if (day > 214) ev(g, 'GAME.mut.time.advanceDays(' + (day - 214) + ')');
  ev(g, 'GAME.state.crisis = null; var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = GAME.state.time.day;');
  return g;
}
const adv = (g, n) => ev(g, 'GAME.mut.time.advanceDays(' + n + ')');
const getCase = (g, id) => ev(g, `crisisState().active.find(x => x.id === '${id}')`);
function openFoodCase(g) {
  ev(g, 'GAME.mut.stores.setHealth(1, 30)');
  adv(g, 1);
  const omen = ev(g, 'crisisState().omens.find(o => !o.resolved && o.kind === "食安")');
  expect(omen).toBeTruthy();
  adv(g, 5);
  const c = ev(g, 'crisisState().active.find(x => x.state === "进行中")');
  expect(c && c.level).toBe(2);
  return c.id;
}
function openSmearCase(g, smearReal) {
  ev(g, `GAME.mut.crisis.raiseOmen('抹黑', { storeId: 1, sub: '水军假差评', rivalBrandId: 'weixiansheng', rivalSpend: 30000 })`);
  const omen = ev(g, `crisisState().omens.find(o => !o.resolved && o.kind === '抹黑')`);
  ev(g, `crisisState().omens.find(o => o.id === '${omen.id}').smearReal = ${smearReal};`);
  const c = ev(g, `GAME.mut.crisis.openCase('${omen.id}')`);
  expect(c && c.level).toBe(2);
  return c.id;
}
/* 食安案拖到 3 级（已传开）：只赔偿不声明，2 天窗到期升级 */
function openFoodL3(g) {
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`);
  adv(g, 2);
  expect(getCase(g, id).level).toBe(3);
  return id;
}

/* ================= 1 · 舆情监测：发酵曲线 / 等级 / 波及 / 提前干预 ================= */

test('舆情监测：议论逐日发酵进走势，等级与波及门店/客层可读，走向可预判', () => {
  const g = newGame(250);
  const id = openFoodCase(g); // 256 成案，议论起点
  let sent = ev(g, `GAME.sel.crisisSentiment('${id}')`);
  expect(sent.curve.length).toBeGreaterThanOrEqual(1);
  expect(sent.label).toBe('传得挺开');
  expect(sent.stores.length).toBe(1); // 还没热到波及同城他店
  expect(sent.segs[0]).toBe('家庭'); // 食安最伤家庭层
  const heat0 = sent.heat;
  adv(g, 1); // 无处置，议论升温并落点
  sent = ev(g, `GAME.sel.crisisSentiment('${id}')`);
  expect(sent.heat).toBeGreaterThan(heat0);
  expect(sent.curve[sent.curve.length - 1].day).toBe(ev(g, 'GAME.state.time.day'));
  expect(sent.forecast.length).toBe(3);
  expect(sent.forecast[2].heat).toBeGreaterThan(sent.heat); // 不处置还会更热
  expect(sent.trend).toContain('更热');
  ev(g, `GAME.state.stores.list.push({ id: 2, name: '客村店', city: '广州', health: 80, revenue: 3000 })`); // 沙箱只有一家店，补一家同城店验波及
  adv(g, 1); // 窗口到期升 3 级，议论跳升并波及同城他店
  const c = getCase(g, id);
  expect(c.level).toBe(3);
  sent = ev(g, `GAME.sel.crisisSentiment('${id}')`);
  expect(sent.level).toBeGreaterThanOrEqual(3);
  expect(sent.stores.length).toBeGreaterThan(1);
  const heats = sent.curve.map(p => p.heat);
  expect(heats[heats.length - 1]).toBeGreaterThan(heats[0]);
  // 详情页能看到走势与波及，且不出现实现表述
  const html = ev(g, `CRISIS.detailHTML('${id}')`);
  expect(html).toContain('议论走势');
  expect(html).toContain('波及的店');
  expect(html).not.toContain('权重');
  expect(html).not.toContain('质量分');
});

test('舆情监测：提前干预（致歉整改）让议论降温、走势落点随之回落', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  adv(g, 1);
  const heat0 = getCase(g, id).heat;
  const r = ev(g, `GAME.mut.crisis.statement('${id}', 'apology')`);
  expect(r.ok).toBe(true);
  const c = getCase(g, id);
  expect(c.heat).toBe(heat0 - 12);
  expect(c.heatCurve[c.heatCurve.length - 1].heat).toBe(c.heat);
  // 致歉后续三天持续降温：无处置时每日升温被压到只剩 +1（基础 +4 − 致歉 3）
  const heatAfter = c.heat;
  expect(ev(g, `crisisHeatDailyDelta(crisisState().active.find(x => x.id === '${id}'), GAME.state.time.day + 1, false)`)).toBe(1);
  expect(ev(g, `GAME.sel.crisisSentiment('${id}').forecast[0].heat`)).toBe(heatAfter + 1);
});

/* ================= 2 · 声明三档：成本 / 时效 / 选错反噬 ================= */

test('声明三档：诚恳致歉整改花真钱、降温、养媒体关系；低调冷处理不花钱但见效慢', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const heat0 = getCase(g, id).heat;
  const r = ev(g, `GAME.mut.crisis.statement('${id}', 'apology')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(20000);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 20000);
  expect(getCase(g, id).heat).toBe(heat0 - 12);
  expect(getCase(g, id).statementTier).toBe('apology');
  expect(ev(g, 'GAME.sel.crisisMediaRelation()')).toBe(54);

  const g2 = newGame(250);
  const id2 = openFoodCase(g2);
  const cash2 = ev(g2, 'GAME.state.money.cash');
  const heat2 = getCase(g2, id2).heat;
  const r2 = ev(g2, `GAME.mut.crisis.statement('${id2}', 'lowkey')`);
  expect(r2.ok).toBe(true);
  expect(r2.cost).toBe(0);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(cash2);
  expect(getCase(g2, id2).heat).toBe(heat2 - 6); // 议论不大时冷处理能拖过去
});

test('声明三档：强硬澄清在抹黑属实时站得住脚，致歉认错反而白认错', () => {
  const g = newGame(250);
  const id = openSmearCase(g, true);
  ev(g, `GAME.mut.crisis.act('${id}', 'verify')`);
  const heat0 = getCase(g, id).heat;
  const r = ev(g, `GAME.mut.crisis.statement('${id}', 'hard')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(8000);
  expect(getCase(g, id).heat).toBe(heat0 - 15);

  const g2 = newGame(250);
  const id2 = openSmearCase(g2, true);
  const heat2 = getCase(g2, id2).heat;
  ev(g2, `GAME.mut.crisis.statement('${id2}', 'apology')`);
  expect(getCase(g2, id2).heat).toBe(heat2 + 8); // 白认错，议论更热
  expect(ev(g2, `GAME.state.customers.pending.some(p => p.storeId === 1 && p.seg === 'student' && p.delta < 0)`)).toBe(true);
});

test('声明三档：自家真有问题还强硬澄清，结论已出时当场反噬', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'verify')`);
  ev(g, `GAME.mut.crisis.act('${id}', 'compensate')`); // 压回观察
  adv(g, 2); // 调查结论出：自家问题
  expect(getCase(g, id).findingReady).toBe(true);
  const heat0 = getCase(g, id).heat;
  const rel0 = ev(g, 'GAME.sel.crisisMediaRelation()');
  ev(g, `GAME.mut.crisis.statement('${id}', 'hard')`);
  const c = getCase(g, id);
  expect(c.backlash).toBe(true);
  expect(c.heat).toBe(heat0 + 20);
  expect(ev(g, 'GAME.sel.crisisMediaRelation()')).toBe(rel0 - 6);
});

test('声明三档：事态已传开还低调冷处理压不住，也不算公开回应', () => {
  const g = newGame(250);
  const id = openFoodL3(g);
  const heat0 = getCase(g, id).heat;
  ev(g, `GAME.mut.crisis.statement('${id}', 'lowkey')`);
  expect(getCase(g, id).heat).toBe(heat0 + 10);
  expect(ev(g, `CRISIS.missingActs(crisisState().active.find(x => x.id === '${id}')).join('、')`)).toContain('发一份公开声明');
  // 换成致歉整改 + 调查，组合才齐、事态止升收尾
  ev(g, `GAME.mut.crisis.act('${id}', 'investigation')`);
  const r = ev(g, `GAME.mut.crisis.statement('${id}', 'apology')`);
  expect(r.ok).toBe(true);
  expect(getCase(g, id).state).toBe('已平息');
});

/* ================= 3 · 媒体关系：记者来访三选与报道倾向 ================= */

test('记者来访：事态传开后记者上门，接受采访报道中性、关系变好', () => {
  const g = newGame(250);
  ev(g, 'CRISIS_PARAMS.mediaVisitChance = 1');
  const id = openFoodL3(g);
  let c = getCase(g, id);
  expect(c.mediaVisit && c.mediaVisit.state).toBe('待答复');
  expect(c.mediaVisit.outlet).toBeTruthy();
  const html = ev(g, `CRISIS.detailHTML('${id}')`);
  expect(html).toContain('记者找上门');
  expect(html).toContain('接受记者采访');
  expect(html).toContain('安排记者探店');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const heat0 = c.heat;
  const r = ev(g, `GAME.mut.crisis.mediaChoice('${id}', 'mediaAccept')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 5000);
  c = getCase(g, id);
  expect(c.mediaVisit.state).toBe('已答复');
  expect(c.mediaVisit.tone).toBe('中性'); // 关系平平 + 已赔偿安抚
  expect(c.heat).toBe(heat0 - 5);
  expect(ev(g, 'GAME.sel.crisisMediaRelation()')).toBe(55);
  expect(ev(g, `GAME.mut.crisis.mediaChoice('${id}', 'mediaAccept')`).ok).toBe(false); // 答复过不能再答
});

test('记者来访：婉拒采访报道照发、关系变差；拖着不答复同样过期照发', () => {
  const g = newGame(250);
  ev(g, 'CRISIS_PARAMS.mediaVisitChance = 1');
  const id = openFoodL3(g);
  const heat0 = getCase(g, id).heat;
  const r = ev(g, `GAME.mut.crisis.mediaChoice('${id}', 'mediaDecline')`);
  expect(r.ok).toBe(true);
  expect(getCase(g, id).heat).toBe(heat0 + 10);
  expect(ev(g, 'GAME.sel.crisisMediaRelation()')).toBe(42);

  const g2 = newGame(250);
  ev(g2, 'CRISIS_PARAMS.mediaVisitChance = 1');
  const id2 = openFoodL3(g2);
  expect(getCase(g2, id2).mediaVisit.state).toBe('待答复');
  adv(g2, 2); // 过了答复期限
  const c2 = getCase(g2, id2);
  expect(c2.mediaVisit.state).toBe('已过期');
  expect(ev(g2, 'GAME.sel.crisisMediaRelation()')).toBe(45);
});

test('记者来访：安排探店看店里真章——干净加分、卫生不过关当场翻车', () => {
  const g = newGame(250);
  ev(g, 'CRISIS_PARAMS.mediaVisitChance = 1');
  const id = openFoodL3(g); // 涉事店卫生已被压到 30
  const heat0 = getCase(g, id).heat;
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = ev(g, `GAME.mut.crisis.mediaChoice('${id}', 'mediaTour')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 30000);
  expect(getCase(g, id).mediaVisit.tone).toBe('负面');
  expect(getCase(g, id).heat).toBe(heat0 + 20);

  const g2 = newGame(250);
  ev(g2, 'CRISIS_PARAMS.mediaVisitChance = 1');
  const id2 = openFoodL3(g2);
  ev(g2, 'GAME.mut.stores.setHealth(1, 92)'); // 店里已整顿干净
  const heat2 = getCase(g2, id2).heat;
  ev(g2, `GAME.mut.crisis.mediaChoice('${id2}', 'mediaTour')`);
  expect(getCase(g2, id2).mediaVisit.tone).toBe('正面');
  expect(getCase(g2, id2).heat).toBe(heat2 - 18);
  expect(ev(g2, 'GAME.sel.crisisMediaRelation()')).toBe(58);
});

test('媒体关系影响报道倾向：关系好报道留情面，关系差报道难听', () => {
  const g = newGame(250);
  ev(g, 'CRISIS_PARAMS.mediaVisitChance = 1');
  const id = openFoodL3(g);
  ev(g, 'crisisState().media.relation = 85');
  expect(ev(g, `CRISIS.mediaTone(crisisState().active.find(x => x.id === '${id}'), 'mediaAccept')`)).toBe('正面');
  const heat0 = getCase(g, id).heat;
  ev(g, `GAME.mut.crisis.mediaChoice('${id}', 'mediaAccept')`);
  expect(getCase(g, id).heat).toBe(heat0 - 15);

  const g2 = newGame(250);
  ev(g2, 'CRISIS_PARAMS.mediaVisitChance = 1');
  const id2 = openFoodL3(g2);
  ev(g2, 'crisisState().media.relation = 20');
  expect(ev(g2, `CRISIS.mediaTone(crisisState().active.find(x => x.id === '${id2}'), 'mediaAccept')`)).toBe('负面');
  const heat2 = getCase(g2, id2).heat;
  ev(g2, `GAME.mut.crisis.mediaChoice('${id2}', 'mediaAccept')`);
  expect(getCase(g2, id2).heat).toBe(heat2 + 12);
});

/* ================= 4 · 对手落井下石联动 ================= */

test('对手落井下石：散播花对手的钱、议论升温、客层受冲击，记录留痕', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  const day = ev(g, 'GAME.state.time.day');
  const rivalCash0 = ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash`);
  const heat0 = getCase(g, id).heat;
  const move = ev(g, `CRISIS.rivalMove(crisisState().active.find(x => x.id === '${id}'), RIVALS.state().brands.find(b => b.id === 'weixiansheng'), 'spread', ${day})`);
  expect(move && move.kind).toBe('spread');
  expect(move.spend).toBeGreaterThanOrEqual(15000);
  expect(ev(g, `RIVALS.state().brands.find(b => b.id === 'weixiansheng').cash`)).toBe(rivalCash0 - move.spend);
  expect(getCase(g, id).heat).toBe(heat0 + 12);
  expect(getCase(g, id).rivalMoves.length).toBe(1);
  expect(ev(g, `GAME.state.customers.pending.some(p => p.storeId === 1 && p.seg === 'student' && p.delta < 0)`)).toBe(true);
  expect(ev(g, `CRISIS.detailHTML('${id}')`)).toContain('味先生');
});

test('对手落井下石：趁机抢客走竞争域促销，挖角走竞争域挖角（不成则退散播）', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  const day = ev(g, 'GAME.state.time.day');
  const move = ev(g, `CRISIS.rivalMove(crisisState().active.find(x => x.id === '${id}'), RIVALS.state().brands.find(b => b.id === 'weixiansheng'), 'promo', ${day})`);
  expect(move && move.kind).toBe('promo');
  expect(ev(g, `RIVALS.state().stores.some(s => s.brandId === 'weixiansheng' && s.promoUntil >= ${day})`)).toBe(true);

  const g2 = newGame(250);
  const id2 = openFoodCase(g2);
  const day2 = ev(g2, 'GAME.state.time.day');
  const move2 = ev(g2, `CRISIS.rivalMove(crisisState().active.find(x => x.id === '${id2}'), RIVALS.state().brands.find(b => b.id === 'laoguang'), 'poach', ${day2})`);
  expect(move2).toBeTruthy();
  expect(['poach', 'spread']).toContain(move2.kind); // 挖角有竞争域自有闸门，不成退散播
  expect(getCase(g2, id2).rivalMoves.length).toBe(1);
});

test('对手落井下石：危机期间日推进自动触发，且有间隔不连环出手', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, 'CRISIS_PARAMS.rivalPileChance = 1');
  adv(g, 1);
  expect(getCase(g, id).rivalMoves.length).toBe(1);
  adv(g, 1); // 间隔内不再出手
  expect(getCase(g, id).rivalMoves.length).toBe(1);
});

/* ================= 5 · 旧档可读 ================= */

test('旧档可读：深水区字段缺失时补缺省，详情照常渲染', () => {
  const g = newGame(250);
  const id = openFoodCase(g);
  ev(g, `var _st = crisisState(); delete _st.media;
    var _c = _st.active.find(x => x.id === '${id}');
    delete _c.heatCurve; delete _c.statementTier; delete _c.mediaVisit; delete _c.rivalMoves;
    GAME.state.crisis = JSON.parse(JSON.stringify(GAME.state.crisis)); crisisState();`);
  const c = getCase(g, id);
  expect(Array.isArray(c.heatCurve)).toBe(true);
  expect(Array.isArray(c.rivalMoves)).toBe(true);
  expect(ev(g, 'GAME.sel.crisisMediaRelation()')).toBe(50);
  expect(ev(g, `CRISIS.detailHTML('${id}')`)).toContain('议论走势');
  expect(ev(g, `CRISIS.overviewHTML()`)).toContain('本地媒体');
});
