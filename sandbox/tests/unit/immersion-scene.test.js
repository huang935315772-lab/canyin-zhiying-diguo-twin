/* #4 进店视察重版（v1.8）：推门进店全景 + 后厨状态模拟。
 * 数据层 immStoreScene（immersion.js）+ 界面层 immStoreSceneUI /
 * ImmUI.openStoreScene（immersion-ui.js）。轻版三按钮的回归仍由
 * tests/unit/immersion.test.js 的 #4 用例覆盖，本文件只加：
 * ① 场景数据读真实数（flowState / 出餐均值 / 门店字段），无真实数不编数；
 * ② 8 家详细店逐店可进；③ 三区（前厅/后厨/收银台）逐项可交互或有真实状态；
 * ④ 场景内拍板与轻版同一批后果；⑤ 轻版汇报区新增「推门进店」入口。
 * 跑法：cd sandbox && npx vitest run tests/unit/immersion-scene.test.js */
import { test, expect, beforeEach } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FILES = [
  'ledger.js', 'portraits.js', 'customer/customers.js', 'crisis/crisis.js',
  'competition/rivals.js', 'delivery.js', 'dish/dishes.js',
  'finance/accounting.js', 'finance/ledger.js', 'finance/statements.js',
  'finance/adjustments.js', 'finance/forecast.js', 'finance/wacc.js',
  'finance/dcf.js', 'finance/multiples.js', 'finance/valuation.js',
  'finance/valuation-report.js', 'sim.js', 'immersion.js', 'immersion-ui.js',
];
const EIGHT = [
  [1, '行无疆·上海1店', '赵明轩'], [2, '行无疆·北京1店', '何丽娜'],
  [3, '行无疆·广州1店', '马俊杰'], [4, '行无疆·深圳1店', '朱晓燕'],
  [5, '行无疆·杭州1店', '胡文斌'], [6, '行无疆·上海2店', '郭雪梅'],
  [7, '行无疆·北京2店', '林志鹏'], [8, '行无疆·广州2店', '罗美玲'],
];

let g;
beforeEach(() => {
  g = createGame();
  for (const f of FILES) runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()'); ev(g, 'SIM.reset()'); ev(g, 'SIM.bind()');
  ev(g, 'seedAppr()'); ev(g, 'seedCross()');
  ev(g, 'GAME_CASH = 20000000');
});
function seedEight() {
  ev(g, `GAME.state.stores.list = [${EIGHT.map(([id, name, mgr]) =>
    `{ id: ${id}, name: '${name}', mgr: '${mgr}', city: '广州', zone: '天河', health: 80, revenue: 5200, profit: 600, rating: 4.3, seats: 40, staff: 12, status: '营业中', cert: '齐全' }`).join(',')}]; SIM.bind(); immEnsure();`);
}

/* ================= 数据层 ================= */
test('#4 重版数据：场景读真实数，今日客流/营收到位，无配送单时出餐均值为空', () => {
  ev(g, `GAME.state.stores.list[0].mgr = '马俊杰';`); /* harness 种子店无 mgr 字段，先补店长 */
  const sc = ev(g, 'immStoreScene(1)');
  expect(sc).not.toBeNull();
  expect(sc.storeName).toBe('天河城店');
  expect(sc.health).toBe(80);
  expect(sc.mgrName).toBe('马俊杰');
  expect(sc.mgrSatisfaction).toBe(70);
  expect(typeof sc.todayOrders).toBe('number');
  expect(typeof sc.todayRev).toBe('number');
  expect(typeof sc.todayArrived).toBe('number');
  expect(sc.cookAvg).toBeNull(); /* 当天无配送单：不编数 */
  expect(sc.cookLabel).toBe('暂无数据');
  expect(sc.hall).toBeTruthy();
  expect(sc.kitchen).toBeTruthy();
  expect(typeof sc.hall.queue).toBe('number');
  expect(typeof sc.kitchen.cooking).toBe('number');
  expect(typeof sc.kitchen.note).toBe('string');
  expect(typeof sc.hall.note).toBe('string');
});

