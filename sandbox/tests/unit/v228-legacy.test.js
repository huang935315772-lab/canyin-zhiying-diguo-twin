/* v2.28 遗留三小项收尾：
 * ① 法务工作台待审清单列入完整版尽调单（下单审批 + 报告复核，
 *    同 v2.25 加盟细查口径：法务没核完批不了、批下来才扣费下单、
 *    复核过结论才生效；通用待审批列表不重复列、不绕日子闸门）；
 * ② 菜品研发界面在研菜品补黑金试吃入口（开启试吃 / 先给金卡黑金
 *    卖一周 / 反馈出来拍板上市，真实触发会员试吃流程并有反馈）；
 * ③ 对手品牌整体收购员工逐人进花名册（姓名/岗位/门店/薪资与
 *    现有花名册同字段，门店个体同人同账，计数与花名册一致，
 *    整合期流失落到具体人，旧档按当前人数补齐一次）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ACQ_SRC = fs.readFileSync(path.join(SB, 'acquire', 'acquire.js'), 'utf8');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

const STORES = [
  { id: 1, name: '行无疆·上海1店', city: '上海', zone: '交通枢纽', kind: '粉面', rating: 4.4, lat: 31.204, lng: 121.4263, staff: 9, revenue: 11614, profit: 1715, health: 88, status: '营业中' },
  { id: 2, name: '行无疆·北京1店', city: '北京', zone: '大学城', kind: '快餐', rating: 3.6, lat: 39.991, lng: 116.352, staff: 28, revenue: 22922, profit: 3236, health: 75, status: '营业中' },
  { id: 3, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', kind: '米线', rating: 4.3, lat: 23.125, lng: 113.319, staff: 15, revenue: 7182, profit: 231, health: 88, status: '营业中' },
  { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '居民区', kind: '茶饮', rating: 4.2, lat: 22.518, lng: 113.937, staff: 24, revenue: 6208, profit: 304, health: 85, status: '营业中' },
  { id: 5, name: '行无疆·杭州1店', city: '杭州', zone: '写字楼区域', kind: '烧烤', rating: 3.8, lat: 30.252, lng: 120.213, staff: 7, revenue: 16626, profit: 1896, health: 82, status: '营业中' },
  { id: 6, name: '行无疆·上海2店', city: '上海', zone: '居民区', kind: '面馆', rating: 4.5, lat: 31.2009, lng: 121.4745, staff: 16, revenue: 21593, profit: 510, health: 78, status: '营业中' },
  { id: 7, name: '行无疆·北京2店', city: '北京', zone: '交通枢纽', kind: '烘焙', rating: 4.7, lat: 39.863, lng: 116.378, staff: 13, revenue: 3790, profit: 75, health: 92, status: '营业中' },
  { id: 8, name: '行无疆·广州2店', city: '广州', zone: '交通枢纽', kind: '酒馆', rating: 3.9, lat: 22.989, lng: 113.27, staff: 10, revenue: 6000, profit: -500, health: 55, status: '营业中' },
];
function acqGame(cash = 60000000) {
  const g = createGameWithNewMods();
  runInContext(ACQ_SRC, g, { filename: 'acquire.js' });
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.stores.list = ${JSON.stringify(STORES)};
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.money.cash = ${cash};
    acqState(); rivalState();`);
  return g;
}
function acqTo(g, day) { ev(g, `GAME.state.time.day = ${day}; acqDayTick(${day})`); }
function injectTarget(g) {
  ev(g, `acqState().market.push({
    id: 'ACQMTEST', kind: 'indie-single', name: '测试小馆', city: '广州', zone: '客村',
    stores: [{ zone: '客村', city: '广州', kind: '粤菜', area: 150, seats: 60, openDay: 0, ageDays: 800,
      rentC: 5000000, staff: 12, staffYears: 3, revYrC: 300000000, ebitdaYrC: 30000000 }],
    storeCount: 1, reason: 'loss-exit', listedDay: acqDay(), expireDay: acqDay() + 90,
    askC: 300000000, infoLevel: 'public', seed: 12345,
    trueRevC: 300000000, trueEbitdaC: 30000000, annualRentC: 60000000,
    reportedRevC: 400000000, reportedEbitdaC: 60000000,
    segAffinity: { office: 0.3, student: 0.1, family: 0.4, tourist: 0.2 }, repEst: 52,
    issues: [{ key: 'lease-short', label: '租约只剩不到一年', surface: true, found: false, fixCostC: 0 }],
    ddCount: 0,
  })`);
  return 'ACQMTEST';
}
/* 捕获法务待审卡的批/驳按钮点击处理（同 v225 法务工作台按钮测法） */
function legalClicks(g) {
  ev(g, `(function () {
    globalThis.__legalEl = { innerHTML: '', querySelectorAll: function (sel) {
      var mk = function (attr, key) {
        return { getAttribute: function () { return globalThis.__legalDealId; },
          addEventListener: function (evName, fn) { globalThis[key] = fn; } };
      };
      if (sel.indexOf('legal-ok') >= 0) return [mk('data-acq-legal-ok', '__legalOkClick')];
      if (sel.indexOf('legal-no') >= 0) return [mk('data-acq-legal-no', '__legalNoClick')];
      return [];
    } };
    globalThis.__legalEl.innerHTML = acqLegalPendingHTML();
    acqBindLegalPending(globalThis.__legalEl, null);
  })()`);
}

