/* v3.08 创始人房产 3D 装修（A 组）：家具库五分类齐全、价格/
 * 奢华/舒适/占地为正；四档平面面积分区递增、商铺拒绝；默认
 * 摆法合法不重叠、照默认应用零差额个人钱不动公司钱不动；
 * 升级真扣个人账户+流水、重复应用不重复扣、改便宜不退款、
 * 钱不够整笔拒绝零副作用；已售/出售中/租赁中拒绝；生活品质
 * 加成未应用恒 0、默认约 0、封顶 -3..+8；坏数据/原型键清洗、
 * 存档往返不串档、两套房摆法互不影响。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev, put } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, rel) => runInContext(
  fs.readFileSync(path.join(SB, rel), 'utf8'), g, { filename: rel });

function newGame() {
  const g = createGameWithNewMods();
  load(g, 'founder/founder.js');
  load(g, 'founder/founder2.js');
  load(g, 'founder/home3d.js');
  ev(g, 'GAME.state.money.cash = 5000000;');
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const bankYuan = g => ev(g, 'Math.floor(_fdrBankC() / 100)');
const companyCash = g => ev(g, 'GAME.state.money.cash');
const ledgerLen = g => ev(g, 'fdrState(false).ledger.length');
/* 给名下加一套房（走真资产形状），返回资产 id */
function addHouse(g, catalogId, status = '持有') {
  return ev(g, `(() => {
    const st = fdrState(true);
    const item = _fdrCatalogOf(${JSON.stringify(catalogId)});
    const a = _fdrNewAsset(st, item, _fdrDay(), _fdrC(item.priceYuan), '');
    a.status = ${JSON.stringify(status)};
    st.assets.push(a);
    return a.id;
  })()`);
}
/* 在默认摆法上找空地加一件，返回新摆法 */
function richerLayout(g, assetId, pieceId) {
  return ev(g, `(() => {
    const plan = homeDecorPlanOf(${JSON.stringify(assetId)});
    const items = homeDecorDefaultLayout(plan);
    outer: for (let z = 0; z < plan.rows; z++) for (let x = 0; x < plan.cols; x++) {
      const cand = { uid: 'extra_' + items.length, id: ${JSON.stringify(pieceId)}, x, z, rot: 0 };
      if (homeDecorValidate(items.concat([cand]), plan).ok) { items.push(cand); break outer; }
    }
    return items;
  })()`);
}

test('家具库五分类齐全，价格奢华舒适占地为正', () => {
  const g = newGame();
  const cats = J(g, 'HOMEDECOR_CATS');
  expect(cats.map(c => c.name)).toEqual(
    ['软装家具', '科技智能', '艺术收藏', '户外庭院', '生活派对']);
  const list = J(g, 'HOMEDECOR_CATALOG');
  expect(list.length).toBeGreaterThanOrEqual(25);
  const catIds = cats.map(c => c.id);
  for (const c of list) {
    expect(catIds).toContain(c.cat);
    expect(c.price).toBeGreaterThan(0);
    expect(c.luxury).toBeGreaterThan(0);
    expect(c.comfort).toBeGreaterThan(0);
    expect(c.w).toBeGreaterThan(0);
    expect(c.d).toBeGreaterThan(0);
    expect(c.name.length).toBeGreaterThan(1);
  }
  for (const id of catIds) {
    expect(list.filter(c => c.cat === id).length).toBeGreaterThanOrEqual(5);
  }
  for (const id of ['hdSofaL', 'hdDining', 'hdBedKing', 'hdWardrobe',
    'hdBookshelf', 'hdTreadmill', 'hdBilliards', 'hdPiano', 'hdWine',
    'hdPool', 'hdFirepit', 'hdSmartLight', 'hdCinema', 'hdPainting',
    'hdPlantWall', 'hdGolf']) {
    expect(list.some(c => c.id === id)).toBe(true);
  }
  /* 奢侈品到几十万量级 */
  expect(Math.max(...list.map(c => c.price))).toBeGreaterThanOrEqual(300000);
});

