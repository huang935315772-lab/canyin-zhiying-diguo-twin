/* twin v3.59 · 我的房子和车（personal359.js）：创始人私人生活
 * 页新增房车卡。逐套房产逐辆车摆持有成本（现账合笔未拆、
 * 分项明说暂缺不编），出租中租金与空置读整栋房产账与个人
 * 流水，车辆折旧与二手估值标明估算；亲手动作：空置房产
 * 挂牌出租/下架（要价按估值定、本卡只记台账不收租不双
 * 计）、车辆深度保养（真扣个人账户一处出口留凭证、九十天
 * 冷却、绝不动公司现金）。拒绝零副作用，只看不落键、开局
 * 零变化、读档清洗防串档。 */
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

function fresh(withFounder = true) {
  const g = createGameWithNewMods();
  if (withFounder) {
    load(g, 'founder/founder.js');
    load(g, 'personal355.js');
  }
  load(g, 'personal359.js');
  ev(g, 'GAME.state.money.cash = 500000;');
  return g;
}
const view = g => J(g, 'personal359View()');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.personal359)');
const cash = g => ev(g, 'GAME.state.money.cash');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  cross359: (GAME.state.cross && GAME.state.cross.personal359) || null,
  founderLife: GAME.state.founderLife || null,
  capital: GAME.state.capital || null })`);
/* 名下添一套空置公寓：估值128万、打理费900/月 */
const addVacantFlat = g => ev(g, `var fl = fdrState(true);
  fl.assets.push({ id: 'house-flat-1', catalogId: 'house-apartment', kind: 'house',
    name: '江边两房公寓', buyDay: 100, buyPriceC: 128000000, valueC: 128000000,
    monthCostC: 90000, status: '持有', note: '', upgrades: 0, driftAnnual: 0.025,
    volDaily: 0.00004, sellDays: 45, rentC: 0, mortgageDebtId: null,
    listDay: null, sellDueDay: null, sellPriceC: null });`);

test('只看不落键：自住房与家用车逐件摆，分项暂缺不编，折旧二手估值标估算', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.houses).toHaveLength(1);
  const home = v.houses[0];
  expect(home).toMatchObject({ id: 'seed-home', name: '自住房', occupancy: 'selfHome',
    valueYuan: 4200000, monthCostYuan: 1200, canList: false });
  expect(home.costParts.map(p => [p.label, p.amountYuan])).toEqual([
    ['物业费', null], ['水电燃气', null], ['日常维修', null],
  ]);
  expect(home.costNote).toContain('暂未分开记');
  expect(v.cars).toHaveLength(1);
  const car = v.cars[0];
  expect(car).toMatchObject({ id: 'seed-car', name: '家用车', valueYuan: 380000,
    monthCostYuan: 3500, depreciationMonthlyYuan: 4750, // 38万×15%/12
    resaleEstimateYuan: 311600, // 38万×82%急售估算
    serviceQuoteYuan: 1900, canService: true }); // 38万×0.5%
  expect(car.costParts.map(p => p.label)).toEqual(['油费或电费', '保险', '保养', '停车']);
  expect(car.costParts.every(p => p.amountYuan === null)).toBe(true);
  expect(car.estimateNote).toContain('估算');
  expect(v.totals).toMatchObject({ houseCount: 1, carCount: 1, vacantCount: 0,
    houseMonthCostYuan: 1200, carMonthCostYuan: 3500, depreciationMonthlyYuan: 4750 });
  const html = ev(g, 'personal359CardHTML()');
  expect(html).toContain('房子车子都是你个人的');
  expect(html).toContain('暂缺');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('空置房产挂牌出租/下架：要价按估值定、只记台账不收租，重复挂牌拒绝', () => {
  const g = fresh();
  addVacantFlat(g);
  const bank0 = ev(g, 'capState().accounts.founder.bankC');
  let v = view(g);
  const flat = v.houses.find(h => h.id === 'house-flat-1');
  expect(flat).toMatchObject({ occupancy: 'vacant', askRentYuan: 3200, canList: true }); // 128万×3%/12
  expect(v.totals.vacantCount).toBe(1);
  expect(v.totals.vacancyCostYuan).toBe(900);
  expect(hasKey(g)).toBe(false);

  const r = J(g, "personal359ListRent('house-flat-1')");
  expect(r.ok).toBe(true);
  expect(r.askRentYuan).toBe(3200);
  expect(r.msg).toContain('2026年12月3日');
  expect(r.msg).toContain('挂牌本身不收钱');
  expect(hasKey(g)).toBe(true);
  // 只记台账：个人账户、公司现金、个人流水租金一分没动
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bank0);
  expect(cash(g)).toBe(500000);
  expect(ev(g, "GAME.state.founderLife.ledger.filter(l => l.kind === 'rent' && l.amountC > 0).length")).toBe(0);
  v = view(g);
  expect(v.houses.find(h => h.id === 'house-flat-1')).toMatchObject({
    occupancy: 'listed', askRentYuan: 3200, canUnlist: true, listedDays: 0 });
  expect(v.totals.listedCount).toBe(1);

  const again = J(g, "personal359ListRent('house-flat-1')");
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('已经挂牌招租了');
  expect(view(g).history).toHaveLength(1); // 拒绝不添记录

  const un = J(g, "personal359UnlistRent('house-flat-1')");
  expect(un.ok).toBe(true);
  expect(view(g).houses.find(h => h.id === 'house-flat-1').occupancy).toBe('vacant');
  const unAgain = J(g, "personal359UnlistRent('house-flat-1')");
  expect(unAgain.ok).toBe(false);
  expect(unAgain.msg).toContain('没有挂牌招租');
  expect(view(g).history.map(h => h.kind)).toEqual(['unlist', 'list']);
  expect(cash(g)).toBe(500000);
});

test('挂牌拒绝零副作用：自住房/车子/出售中/认不出/原型键都不落键不动账', () => {
  const g = fresh();
  addVacantFlat(g);
  ev(g, "GAME.state.founderLife.assets.find(a => a.id === 'house-flat-1').status = '出售中';");
  const before = snap(g);
  for (const [id, word] of [
    ['seed-home', '自己住的房子'],
    ['seed-car', '不是房子'],
    ['house-flat-1', '挂牌出售中'],
    ['no-such', '没认出'],
    ['__proto__', '没认出'],
  ]) {
    const r = J(g, `personal359ListRent(${JSON.stringify(id)})`);
    expect(r.ok, id).toBe(false);
    expect(r.msg, id).toContain(word);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect({}.polluted).toBeUndefined();
});

test('出租中读整栋房产账：租金与空置层摆清，本卡不重复挂牌，本月到账读流水', () => {
  const g = fresh();
  addVacantFlat(g);
  ev(g, `GAME.state.cross.property348 = { v: 1, props: { 'pr348-1': {
      id: 'pr348-1', owner: 'personal', flId: 'house-flat-1', name: '江边两房公寓',
      floors: [
        { use: 'home', tenant: { name: '陈先生一家', rentYuan: 3200 }, listing: null },
        { use: 'home', tenant: null, listing: null },
      ] } } };
    GAME.state.founderLife.ledger.push({ day: GAME.state.time.day, kind: 'rent',
      amountC: 320000, note: '江边两房公寓租金' });
    GAME.state.founderLife.ledger.push({ day: GAME.state.time.day - 40, kind: 'rent',
      amountC: 320000, note: '上月租金' });`);
  const v = view(g);
  const flat = v.houses.find(h => h.id === 'house-flat-1');
  expect(flat).toMatchObject({ occupancy: 'rentedOut', rentInYuan: 3200,
    vacantFloors: 1, canList: false });
  expect(flat.occupancyTxt).toContain('出租中');
  expect(flat.occupancyTxt).toContain('还有1层空着');
  expect(v.totals.rentedOutCount).toBe(1);
  expect(v.totals.rentInYuan).toBe(3200);
  expect(v.rentInThisMonthYuan).toBe(3200); // 只算本月到账，与 personal355 同口径
  const r = J(g, "personal359ListRent('house-flat-1')");
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('不重复挂牌');
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('车辆深度保养真扣个人账户：留凭证、冷却九十天、公司现金不动', () => {
  const g = fresh();
  const bank0 = ev(g, 'capState().accounts.founder.bankC');
  const r = J(g, "personal359ServiceCar('seed-car')");
  expect(r.ok).toBe(true);
  expect(r.costYuan).toBe(1900);
  expect(r.msg).toContain('2026年12月3日');
  expect(r.msg).toContain('没动公司的账');
  expect(r.nextServiceTxt).toBe('2027年3月3日');
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bank0 - 190000);
  expect(cash(g)).toBe(500000);
  const ledger = J(g, 'GAME.state.founderLife.ledger');
  const voucher = ledger.find(l => l.amountC === -190000);
  expect(voucher).toBeTruthy();
  expect(voucher.note).toContain('深度保养');
  expect(voucher.note).toContain('从个人账户出');
  // 日常打理费口径不变，不因保养改每月账单
  expect(view(g).cars[0].monthCostYuan).toBe(3500);
  expect(view(g).cars[0]).toMatchObject({ canService: false,
    lastServiceTxt: '2026年12月3日', nextServiceTxt: '2027年3月3日', serviceCount: 1 });

  const again = J(g, "personal359ServiceCar('seed-car')");
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年3月3日之后再安排');
  expect(ev(g, 'capState().accounts.founder.bankC')).toBe(bank0 - 190000);
  expect(view(g).history).toHaveLength(1);
  expect(cash(g)).toBe(500000);
});

test('保养拒绝零副作用：钱不够明说差多少，房子/认不出也不扣不落键', () => {
  const g = fresh();
  ev(g, 'capState().accounts.founder.bankC = 100000;'); // 个人账户只剩1000
  const before = snap(g);
  const r = J(g, "personal359ServiceCar('seed-car')");
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('balance');
  expect(r.msg).toContain('还差¥900');
  expect(r.msg).toContain('不能动公司的钱');
  for (const id of ['seed-home', 'no-such', '__proto__']) {
    expect(J(g, `personal359ServiceCar(${JSON.stringify(id)})`).ok, id).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(cash(g)).toBe(500000);
});

test('账暂缺明说不编：没拼创始人账时卡明说看不了，动作拒绝零副作用', () => {
  const g = fresh(false);
  const v = view(g);
  expect(v.known).toBe(false);
  expect(v.text).toContain('还没对上');
  expect(ev(g, 'personal359CardHTML()')).toContain('还没对上');
  expect(J(g, "personal359ListRent('seed-home')").ok).toBe(false);
  expect(J(g, "personal359ServiceCar('seed-car')").ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(cash(g)).toBe(500000);
});

test('Restore 清洗防串档：原型键/未来日子/天文数收回界内，旧档清残留', () => {
  const g = fresh();
  put(g, '__saved', { v: 1, seq: 2, engagedDay: 214,
    listings: { 'house-flat-1': { askRentYuan: 3200, listDay: 210 } },
    services: { 'seed-car': { lastDay: 200, costYuan: 1900, count: 1 } },
    history: [], stats: { listed: 1, unlisted: 0, serviced: 1, serviceCostTotal: 1900 } });
  ev(g, 'personal359Restore(__saved);');
  expect(hasKey(g)).toBe(true);
  ev(g, 'personal359Restore(undefined);');
  expect(hasKey(g)).toBe(false);

  ev(g, `personal359Restore(JSON.parse(JSON.stringify({
    v: 99, seq: 1e12, engagedDay: 99999, junk: 'x',
    listings: {
      '__proto__': { askRentYuan: 9999, listDay: 1 },
      'bad id!': { askRentYuan: 9999, listDay: 1 },
      'house-flat-1': { askRentYuan: 1e12, listDay: 99999 },
      'house-flat-2': { askRentYuan: -5, listDay: 1 },
    },
    services: { 'seed-car': { lastDay: 99999, costYuan: 1e12, count: -3 } },
    history: [
      { day: 99999, assetId: 'seed-car', name: '家用车', kind: 'service', text: '保养了', costYuan: 1e12 },
      { day: 1, assetId: 'x', name: 'x', kind: 'hack', text: 'x' },
      'junk',
    ],
    stats: { listed: 1e12, serviced: '多' },
  })));`);
  const st = J(g, 'GAME.state.cross.personal359');
  expect(Object.keys(st)).not.toContain('junk');
  expect(Object.keys(st.listings)).toEqual(['house-flat-1']);
  expect(st.listings['house-flat-1'].askRentYuan).toBe(10000000);
  expect(st.listings['house-flat-1'].listDay).toBeLessThanOrEqual(214);
  expect(st.services['seed-car']).toMatchObject({ costYuan: 1000000, count: 0 });
  expect(st.services['seed-car'].lastDay).toBeLessThanOrEqual(214);
  expect(st.history).toHaveLength(1);
  expect(st.history[0].costYuan).toBe(1000000);
  expect({}.polluted).toBeUndefined();
});

test('卡片文案说人话：分项齐全、按钮够大带字带形、无架构术语、资产名转义', () => {
  const g = fresh();
  addVacantFlat(g);
  ev(g, "GAME.state.founderLife.assets[0].name = '自住<script>房';");
  const html = ev(g, 'personal359CardHTML()');
  for (const w of ['房子', '车子', '物业费', '水电燃气', '日常维修',
    '油费或电费', '保险', '保养', '停车', '暂缺', '暂未分开记',
    '每月打理费合计', '空置', '折旧', '二手估值', '估算',
    '⌂ 挂牌出租', '⚙ 安排深度保养', 'min-height:44px',
    '#1E4D3E', '#F7EEDB', '&lt;script&gt;']) {
    expect(html, w).toContain(w);
  }
  expect(html).not.toContain('<script>房');
  for (const w of ['引擎', '模型', '状态机', '公式', '工作台', '模块', '系数', '功能清单', '台账']) {
    expect(html, w).not.toContain(w);
  }
  expect(hasKey(g)).toBe(false);
});

test('按钮绑定与挂载：Bind 挂牌办得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  addVacantFlat(g);
  ev(g, `var __handlers = {};
    var __root = { querySelectorAll: function (sel) {
      var attr = sel.replace('[data-personal359-', '').replace(']', '');
      return [{ getAttribute: function () { return 'house-flat-1'; },
        addEventListener: function (evName, fn) { __handlers[attr] = fn; } }];
    } };
    var __redraws = 0;
    personal359Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers.list();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(view(g).houses.find(h => h.id === 'house-flat-1').occupancy).toBe('listed');
  expect(ev(g, 'personal359CardHTML()')).toContain('挂牌招租中');
  expect(cash(g)).toBe(500000);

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
    var __mounted = personal359Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].innerHTML')).toContain('我的房子和车');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('personal359Box');
  expect(ev(g2, '__box.innerHTML')).toContain('personal359-card');
  expect(ev(g2, '__box.innerHTML')).toContain('自住房');
  expect(snap(g2)).toEqual(before);
});