test('法务待审清单：完整版尽调下单与复核都列得出、点得动，通用列表不重复列', () => {
  const g = acqGame();
  const tid = injectTarget(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const start = ev(g, `GAME.mut.acquire.startDD('${tid}', 'full')`);
  expect(start.ok).toBe(true);
  ev(g, `globalThis.__legalDealId = '${start.dealId}'`);
  // 待审清单（只读口与界面同一份）
  const pend = J(g, 'GAME.sel.acqLegalPending()');
  expect(pend).toHaveLength(1);
  expect(pend[0].kind).toBe('下单审批');
  expect(pend[0].targetName).toBe('测试小馆');
  expect(pend[0].amountYuan).toBe(start.feeC / 100);
  expect(pend[0].approvalId).toBe(start.approvalId);
  const html = ev(g, 'acqLegalPendingHTML()');
  expect(html).toContain('等着批的完整版尽调单');
  expect(html).toContain('测试小馆');
  expect(html).toContain('批了，做完整版尽调');
  expect(html).toContain('驳回，不查了（不扣钱）');
  expect(html).toContain('法务正在看');
  // 法务工作台审批管理页：通用待审批不再重复列这张尽调单
  const wbHtml = ev(g, `(function () {
    var el = { innerHTML: '', firstChild: null,
      querySelectorAll: function () { return []; },
      insertBefore: function () {} };
    wbApprovals(el, null, DEPTS.find(function (d) { return d.id === 'law'; }));
    return el.innerHTML;
  })()`);
  expect(wbHtml).not.toContain('请对「测试小馆」做完整版尽职调查');
  // 当天点批：法务没核完，批不了、零扣费、单子还在清单里
  legalClicks(g);
  ev(g, '__legalOkClick()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'acqLegalPending()')).toHaveLength(1);
  expect(ev(g, '__legalEl.innerHTML')).toContain('等着批的完整版尽调单');
  // 次日点批：真扣费立项，清单转查证中进度
  acqTo(g, ev(g, 'acqDay()') + 1);
  legalClicks(g);
  ev(g, '__legalOkClick()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - start.feeC / 100);
  expect(ev(g, `acqDealById('${start.dealId}').ddState`)).toBe('查证中');
  expect(J(g, 'acqLegalPending()')).toHaveLength(0);
  expect(ev(g, '__legalEl.innerHTML')).toContain('完整版尽调进行中');
  expect(ev(g, '__legalEl.innerHTML')).toContain('眼下没有等着批的完整版尽调单');
  // 报告到了：复核单进清单，批过结论才生效
  const doneDay = ev(g, `acqDealById('${start.dealId}').ddDoneDay`);
  acqTo(g, doneDay);
  const pend2 = J(g, 'acqLegalPending()');
  expect(pend2).toHaveLength(1);
  expect(pend2[0].kind).toBe('报告复核');
  expect(pend2[0].grade).toBeTruthy();
  const html2 = ev(g, 'acqLegalPendingHTML()');
  expect(html2).toContain('完整版尽调报告复核');
  expect(html2).toContain('复核通过，结论生效');
  expect(ev(g, `acqDealById('${start.dealId}').ddReport`)).toBeNull();
  acqTo(g, doneDay + 1);
  legalClicks(g);
  ev(g, '__legalOkClick()');
  expect(ev(g, `acqDealById('${start.dealId}').ddState`)).toBe('已生效');
  expect(J(g, 'acqLegalPending()')).toHaveLength(0);
  for (const bad of ['状态机', '决策引擎', '规则引擎', 'GOAP', 'LLM', '模型口径', 'ddState', 'acqDealId']) {
    expect(html).not.toContain(bad);
    expect(html2).not.toContain(bad);
  }
}, 60000);

test('法务工作台卡片真实可点：wbLawLegalCard 渲染待审单并批下单', () => {
  const g = acqGame();
  const tid = injectTarget(g);
  const start = ev(g, `GAME.mut.acquire.startDD('${tid}', 'full')`);
  acqTo(g, ev(g, 'acqDay()') + 1);
  ev(g, `(function () {
    var box = { innerHTML: '', querySelectorAll: function (sel) {
      if (sel.indexOf('legal-ok') < 0) return [];
      return [{ getAttribute: function () { return '${start.dealId}'; },
        addEventListener: function (evName, fn) { globalThis.__wbLegalOk = fn; } }];
    } };
    globalThis.__wbLegalBox = box;
    document.createElement = function () {
      return { innerHTML: '', querySelector: function () { return box; } };
    };
    var el = { firstChild: null, inserted: null,
      insertBefore: function (card) { this.inserted = card; } };
    globalThis.__wbLegalEl = el;
    wbLawLegalCard(el, null, DEPTS.find(function (d) { return d.id === 'law'; }));
  })()`);
  expect(ev(g, '__wbLegalBox.innerHTML')).toContain('等着批的完整版尽调单');
  expect(ev(g, '__wbLegalBox.innerHTML')).toContain('测试小馆');
  ev(g, '__wbLegalOk()');
  expect(ev(g, `acqDealById('${start.dealId}').ddState`)).toBe('查证中');
  expect(ev(g, '__wbLegalBox.innerHTML')).toContain('完整版尽调进行中');
}, 60000);

test('法务待审清单驳回：下单驳回零扣费、清单清空、可重新申请', () => {
  const g = acqGame();
  const tid = injectTarget(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const start = ev(g, `GAME.mut.acquire.startDD('${tid}', 'full')`);
  ev(g, `globalThis.__legalDealId = '${start.dealId}'`);
  legalClicks(g);
  ev(g, '__legalNoClick()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(J(g, 'acqLegalPending()')).toHaveLength(0);
  expect(ev(g, `acqDealById('${start.dealId}').stage`)).toBe('接洽中');
  expect(ev(g, `GAME.mut.acquire.startDD('${tid}', 'full').ok`)).toBe(true);
  expect(J(g, 'acqLegalPending()')).toHaveLength(1);
}, 60000);

/* ---- 菜品试吃入口 ---- */
const INV = [
  ['五花肉（冷鲜）', '5,000 斤', '120 斤'], ['鸡蛋', '8,000 个', '300 个'],
  ['食用油（大豆）', '2,000 升', '60 升'], ['面粉（高筋）', '3,000 斤', '90 斤'],
  ['大米（东北）', '4,000 斤', '150 斤'], ['青菜（时令）', '2,000 斤', '200 斤'],
  ['辣椒（干）', '500 斤', '10 斤'], ['花椒', '200 斤', '4 斤'],
  ['鸡精/调味包', '6,000 包', '200 包'], ['冻品虾仁', '800 斤', '20 斤'],
];
function dishGame() {
  const g = createGame();
  for (const f of ['customer/customers.js', 'member/member.js', 'dish/dishes.js', 'dish/dish-ui.js']) {
    runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  }
  ev(g, 'seedTalent()'); ev(g, 'enrichEMP()');
  ev(g, 'GAME.state.inventory.items = ' + JSON.stringify(INV));
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '粤菜', health: 88, revenue: 9000, seats: 80, todayCust: 0 },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城', kind: '粤菜', health: 87, revenue: 8000, seats: 70, todayCust: 0 }
  ]; GAME.state.money.cash = 500000;`);
  ev(g, 'custState()'); ev(g, 'memberState()'); ev(g, 'dishState()');
  ev(g, 'membExclusiveDishView()'); ev(g, 'membTastingView()');
  return g;
}
function addDish(g, id, opts = {}) {
  const dish = {
    id, name: opts.name || ('新菜' + id), cat: opts.cat || '热菜',
    price: opts.price || 40, quality: opts.quality == null ? 85 : opts.quality,
    stage: opts.stage || '研发中', onDay: null,
    recipe: [{ inv: '鸡精/调味包', qty: 1 }, { inv: '青菜（时令）', qty: 0.2 }],
    rating: 0, ratingCnt: 0, soldToday: 0, soldTotal: 0, hist: [], priceChanges: [],
    limited: false, source: '自研',
    rd: {
      step: '试卖准备', startDay: 200, cycleDays: 8, daysLeft: 0, leaderId: null,
      budgetTier: 'standard', budget: 30000, spent: 25500, topicBonus: 0, topicLabel: '',
      difficulty: 2, rushDays: 0, reworkCount: 0,
      qaVerdict: '通过', qaNote: '', result: opts.result || '可试卖', localTasks: [],
    },
  };
  ev(g, `dishState().library.push(${JSON.stringify(dish)})`);
  return dish;
}

test('在研菜品试吃入口：定型菜有按钮、真实开启试吃、反馈出来能拍板上市', () => {
  const g = dishGame();
  addDish(g, 'new1', { name: '酸汤鱼片', quality: 92, price: 32 });
  addDish(g, 'raw1', { name: '没做完的菜', quality: 0, result: '在研' });
  const html = ev(g, 'DISHUI.pipelineHTML()');
  expect(html).toContain('酸汤鱼片');
  expect(html).toContain('开启黑金试吃（5 天 · 8 折）');
  expect(html).toContain('data-dish-act="tasting-start"');
  expect(html).toContain('先给金卡黑金卖一周');
  // 没定型的菜没有试吃按钮（按钮只挂在定型菜那一行）
  const rawRow = html.split('data-dui-dish="raw1"')[1] || '';
  expect(rawRow).not.toContain('开启黑金试吃');
  // 没定型硬开：拒绝原因原话带回界面
  const bad = J(g, 'dishUIAction("tasting-start", { id: "raw1" })');
  expect(bad.ok).toBe(false);
  expect(bad.reason).toContain('没定型');
  // 真实开启试吃（3 天便于走完反馈）
  const r = J(g, 'dishUIAction("tasting-start", { id: "new1", days: 3, discount: 0.8 })');
  expect(r.ok).toBe(true);
  expect(r.note).toContain('开始给黑金会员试吃了');
  expect(J(g, 'membTastingView()').active).toHaveLength(1);
  const html2 = ev(g, 'DISHUI.pipelineHTML()');
  expect(html2).toContain('正在给黑金会员试吃');
  expect(html2).not.toContain('开启黑金试吃');
  // 结完试吃三天，反馈出来，入口变拍板按钮
  ev(g, `GAME.state.stores.list[0].todayCust = 300; GAME.state.stores.list[1].todayCust = 200;
    GAME.state.time.day = 217; dishDayTick(217);`);
  expect(ev(g, 'memberState().dishTastings.records["new1"].phase')).toBe('feedback');
  const html3 = ev(g, 'DISHUI.pipelineHTML()');
  expect(html3).toContain('黑金会员试吃反馈');
  expect(html3).toContain('直接全员上市');
  expect(html3).toContain('data-dish-act="tasting-decide"');
  const decide = J(g, 'dishUIAction("tasting-decide", { id: "new1", decision: "direct" })');
  expect(decide.ok).toBe(true);
  expect(ev(g, 'dishState().menu.indexOf("new1")')).toBeGreaterThanOrEqual(0);
  for (const badWord of ['状态机', '决策引擎', '规则引擎', 'GOAP', 'LLM', '模型口径', '权重']) {
    expect(html).not.toContain(badWord);
    expect(html3).not.toContain(badWord);
  }
}, 60000);

test('在研菜品试吃按钮真实可点：点击开启试吃并在界面上回话', () => {
  const g = dishGame();
  addDish(g, 'new1', { name: '酸汤鱼片', quality: 92, price: 32 });
  ev(g, `(function () {
    var msgEl = { textContent: '' };
    globalThis.__duiMsgEl = msgEl;
    var el = { innerHTML: dishWorkbenchHTML(),
      addEventListener: function (evName, fn) { if (evName === 'click') globalThis.__duiClick = fn; },
      querySelector: function (sel) { return sel === '#duiMsg' ? msgEl : null; },
      querySelectorAll: function () { return []; } };
    globalThis.__duiEl = el;
    dishWorkbenchBind(el, null, null);
    var btn = { getAttribute: function (n) {
        return n === 'data-dish-act' ? 'tasting-start' : n === 'data-dish-id' ? 'new1' : null; },
      closest: function () { return btn; } };
    globalThis.__duiClick({ target: btn });
  })()`);
  expect(J(g, 'membTastingView()').active).toHaveLength(1);
  expect(ev(g, '__duiMsgEl.textContent')).toContain('开始给黑金会员试吃了');
  expect(ev(g, '__duiEl.innerHTML')).toContain('正在给黑金会员试吃');
}, 60000);

test('在研菜品试吃入口：没有黑金会员时原因摆明、不假开', () => {
  const g = dishGame();
  addDish(g, 'new1', { name: '酸汤鱼片', quality: 88, price: 40 });
  ev(g, `(function () { var st = memberState(); st.byTier.gold += st.byTier.black; st.byTier.black = 0; })()`);
  const r = J(g, 'dishUIAction("tasting-start", { id: "new1" })');
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还没有黑金会员');
  expect(J(g, 'membTastingView()').active).toHaveLength(0);
}, 60000);

/* ---- 品牌收购员工花名册 ---- */
function closeDiandouKeep(g) {
  acqTo(g, 244);
  const start = ev(g, `GAME.mut.acquire.startBrandDeal('diandou')`);
  expect(start.ok).toBe(true);
  const dealId = start.dealId;
  const offer = ev(g, `GAME.mut.acquire.makeOffer('${dealId}', ${start.askC})`);
  expect(offer.reply).toBe('accepted');
  ev(g, `GAME.mut.acquire.acceptDeal('${dealId}')`);
  const cap = ev(g, `GAME.sel.acqLoanQuote('${dealId}', null, 0, 4).capYuan`);
  expect(ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${cap * 100}, 4, null).ok`)).toBe(true);
  expect(ev(g, `GAME.mut.acquire.signDeal('${dealId}', { payPlan: 'installment', downPct: 50, periods: 3 }).ok`)).toBe(true);
  const close = J(g, `(function () { var r = GAME.mut.acquire.chooseIntegMode('${dealId}', 'keep');
    return { ok: r.ok, storeIds: r.storeIds, staffRoster: r.staffRoster, reason: r.reason }; })()`);
  expect(close.ok).toBe(true);
  return { dealId, close };
}
function rosterCheck(g, dealId, storeIds) {
  return J(g, `(function () {
    var stores = GAME.state.stores.list.filter(function (s) { return ${JSON.stringify(storeIds)}.indexOf(s.id) >= 0; });
    var roster = EMP.filter(function (e) { return e.acqDealId === '${dealId}'; });
    var e3 = (GAME.state.sim2 && GAME.state.sim2.emp3 && GAME.state.sim2.emp3.staff) || {};
    return {
      staffSum: stores.reduce(function (n, s) { return n + s.staff; }, 0),
      rosterN: roster.length,
      perStore: stores.map(function (s) {
        var mine = roster.filter(function (e) { return String(e.storeId) === String(s.id); });
        var mgrs = mine.filter(function (e) { return e.pos === '店长'; });
        return { id: s.id, staff: s.staff, roster: mine.length,
          emp3: (e3[s.id] || []).length, mgr: s.mgr,
          mgrName: mgrs.length === 1 ? mgrs[0].name : null, mgrCount: mgrs.length };
      }),
      fieldsOk: roster.every(function (e) {
        return e.name && e.pos && e.salary > 0 && e.storeId != null && e.storeName &&
          e.status === '在职' && e.dept === 'ops' && typeof e.ability === 'number' &&
          typeof e.perf === 'number' && e.risk && e.joinDay > 0;
      }),
      emp3Linked: stores.every(function (s) {
        return (e3[s.id] || []).every(function (x) {
          var e = roster.filter(function (r) { return r.id === x.empId; })[0];
          return e && e.name === x.name && e.salary === x.salary && e.pos === x.pos;
        });
      }),
      salaryAvg: roster.length ? Math.round(roster.reduce(function (n, e) { return n + e.salary; }, 0) / roster.length) : 0,
      namesUnique: new Set(EMP.map(function (e) { return e.name; })).size === EMP.length,
      idsUnique: new Set(EMP.map(function (e) { return e.id; })).size === EMP.length,
    };
  })()`);
}

test('品牌收购员工逐人进花名册：计数对齐、店长落名、整合流失落到人', () => {
  const g = acqGame(30000000);
  const empBefore = ev(g, 'EMP.length');
  const { dealId, close } = closeDiandouKeep(g);
  expect(close.storeIds).toHaveLength(6);
  const chk = rosterCheck(g, dealId, close.storeIds);
  expect(close.staffRoster.people).toBe(chk.staffSum);
  expect(close.staffRoster.stores).toBe(6);
  expect(chk.rosterN).toBe(chk.staffSum);
  expect(ev(g, 'EMP.length')).toBe(empBefore + chk.staffSum);
  for (const row of chk.perStore) {
    expect(row.roster).toBe(row.staff);
    expect(row.emp3).toBe(row.staff);
    expect(row.mgrCount).toBe(1);
    expect(row.mgr).toBe(row.mgrName);
  }
  expect(chk.fieldsOk).toBe(true);
  expect(chk.emp3Linked).toBe(true);
  expect(chk.namesUnique).toBe(true);
  expect(chk.idsUnique).toBe(true);
  expect(chk.salaryAvg).toBeGreaterThan(3800);
  expect(chk.salaryAvg).toBeLessThan(6500);
  // 交接关键人换成真实店长姓名
  const keyPeople = J(g, `acqState().holdings.filter(h => h.dealId === '${dealId}')[0].brandHandover.keyPeople`);
  expect(keyPeople).toHaveLength(6);
  expect(keyPeople).toEqual(close.staffRoster.managers);
  // 重复同步不重复生成
  const again = J(g, `(function () {
    var h = acqState().holdings.filter(function (x) { return x.dealId === '${dealId}'; })[0];
    var d = acqDealById('${dealId}');
    return acqSyncAcquiredStaff(d, acqDealTarget(d), 'keep', h.storeIds, h);
  })()`);
  expect(again.people).toBe(0);
  expect(rosterCheck(g, dealId, close.storeIds).rosterN).toBe(chk.staffSum);
  // 招聘入职 id 不与收购员工撞
  const hired = J(g, `(function () { var e = empHire('ops', '门店运营专员', '测试新人', '测试'); return { id: e.id }; })()`);
  expect(ev(g, `EMP.filter(e => e.id === ${hired.id}).length`)).toBe(1);
  // 整合期满：流失落到具体人，三处计数仍一致，店长不走
  const holding = J(g, `acqState().holdings.filter(h => h.dealId === '${dealId}')[0]`);
  acqTo(g, holding.integEndDay);
  const after = rosterCheck(g, dealId, close.storeIds);
  const report = J(g, `acqState().holdings.filter(h => h.dealId === '${dealId}')[0].integReport`);
  expect(report.churnStaff).toBeGreaterThan(0);
  expect(report.churnedStaff).toHaveLength(report.churnStaff);
  expect(report.churnedStaff.every(c => c.name && c.pos !== '店长' && c.storeName)).toBe(true);
  expect(after.rosterN).toBe(chk.staffSum - report.churnStaff);
  expect(after.staffSum).toBe(after.rosterN);
  for (const row of after.perStore) {
    expect(row.roster).toBe(row.staff);
    expect(row.emp3).toBe(row.staff);
    expect(row.mgrCount).toBe(1);
  }
}, 60000);

test('品牌收购旧档补齐：只有计数的 holding 按当前人数逐人补进花名册一次', () => {
  const g = acqGame(30000000);
  const { dealId, close } = closeDiandouKeep(g);
  const before = rosterCheck(g, dealId, close.storeIds);
  // 模拟 v2.27 旧档：抹掉逐人记录与同步标记，只剩 staff 计数
  ev(g, `(function () {
    EMP = EMP.filter(function (e) { return e.acqDealId !== '${dealId}'; });
    var e3 = GAME.state.sim2.emp3;
    ${JSON.stringify(close.storeIds)}.forEach(function (sid) { delete e3.staff[sid]; });
    var h = acqState().holdings.filter(function (x) { return x.dealId === '${dealId}'; })[0];
    delete h.staffRosterSynced; delete h.staffRosterPeople;
  })()`);
  expect(rosterCheck(g, dealId, close.storeIds).rosterN).toBe(0);
  ev(g, 'acqBrandIntegrationStep(acqState(), acqDay())');
  const after = rosterCheck(g, dealId, close.storeIds);
  expect(after.rosterN).toBe(before.staffSum);
  expect(after.staffSum).toBe(before.staffSum);
  for (const row of after.perStore) {
    expect(row.roster).toBe(row.staff);
    expect(row.emp3).toBe(row.staff);
  }
  // 再跑一次不重复补
  ev(g, 'acqBrandIntegrationStep(acqState(), acqDay())');
  expect(rosterCheck(g, dealId, close.storeIds).rosterN).toBe(before.staffSum);
}, 60000);
