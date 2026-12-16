/* twin v3.53 深查回归：v3.50–v3.52 新面（社交认识的人/公共
 * 场所/政府监管执法流程/机构地图）当批修复的回归。先红后绿：
 * 坏档造钱与自相矛盾案件、原型键城市/案件种类、台账上限挤掉
 * 未结清与真人、序号撞号、地图面板读错案件字段与坏坐标、
 * 开关钮没挂上卡、大额确认无入口、配合检查按钮误称不花钱。 */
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

function freshGov() {
  const g = createGameWithNewMods();
  load(g, 'gov352.js');
  load(g, 'govmap352.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河',
      status: '营业中', health: 62, rating: 4.2, revenue: 5800,
      lng: 113.32, lat: 23.12 },
    { id: 2, name: '行无疆·广州2店', city: '广州市', zone: '越秀',
      status: '营业中', health: 85, rating: 4.6, revenue: 4200,
      lng: 113.30, lat: 23.10 }
  ];
  GAME.state.money.cash = 500000;`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const doAct = (g, action, key) => J(g, `gov352Do('${action}', '${key}')`);

test('坏档案件自相矛盾不造钱：一般问题带罚款、原型种类、假整改假结案都收回', () => {
  const g = freshGov();
  put(g, '__bad', {
    v: 1, seq: 0, engagedDay: 200,
    cases: [
      // 一般问题却挂着 ¥20,000 罚款、健康分 100：复议不能退回没缴过的钱
      { id: 'gov352-7', clueKey: 'clue-1-food', kind: 'food', storeId: 1,
        storeName: '行无疆·广州1店', city: '广州', agencyId: 'gz-market-base',
        agencyName: '广州市市场监督管理局基层监管所', status: 'ordered',
        severity: 'general', health: 100, fine: 20000,
        foundDay: 200, orderedDay: 200 },
      // 原型键种类不能冒充真案件
      { id: 'gov352-8', clueKey: 'clue-1-fire', kind: 'constructor', storeId: 1,
        status: 'ordered', severity: 'serious', health: 50, fine: 20000,
        foundDay: 200, orderedDay: 200 },
      // 没安排过整改却写着整改中：看一眼不能白结案白抬健康分
      { id: 'gov352-9', clueKey: 'clue-2-food', kind: 'food', storeId: 2,
        storeName: '行无疆·广州2店', city: '广州', agencyId: 'gz-market-base',
        agencyName: '广州市市场监督管理局基层监管所', status: 'rectifying',
        severity: 'general', health: 68, fine: 0,
        foundDay: 200, orderedDay: 200, rectifyDay: 0, reviewDay: 201 },
      // 同一线索两件未结案件：只留一件，不能整改复议各收两遍
      { id: 'gov352-10', clueKey: 'clue-1-complaint', kind: 'complaint', storeId: 1,
        storeName: '行无疆·广州1店', city: '广州', agencyId: 'gz-market',
        agencyName: '广州市市场监督管理局', status: 'ordered',
        severity: 'serious', health: 62, fine: 10000,
        foundDay: 200, orderedDay: 200 },
      { id: 'gov352-11', clueKey: 'clue-1-complaint', kind: 'complaint', storeId: 1,
        storeName: '行无疆·广州1店', city: '广州', agencyId: 'gz-market',
        agencyName: '广州市市场监督管理局', status: 'ordered',
        severity: 'serious', health: 62, fine: 10000,
        foundDay: 200, orderedDay: 200 },
    ],
    log: [],
    stats: { cooperated: 0, fines: 0, rectified: 0, appeals: 0,
      refunds: 0, closed: 0, spent: 0 },
  });
  ev(g, 'gov352Restore(__bad);');
  const st = J(g, 'GAME.state.cross.gov352');
  expect(st.cases.map(c => c.id)).not.toContain('gov352-8');
  const general = st.cases.find(c => c.id === 'gov352-7');
  expect(general.fine).toBe(0);
  expect(st.cases.filter(c => c.clueKey === 'clue-1-complaint').length).toBe(1);
  // 序号接续已有案件号，不撞号
  expect(st.seq).toBeGreaterThanOrEqual(11);
  const cash0 = cash(g);
  expect(doAct(g, 'appeal', 'gov352-7').ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  // 假整改案件回到责令整改，看卡不结案、不抬健康分
  const v = J(g, 'gov352View()');
  expect(v.cases.find(c => c.id === 'gov352-9').status).toBe('ordered');
  expect(ev(g, 'GAME.state.stores.list[1].health')).toBe(85);
});

test('城市原型键与市字后缀：不崩、不拆成两座城、机构号不重', () => {
  const g = freshGov();
  // 广州 + 广州市是同一座城：一套机构、监管两家店
  const ag = J(g, 'gov352Agencies()');
  expect(ag.length).toBe(5);
  expect(ag[0].stores).toBe(2);
  expect(new Set(ag.map(a => a.id)).size).toBe(ag.length);
  ev(g, `GAME.state.stores.list.push(
    { id: 3, name: '怪店', city: 'constructor', status: '营业中',
      health: 90, rating: 4.5, revenue: 1000, lng: 110, lat: 20 },
    { id: 4, name: '怪店2', city: '__proto__', status: '营业中',
      health: 90, rating: 4.5, revenue: 1000, lng: 111, lat: 21 });`);
  const ag2 = J(g, 'gov352Agencies()');
  expect(new Set(ag2.map(a => a.id)).size).toBe(ag2.length);
  expect({}.polluted).toBeUndefined();
  expect(ev(g, 'gov352CardHTML()')).toContain('政府监管');
});

test('案件台账上限不挤未结清：八十件在办时新案件照记、旧在办不丢', () => {
  const g = freshGov();
  const cases = [];
  for (let i = 1; i <= 80; i++) {
    cases.push({ id: 'gov352-' + i, clueKey: 'clue-x' + i + '-food',
      kind: 'food', storeId: 'x' + i, storeName: '店' + i, city: '广州',
      agencyId: 'gz-market-base', agencyName: '基层所', status: 'ordered',
      severity: 'general', health: 68, fine: 0,
      foundDay: 200, orderedDay: 200 });
  }
  put(g, '__full', { v: 1, seq: 80, engagedDay: 200, cases, log: [],
    stats: { cooperated: 80, fines: 0, rectified: 0, appeals: 0,
      refunds: 0, closed: 0, spent: 0 } });
  ev(g, 'gov352Restore(__full);');
  const r = doAct(g, 'cooperate', 'clue-1-food');
  expect(r.ok).toBe(true);
  const st = J(g, 'GAME.state.cross.gov352');
  expect(st.cases.length).toBe(81);
  expect(st.cases.some(c => c.id === 'gov352-1')).toBe(true);
  expect(st.cases.some(c => c.id === r.case.id)).toBe(true);
});

test('复议退回待到账有下文：退回失败记账，之后看卡补退只退一次', () => {
  const g = freshGov();
  const r = doAct(g, 'cooperate', 'clue-1-food'); // 健康62严重问题罚款
  expect(r.ok).toBe(true);
  expect(r.fine).toBeGreaterThan(0);
  // 让退回那一笔先失败
  ev(g, `var __earn = GAME.mut.money.earn;
    GAME.mut.money.earn = function () { return false; };`);
  const cash0 = cash(g);
  const ap = doAct(g, 'appeal', r.case.id);
  expect(ap.ok).toBe(true);
  expect(ap.refundDue).toBe(Math.floor(r.fine / 2));
  expect(cash(g)).toBe(cash0 - 2000);
  ev(g, 'GAME.mut.money.earn = __earn;');
  const v = J(g, 'gov352View()');
  expect(cash(g)).toBe(cash0 - 2000 + Math.floor(r.fine / 2));
  expect(v.cases[0].refundDue).toBe(0);
  expect(v.cases[0].refund).toBe(Math.floor(r.fine / 2));
  // 再看不重复退
  J(g, 'gov352View()');
  expect(cash(g)).toBe(cash0 - 2000 + Math.floor(r.fine / 2));
});

test('监管卡：配合检查明说可能罚款、地图开关挂上卡、大额确认有入口', () => {
  const g = freshGov();
  const html = ev(g, 'gov352CardHTML()');
  expect(html).not.toContain('配合检查，提交材料（不花钱）');
  expect(html).toContain('认定严重问题会罚款');
  expect(html).toContain('data-gov352-cat="market"');
  expect(html).toContain('data-gov352-cat="fire"');
  // 大额门拦下需确认时，按钮确认后带确认重试
  ev(g, `var __gateCalls = 0;
    governanceMajorExecuteGate = function (kind, amount, opts) {
      __gateCalls++;
      if (opts && opts.founderConfirmed) return null;
      return { ok: false, needFounderConfirm: true, founderMustDecide: true,
        blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
    };
    governanceMajorGateRollback = function () {};
    governanceMajorGateCommit = function () {};
    var __confirmed = '';
    confirm = function (t) { __confirmed = t; return true; };
    var __handlers = {};
    var __root = { querySelectorAll: function (sel) {
      if (sel === '[data-gov352-act]') return [{
        getAttribute: function () { return 'cooperate|clue-1-food'; },
        addEventListener: function (n, fn) { __handlers.act = fn; } }];
      return [];
    } };
    gov352Bind(__root, function () {});`);
  ev(g, '__handlers.act();');
  expect(ev(g, '__gateCalls')).toBe(2);
  expect(ev(g, '__confirmed')).toContain('亲手拍板');
  expect(J(g, 'gov352View()').cases.length).toBe(1);
});

test('机构地图：坏坐标不上图不重号，面板读真案件字段', () => {
  const g = freshGov();
  const gj = J(g, `govmap352GeoJSON([
    { id: 'a', name: '甲市税务局', cat: 'tax', level: '市级', lng: '', lat: 23 },
    { id: 'b', name: '乙市税务局', cat: 'tax', level: '市级', lng: 999, lat: 23 },
    { id: 'c', name: '丙市税务局', cat: 'tax', level: '市级', lng: 113, lat: -999 },
    { id: 'd', name: '丁市税务局', cat: 'tax', level: '市级', lng: 113, lat: 23 },
    { id: 'd', name: '丁市税务局二', cat: 'tax', level: '市级', lng: 114, lat: 24 }
  ])`);
  expect(gj.shown).toBe(1);
  expect(gj.features[0].properties.id).toBe('d');
  // 真案件摆进面板：日期、种类、状态都读得出来，不是「一桩记录」
  const r = doAct(g, 'cooperate', 'clue-1-food');
  expect(r.ok).toBe(true);
  const panel = ev(g, `govmap352PanelHTML('gz-market-base')`);
  expect(panel).toContain('食品安全线索');
  expect(panel).toContain('已认定，责令整改');
  expect(panel).not.toContain('一桩记录');
  expect(panel).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});

function freshSocial() {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  load(g, 'pop-near-ops.js');
  load(g, 'social350.js');
  load(g, 'social351.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', revenue: 5800 }
  ];
  GAME.state.money.cash = 500000;`);
  return g;
}

