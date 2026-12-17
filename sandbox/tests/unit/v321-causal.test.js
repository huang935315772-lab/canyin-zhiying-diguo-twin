/* v3.21 因果联动：IP联名热度咬合来客（marketing/abtest.js）。
 * 周边送得比备货节奏快三成以上才热：排队晒图带进新客，
 * 热度封顶 2 个百分点、提前送完只剩一半；只乘进
 * abBrandTrafficFactor 这一处既有来客入口、共用总封顶，
 * 不另扣钱不另记营收。开局/头一天/翻车/照常送恒为 0，
 * 界面热度条与字一起说清。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'marketing', 'abtest.js'), 'utf8');
function fresh(day = 214, cash = 2000000) {
  const g = createGameWithNewMods();
  runInContext(SRC, g, { filename: 'abtest.js' });
  runInContext(fs.readFileSync(path.join(SB, 'crisis', 'crisis.js'), 'utf8'), g, { filename: 'crisis.js' });
  ev(g, `GAME.state.time.day = ${day};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', status: '营业中', revenue: 9000, profit: 2000, health: 90, seats: 80 },
      { id: 2, name: '行无疆·客村店', city: '广州', status: '营业中', revenue: 7000, profit: 1500, health: 88, seats: 60 },
      { id: 3, name: '行无疆·江南西店', city: '广州', status: '营业中', revenue: 6000, profit: 1200, health: 85, seats: 70 },
      { id: 4, name: '行无疆·体育西店', city: '广州', status: '营业中', revenue: 5000, profit: 1000, health: 82, seats: 60 }
    ];
    GAME.state.money.cash = ${cash};
    CRISIS_PARAMS.smearDailyChance = 0; CRISIS_PARAMS.mediaVisitChance = 0; CRISIS_PARAMS.rivalPileChance = 0;
    custState();
    var _cs = crisisState(); _cs.graceUntil = 0; _cs._day = ${day};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function launch(g, ip = 'xingtu', opts = `{ days: 7, startOffset: 3, merchTier: 'normal' }`) {
  const r = J(g, `GAME.mut.brand.ipSchedule('${ip}', ${opts})`);
  expect(r.ok).toBe(true);
  const id = r.campaign.id;
  expect(J(g, `GAME.mut.brand.ipReviewCreative('${id}', '行无疆和联名角色一起开场，套餐送限定周边，暗号日对暗号多送一份，欢迎来尝。')`).ok).toBe(true);
  expect(J(g, `GAME.mut.brand.ipLaunch('${id}')`).ok).toBe(true);
  return id; // 217 开场、223 收尾、暗号日 220，周边 700 份
}

test('开局零变化：没活动、开场头一天、照常送，热度恒为 0', () => {
  const g = fresh();
  expect(ev(g, 'abBrandTrafficFactor(1, 214)')).toBe(1);
  expect(J(g, 'abIpHeatView(null, 214)').bonus).toBe(0);
  expect(ev(g, 'abBrandHasState()')).toBe(false); // 读热度不建状态
  launch(g);
  // 头一天还没送出周边账，热度 0，来客与 v3.18 一致
  expect(J(g, 'abIpHeatView(abIpList()[0], 217)').bonus).toBe(0);
  expect(ev(g, 'abBrandTrafficFactor(1, 217)')).toBeCloseTo(1.0955, 4);
  // 照常送：过了 3 天送了约 3/7（300 份，节奏约 1.0），不热
  ev(g, 'abIpList()[0].merchGiven = 300; abIpList()[0].merchLeft = 400;');
  const heat = J(g, 'abIpHeatView(abIpList()[0], 220)');
  expect(heat.bonus).toBe(0);
  expect(heat.label).toBe('照常送着');
  // 快一截但没过三成门槛（节奏 1.2）也不带新客
  ev(g, 'abIpList()[0].merchGiven = 360;');
  expect(J(g, 'abIpHeatView(abIpList()[0], 220)').bonus).toBe(0);
});

test('热起来真咬合：送得越快来客越多，封顶 2 个百分点、送完只剩一半', () => {
  const g = fresh();
  launch(g);
  const base = ev(g, 'abBrandTrafficFactor(1, 219)'); // 非暗号日，无热度
  expect(base).toBeCloseTo(1.0955, 4);
  // 过了 2 天应送 200 份，实送 360 份（节奏 1.8）→ 热度封顶 0.02
  ev(g, 'abIpList()[0].merchGiven = 360; abIpList()[0].merchLeft = 340;');
  const heat = J(g, 'abIpHeatView(abIpList()[0], 219)');
  expect(heat.pace).toBeCloseTo(1.8, 4);
  expect(heat.bonus).toBe(0.02);
  expect(heat.label).toBe('排队晒图，热得很');
  expect(ev(g, 'abBrandTrafficFactor(1, 219)')).toBeCloseTo(base + 0.02, 4);
  // 节奏 1.5（实送 300）→ 热度 0.008，单调随节奏涨
  ev(g, 'abIpList()[0].merchGiven = 300; abIpList()[0].merchLeft = 400;');
  expect(J(g, 'abIpHeatView(abIpList()[0], 219)').bonus).toBeCloseTo(0.008, 4);
  expect(ev(g, 'abBrandTrafficFactor(1, 219)')).toBeCloseTo(base + 0.008, 4);
  // 提前送完：节奏再高热度也只剩一半，话说在界面上
  ev(g, 'abIpList()[0].merchGiven = 700; abIpList()[0].merchLeft = 0;');
  const sold = J(g, 'abIpHeatView(abIpList()[0], 219)');
  expect(sold.soldOut).toBe(true);
  expect(sold.bonus).toBe(0.01);
  expect(sold.text).toContain('周边已经送完了');
  // 翻车后热度归零，招客照旧打对折不叠加热度
  ev(g, 'abIpList()[0].flop = true;');
  expect(J(g, 'abIpHeatView(abIpList()[0], 219)').bonus).toBe(0);
  expect(ev(g, 'abBrandTrafficFactor(1, 219)')).toBeCloseTo(1 + 0.0955 / 2, 4);
});

test('单一出口防双计：只进 abBrandTrafficFactor，总封顶不变、不扣钱', () => {
  const g = fresh();
  launch(g);
  ev(g, `abIpList()[0].merchGiven = 360; abIpList()[0].merchLeft = 340;
    var b = abBrandState();
    b.promos.push({ id: 'x1', kind: 'secondHalf', name: '第二份半价', status: '进行中', startDay: 217, endDay: 223, traffic: 0.12, cost: 0, daily: [] });
    b.collabs.push({ id: 'x2', partner: 'xinghe', name: '星河商场', status: '进行中', startDay: 217, endDay: 223, traffic: 0.11, cost: 0, daily: [], orderLedger: [], statements: [] });
    b.media.push({ id: 'x3', channel: 'shortVideo', name: '短视频信息流', status: '进行中', startDay: 217, endDay: 223, traffic: 0.07, cost: 0, daily: [] });`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, 'abBrandTrafficFactor(1, 219)')).toBeLessThanOrEqual(1.35);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0); // 读热度不花钱
  // 源码对账：热度只在来客入口被加一次，别处不另算
  expect(SRC.match(/t \+= abIpHeatBonus\(x, day\);/g).length).toBe(1);
  expect(SRC.match(/abIpHeatBonus\(/g).length).toBe(2); // 定义 + 入口一处
  // 暂停推广时热度跟着停，不偷偷招客
  ev(g, 'abBrandPauseAll()');
  expect(ev(g, 'abBrandTrafficFactor(1, 219)')).toBe(1);
});

test('界面可见提醒：热度条与字一起说，无实现词无裸天数；坏数据恒 0', () => {
  const g = fresh();
  launch(g);
  ev(g, 'GAME.state.time.day = 219; abIpList()[0].merchGiven = 360; abIpList()[0].merchLeft = 340;');
  const html = ev(g, 'abIpCenterHTML()');
  expect(html).toContain('ipHeat321');
  expect(html).toContain('排队晒图，热得很');
  expect(html).toContain('周边已送 360/700 份');
  expect(html).toContain('今天来客多约 2%');
  expect(html).toContain('role="status"');
  for (const banned of ['状态机', '内部模型', '模型口径', 'LLM', '系数', '因子', '第219天'])
    expect(html).not.toContain(banned);
  // 读口带热度，老板在排期页外也能查
  const view = J(g, 'GAME.sel.ipCollab()');
  expect(view.campaigns[0].heat.bonus).toBe(0.02);
  expect(J(g, 'GAME.mut.brand.ipHeatView(abIpList()[0], 219)').bonus).toBe(0.02);
  // 坏数据不崩不热
  expect(J(g, 'abIpHeatView({ status: "进行中", merchStock: "x" }, 219)').bonus).toBe(0);
  expect(J(g, 'abIpHeatView(42, "x")').bonus).toBe(0);
  expect(ev(g, 'abIpHeatHTML(null, 219)')).toBe('');
});