test('#4 重版数据：flowState 活数进场景——排队/等锅/已结账如实反映', () => {
  const f = 'SIM.flowState(GAME.state.stores.list[0])';
  ev(g, `${f}.queue = 6; ${f}.seated = 30; ${f}.toCook = 5; ${f}.cooking = 2; ${f}.ready = 3; ${f}.todayPaid = 37; ${f}.todayRev = 4200; ${f}.todayArrived = 52; ${f}.lost = 2;`);
  const sc = ev(g, 'immStoreScene(1)');
  expect(sc.hall.queue).toBe(6);
  expect(sc.hall.seated).toBe(30);
  expect(sc.hall.lost).toBe(2);
  expect(sc.hall.note).toMatch(/排起了队/);
  expect(sc.kitchen.toCook).toBe(5);
  expect(sc.kitchen.cooking).toBe(2);
  expect(sc.kitchen.ready).toBe(3);
  expect(sc.kitchen.note).toMatch(/正在赶/);
  expect(sc.todayOrders).toBe(37);
  expect(sc.todayRev).toBe(4200);
  expect(sc.todayArrived).toBe(52);
  ev(g, `${f}.queue = 0; ${f}.lost = 0; ${f}.toCook = 0; ${f}.cooking = 3;`);
  const sc2 = ev(g, 'immStoreScene(1)');
  expect(sc2.hall.note).toMatch(/满满当当/);
  expect(sc2.kitchen.note).toMatch(/跟得上/);
});

test('#4 重版数据：8 家详细店逐店可进，店名/店长一一对应', () => {
  seedEight();
  for (const [id, name, mgr] of EIGHT) {
    const sc = ev(g, `immStoreScene(${id})`);
    expect(sc).not.toBeNull();
    expect(sc.storeName).toBe(name);
    expect(sc.mgrName).toBe(mgr);
    expect(sc.hall).toBeTruthy();
    expect(sc.kitchen).toBeTruthy();
    expect(sc.canPraise).toBe(true);
  }
  expect(ev(g, 'immStoreScene(999)')).toBeNull();
});

test('#4 重版数据：轻版今日客流也读到按店拆分（todayOrders/todayRev/todayArrived）', () => {
  const f = 'SIM.flowState(GAME.state.stores.list[0])';
  ev(g, `${f}.todayPaid = 12; ${f}.todayRev = 1500; ${f}.todayArrived = 20;`);
  const d = ev(g, 'immStoreVisit(1)');
  expect(d.todayOrders).toBe(12);
  expect(d.todayRev).toBe(1500);
  expect(d.todayArrived).toBe(20);
});

test('#4 重版回归：场景内表扬与轻版同一批后果，重读场景即见冷却', () => {
  seedEight();
  const sc0 = ev(g, 'immStoreScene(3)');
  expect(sc0.mgrSatisfaction).toBe(70);
  expect(sc0.canPraise).toBe(true);
  expect(ev(g, 'immVisitPraise(3).ok')).toBe(true);
  const sc1 = ev(g, 'immStoreScene(3)');
  expect(sc1.mgrSatisfaction).toBe(75);
  expect(sc1.canPraise).toBe(false);
  expect(sc1.praiseCooldownDays).toBe(7);
  expect(ev(g, 'GAME.state.stores.list[2].health')).toBe(81);
});

