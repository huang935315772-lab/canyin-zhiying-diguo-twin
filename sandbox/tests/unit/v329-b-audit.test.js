/* v3.29 深查 B 组（全域，老模块）：
 * 一、存档原型键深剥：_saveTrimDeep 此前只裁超长数组/长串/超多键，
 *     嵌套的 __proto__/constructor/prototype 原样进活状态并自续进
 *     下一份档，后续逐键合并/Object.assign 会换掉对象原型。
 * 二、时钟快进挂死：SIM.tick/fastForwardAsync/flowTick 吃 Infinity
 *     或天文分钟逐段磨永不返回；天数须与存档同界封顶 36500。
 * 三、坏日子补跑挂死/天文收费：代管/海外/对手/关怀基金的日推进
 *     以存档里的 lastTickDay/nextCycleDay 为起点逐日补跑，毒档把
 *     起点写到一万天前就补跑一万天（代管真扣一万天服务费）；
 *     补跑窗与资本域同口径封顶 370 天，城市竞品净变化按存档
 *     天数上限封顶不再逐日磨到天文日。
 * 四、文案：城市调研报告裸「第 X 天」且与实际回段日子差一天，
 *     改说还要等几天。
 * 五、没问题面锁定：onclick 入口、CSV 三处、实现词（沿 v325 口径
 *     扩到子目录与 founder2 第三处导出）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('存档嵌套原型键深剥：恢复后活状态与再存档都不带毒键', () => {
  const g = createGame();
  load(g, 'save.js');
  const payload = J(g, 'twinSaveBuildPayload()');
  payload.game.bank = JSON.parse('{"__proto__":{"polluted":1},"a":{"constructor":{"prototype":{"x":1}},"keep":2},"list":[{"__proto__":{"y":1},"keep":3}]}');
  payload.game.money.__deep = JSON.parse('{"__proto__":{"polluted":2},"keep":4}');
  g.__p = payload;
  ev(g, 'twinSaveRestorePayload(__p)');
  expect(ev(g, 'Object.prototype.hasOwnProperty.call(GAME.state.bank, "__proto__")')).toBe(false);
  expect(ev(g, 'Object.prototype.hasOwnProperty.call(GAME.state.bank.a, "constructor")')).toBe(false);
  expect(ev(g, 'GAME.state.bank.a.keep')).toBe(2);
  expect(ev(g, 'Object.prototype.hasOwnProperty.call(GAME.state.bank.list[0], "__proto__")')).toBe(false);
  expect(ev(g, 'GAME.state.bank.list[0].keep')).toBe(3);
  expect(ev(g, 'Object.prototype.hasOwnProperty.call(GAME.state.money.__deep, "__proto__")')).toBe(false);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const again = ev(g, 'JSON.stringify(twinSaveBuildPayload())');
  expect(again.includes('__proto__')).toBe(false);
  expect(again.includes('"constructor"')).toBe(false);
});

test('时钟快进拒无限数且天数封顶 36500：tick/fastForward/flowTick 不挂死', async () => {
  const g = createGame();
  g.setTimeout = setTimeout; g.clearTimeout = clearTimeout;
  load(g, 'sim.js');
  ev(g, 'SIM.day = 36499; SIM.min = 630; SIM.running = true; SIM.speed = 1;');
  ev(g, 'SIM.tick(Infinity)');
  expect(ev(g, 'SIM.day')).toBe(36499);
  ev(g, 'SIM.tick(1440 * 400)');
  expect(ev(g, 'SIM.day')).toBeLessThanOrEqual(36500);
  const dayBefore = ev(g, 'SIM.day');
  await ev(g, 'SIM.fastForwardAsync(Infinity)');
  expect(ev(g, 'SIM.day')).toBe(dayBefore);
  // flowTick 大步长封顶一天切片数（288），不再逐 5 分钟磨天文步
  ev(g, 'SIM.__steps = 0; SIM._flowStep = function () { SIM.__steps++; };');
  ev(g, 'SIM.flowTick({ id: 1, status: "营业中" }, Infinity)');
  expect(ev(g, 'SIM.__steps')).toBe(0);
  ev(g, 'SIM.flowTick({ id: 1, status: "营业中" }, 1440 * 10)');
  expect(ev(g, 'SIM.__steps')).toBeLessThanOrEqual(288);
  // 正常推进照旧
  const g2 = createGame();
  load(g2, 'sim.js');
  ev(g2, 'SIM.day = 214; SIM.min = 630; SIM.running = true; SIM.speed = 1; SIM.tick(90)');
  expect(ev(g2, 'SIM.min')).toBe(720);
  expect(ev(g2, 'SIM.day')).toBe(214);
});

test('坏日子补跑封顶 370 天：代管不天文收费、海外/对手/基金不逐日磨', () => {
  // 代管：毒档把 lastTickDay 写到一万天前，服务费至多扣 370 天
  const g = createGame();
  load(g, 'pace.js');
  ev(g, `GAME.state.money.cash = 100000000;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', health: 82 }];`);
  ev(g, 'paceStartDelegate()');
  const day = ev(g, 'GAME.state.time.day');
  ev(g, `GAME.state.pace.lastTickDay = ${day - 10000}; GAME.state.pace.lastDay = ${day - 10000};`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, `paceV252Tick(${day})`);
  expect(r.charged).toBeLessThanOrEqual(370 * 800);
  expect(cash0 - ev(g, 'GAME.state.money.cash')).toBeLessThanOrEqual(370 * 800 + 370 * 100000);
  expect(ev(g, 'GAME.state.pace.lastTickDay')).toBe(day);
  // 同日重复调不重复扣（双计面）
  const cash1 = ev(g, 'GAME.state.money.cash');
  ev(g, `paceV252Tick(${day})`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1);

  // 海外：lastTickDay 一万天前，逐日结算至多补 370 天
  const g2 = createGame();
  load(g2, 'overseas.js');
  ev(g2, `GAME.state.money.cash = 50000000;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', health: 80, revenue: 6000, rating: 4.5, staff: 12 }];
    GAME.state.stores.total = 1;`);
  ev(g2, 'overseasOverview()');
  const day2 = ev(g2, 'GAME.state.time.day');
  if (ev(g2, '!!GAME.state.overseas')) {
    ev(g2, `GAME.state.overseas.lastTickDay = ${day2 - 10000}`);
    const r2 = J(g2, `overseasV256Tick(${day2})`);
    expect(r2.ok).toBe(true);
    expect(ev(g2, 'GAME.state.overseas.lastTickDay')).toBe(day2);
  }

  // 对手：_day 一万天前，补跑封顶后落到目标日
  const g3 = createGame();
  load(g3, 'competition/rivals.js');
  const day3 = ev(g3, 'GAME.state.time.day');
  ev(g3, `rivalState()._day = ${day3 - 10000}`);
  ev(g3, `rivalDayTick(${day3})`);
  expect(ev(g3, 'rivalState()._day')).toBe(day3);

  // 关怀基金：nextCycleDay 一万天前，月周期至多补 13 期
  const g4 = createGame();
  load(g4, 'csr.js');
  ev(g4, `GAME.state.money.cash = 100000000;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·广州1店', city: '广州', health: 88, revenue: 9000, rating: 4.6, staff: 12 }];
    GAME.state.employees.list = Array.from({ length: 10 }, (_, i) => ({ name: '员工' + (i + 1) }));`);
  ev(g4, 'csrFundInject(100000)');
  const day4 = ev(g4, 'GAME.state.time.day');
  if (ev(g4, '!!(GAME.state.csr && GAME.state.csr.fund && GAME.state.csr.fund.startedDay != null)')) {
    ev(g4, `GAME.state.csr.fund.nextCycleDay = ${day4 - 10000}; GAME.state.csr.lastDay = ${day4 - 1};`);
    const cycles0 = ev(g4, 'GAME.state.csr.fund.cycles || 0');
    ev(g4, `csrV250Tick(${day4})`);
    expect((ev(g4, 'GAME.state.csr.fund.cycles || 0')) - cycles0).toBeLessThanOrEqual(13);
  }

  // 城市竞品净变化：天文日与存档上限日同值，不逐日磨
  const g5 = createGame();
  load(g5, 'citystats.js');
  expect(ev(g5, 'cityCompetitorNet(1000000000)')).toBe(ev(g5, 'cityCompetitorNet(36500)'));
  expect(ev(g5, 'cityCompetitorNet(Infinity)')).toBe(ev(g5, 'cityCompetitorNet(36500)'));
});

test('城市调研报告文案：不裸写第X天，回段日子与实际一致', () => {
  const g = createGame(); // harness 已加载 expand.js，gDay=214
  ev(g, `GAME.state.money.cash = 1000000; startCityResearch('成都')`);
  let html = ev(g, `renderCityResearchReport('成都')`);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('还要等 2 天'); // 人口段 elapsed>=2 才回
  ev(g, 'gDay += 2');
  html = ev(g, `renderCityResearchReport('成都')`);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('还要等 2 天'); // 市场段 elapsed>=4 才回
});

test('没问题面锁定：onclick 入口全有定义、CSV 三处防注入、实现词不进界面', () => {
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name === 'tests') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.js')) files.push(p);
    }
  };
  walk(SB);
  const defs = new Set(); const callees = new Set();
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)) defs.add(m[1]);
    for (const m of src.matchAll(/(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function|\()/g)) defs.add(m[1]);
    for (const m of src.matchAll(/on(?:click|change|input)\s*=\s*\\?"\s*(?:return\s+)?([A-Za-z_$][\w$.]*)\s*\(/g)) callees.add(m[1]);
  }
  expect(callees.size).toBeGreaterThan(50);
  for (const c of callees) {
    if (c.includes('.') || c === 'if') continue; // GAME.mut.* 由 v271 注册表口径兜底；if 为内联条件守卫
    expect(defs.has(c), `onclick 入口 ${c} 无定义`).toBe(true);
  }
  const g = createGame();
  load(g, 'governance.js'); load(g, 'overseas.js'); load(g, 'founder/founder2.js');
  for (const fn of ['_gvCsvCell', '_ovCsvCell', '_fdr2CsvCell']) {
    expect(ev(g, `${fn}('=1+1')`)).toBe("'=1+1");
    expect(ev(g, `${fn}('　@SUM(A1)')`)).toBe("'　@SUM(A1)");
    expect(ev(g, `${fn}('|calc')`)).toBe("'|calc");
    expect(ev(g, `${fn}('a,"b"')`)).toBe('"a,""b"""');
    expect(ev(g, `${fn}(-5)`)).toBe('-5');
  }
  const bans = ['状态机', '决策引擎', '规则引擎', '模型口径', '工作台皮肤', 'LLM', 'GOAP'];
  for (const f of files) {
    if (f.endsWith('suite.js')) continue; // V23 旧原型，不进 twin 拼接
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
      for (const b of bans) {
        if (line.includes(b) && /['"`]/.test(line) && !line.includes('test(t)')) {
          throw new Error(`${path.relative(SB, f)}:${i + 1} 界面字符串含禁令词 ${b}`);
        }
      }
    });
  }
});
