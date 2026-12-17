/* twin v2.44 · 地图深化：五动态联动总览 / 夜景灯光秀 / 节假日街区氛围。
 * 纯演算同源 + 灯光电费与装饰真账 + 旧档懒补齐。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createGame, ev } from './harness.js';

const require = createRequire(import.meta.url);
const D = require('../../dyncity.js');
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
/* 第 1 天 = 2026-05-04；由日期反推游戏天数 */
const dayOf = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 4, 4)) / 864e5) + 1;

function newGame() {
  const g = createGame();
  runInContext(fs.readFileSync(path.join(SB, 'dyncity.js'), 'utf8'), g, { filename: 'dyncity.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', seats: 60, rating: 4.6, status: '营业中', revenue: 6200 },
    { id: 2, name: '行无疆·广州2店', city: '广州', zone: '番禺', seats: 40, rating: 4.2, status: '营业中', revenue: 5800 },
  ]; GAME.mut.money.earn(500000, 'v244注资');`);
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('节假日历：真实日期命中、窗口外为空、下一个节日可查', () => {
  expect(D.festivalOf(dayOf(2026, 9, 25)).name).toBe('中秋');       // 2026 中秋 9/25
  expect(D.festivalOf(dayOf(2027, 2, 6)).name).toBe('春节');        // 2027 春节 2/6
  expect(D.festivalOf(dayOf(2026, 10, 3)).name).toBe('国庆');
  expect(D.festivalOf(dayOf(2026, 12, 3))).toBeNull();              // 第 214 天无节日
  expect(D.festivalOf(dayOf(2027, 2, 4)).phase).toBe('临近');       // 春节前 2 天
  const nf = D.nextFestival(dayOf(2026, 12, 3));
  expect(nf.name).toBe('元旦'); expect(nf.inDays).toBe(29);
});

test('灯光秀编排：夜间才亮、节日庆典最亮、电费随店数与强度走', () => {
  const day = dayOf(2026, 12, 3);
  expect(D.lightShowPlan({ day, hour: 12, stores: 8 }).intensity).toBe(0);       // 白天不开
  const plain = D.lightShowPlan({ day, hour: 20, stores: 8, weather: 'sun' });
  expect(plain.scene).toBe('平日夜景'); expect(plain.costPerNight).toBeGreaterThan(0);
  const fest = D.lightShowPlan({ day: dayOf(2027, 2, 6), hour: 20, stores: 8, weather: 'sun' });
  expect(fest.scene).toBe('节日庆典'); expect(fest.intensity).toBe(1);
  expect(fest.costPerNight).toBeGreaterThan(plain.costPerNight);
  expect(fest.flowBoost).toBeGreaterThan(plain.flowBoost);
  expect(D.lightShowPlan({ day, hour: 20, stores: 16, weather: 'sun' }).costPerNight)
    .toBeGreaterThan(plain.costPerNight);
  expect(D.lightShowPlan({ day, hour: 20, stores: 8, weather: 'rain' }).scene).toBe('雨夜倒影');
});

test('灯光真账：自动档平日不扣、每晚开扣一次且不重复、关了不扣', () => {
  const g = newGame();
  const r = J(g, `(() => {
    const day = GAME.sel.day(); const cash0 = GAME.sel.cash();
    const auto = DynCity.lightSettle(day);              // 平日自动档不开
    const cash1 = GAME.sel.cash();
    DynCity.lightSetMode('on');
    const on = DynCity.lightSettle(day + 1);
    const again = DynCity.lightSettle(day + 1);         // 同晚不重复扣
    DynCity.lightSetMode('off');
    const off = DynCity.lightSettle(day + 2);
    return { auto, cash0, cash1, on, again, off, cashEnd: GAME.sel.cash(),
      tonight: GAME.state.eco.dyn242.v244.light.charged[String(day)],
      boostOn: (() => { DynCity.lightSetMode('on'); return DynCity.lightFlowFactor(day, 20); })(),
      boostOff: (() => { DynCity.lightSetMode('off'); return DynCity.lightFlowFactor(day, 20); })() };
  })()`);
  expect(r.auto).toBeNull(); expect(r.cash1).toBe(r.cash0);
  expect(r.on.charged).toBeGreaterThan(0); expect(r.on.unpaid).toBe(0);
  expect(r.again).toBeNull(); expect(r.off).toBeNull();
  /* v2.97 C2 今晚开灯今晚付：自动档结过不开之后改每晚开，
     今晚电费当场补结，与明晚一共两晚，不再白嫖今晚加成。 */
  expect(r.tonight.charged).toBeGreaterThan(0);
  expect(r.cash0 - r.cashEnd).toBe(r.tonight.charged + r.on.charged);
  expect(r.boostOn).toBeGreaterThan(1); expect(r.boostOff).toBe(1);
});

test('节假日装饰真账：布置扣钱、只布置一次、系数节后失效、平日不能布置', () => {
  const g = newGame();
  const spring = dayOf(2027, 2, 6);
  const r = J(g, `(() => {
    const cash0 = GAME.sel.cash();
    const plain = DynCity.festDecorBuy();                       // 今天无节日
    const before = DynCity.festFlowFactor(${spring});
    const buy = DynCity.festDecorBuy({ day: ${spring} });
    const twice = DynCity.festDecorBuy({ day: ${spring} });
    return { cash0, plain, before, buy, twice, cashEnd: GAME.sel.cash(),
      during: DynCity.festFlowFactor(${spring}),
      after: DynCity.festFlowFactor(${spring} + 30) };
  })()`);
  expect(r.plain.ok).toBe(false);
  expect(r.before).toBe(1);
  expect(r.buy.ok).toBe(true); expect(r.buy.cost).toBe(680 * 2);   // 春节 680/店 × 2 店
  expect(r.twice.ok).toBe(false);
  expect(r.cash0 - r.cashEnd).toBe(r.buy.cost);
  expect(r.during).toBe(1.06); expect(r.after).toBe(1);
});

test('五动态总览：五项齐全、强度 0–100、与单项演算同源', () => {
  const g = newGame();
  const ov = J(g, `DynCity.dynOverview({ hour: 18, arrived: 300, rating: 4.6, queue: 5, seats: 60 })`);
  expect(ov.items.map(i => i.key)).toEqual(['traffic', 'ped', 'street', 'delivery', 'env']);
  for (const it of ov.items) {
    expect(it.level).toBeGreaterThanOrEqual(0); expect(it.level).toBeLessThanOrEqual(100);
    expect(['up', 'down', 'flat']).toContain(it.trend);
    expect(it.impact.length).toBeGreaterThan(4);
  }
  const cong = D.congestionIndex({ hour: 18, flow: ov.flow, weather: ov.weather, holiday: false });
  expect(ov.items[0].level).toBe(Math.round(cong * 100));          // 交通同源不编数
  expect(ov.items[1].impact).toContain('300');                      // 进店=真实到店
  const html = ev(g, `DynCity.dynPanelHTML({ hour: 18, arrived: 300 })`);
  expect(html).toContain('城里今天的样子'); expect(html).toContain('夜景灯光秀');
  expect(html).toContain('节假日街区'); expect(html).toContain('data-dyn-light');
  for (const banned of ['GOAP', '状态机', '决策引擎', '模型口径', '指挥中心']) expect(html).not.toContain(banned);
});

test('旧档懒补齐：没有 v244 键也能读模式与布置状态', () => {
  const g = newGame();
  const r = J(g, `(() => { delete GAME.state.eco.dyn242;
    return { mode: DynCity.lightMode(), state: DynCity.festDecorState(GAME.sel.day()).decorated }; })()`);
  expect(r.mode).toBe('auto'); expect(r.state).toBe(false);
});