/* ================= 界面层（纯字符串） ================= */
test('#4 重版界面：轻版汇报区新增「推门进店」入口，三按钮都在', () => {
  const html = ev(g, `immStoreVisitUI({ id: 1, name: '天河城店', mgr: '马俊杰', health: 80 }, { line: '今天一切正常。', orders: 12, cookNote: '顺畅', cookMin: 11, praiseCooldown: false, mgrSatisfaction: 70, mgrMood: 70, mgrStress: 40 }, null)`);
  expect(html).toContain('推门进店');
  expect(html).toContain('data-imm-visit="scene"');
  expect(html).toContain('data-imm-store="1"');
  expect(html).toContain('data-imm-visit="praise"');
  expect(html).toContain('data-imm-visit="scold"');
  expect(html).toContain('data-imm-visit="rectify"');
  expect(html).toContain('今日客流');
});

test('#4 重版界面：三区各有真实状态；表扬冷却时场景内按钮置灰', () => {
  ev(g, `SIM.flowState(GAME.state.stores.list[0]).queue = 6; SIM.flowState(GAME.state.stores.list[0]).toCook = 4; SIM.flowState(GAME.state.stores.list[0]).cooking = 1; SIM.flowState(GAME.state.stores.list[0]).todayPaid = 37; SIM.flowState(GAME.state.stores.list[0]).todayRev = 4200;`);
  const sc = ev(g, 'immStoreScene(1)');
  put(g, '__sc', sc);
  const hall = ev(g, `immStoreSceneUI(__sc, 'hall')`);
  const kitchen = ev(g, `immStoreSceneUI(__sc, 'kitchen')`);
  const till = ev(g, `immStoreSceneUI(__sc, 'till')`);
  expect(ev(g, `immStoreSceneUI(__sc, 'hall')`)).toContain('门口排队');
  expect(ev(g, `immStoreSceneUI(__sc, 'hall')`)).toContain('座位占用');
  expect(ev(g, `immStoreSceneUI(__sc, 'kitchen')`)).toContain('灶上正做');
  expect(ev(g, `immStoreSceneUI(__sc, 'kitchen')`)).toContain('等着下锅');
  expect(ev(g, `immStoreSceneUI(__sc, 'kitchen')`)).toContain('出餐平均');
  expect(ev(g, `immStoreSceneUI(__sc, 'till')`)).toContain('今日已结账');
  expect(ev(g, `immStoreSceneUI(__sc, 'till')`)).toContain('今日营收');
  expect(ev(g, `immStoreSceneUI(__sc, 'till')`)).toContain('¥4,200');
  for (const z of ['hall', 'kitchen', 'till']) {
    const h = ev(g, `immStoreSceneUI(__sc, '${z}')`);
    expect(h).toContain('前厅');
    expect(h).toContain('后厨');
    expect(h).toContain('收银台');
    expect(h).toContain('data-imm-scene-act="praise"');
    expect(h).toContain('data-imm-scene-act="scold"');
    expect(h).toContain('data-imm-scene-act="rectify"');
    expect(h).toContain('推门进店');
  }
  expect(hall).not.toContain('灶上正做');
  expect(kitchen).not.toContain('今日已结账');
  expect(till).not.toContain('门口排队');
  ev(g, 'immVisitPraise(1)');
  const cooled = ev(g, `immStoreSceneUI(immStoreScene(1), 'hall')`);
  expect(cooled).toContain('disabled');
  expect(cooled).toContain('7 天内已经表扬过一次了');
});

/* ================= 接线（假 DOM） ================= */
function fakeBtn(dataset) {
  const handlers = {};
  return {
    dataset, disabled: false, textContent: '',
    addEventListener(ev2, fn) { (handlers[ev2] = handlers[ev2] || []).push(fn); },
    click() { (handlers.click || []).forEach((fn) => fn()); },
    closest() { return null; },
  };
}
test('#4 重版接线：点「推门进店」开场景、不触发轻版回调；点表扬走轻版回调', () => {
  const sceneBtn = fakeBtn({ immVisit: 'scene' });
  const praiseBtn = fakeBtn({ immVisit: 'praise' });
  const container = {
    dataset: {},
    querySelector: (sel) => (sel === '[data-imm-store]' ? { dataset: { immStore: '1' } } : null),
    querySelectorAll: () => [sceneBtn, praiseBtn],
  };
  put(g, '__container', container);
  const calls = { opened: null, action: null };
  put(g, '__calls', calls);
  ev(g, `ImmUI.openStoreScene = function (id) { __calls.opened = String(id); return true; };`);
  ev(g, `immWireStoreVisit(__container, { onAction: function (a) { __calls.action = a; } });`);
  sceneBtn.click();
  expect(ev(g, '__calls.opened')).toBe('1');
  expect(ev(g, '__calls.action')).toBeNull();
  praiseBtn.click();
  expect(ev(g, '__calls.action')).toBe('praise');
});