test('四档平面面积分区递增，商铺明说不可装修', () => {
  const g = newGame();
  const apt = addHouse(g, 'house-apartment');
  const flat = addHouse(g, 'house-flat');
  const villa = addHouse(g, 'house-villa');
  const shop = addHouse(g, 'house-shop');
  const plans = {
    apt: J(g, `homeDecorPlanOf(${JSON.stringify(apt)})`),
    seed: J(g, `homeDecorPlanOf('seed-home')`),
    flat: J(g, `homeDecorPlanOf(${JSON.stringify(flat)})`),
    villa: J(g, `homeDecorPlanOf(${JSON.stringify(villa)})`),
  };
  expect(plans.apt.area).toBe(90);
  expect(plans.seed.area).toBe(140);
  expect(plans.flat.area).toBe(260);
  expect(plans.villa.area).toBe(420);
  const zoneCounts = [plans.apt, plans.seed, plans.flat, plans.villa]
    .map(p => p.zones.length);
  for (let i = 1; i < zoneCounts.length; i++) {
    expect(zoneCounts[i]).toBeGreaterThanOrEqual(zoneCounts[i - 1]);
  }
  for (const p of Object.values(plans)) {
    const names = p.zones.map(z => z.name).join('、');
    for (const zn of ['玄关', '客厅', '餐厅', '厨房', '主卧', '次卧', '衣帽间', '书房']) {
      expect(names).toContain(zn);
    }
    expect(p.cols * p.rows).toBe(p.area);
  }
  expect(plans.villa.zones.map(z => z.name).join()).toContain('露台泳池');
  expect(plans.flat.zones.map(z => z.name).join()).toContain('健身区');
  /* 评估价值读资产真账 */
  expect(plans.seed.valueYuan).toBe(4200000);
  /* 商铺拒绝且零副作用 */
  const bank0 = bankYuan(g), cash0 = companyCash(g);
  const can = J(g, `homeDecorCanDecorate(${JSON.stringify(shop)})`);
  expect(can.ok).toBe(false);
  expect(can.reason).toContain('商铺');
  expect(can.reason).toContain('不住人');
  const r = J(g, `homeDecorApply(${JSON.stringify(shop)}, [])`);
  expect(r.ok).toBe(false);
  expect(bankYuan(g)).toBe(bank0);
  expect(companyCash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.homeDecor')).toBeUndefined();
});

test('默认摆法合法不重叠，照默认应用零差额两本账不动', () => {
  const g = newGame();
  for (const assetId of ['seed-home', addHouse(g, 'house-apartment'),
    addHouse(g, 'house-flat'), addHouse(g, 'house-villa')]) {
    const ok = ev(g, `homeDecorValidate(
      homeDecorDefaultLayout(homeDecorPlanOf(${JSON.stringify(assetId)})),
      homeDecorPlanOf(${JSON.stringify(assetId)})).ok`);
    expect(ok).toBe(true);
  }
  expect(ev(g, 'homeDecorQualityBonus()')).toBe(0);
  const bank0 = bankYuan(g), cash0 = companyCash(g), led0 = ledgerLen(g);
  const r = J(g, `homeDecorApply('seed-home',
    homeDecorDefaultLayout(homeDecorPlanOf('seed-home')))`);
  expect(r.ok).toBe(true);
  expect(r.charged).toBe(0);
  expect(bankYuan(g)).toBe(bank0);
  expect(companyCash(g)).toBe(cash0);
  expect(ledgerLen(g)).toBe(led0);
  /* 默认摆法品质加成校准约 0 */
  expect(Math.abs(ev(g, 'homeDecorQualityBonus()'))).toBeLessThan(0.01);
  const rep = J(g, `homeDecorReport('seed-home')`);
  expect(rep.applied).toBe(true);
  expect(rep.area).toBe(140);
  expect(rep.valueYuan).toBe(4200000);
  expect(rep.metrics.luxury).toBeGreaterThan(0);
  expect(rep.metrics.comfort).toBeGreaterThan(0);
  expect(rep.metrics.progress).toBeGreaterThan(0);
});

test('升级真扣个人账户记流水，重复不重复扣，改便宜不退款', () => {
  const g = newGame();
  ev(g, 'capState().accounts.founder.bankC = 300000000;'); // 个人 ¥300 万
  const richer = richerLayout(g, 'seed-home', 'hdPiano');
  put(g, '__richer', richer);
  const bank0 = bankYuan(g), cash0 = companyCash(g), led0 = ledgerLen(g);
  const r1 = J(g, `homeDecorApply('seed-home', __richer)`);
  expect(r1.ok).toBe(true);
  expect(r1.charged).toBe(380000);
  expect(bankYuan(g)).toBe(bank0 - 380000);
  expect(companyCash(g)).toBe(cash0);
  expect(ledgerLen(g)).toBe(led0 + 1);
  const last = J(g, 'fdrState(false).ledger.slice(-1)[0]');
  expect(last.amountC).toBe(-38000000);
  expect(last.note).toContain('自住房');
  expect(last.note).toContain('个人账户');
  /* 重复应用同一套不重复扣 */
  const r2 = J(g, `homeDecorApply('seed-home', __richer)`);
  expect(r2.ok).toBe(true);
  expect(r2.charged).toBe(0);
  expect(bankYuan(g)).toBe(bank0 - 380000);
  /* 改回默认（更便宜）不退款，再摆回来也不重复收费 */
  const r3 = J(g, `homeDecorApply('seed-home',
    homeDecorDefaultLayout(homeDecorPlanOf('seed-home')))`);
  expect(r3.charged).toBe(0);
  expect(bankYuan(g)).toBe(bank0 - 380000);
  const r4 = J(g, `homeDecorApply('seed-home', __richer)`);
  expect(r4.charged).toBe(0);
  expect(bankYuan(g)).toBe(bank0 - 380000);
  expect(companyCash(g)).toBe(cash0);
});

test('个人钱不够整笔拒绝零副作用并明说还差多少', () => {
  const g = newGame();
  ev(g, 'capState().accounts.founder.bankC = 10000000;'); // 个人只剩 ¥10 万
  const richer = richerLayout(g, 'seed-home', 'hdPiano');
  put(g, '__richer', richer);
  const bank0 = bankYuan(g), cash0 = companyCash(g), led0 = ledgerLen(g);
  const r = J(g, `homeDecorApply('seed-home', __richer)`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('还差');
  expect(r.reason).toContain('280,000');
  expect(r.reason).toContain('个人账户');
  expect(bankYuan(g)).toBe(bank0);
  expect(companyCash(g)).toBe(cash0);
  expect(ledgerLen(g)).toBe(led0);
  expect(ev(g, 'GAME.state.homeDecor')).toBeUndefined();
  expect(ev(g, 'homeDecorQualityBonus()')).toBe(0);
});

test('已售/出售中/租赁中拒绝，越界重叠未知家具拦下', () => {
  const g = newGame();
  for (const status of ['已售', '出售中', '租赁中']) {
    const id = addHouse(g, 'house-flat', status);
    const can = J(g, `homeDecorCanDecorate(${JSON.stringify(id)})`);
    expect(can.ok).toBe(false);
    expect(can.reason.length).toBeGreaterThan(5);
    const r = J(g, `homeDecorApply(${JSON.stringify(id)}, [])`);
    expect(r.ok).toBe(false);
  }
  expect(ev(g, 'GAME.state.homeDecor')).toBeUndefined();
  put(g, '__bad', [{ uid: 'a', id: 'hdSofaL', x: 99, z: 0, rot: 0 }]);
  expect(ev(g, `homeDecorValidate(__bad, homeDecorPlanOf('seed-home')).ok`))
    .toBe(false);
  put(g, '__bad', [
    { uid: 'a', id: 'hdSofaL', x: 0, z: 0, rot: 0 },
    { uid: 'b', id: 'hdDining', x: 1, z: 0, rot: 0 },
  ]);
  expect(ev(g, `homeDecorValidate(__bad, homeDecorPlanOf('seed-home')).reason`))
    .toContain('叠');
  put(g, '__bad', [{ uid: 'a', id: 'nope', x: 0, z: 0, rot: 0 }]);
  expect(ev(g, `homeDecorValidate(__bad, homeDecorPlanOf('seed-home')).ok`))
    .toBe(false);
});

test('品质加成封顶 -3..+8，只进生活品质分一处', () => {
  const g = newGame();
  ev(g, 'capState().accounts.founder.bankC = 900000000;');
  expect(ev(g, 'homeDecorQualityBonus()')).toBe(0);
  const life0 = J(g, 'fdrLifeOverview()');
  /* 撤空家里：探底不破 -3，生活品质分跟着降 */
  put(g, '__empty', []);
  expect(J(g, `homeDecorApply('seed-home', __empty)`).ok).toBe(true);
  const low = ev(g, 'homeDecorQualityBonus()');
  expect(low).toBeGreaterThanOrEqual(-3);
  expect(low).toBeLessThan(0);
  const lifeLow = J(g, 'fdrLifeOverview()');
  expect(lifeLow.qualityScore).toBeLessThanOrEqual(life0.qualityScore);
  /* 把自住房摆回原样，加成回到约 0 */
  expect(J(g, `homeDecorApply('seed-home',
    homeDecorDefaultLayout(homeDecorPlanOf('seed-home')))`).ok).toBe(true);
  expect(Math.abs(ev(g, 'homeDecorQualityBonus()'))).toBeLessThan(0.01);
  /* 别墅摆满奢华件：往上冲不破 +8 */
  const villa = addHouse(g, 'house-villa');
  const lavish = ev(g, `(() => {
    const plan = homeDecorPlanOf(${JSON.stringify(villa)});
    const items = homeDecorDefaultLayout(plan);
    for (const id of ['hdPainting','hdPool','hdPiano','hdCinema','hdGolf',
      'hdBilliards','hdWine','hdSculpture','hdBar','hdFirepit']) {
      outer: for (let z = 0; z < plan.rows; z++) for (let x = 0; x < plan.cols; x++) {
        const cand = { uid: 'x' + items.length, id, x, z, rot: 0 };
        if (homeDecorValidate(items.concat([cand]), plan).ok) { items.push(cand); break outer; }
      }
    }
    return items;
  })()`);
  put(g, '__lavish', lavish);
  const r = J(g, `homeDecorApply(${JSON.stringify(villa)}, __lavish)`);
  expect(r.ok).toBe(true);
  const high = ev(g, 'homeDecorQualityBonus()');
  expect(high).toBeGreaterThan(0);
  expect(high).toBeLessThanOrEqual(8);
  const lifeHigh = J(g, 'fdrLifeOverview()');
  expect(lifeHigh.qualityScore).toBeGreaterThan(lifeLow.qualityScore);
});

test('坏数据与原型键清洗，清洗幂等', () => {
  const g = newGame();
  ev(g, `GAME.state.homeDecor = JSON.parse(JSON.stringify({
    'seed-home': { items: [
      { uid: 'ok1', id: 'hdSofaL', x: 0, z: 5, rot: 0 },
      { uid: 'bad1', id: 'nope', x: 0, z: 0, rot: 0 },
      { uid: 'bad2', id: 'hdSofaL', x: 99, z: 0, rot: 0 },
      { uid: 'bad3', id: 'hdDining', x: 0, z: 5, rot: 0 },
      'junk', null,
    ], paidCost: -50, appliedDay: 214, junkField: 1 },
    'junk-entry': 'nope',
  }));
  GAME.state.homeDecor['__proto__'] = { items: [] };
  GAME.state.homeDecor['constructor'] = { items: [] };`);
  const cleaned = J(g, 'homeDecorEnsure()');
  expect(Object.keys(cleaned)).toEqual(['seed-home']);
  expect(cleaned['seed-home'].items).toHaveLength(1);
  expect(cleaned['seed-home'].items[0].id).toBe('hdSofaL');
  expect(cleaned['seed-home'].junkField).toBeUndefined();
  expect(cleaned['seed-home'].paidCost).toBeGreaterThan(0);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const again = J(g, 'homeDecorEnsure()');
  expect(again).toEqual(cleaned);
  ev(g, 'GAME.state.homeDecor = "nope";');
  expect(ev(g, 'homeDecorEnsure()')).toBeNull();
  expect(ev(g, 'GAME.state.homeDecor')).toBeUndefined();
  expect(ev(g, 'homeDecorQualityBonus()')).toBe(0);
});

test('两套房摆法互不影响，卖房后不串到别的房', () => {
  const g = newGame();
  ev(g, 'capState().accounts.founder.bankC = 900000000;');
  const flat = addHouse(g, 'house-flat');
  const richer = richerLayout(g, 'seed-home', 'hdPiano');
  put(g, '__richer', richer);
  expect(J(g, `homeDecorApply('seed-home', __richer)`).ok).toBe(true);
  expect(J(g, `homeDecorApply(${JSON.stringify(flat)},
    homeDecorDefaultLayout(homeDecorPlanOf(${JSON.stringify(flat)})))`).ok)
    .toBe(true);
  const seedItems = ev(g, `GAME.state.homeDecor['seed-home'].items.length`);
  const flatItems = ev(g, `GAME.state.homeDecor[${JSON.stringify(flat)}].items.length`);
  expect(seedItems).toBe(richer.length);
  expect(flatItems).toBeGreaterThan(10);
  /* 卖掉自住房：它的摆法不再算品质，也不串到大平层 */
  ev(g, `fdrState(true).assets.forEach(a => { if (a.id === 'seed-home') a.status = '已售'; });`);
  expect(ev(g, 'homeDecorQualityBonus()')).toBe(0);
  expect(ev(g, `GAME.state.homeDecor[${JSON.stringify(flat)}].items.length`))
    .toBe(flatItems);
  const can = J(g, `homeDecorCanDecorate('seed-home')`);
  expect(can.ok).toBe(false);
  expect(can.reason).toContain('卖出去');
});

test('模板存取套用走同一笔差额账', () => {
  const g = newGame();
  ev(g, 'capState().accounts.founder.bankC = 900000000;');
  const r = J(g, `homeDecorSaveTemplate('自住房开局样子', 'seed-home',
    homeDecorDefaultLayout(homeDecorPlanOf('seed-home')))`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.homeDecorTemplates.length')).toBe(1);
  expect(ev(g, 'GAME.state.homeDecorTemplates[0].tierId')).toBe('seed');
  const bank0 = bankYuan(g);
  const applied = J(g, `homeDecorApplyTemplate('seed-home',
    GAME.state.homeDecorTemplates[0])`);
  expect(applied.ok).toBe(true);
  expect(applied.charged).toBe(0);
  expect(bankYuan(g)).toBe(bank0);
});

test('家里的人封顶 8 人，时段切换聚处不同', () => {
  const g = newGame();
  const villa = addHouse(g, 'house-villa');
  for (const t of ['morning', 'afternoon', 'dusk', 'night']) {
    const people = J(g, `homeDecorPeoplePlan(
      homeDecorDefaultLayout(homeDecorPlanOf(${JSON.stringify(villa)})),
      homeDecorPlanOf(${JSON.stringify(villa)}), ${JSON.stringify(t)})`);
    expect(people.length).toBeGreaterThan(0);
    expect(people.length).toBeLessThanOrEqual(8);
    expect(people.some(p => p.role === '家人')).toBe(true);
  }
  const times = J(g, 'HOMEDECOR_TIMES.map(t => t.name)');
  expect(times).toEqual(['清晨', '午后', '黄昏', '夜晚']);
});

test('存档往返：摆法随档走，旧档无键不串档，坏档清洗', () => {
  const g = newGame();
  load(g, 'save.js');
  ev(g, 'capState().accounts.founder.bankC = 900000000;');
  const richer = richerLayout(g, 'seed-home', 'hdPiano');
  put(g, '__richer', richer);
  expect(J(g, `homeDecorApply('seed-home', __richer)`).ok).toBe(true);
  expect(J(g, `homeDecorSaveTemplate('自住房样子', 'seed-home', __richer)`).ok)
    .toBe(true);
  const payload = ev(g, 'twinSaveBuildPayload ? twinSaveBuildPayload() : null');
  expect(payload && payload.game).toBeTruthy();
  expect(payload.game.homeDecor['seed-home'].items.length).toBe(richer.length);
  expect(payload.game.homeDecorTemplates).toHaveLength(1);
  /* 换一局恢复：摆法与模板回来 */
  const g2 = newGame();
  load(g2, 'save.js');
  put(g2, '__payload', JSON.parse(JSON.stringify(payload)));
  expect(ev(g2, 'twinSaveRestorePayload(__payload).ok')).toBe(true);
  expect(ev(g2, `GAME.state.homeDecor['seed-home'].items.length`))
    .toBe(richer.length);
  expect(ev(g2, 'GAME.state.homeDecorTemplates.length')).toBe(1);
  /* 旧档（删掉房产装修键）恢复：清残留不串档 */
  const old = JSON.parse(JSON.stringify(payload));
  delete old.game.homeDecor;
  delete old.game.homeDecorTemplates;
  put(g2, '__old', old);
  expect(ev(g2, 'twinSaveRestorePayload(__old).ok')).toBe(true);
  expect(ev(g2, 'GAME.state.homeDecor')).toBeUndefined();
  expect(ev(g2, 'GAME.state.homeDecorTemplates')).toBeUndefined();
  expect(ev(g2, 'homeDecorQualityBonus()')).toBe(0);
  /* 坏档：原型键与垃圾条目清洗掉不崩 */
  const bad = JSON.parse(JSON.stringify(payload));
  bad.game.homeDecor = JSON.parse(
    '{"__proto__":{"items":[]},"seed-home":{"items":[{"uid":"a","id":"hdSofaL","x":0,"z":5,"rot":0,"evil":1}],"paidCost":99999999},"junk":"x"}');
  put(g2, '__bad', bad);
  expect(ev(g2, 'twinSaveRestorePayload(__bad).ok')).toBe(true);
  expect(ev(g2, '({}).polluted')).toBeUndefined();
  expect(ev(g2, `Object.keys(GAME.state.homeDecor)`)).toEqual(['seed-home']);
  expect(ev(g2, `GAME.state.homeDecor['seed-home'].items[0].evil`)).toBeUndefined();
  expect(ev(g2, `GAME.state.homeDecor['seed-home'].paidCost`))
    .toBeLessThanOrEqual(5000000);
});