test('社交台账上限不挤真人：旧账记满时请客照记、同日不能连点再扣', () => {
  const g = freshSocial();
  const p = J(g, 'social350People()').people[0];
  const rel = {};
  for (let i = 0; i < 80; i++) {
    rel['soc' + i.toString(16).padStart(8, '0')] = {
      familiar: 10, trust: 10, intimate: 10, liking: 10, conflict: 0,
      metDay: 1, last: { chat: 1 }, mem: [] };
  }
  put(g, '__rel', { v: 1, seq: 80, engagedDay: 1, rel, tips: [],
    lastTipDay: 0, stats: { chats: 80, coffees: 0, meals: 0, costTotal: 0 } });
  ev(g, 'social350Restore(__rel);');
  const bank0 = ev(g, '_fdrBankC()');
  const r1 = J(g, `social350Interact('${p.personId}', 'coffee')`);
  expect(r1.ok).toBe(true);
  expect(ev(g, '_fdrBankC()')).toBe(bank0 - 3800);
  // 账目留得住：同日再请被拦，不重复扣钱
  const r2 = J(g, `social350Interact('${p.personId}', 'coffee')`);
  expect(r2.ok).toBe(false);
  expect(ev(g, '_fdrBankC()')).toBe(bank0 - 3800);
  const p1 = J(g, 'social350People()').people.find(x => x.personId === p.personId);
  expect(p1.met).toBe(true);
  expect(p1.mem.length).toBe(1);
});