/* ================= v1.8 修：单次分发 =================
 * 场景三按钮各点一次，效果恰好单次；生产 onAction 忠实模拟（执行一次 +
 * 重绘详情页），只记不执行的桩会掩盖双发。训话/整改没有冷却：本月训话计数
 * 本来就是按次记的，第二次点就是第二次训话——断言是“每点一次只生效
 * 一次”，不多不少；表扬靠 7 天冷却挡住第二次点击。 */
function openSceneWithProdAction(storeId) {
  const btns = { zone: {}, act: {}, close: [] };
  let hostHtml = '';
  const host = {
    id: '',
    get innerHTML() { return hostHtml; },
    set innerHTML(v) {
      hostHtml = String(v);
      btns.zone = {}; btns.act = {}; btns.close = [];
      for (const m of hostHtml.matchAll(/data-imm-zone="([^"]+)"/g)) btns.zone[m[1]] = fakeBtn({ immZone: m[1] });
      for (const m of hostHtml.matchAll(/data-imm-scene-act="([^"]+)"/g)) btns.act[m[1]] = fakeBtn({ immSceneAct: m[1] });
      for (const m of hostHtml.matchAll(/data-imm-scene-close="1"/g)) btns.close.push(fakeBtn({}));
      host._msg = { textContent: '' };
    },
    querySelector: (sel) => {
      if (sel === '#immSceneOverlay') return { addEventListener() {} };
      if (sel === '[data-imm-scene-msg]') return host._msg || { textContent: '' };
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === '[data-imm-zone]') return Object.values(btns.zone);
      if (sel === '[data-imm-scene-act]') return Object.values(btns.act);
      if (sel === '[data-imm-scene-close]') return btns.close;
      return [];
    },
  };
  const docStub = {
    getElementById: (id) => (id === 'immSceneHost' ? host : null),
    createElement: () => host,
    body: { appendChild() {} },
    querySelector: () => null,
  };
  put(g, '__docStub', docStub);
  put(g, '__host', host);
  put(g, '__btns', btns);
  put(g, '__redraws', { n: 0 });
  ev(g, 'globalThis.document = __docStub;');
  ev(g, `ImmUI._sceneOnAction = function (a) {
    if (a === 'praise') immVisitPraise(${storeId});
    else if (a === 'scold') immVisitScold(${storeId});
    else if (a === 'rectify') immVisitRectify(${storeId});
    __redraws.n++; /* storeDetail(B, s) 重绘 */
  };`);
  expect(ev(g, `ImmUI.openStoreScene(${storeId})`)).toBe(true);
}

