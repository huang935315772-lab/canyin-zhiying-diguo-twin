/* twin v3.52 · 政府监管第一步（gov352.js）：机构台账 + 执法
 * 流程案件。机构按有门店的城市派生四类市级 + 市场监管基层
 * 所，统一 ID、坐标质心偏移、无坐标明说不编；线索确定性产
 * 生（健康分/评分阈值），绝不随机罚款；配合检查→认定（一
 * 般责令整改 / 严重整改+罚款封顶）→整改真扣钱→三天后复
 * 查结案；复议律师费真扣、减半退回走现金加回；机构自己运
 * 行、企业只能配合，无操作机构的入口；懒种子只看不落键、
 * 拒绝零副作用、读档强制覆盖清洗防串档。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

function fresh() {
  const g = createGameWithNewMods();
  load(g, 'gov352.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河',
      status: '营业中', health: 55, rating: 3.5, revenue: 5800,
      lng: 113.32, lat: 23.12 },
    { id: 2, name: '行无疆·广州2店', city: '广州', zone: '越秀',
      status: '营业中', health: 68, rating: 4.2, revenue: 4200 },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '南山',
      status: '营业中', health: 85, rating: 4.6, revenue: 6100,
      lng: 113.93, lat: 22.53 }
  ];
  GAME.state.money.cash = 500000;`);
  return g;
}
const view = g => J(g, 'gov352View()');
const agencies = g => J(g, 'gov352Agencies()');
const cash = g => ev(g, 'GAME.state.money.cash');
const has = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.gov352)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  gov352: (GAME.state.cross && GAME.state.cross.gov352) || null,
  stores: GAME.state.stores.list })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const doAct = (g, action, key) => J(g, `gov352Do('${action}', '${key}')`);
const clueOf = (g, kind, storeId) =>
  view(g).clues.find(c => c.kind === kind && String(c.storeId) === String(storeId));

test('只看不落键：机构台账、线索、卡片都不落键不动账，开局零变化', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.cases).toEqual([]);
  const html = ev(g, 'gov352CardHTML()');
  expect(html).toContain('政府监管');
  expect(has(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('机构派生：每城四类市级+基层所，统一ID稳定，字段齐全', () => {
  const g = fresh();
  const list = agencies(g);
  expect(list.length).toBe(10); // 广州、深圳各 5 个
  const ids = list.map(a => a.id);
  expect(ids).toEqual(expect.arrayContaining([
    'gz-market', 'gz-tax', 'gz-labor', 'gz-fire', 'gz-market-base',
    'sz-market', 'sz-tax', 'sz-labor', 'sz-fire', 'sz-market-base',
  ]));
  expect(new Set(ids).size).toBe(ids.length);
  expect(agencies(g)).toEqual(list); // 同一天看多少次都一样
  const gz = list.find(a => a.id === 'gz-market');
  expect(gz).toMatchObject({ name: '广州市市场监督管理局', cat: 'market',
    level: '市级', city: '广州', stores: 2 });
  expect(gz.jurisdiction).toContain('广州市全市');
  expect(gz.jurisdiction).toContain('天河');
  expect(gz.staff).toBeGreaterThan(0);
  expect(gz.backlog).toBeGreaterThan(0);
  expect(gz.plan).toContain('本月');
  expect(gz.patrolText).toContain('巡查');
  expect(gz.efficiencyText).toContain('天有处理结果');
  expect(['平稳', '偏紧', '吃紧']).toContain(gz.intensity);
  const base = list.find(a => a.id === 'gz-market-base');
  expect(base.level).toBe('基层');
  expect(base.name).toContain('基层监管所');
  expect(list.find(a => a.id === 'gz-tax').name).toContain('税务局');
  expect(list.find(a => a.id === 'gz-labor').name).toContain('人力资源和社会保障局');
  expect(list.find(a => a.id === 'gz-fire').name).toContain('消防救援支队');
  // 坐标：门店质心确定性偏移，五个机构位置各不相同
  const gzAll = list.filter(a => a.city === '广州');
  for (const a of gzAll) {
    expect(a.lng).toBeGreaterThan(113.3);
    expect(a.lng).toBeLessThan(113.35);
    expect(a.lat).toBeGreaterThan(23.1);
    expect(a.lat).toBeLessThan(23.14);
  }
  expect(new Set(gzAll.map(a => a.lng + ',' + a.lat)).size).toBe(5);
  expect(has(g)).toBe(false);
});

test('无坐标城市明说位置还没摆上，不编坐标；无门店明说', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list = [
    { id: 9, name: '行无疆·成都1店', city: '成都', status: '营业中',
      health: 90, rating: 4.8, revenue: 5000 } ];`);
  const list = agencies(g);
  expect(list.length).toBe(5);
  for (const a of list) {
    expect(a.lng).toBeNull();
    expect(a.lat).toBeNull();
    expect(a.locText).toContain('还没摆上');
    expect(a.locText).toContain('不编位置');
  }
  expect(view(g).clues).toEqual([]);
  expect(view(g).text).toContain('没有新的风险线索');
  ev(g, 'GAME.state.stores.list = [];');
  expect(agencies(g)).toEqual([]);
  expect(view(g).known).toBe(false);
  expect(view(g).text).toContain('还没有营业中的门店');
  expect(ev(g, 'gov352CardHTML()')).toContain('还没有营业中的门店');
  expect(has(g)).toBe(false);
});

test('线索确定性：阈值咬合、归口机构对、没记健康分评分不编线索', () => {
  const g = fresh();
  const v = view(g);
  // 广州1店 health55 rating3.5：消防+食安+投诉三条；广州2店 health68：食安一条
  expect(v.clues.map(c => c.key).sort()).toEqual([
    'clue-1-complaint', 'clue-1-fire', 'clue-1-food', 'clue-2-food',
  ]);
  expect(clueOf(g, 'food', 1).agencyId).toBe('gz-market-base');
  expect(clueOf(g, 'complaint', 1).agencyId).toBe('gz-market');
  expect(clueOf(g, 'fire', 1).agencyId).toBe('gz-fire');
  expect(clueOf(g, 'fire', 1).detail).toContain('健康分只有 55');
  expect(clueOf(g, 'complaint', 1).detail).toContain('评分只有 3.5');
  expect(view(g).clues).toEqual(v.clues); // 确定性
  // 阈值边界：70/60/3.8 恰好不触发，低一档触发
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '甲店', city: '广州', status: '营业中', health: 70, rating: 3.8, revenue: 5000 },
    { id: 2, name: '乙店', city: '广州', status: '营业中', health: 60, rating: 4.5, revenue: 5000 },
    { id: 3, name: '丙店', city: '广州', status: '营业中', revenue: 5000 },
    { id: 4, name: '丁店', city: '广州', status: '已停业', health: 30, rating: 2.5, revenue: 5000 }
  ];`);
  expect(view(g).clues.map(c => c.key)).toEqual(['clue-2-food']);
  expect(has(g)).toBe(false);
});

test('严重问题全流程：配合认定罚款→整改扣钱→三天后复查结案', () => {
  const g = fresh();
  const clue = clueOf(g, 'food', 1); // health55，revenue5800
  const r = doAct(g, 'cooperate', clue.key);
  expect(r.ok).toBe(true);
  expect(r.fine).toBe(11600); // 营收两倍，封顶内
  expect(r.case).toMatchObject({ status: 'ordered', severity: 'serious',
    agencyId: 'gz-market-base', rectifyCost: 8000, canRectify: true,
    canAppeal: true });
  expect(r.msg).toContain('严重问题');
  expect(r.msg).toContain('罚款 ¥11,600');
  expect(cash(g)).toBe(500000 - 11600);
  expect(has(g)).toBe(true);
  // 线索转案件，不再重复出现；机构待处理多一件
  expect(clueOf(g, 'food', 1)).toBeUndefined();
  const base = agencies(g).find(a => a.id === 'gz-market-base');
  expect(base.openCases).toBe(1);
  // 重复配合拒绝
  const again = doAct(g, 'cooperate', clue.key);
  expect(again.ok).toBe(false);
  expect(cash(g)).toBe(500000 - 11600);
  // 整改真扣 ¥8,000
  const r2 = doAct(g, 'rectify', r.case.id);
  expect(r2.ok).toBe(true);
  expect(r2.cost).toBe(8000);
  expect(r2.case.status).toBe('rectifying');
  expect(cash(g)).toBe(500000 - 11600 - 8000);
  expect(doAct(g, 'rectify', r.case.id).ok).toBe(false); // 重复整改
  // 两天后还没复查，第三天看一次就结案
  adv(g, 2);
  expect(view(g).cases[0].status).toBe('rectifying');
  adv(g, 1);
  const v = view(g);
  expect(v.cases[0].status).toBe('closed');
  expect(v.cases[0].closedDateTxt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(v.stats).toMatchObject({ cooperated: 1, fines: 11600,
    rectified: 1, closed: 1, spent: 19600 });
  // 食安整改过关健康分抬回 72；结案后同风险十四天内不出新线索
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(72);
  expect(clueOf(g, 'food', 1)).toBeUndefined();
  // 记录每步都有年月日
  expect(v.log.length).toBe(3);
  for (const l of v.log) expect(l.text).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日/);
  // 结案后再整改/复议都拒绝
  expect(doAct(g, 'rectify', r.case.id).ok).toBe(false);
  expect(doAct(g, 'appeal', r.case.id).ok).toBe(false);
});

test('一般问题：不罚款、整改¥3,000、无罚款不能复议', () => {
  const g = fresh();
  const clue = clueOf(g, 'food', 2); // health68
  const r = doAct(g, 'cooperate', clue.key);
  expect(r.ok).toBe(true);
  expect(r.fine).toBe(0);
  expect(r.case).toMatchObject({ severity: 'general', rectifyCost: 3000,
    canAppeal: false });
  expect(r.msg).toContain('一般问题');
  expect(r.msg).toContain('不罚款');
  expect(cash(g)).toBe(500000);
  const noAppeal = doAct(g, 'appeal', r.case.id);
  expect(noAppeal.ok).toBe(false);
  expect(noAppeal.reason).toBe('noFine');
  const r2 = doAct(g, 'rectify', clue.key); // 线索号也能办
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(500000 - 3000);
  adv(g, 3);
  expect(view(g).cases[0].status).toBe('closed');
});

test('罚款封顶与下限：营收再高封顶¥20,000，营收低也有下限', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '大店', city: '广州', status: '营业中', health: 50, rating: 4.5, revenue: 90000 },
    { id: 2, name: '小店', city: '广州', status: '营业中', health: 50, rating: 4.5, revenue: 300 }
  ];`);
  expect(doAct(g, 'cooperate', 'clue-1-food').fine).toBe(20000);
  expect(doAct(g, 'cooperate', 'clue-2-food').fine).toBe(2000);
  expect(cash(g)).toBe(500000 - 22000);
});

test('复议：认定健康分60以上减半退回，低于60维持原处理', () => {
  const g = fresh();
  ev(g, 'GAME.state.stores.list[0].health = 62;'); // 严重(<65)但可复议减半
  const r = doAct(g, 'cooperate', 'clue-1-food');
  expect(r.fine).toBe(11600);
  const a = doAct(g, 'appeal', r.case.id);
  expect(a.ok).toBe(true);
  expect(a.appealWon).toBe(true);
  expect(a.cost).toBe(2000);
  expect(a.refund).toBe(5800);
  expect(a.msg).toContain('处罚减半');
  expect(cash(g)).toBe(500000 - 11600 - 2000 + 5800);
  expect(doAct(g, 'appeal', r.case.id).ok).toBe(false); // 一案一次
  expect(view(g).stats).toMatchObject({ appeals: 1, refunds: 5800 });
  expect(view(g).cases[0].appealText).toContain('复议减半');
  // 健康分 55：复议维持，律师费照付、罚款不退
  const g2 = fresh();
  const r2 = doAct(g2, 'cooperate', 'clue-1-food');
  const a2 = doAct(g2, 'appeal', r2.case.id);
  expect(a2.ok).toBe(true);
  expect(a2.appealWon).toBe(false);
  expect(a2.refund).toBe(0);
  expect(a2.msg).toContain('维持原处理');
  expect(cash(g2)).toBe(500000 - 11600 - 2000);
});

test('投诉线索没记健康分时按评分折算认定', () => {
  const g = fresh();
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '甲店', city: '广州', status: '营业中', rating: 3.5, revenue: 5000 },
    { id: 2, name: '乙店', city: '广州', status: '营业中', rating: 2.9, revenue: 5000 }
  ];`);
  const r1 = doAct(g, 'cooperate', 'clue-1-complaint'); // 3.5*20=70 一般
  expect(r1.case.severity).toBe('general');
  expect(r1.fine).toBe(0);
  const r2 = doAct(g, 'cooperate', 'clue-2-complaint'); // 2.9*20=58 严重
  expect(r2.case.severity).toBe('serious');
  expect(r2.fine).toBe(10000);
});

test('拒绝零副作用：假动作假线索顺序不对现金不够都不落键不扣钱', () => {
  const g = fresh();
  const before = snap(g);
  expect(doAct(g, 'bribe', 'clue-1-food').reason).toBe('action');
  expect(doAct(g, 'cooperate', 'clue-99-food').reason).toBe('clue');
  expect(doAct(g, 'cooperate', '__proto__').ok).toBe(false);
  expect(doAct(g, 'rectify', 'clue-1-food').reason).toBe('case'); // 没认定先整改
  expect(doAct(g, 'appeal', 'gov352-99').reason).toBe('case');
  expect(has(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  // 现金不够缴罚款：配合被拒，不落键
  ev(g, 'GAME.state.money.cash = 5000;');
  const poor = doAct(g, 'cooperate', 'clue-1-food');
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('cash');
  expect(poor.msg).toContain('钱一分没动');
  expect(has(g)).toBe(false);
  expect(cash(g)).toBe(5000);
  // 一般问题配合不花钱，整改时现金不够被拒、账不变
  expect(doAct(g, 'cooperate', 'clue-2-food').ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 1000;');
  const before2 = snap(g);
  const poorRectify = doAct(g, 'rectify', 'clue-2-food');
  expect(poorRectify.ok).toBe(false);
  expect(poorRectify.reason).toBe('cash');
  expect(snap(g)).toEqual(before2);
  // 复议现金不够
  ev(g, 'GAME.state.money.cash = 500000;');
  const r = doAct(g, 'cooperate', 'clue-1-food');
  ev(g, 'GAME.state.money.cash = 1000;');
  const before3 = snap(g);
  expect(doAct(g, 'appeal', r.case.id).reason).toBe('cash');
  expect(snap(g)).toEqual(before3);
});

test('Restore 清洗防串档：原型键重复案件天文数收回界内，旧档清残留', () => {
  const g = fresh();
  expect(doAct(g, 'cooperate', 'clue-2-food').ok).toBe(true);
  ev(g, 'gov352Restore(undefined);');
  expect(has(g)).toBe(false);
  expect(view(g).cases).toEqual([]);
  ev(g, `gov352Restore(JSON.parse(JSON.stringify({
    v: 99, seq: 1e12, engagedDay: 99999, junk: 'x',
    cases: [
      { id: 'gov352-1', clueKey: 'clue-2-food', kind: 'food', storeId: 2,
        storeName: '行无疆·广州2店', city: '广州', agencyId: 'gz-market-base',
        agencyName: '广州市市场监督管理局基层监管所', status: 'ordered',
        severity: 'general', health: 68, fine: 1e9, rectifyCost: 1,
        foundDay: 99999, orderedDay: 99999 },
      { id: 'gov352-1', clueKey: 'clue-2-food', kind: 'food', storeId: 2,
        status: 'ordered', severity: 'general' },
      { id: '__proto__', kind: 'food', storeId: 1, status: 'ordered' },
      { id: 'gov352-2', kind: 'bribe', storeId: 1, status: 'ordered' },
      { id: 'gov352-3', kind: 'fire', storeId: 1, status: 'whatever' }
    ],
    log: [ { day: 99999, caseId: 'gov352-1', text: '旧记录' },
           { day: 1, text: '' }, 'junk' ],
    stats: { cooperated: -3, fines: 1e12, spent: -1 }
  })));`);
  const st = J(g, 'GAME.state.cross.gov352');
  expect(Object.keys(st)).not.toContain('junk');
  expect(st.cases.length).toBe(1);
  expect(st.cases[0].fine).toBe(0); // 一般问题没有罚款，坏档挂的天文罚款收走（v3.53 深查）
  expect(st.cases[0].rectifyCost).toBe(3000);
  expect(st.cases[0].orderedDay).toBeLessThanOrEqual(ev(g, 'GAME.state.time.day'));
  expect(st.log.length).toBe(1);
  expect(st.stats.cooperated).toBe(0);
  expect({}.polluted).toBeUndefined();
  // 换一份存档是覆盖不是合并
  put(g, '__other', { v: 1, seq: 0, engagedDay: 214, cases: [], log: [],
    stats: { cooperated: 0, fines: 0, rectified: 0, appeals: 0,
      refunds: 0, closed: 0, spent: 0 } });
  ev(g, 'gov352Restore(__other);');
  expect(J(g, 'GAME.state.cross.gov352').cases).toEqual([]);
});

test('卡片文案：机构自己运行企业只能配合，无操作机构入口，按钮够大', () => {
  const g = fresh();
  const html = ev(g, `gov352CardHTML('gz-market')`);
  expect(html).toContain('政府监管');
  expect(html).toContain('机构自己运行');
  expect(html).toContain('企业只能配合');
  expect(html).toContain('广州市市场监督管理局');
  expect(html).toContain('管辖范围');
  expect(html).toContain('检查计划');
  expect(html).toContain('与行无疆相关的案件');
  expect(html).toContain('暂无');
  expect(html).toContain('配合检查，提交材料（认定严重问题会罚款）');
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  for (const w of ['任命', '调配', '改计划', '控预算', '局长', '引擎',
    '模型', '状态机', '公式', '工作台', '系数', '模块']) {
    expect(html, w).not.toContain(w);
  }
  // 办了案件后卡上出现整改与复议按钮
  doAct(g, 'cooperate', 'clue-1-food');
  const html2 = ev(g, 'gov352CardHTML()');
  expect(html2).toContain('安排整改 ¥8,000');
  expect(html2).toContain('申请行政复议（律师费 ¥2,000）');
  expect(html2).toContain('已认定，责令整改');
  expect(html2).toContain('办理记录');
});

test('点机构展开与办理按钮：Bind 绑得上，Mount 摆得上且不动账', () => {
  const g = fresh();
  ev(g, `var __handlers = {};
    function __btn(key, val) {
      return { getAttribute: function () { return val; },
        addEventListener: function (evName, fn) { __handlers[key] = fn; } };
    }
    var __root = { querySelectorAll: function (sel) {
      if (sel === '[data-gov352-agency]') return [__btn('agency', 'gz-fire')];
      if (sel === '[data-gov352-act]') return [__btn('act', 'cooperate|clue-2-food')];
      return [];
    } };
    var __redraws = 0;
    gov352Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers.agency();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(ev(g, 'gov352CardHTML()')).toContain('消防救援支队');
  expect(ev(g, 'gov352CardHTML()')).toContain('aria-expanded="true"');
  ev(g, '__handlers.act();');
  expect(ev(g, '__redraws')).toBe(2);
  expect(has(g)).toBe(true);
  expect(ev(g, 'gov352CardHTML()')).toContain('一般问题');
  // Mount：往页面摆卡，只看不落新键
  const g2 = fresh();
  const before = snap(g2);
  ev(g2, `var __kids = [];
    var __box = { innerHTML: '', querySelectorAll: function () { return []; } };
    var __origCreate = document.createElement;
    document.createElement = function () {
      return { className: '', style: {}, innerHTML: '',
        querySelector: function () { return __box; } };
    };
    var __el = { appendChild: function (c) { __kids.push(c); } };
    var __mounted = gov352Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('政府监管');
  expect(ev(g2, '__box.innerHTML')).toContain('政府监管');
  expect(snap(g2)).toEqual(before);
});