test('场所台账上限不挤真人：旧账记满时散步照记、同日不能连点再办', () => {
  const g = freshSocial();
  ev(g, `cityWeather = function () { return '晴'; };`);
  const park = J(g, 'social351View()').places.find(x => x.id === 'park');
  const p = park.people[0];
  const done = {};
  for (let i = 0; i < 80; i++) {
    done['soc' + i.toString(16).padStart(8, '0')] = { walk: 1 };
  }
  put(g, '__done', { v: 1, seq: 80, engagedDay: 1, done,
    stats: { walks: 80, gathers: 0, gifts: 0, talks: 0, costTotal: 0 } });
  ev(g, 'social351Restore(__done);');
  expect(J(g, `social351Do('park', '${p.personId}', 'walk')`).ok).toBe(true);
  expect(J(g, `social351Do('park', '${p.personId}', 'walk')`).ok).toBe(false);
});

test('场所日子键不被认识的人那本账收走：只看社交卡也留得住', () => {
  const g = freshSocial();
  ev(g, `cityWeather = function () { return '晴'; };`);
  const park = J(g, 'social351View()').places.find(x => x.id === 'park');
  const p = park.people[0];
  expect(J(g, `social351Do('park', '${p.personId}', 'walk')`).ok).toBe(true);
  // 只翻认识的人那张卡（不看场所卡），351 日子键不该被清洗收走
  J(g, 'social350People()');
  ev(g, 'social350CardHTML()');
  const last = J(g, `GAME.state.cross.social350.rel['${p.personId}'].last`);
  expect(last['351walk']).toBe(ev(g, 'GAME.state.time.day'));
});