test('v1.8 修：场景三按钮各点一次，效果恰好单次，成功有话、详情重绘一次', () => {
  seedEight();
  openSceneWithProdAction(3);
  /* 训话一次：满意度 -4、压力 +6、本月计数 +1，不多不少 */
  ev(g, `__btns.act['scold'].click();`);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(66);
  expect(ev(g, 'immStoreScene(3).mgrStress')).toBe(46);
  expect(ev(g, `immState().scoldLog['3'].count`)).toBe(1);
  expect(ev(g, '__redraws.n')).toBe(1);
  expect(ev(g, `__host._msg.textContent`)).toBe('店长点头记下了，说这就去盯着改。');
  /* 整改一次：恰好 1 个同名任务，健康 -1 */
  ev(g, `__btns.act['rectify'].click();`);
  expect(ev(g, `GAME.state.cross.task.filter(t => t.name === '进店视察整改：行无疆·广州1店').length`)).toBe(1);
  expect(ev(g, 'GAME.state.stores.list[2].health')).toBe(79);
  expect(ev(g, '__redraws.n')).toBe(2);
  expect(ev(g, `__host._msg.textContent`)).toBe('整改的话已经传下去了，三天后回来验收。');
  /* 表扬一次：满意度 +5、心情 +5、健康 +1 */
  ev(g, `__btns.act['praise'].click();`);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(71);
  expect(ev(g, 'immStoreScene(3).mgrMood')).toBe(75);
  expect(ev(g, 'GAME.state.stores.list[2].health')).toBe(80);
  expect(ev(g, '__redraws.n')).toBe(3);
  expect(ev(g, `__host._msg.textContent`)).toBe('店长笑呵呵地应下了，说一定好好干。');
  ev(g, `__btns.close[0].click();`);
});

test('v1.8 修：重复点击——表扬靠 7 天冷却挡住，训话每点一次只生效一次', () => {
  seedEight();
  openSceneWithProdAction(3);
  ev(g, `__btns.act['praise'].click();`);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(75);
  /* 冷却后重绘的表扬按钮是 disabled 的，再点无事；就算绕开 disabled 点，
   * 逻辑层冷却守卫也返回 ok:false，效果不再动 */
  expect(ev(g, `__host.innerHTML`)).toContain('disabled');
  ev(g, `__btns.act['praise'].disabled = true; __btns.act['praise'].click();`);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(75);
  expect(ev(g, 'GAME.state.stores.list[2].health')).toBe(81);
  expect(ev(g, 'immVisitPraise(3).ok')).toBe(false);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(75);
  /* 训话没有冷却：点两次就是两次训话，每次恰好 -4/+6/计数 +1，不多不少 */
  ev(g, `__btns.act['scold'].click();`);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(71);
  expect(ev(g, `immState().scoldLog['3'].count`)).toBe(1);
  ev(g, `__btns.act['scold'].click();`);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(67);
  expect(ev(g, 'immStoreScene(3).mgrStress')).toBe(52);
  expect(ev(g, `immState().scoldLog['3'].count`)).toBe(2);
  ev(g, `__btns.close[0].click();`);
});

test('v1.8 修：轻版三按钮同样单次分发（同一根因，免得只修场景漏了详情页）', () => {
  seedEight();
  const scoldBtn = fakeBtn({ immVisit: 'scold' });
  const rectifyBtn = fakeBtn({ immVisit: 'rectify' });
  const container = { dataset: {}, querySelector: () => null, querySelectorAll: () => [scoldBtn, rectifyBtn] };
  put(g, '__container', container);
  put(g, '__redraws', { n: 0 });
  ev(g, `immWireStoreVisit(__container, { onAction: function (a) {
    if (a === 'scold') immVisitScold(3);
    else if (a === 'rectify') immVisitRectify(3);
    __redraws.n++;
  } });`);
  scoldBtn.click();
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(66);
  expect(ev(g, 'immStoreScene(3).mgrStress')).toBe(46);
  expect(ev(g, `immState().scoldLog['3'].count`)).toBe(1);
  expect(ev(g, '__redraws.n')).toBe(1);
  rectifyBtn.click();
  expect(ev(g, `GAME.state.cross.task.filter(t => t.name === '进店视察整改：行无疆·广州1店').length`)).toBe(1);
  expect(ev(g, 'GAME.state.stores.list[2].health')).toBe(79);
  expect(ev(g, '__redraws.n')).toBe(2);
});

