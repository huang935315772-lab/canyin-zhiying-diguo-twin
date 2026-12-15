/* twin v2.52 · A 组：新手引导八步 / 三个大目标 / 成就墙（sandbox/guide.js）。
 * 开局零变化（渲染、总览、tick 不落键不动现金）；八步推进、跳过、重开；
 * 扶持金与大目标奖励真进现金且只发一次；口碑读不到标暂无、不误发；
 * 成就解锁进企业档案且不重复；Restore 自愈；文案无禁用词。
 * 加载方式同 v251（createGame + vm 直载，history 一并载入）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame(storeCount = 8, revenue = 6000) {
  const g = createGame();
  load(g, 'history/history.js');
  load(g, 'guide.js');
  ev(g, `GAME.state.stores.list = Array.from({ length: ${storeCount} }, (_, i) => ({
    id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', health: 80,
    revenue: ${revenue}, rating: 4.5, staff: 12 }));
  GAME.state.stores.total = ${storeCount};
  GAME.state.money.cash = 1000000;
  GAME.state.employees.list = Array.from({ length: 40 }, (_, i) => ({ name: '员工' + (i + 1) }));`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const setRep = (g, score) => ev(g, `GAME.state.customers = { mix: {}, rep: {
  1: { office: ${score}, student: ${score}, family: ${score}, tourist: ${score} } } };`);

test('开局零变化：总览、渲染、tick 都不落键、不动现金', () => {
  const g = newGame();
  const ov = J(g, 'guideOverview()');
  expect(ov.started).toBe(false);
  expect(ov.doneCount).toBe(0);
  expect(ov.stepTotal).toBe(8);
  expect(ov.metrics.stores).toBe(8);
  const html = ev(g, 'guideHTML()');
  expect(html).toContain('开始走这八步');
  expect(html).toContain('成就墙');
  const tick = J(g, 'guideV252Tick(215)');
  expect(tick.changed).toBe(false);
  expect(ev(g, 'GAME.state.guide')).toBeUndefined();
  expect(cash(g)).toBe(1000000);
});

test('旧档无 guide 键可读，Restore 不落键', () => {
  const g = newGame();
  expect(ev(g, 'guideRestore()')).toBe(false);
  expect(ev(g, 'GAME.state.guide')).toBeUndefined();
  expect(J(g, 'guideOverview()').achievements.length).toBe(21);
  expect(ev(g, 'guideHTML()')).toContain('还没解锁');
});

test('八步推进：亲手确认与真实记录自动记步，当前步跟着走', () => {
  const g = newGame();
  ev(g, 'guideStart()');
  expect(ev(g, '!!GAME.state.guide')).toBe(true);
  let r = J(g, "guideConfirmStep('city')");
  expect(r.ok).toBe(true);
  expect(r.overview.doneCount).toBe(1);
  expect(r.overview.currentStep.id).toBe('store');
  // 真实记录：立项 + 促销 + 入职流水，日界自动记上对应三步
  ev(g, `PLANS.push({ id: 1, city: '深圳', count: 2, status: 'active' });
    GAME.state.abtest = { brand: { promos: [{ id: 'p1', name: '开业酬宾' }] } };
    GAME.state.employees.flows = [{ day: 214, kind: '入职', text: '新人入职' }];`);
  const tick = J(g, 'guideV252Tick(215)');
  expect(tick.changed).toBe(true);
  const ov = J(g, 'guideOverview()');
  const done = ov.steps.filter(s => s.done).map(s => s.id);
  expect(done).toEqual(expect.arrayContaining(['city', 'expand', 'promo', 'hire']));
  expect(ov.doneCount).toBe(4);
  // 同一天重复 tick 幂等，不重复记步
  expect(J(g, 'guideV252Tick(215)').changed).toBe(false);
  expect(J(g, 'guideOverview()').doneCount).toBe(4);
});

test('跳过与重开：跳过不发扶持金，重开清步数但奖励记录保留', () => {
  const g = newGame();
  ev(g, 'guideStart()');
  ev(g, "guideConfirmStep('city'); guideConfirmStep('store');");
  ev(g, 'guideSkip()');
  let ov = J(g, 'guideOverview()');
  expect(ov.skipped).toBe(true);
  expect(ov.doneCount).toBe(2);
  expect(cash(g)).toBe(1000000);
  // 跳过期间日界不自动记步
  ev(g, "PLANS.push({ id: 1, city: '深圳', count: 1, status: 'active' });");
  ev(g, 'guideV252Tick(215)');
  expect(J(g, 'guideOverview()').doneCount).toBe(2);
  // 接着走恢复
  ev(g, 'guideStart()');
  expect(J(g, 'guideOverview()').skipped).toBe(false);
  // 从头再来：步数清零（立项是真实记录，查一查会重新记上）
  ev(g, 'guideRestart()');
  ov = J(g, 'guideOverview()');
  expect(ov.doneCount).toBe(1);
  expect(ov.steps.find(s => s.done).id).toBe('expand');
});

test('整链奖励只发一次：走完八步扶持金真进现金，重走不重发', () => {
  const g = newGame();
  ev(g, 'guideStart()');
  for (const id of ['city', 'store', 'dish', 'finance', 'expand', 'hire', 'promo']) {
    ev(g, `guideConfirmStep('${id}')`);
    expect(cash(g)).toBe(1000000); // 没走完不发
  }
  ev(g, "guideConfirmStep('save')");
  expect(cash(g)).toBe(1020000);
  let ov = J(g, 'guideOverview()');
  expect(ov.chainDone).toBe(true);
  expect(ov.chainRewardPaid).toBe(true);
  // 重复确认、查一查、tick 都不重发
  ev(g, "guideConfirmStep('save'); guideCheckNow();");
  ev(g, 'guideV252Tick(216)');
  expect(cash(g)).toBe(1020000);
  // 从头再走一遍走完也不重发
  ev(g, 'guideRestart()');
  for (const id of ['city', 'store', 'dish', 'finance', 'expand', 'hire', 'promo', 'save']) {
    ev(g, `guideConfirmStep('${id}')`);
  }
  expect(J(g, 'guideOverview()').chainDone).toBe(true);
  expect(cash(g)).toBe(1020000);
});

test('阶段目标达成发奖只一次：三样全够才发，进度条与还差多少如实显示', () => {
  const g = newGame(12, 6000); // 12 店，单月营收折算 12×6000×30=216 万
  setRep(g, 75);
  let ov = J(g, 'guideOverview()');
  const stand = ov.stages.find(s => s.id === 'stand');
  expect(stand.met).toBe(true);
  expect(stand.paid).toBe(false); // 没开始不发奖
  expect(cash(g)).toBe(1000000);
  ev(g, 'guideStart()');
  expect(cash(g)).toBe(1050000); // 站稳脚跟奖励 5 万真进账
  ov = J(g, 'guideOverview()');
  expect(ov.stages.find(s => s.id === 'stand').paid).toBe(true);
  const regional = ov.stages.find(s => s.id === 'regional');
  expect(regional.met).toBe(false);
  expect(regional.items.find(i => i.key === 'stores').leftText).toBe('还差 18 家');
  expect(regional.items.find(i => i.key === 'stores').pct).toBe(40);
  // 重复查与 tick 不重发
  ev(g, 'guideCheckNow()');
  ev(g, 'guideV252Tick(215)');
  expect(cash(g)).toBe(1050000);
  const html = ev(g, 'guideHTML()');
  expect(html).toContain('站稳脚跟');
  expect(html).toContain('已达成，奖励进账了');
  expect(html).toContain('还差 18 家');
});

test('口碑读不到标暂无、不编数，大目标不误发', () => {
  const g = newGame(12, 6000);
  ev(g, 'GAME.state.customers = null;');
  const ov = J(g, 'guideOverview()');
  expect(ov.metrics.reputation).toBeNull();
  const repItem = ov.stages[0].items.find(i => i.key === 'reputation');
  expect(repItem.nowText).toBe('暂无');
  expect(repItem.leftText).toContain('暂无');
  expect(ov.stages[0].met).toBe(false);
  ev(g, 'guideStart()');
  ev(g, 'guideV252Tick(215)');
  expect(cash(g)).toBe(1000000); // 口碑暂无，奖励不发
  expect(ev(g, 'guideHTML()')).toContain('口碑 暂无');
  // 口碑记下来且够分后，下一次查就补发
  setRep(g, 80);
  ev(g, 'guideCheckNow()');
  expect(cash(g)).toBe(1050000);
});

test('单月营收读月账：月账够数时按月账算，不靠折算', () => {
  const g = newGame(12, 100); // 各店今日营收折算只有 3.6 万
  setRep(g, 75);
  ev(g, `GAME.state.valuation = { finHistory: [
    { ym: '2026-11', days: 30, group: { revC: 150000000 } }] };`); // 11 月营收 150 万
  const ov = J(g, 'guideOverview()');
  expect(ov.metrics.monthRev).toBe(1500000);
  expect(ov.metrics.monthRevNote).toContain('2026-11');
  ev(g, 'guideStart()');
  expect(cash(g)).toBe(1050000);
});

test('成就解锁进企业档案且不重复，读不到的守卫跳过不误发', () => {
  const g = newGame(8, 6000); // 8 店、单月折算 144 万
  ev(g, 'guideStart()');
  let ov = J(g, 'guideOverview()');
  const unlocked = ov.achievements.filter(a => a.unlocked).map(a => a.id);
  expect(unlocked).toContain('first-store');
  expect(unlocked).toContain('rev-1m');
  expect(unlocked).not.toContain('stores-10');
  expect(unlocked).not.toContain('acquire-first');
  expect(unlocked).not.toContain('franchise-first');
  expect(unlocked).not.toContain('ipo-start');
  expect(unlocked).not.toContain('rep-90');
  // 企业档案里有成就记录，本域也留了档
  const histTitles = J(g, '(GAME.state.history ? GAME.state.history.decisions : []).map(d => d.title)');
  expect(histTitles).toContain('达成成就：第一家店');
  expect(ov.archive.some(e => e.title === '达成成就：第一家店' && e.inHistory)).toBe(true);
  const archCount = ov.archive.length;
  // 重复查与 tick 不重复解锁、不重复留档
  ev(g, 'guideCheckNow()');
  ev(g, 'guideV252Tick(215)');
  ov = J(g, 'guideOverview()');
  expect(ov.archive.length).toBe(archCount);
  expect(J(g, '(GAME.state.history.decisions || []).filter(d => d.title === "达成成就：第一家店").length')).toBe(1);
});

test('收购、加盟、上市筹备的成就读真实记录解锁', () => {
  const g = newGame();
  ev(g, `GAME.state.acquire = { holdings: [{ id: 'h1' }], deals: [] };
    GAME.state.franchise = { stores: [{ id: 'f1', state: '营业中' }] };
    GAME.state.capital = { ipo: { stage: '筹备中' } };`);
  ev(g, 'guideStart()');
  const unlocked = J(g, 'guideOverview()').achievements.filter(a => a.unlocked).map(a => a.id);
  expect(unlocked).toEqual(expect.arrayContaining(['acquire-first', 'franchise-first', 'ipo-start']));
  // 已退出的加盟店不算加盟首店
  const g2 = newGame();
  ev(g2, "GAME.state.franchise = { stores: [{ id: 'f1', state: '已退出' }] }; guideStart();");
  const unlocked2 = J(g2, 'guideOverview()').achievements.filter(a => a.unlocked).map(a => a.id);
  expect(unlocked2).not.toContain('franchise-first');
});

test('Restore 自愈残缺字段，合法记录原样保留', () => {
  const g = newGame();
  ev(g, `GAME.state.guide = {
    startedDay: 'x', skipped: 1,
    doneSteps: ['city', 'city', '不存在的步', 42],
    chainRewardPaid: 1, chainRewardDay: 'x',
    stagesPaid: { stand: 214, 不存在的目标: 214, regional: 'x' },
    achievements: { 'first-store': { day: 214, date: '2026年12月3日' },
      '不存在的成就': { day: 214 }, 'stores-10': '坏记录' },
    archive: [{ title: '留下的记录', detail: '还在。' }, { detail: '没标题' }, null],
    lastDay: 'x', seq: 'x', log: [{ day: 214, text: '一条记录' }, { day: 214 }] };`);
  expect(ev(g, 'guideRestore()')).toBe(true);
  const st = J(g, 'GAME.state.guide');
  expect(st.doneSteps).toEqual(['city']);
  expect(st.skipped).toBe(true);
  expect(st.chainRewardPaid).toBe(true);
  expect(st.chainRewardDay).toBeNull();
  expect(st.stagesPaid).toEqual({ stand: 214 });
  expect(Object.keys(st.achievements)).toEqual(['first-store']);
  expect(st.archive.length).toBe(1);
  expect(st.log.length).toBe(1);
  expect(typeof st.lastDay).toBe('number');
  // 整域坏掉时清掉，不报错
  ev(g, "GAME.state.guide = '坏档';");
  expect(ev(g, 'guideRestore()')).toBe(true);
  expect(ev(g, 'GAME.state.guide')).toBeUndefined();
});

test('文案无禁用词，按钮 onclick 调本文件全局函数，sel/mut 已挂', () => {
  const g = newGame(12, 6000);
  setRep(g, 75);
  ev(g, 'guideStart()');
  const html = ev(g, 'guideHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('onclick="guideBtnClick(\'confirmStep\',');
  expect(html).toContain('onclick="guideBtnClick(\'skip\')"');
  expect(html).toContain('onclick="guideBtnClick(\'checkNow\')"');
  expect(ev(g, 'typeof GAME.sel.guideOverview')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.guide.start')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.guide.confirmStep')).toBe('function');
  // 渲染本身不改现金、不改进度
  const before = ev(g, 'JSON.stringify(GAME.state.guide)');
  ev(g, 'guideHTML(); guideOverview();');
  expect(ev(g, 'JSON.stringify(GAME.state.guide)')).toBe(before);
  expect(cash(g)).toBe(1050000);
});