test('#4 重版接线：场景真开、切区、场景内表扬真生效、关掉', () => {
  seedEight();
  /* 假 document：host 注册表 + innerHTML 解析出各按钮 */
  const btns = { zone: {}, act: {}, close: [] };
  let hostHtml = '';
  const host = {
    id: '',
    get innerHTML() { return hostHtml; },
    set innerHTML(v) {
      hostHtml = String(v);
      btns.zone = {}; btns.act = {}; btns.close = [];
      for (const m of hostHtml.matchAll(/data-imm-zone="([^"]+)"/g)) btns.zone[m[1]] = fakeBtn({ immZone: m[1] });
      for (const m of hostHtml.matchAll(/data-imm-scene-act="([^"]+)"/g)) btns.act[m[1]] = fakeBtn({ immSceneAct: m[1] });
      for (const m of hostHtml.matchAll(/data-imm-scene-close="1"/g)) btns.close.push(fakeBtn({}));
      host._msg = { textContent: '' };
    },
    querySelector: (sel) => {
      if (sel === '#immSceneOverlay') return { addEventListener() {} };
      if (sel === '[data-imm-scene-msg]') return host._msg || { textContent: '' };
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === '[data-imm-zone]') return Object.values(btns.zone);
      if (sel === '[data-imm-scene-act]') return Object.values(btns.act);
      if (sel === '[data-imm-scene-close]') return btns.close;
      return [];
    },
  };
  const docStub = {
    getElementById: (id) => (id === 'immSceneHost' ? host : null),
    createElement: () => host,
    body: { appendChild() {} },
    querySelector: () => null,
  };
  put(g, '__docStub', docStub);
  put(g, '__host', host);
  put(g, '__btns', btns);
  ev(g, 'globalThis.document = __docStub;');
  const actions = [];
  put(g, '__actions', actions);
  /* 生产 onAction 忠实模拟（twin.html 单店详情处）：执行一次 + 重绘详情页。
   * 只记不执行的桩会掩盖双发 bug（v1.8 修：场景处理器曾先调 api.visitAction
   * 又调 _sceneOnAction，两路各执行一次）。 */
  put(g, '__redraws', { n: 0 });
  ev(g, `ImmUI._sceneOnAction = function (a) {
    var r = null;
    if (a === 'praise') r = immVisitPraise(3);
    else if (a === 'scold') r = immVisitScold(3);
    else if (a === 'rectify') r = immVisitRectify(3);
    __actions.push(a);
    __redraws.n++; /* storeDetail(B, s) 重绘 */
  };`);
  expect(ev(g, 'ImmUI.openStoreScene(3)')).toBe(true);
  expect(ev(g, `__host.innerHTML`)).toContain('推门进店');
  expect(ev(g, `__host.innerHTML`)).toContain('行无疆·广州1店');
  expect(ev(g, `__host.innerHTML`)).toContain('门口排队');
  /* 切到后厨 */
  ev(g, `__btns.zone['kitchen'].click();`);
  expect(ev(g, `__host.innerHTML`)).toContain('灶上正做');
  /* 场景内表扬：店长满意度真 +5，onAction 被调一次，场景重绘后仍在 */
  ev(g, `__btns.act['praise'].click();`);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(75);
  expect(ev(g, '__actions')).toEqual(['praise']);
  expect(ev(g, '__redraws.n')).toBe(1);
  expect(ev(g, `__host._msg.textContent`)).toBe('店长笑呵呵地应下了，说一定好好干。');
  expect(ev(g, `__host.innerHTML`)).toContain('推门进店');
  /* 再点表扬：冷却中，按钮 disabled，点之无事 */
  ev(g, `__btns.act['praise'].disabled = true; __btns.act['praise'].click();`);
  expect(ev(g, 'immStoreScene(3).mgrSatisfaction')).toBe(75);
  /* 关闭 */
  ev(g, `__btns.close[0].click();`);
  expect(ev(g, `__host.innerHTML`)).toBe('');
});
