/* twin v3.18 B 组（外卖暗厨卫星厨房，expand.js + platform 曝光出口）：
 * 只做外卖自提的小铺低租金真扣、食品经营许可挂靠附近自家大店
 * （附近没有大店明说拒绝）、单量只经平台曝光一处增量并与既有
 * 封顶共用（防双计）、同城太密同品牌内卷边际衰减明说、欠租停
 * 单、关停止损；开局零变化，坏数据清洗、原型键不进账。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|系统|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\s*\d+\s*天/;

function fresh(cashAmt = 2000000) {
  const g = createGame();
  load(g, 'delivery.js'); load(g, 'competition/rivals.js'); load(g, 'platform/platforms.js');
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cashAmt}`);
  return g;
}
/* 在某商圈选址正下方摆一家自家大店，挂靠距离为零 */
function anchorAt(g, id, city, area) {
  const c = J(g, `_satKitchenSiteCoord('${city}', '${area}')`);
  ev(g, `GAME.state.stores.list.push({ id: ${id}, name: '行无疆·${city}${id}店', city: '${city}',
    status: '营业中', staff: 14, area: 220, revenue: 6500, lat: ${c[0]}, lng: ${c[1]} })`);
}
function onlyAnchors(g, specs) {
  ev(g, 'GAME.state.stores.list.length = 0');
  specs.forEach((s, i) => anchorAt(g, i + 1, s[0], s[1]));
}

test('开局零变化：只看卡和预览不落账不扣钱，单量增量恒为零', () => {
  const g = fresh();
  onlyAnchors(g, [['广州', '科学城']]);
  const cash0 = cash(g);
  const info = J(g, 'satKitchenInfo()');
  expect(info.kitchens).toEqual([]);
  expect(info.factor).toBe(1);
  expect(info.dateText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const pv = J(g, `satKitchenPreview('广州', '科学城')`);
  expect(pv.ok).toBe(true);
  expect(pv.anchorName).toBe('行无疆·广州1店');
  expect(pv.rentMonthly).toBe(3600); // 40㎡ 后巷铺，低于正经门店租金口径
  expect(pv.openCost).toBe(35600); // 简装设备 32000 + 首月租金 3600
  expect(pv.contribPct).toBe(4);
  const html = ev(g, 'satKitchenHTML()');
  for (const t of ['卫星厨房', '只做外卖和自提', '食品经营许可挂靠', '还没有卫星厨房']) {
    expect(html).toContain(t);
  }
  expect(html).not.toMatch(ARCH);
  expect(ev(g, 'satKitchenFactor()')).toBe(1);
  expect(ev(g, 'GAME.sel.platExposureFactor()')).toBe(1);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.cross.satKitchen')).toBeUndefined();
});

test('附近没有自家大店明说拒绝：无店、太远、只有小店都不开，零副作用', () => {
  const g = fresh();
  onlyAnchors(g, [['广州', '科学城']]);
  const cash0 = cash(g);
  const noStore = J(g, `satKitchenOpen('成都', '太古里')`);
  expect(noStore.ok).toBe(false);
  expect(noStore.reason).toContain('无处挂靠');
  // 大店挪远到挂靠圈外
  ev(g, 'GAME.state.stores.list[0].lat += 0.2');
  const far = J(g, `satKitchenOpen('广州', '科学城')`);
  expect(far.ok).toBe(false);
  expect(far.reason).toContain('超出挂靠圈');
  // 挪回来但改成小店（人少、面积小、营业额低），资质挂靠不够格
  ev(g, `GAME.state.stores.list[0].lat -= 0.2;
    Object.assign(GAME.state.stores.list[0], { staff: 3, area: 40, revenue: 900 })`);
  const small = J(g, `satKitchenOpen('广州', '科学城')`);
  expect(small.ok).toBe(false);
  expect(small.reason).toContain('无处挂靠');
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.cross.satKitchen')).toBeUndefined();
  expect(ev(g, 'satKitchenFactor()')).toBe(1);
});

test('开设真扣、挂靠明说，单量只经平台曝光一处增量；同商圈重复开拒绝', () => {
  const g = fresh();
  onlyAnchors(g, [['广州', '科学城']]);
  const cash0 = cash(g);
  const demand0 = ev(g, 'delivDemandFactor()');
  const r = J(g, `satKitchenOpen('广州', '科学城')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(35600);
  expect(cash(g)).toBe(cash0 - 35600);
  expect(r.kitchen.anchorName).toBe('行无疆·广州1店');
  expect(r.kitchen.status).toBe('营业中');
  expect(r.kitchen.contribPct).toBe(4);
  expect(ev(g, 'satKitchenFactor()')).toBeCloseTo(1.04, 6);
  // 唯一出口：平台曝光抬 4%，外卖需求同比例抬一次，不双计
  expect(ev(g, 'GAME.sel.platExposureFactor()')).toBeCloseTo(1.04, 6);
  expect(ev(g, 'delivDemandFactor()') / demand0).toBeCloseTo(1.04, 6);
  const before = J(g, 'satKitchenInfo()');
  const dup = J(g, `satKitchenOpen('广州', '科学城')`);
  expect(dup.ok).toBe(false);
  expect(dup.reason).toContain('抢自家单');
  expect(cash(g)).toBe(cash0 - 35600);
  expect(J(g, 'satKitchenInfo()').kitchens.length).toBe(before.kitchens.length);
});

test('同城内卷边际衰减明说，合计封顶一成，与平台曝光共用同一道封顶', () => {
  const g = fresh();
  onlyAnchors(g, [['广州', '科学城'], ['广州', '番禺大学城'], ['上海', '陆家嘴'], ['北京', '三里屯']]);
  expect(J(g, `satKitchenOpen('广州', '科学城')`).ok).toBe(true);
  const pv2 = J(g, `satKitchenPreview('广州', '番禺大学城')`);
  expect(pv2.ok).toBe(true);
  expect(pv2.warnings.join('')).toContain('内卷');
  const r2 = J(g, `satKitchenOpen('广州', '番禺大学城')`);
  expect(r2.ok).toBe(true);
  // 第二座边际增量打六折（离第一座太近还会再对折，只会更少）
  expect(r2.kitchen.contribPct).toBeLessThanOrEqual(2.4);
  expect(r2.kitchen.warnings.join('')).toContain('覆盖圈叠着');
  // 别的城各开一座：原始增量冲过一成，合计封顶
  expect(J(g, `satKitchenOpen('上海', '陆家嘴')`).ok).toBe(true);
  expect(J(g, `satKitchenOpen('北京', '三里屯')`).ok).toBe(true);
  expect(ev(g, 'satKitchenFactor()')).toBeCloseTo(1.10, 6);
  // 平台曝光本身已接近封顶时，卫星厨房增量与它共用 1.20 那道顶
  ev(g, `GAME.mut.platforms.signContract('meituan', {});
    platformState().storefronts.forEach(f => { f.exposure = 1.19; })`);
  expect(ev(g, 'GAME.sel.platExposureFactor()')).toBeCloseTo(1.20, 6);
});

test('租金预付用完按天真扣；欠租停单，现金回来补扣后恢复出单', () => {
  const g = fresh();
  onlyAnchors(g, [['广州', '科学城']]);
  expect(J(g, `satKitchenOpen('广州', '科学城')`).ok).toBe(true);
  const cash0 = cash(g);
  ev(g, 'GAME.state.time.day += 35'); // 预付覆盖开业起 30 天，欠 6 天
  const tick = J(g, 'satKitchenTick()');
  expect(tick.charged).toEqual([{ id: 'sat-1', days: 6, cost: 720 }]); // 每天 120
  expect(cash(g)).toBe(cash0 - 720);
  expect(ev(g, 'satKitchenFactor()')).toBeCloseTo(1.04, 6);
  // 现金见底再欠租：停单，增量归零，台账明说
  ev(g, 'GAME.state.money.cash = 0; GAME.state.time.day += 10');
  J(g, 'satKitchenTick()');
  expect(ev(g, 'satKitchenFactor()')).toBe(1);
  const info = J(g, 'satKitchenInfo()');
  expect(info.kitchens[0].arrearsDays).toBe(10);
  expect(info.kitchens[0].warnings.join('')).toContain('欠租期间停单');
  // 现金回来先补扣欠租，恢复出单
  ev(g, 'GAME.state.money.cash = 100000');
  const tick2 = J(g, 'satKitchenTick()');
  expect(tick2.charged[0].cost).toBe(1200);
  expect(cash(g)).toBe(100000 - 1200);
  expect(ev(g, 'satKitchenFactor()')).toBeCloseTo(1.04, 6);
});

test('关停止损：退租费真扣、增量归零；现金不够也先关，欠款记账补扣', () => {
  const g = fresh();
  onlyAnchors(g, [['广州', '科学城'], ['广州', '番禺大学城']]);
  const r = J(g, `satKitchenOpen('广州', '科学城')`);
  const cash0 = cash(g);
  const closed = J(g, `satKitchenClose('${r.kitchen.id}')`);
  expect(closed.ok).toBe(true);
  expect(closed.cost).toBe(1800); // 半个月租金退租
  expect(cash(g)).toBe(cash0 - 1800);
  expect(closed.kitchen.status).toBe('已关停');
  expect(ev(g, 'satKitchenFactor()')).toBe(1);
  expect(J(g, `satKitchenClose('${r.kitchen.id}')`).ok).toBe(false);
  expect(J(g, `satKitchenClose('__proto__')`).ok).toBe(false);
  // 现金见底也关得掉，退租费记账，现金回来自动补扣
  const r2 = J(g, `satKitchenOpen('广州', '番禺大学城')`);
  expect(r2.ok).toBe(true);
  ev(g, 'GAME.state.money.cash = 0');
  const closed2 = J(g, `satKitchenClose('${r2.kitchen.id}')`);
  expect(closed2.ok).toBe(true);
  expect(closed2.dueAmount).toBe(1800);
  ev(g, 'GAME.state.money.cash = 50000');
  J(g, 'satKitchenTick()');
  expect(cash(g)).toBe(50000 - 1800);
  expect(J(g, 'satKitchenInfo()').kitchens.find(k => k.id === r2.kitchen.id).dueAmount).toBe(0);
  expect(ev(g, '({}).polluted')).toBeUndefined();
});

test('坏数据清洗与原型键防护：坏租金抬回底线、重号只留一本、旧档无键清残留', () => {
  const g = fresh();
  onlyAnchors(g, [['广州', '科学城']]);
  expect(J(g, `satKitchenOpen('广州', '科学城')`).ok).toBe(true);
  const snap = ev(g, 'JSON.stringify(GAME.state.cross.satKitchen)');
  const g2 = fresh();
  ev(g2, `satKitchenRestore(JSON.parse(${JSON.stringify(snap)}))`);
  expect(J(g2, 'satKitchenInfo()').kitchens.length).toBe(1);
  expect(ev(g2, 'satKitchenFactor()')).toBeCloseTo(1.04, 6);
  ev(g2, `satKitchenRestore(JSON.parse('{"__proto__":{"polluted":1},"seq":"坏","list":['
    + '{"id":"sat-9","city":"广州","area":"科学城","status":"营业中","rentMonthly":0,"areaSqm":40,"openDay":214,"prepaidThroughDay":243,"anchorName":"行无疆·广州1店"},'
    + '{"id":"sat-9","city":"广州","area":"科学城","status":"营业中"},'
    + '{"id":"sat-10","city":"东京","area":"银座","status":"营业中"},'
    + '{"id":"__proto__","city":"广州","area":"海珠客村","status":"营业中","openDay":214,"prepaidThroughDay":243},'
    + 'null,"坏条目"]}'))`);
  const info = J(g2, 'satKitchenInfo()');
  expect(info.kitchens.length).toBe(2); // 重号与坏城市丢弃
  expect(info.kitchens[0].rentMonthly).toBe(3600); // 坏档改 0 也不能白占铺子
  expect(ev(g2, '({}).polluted')).toBeUndefined();
  expect(ev(g2, 'GAME.state.cross.satKitchen.seq')).toBeGreaterThanOrEqual(9);
  ev(g2, 'satKitchenRestore(undefined)');
  expect(ev(g2, 'GAME.state.cross.satKitchen')).toBeUndefined();
  expect(ev(g2, 'satKitchenFactor()')).toBe(1);
});

test('界面卡：台账、开设动作、内卷提醒齐全，文案只写游戏世界的事', () => {
  const g = fresh();
  onlyAnchors(g, [['广州', '科学城'], ['广州', '番禺大学城']]);
  expect(J(g, `satKitchenOpen('广州', '科学城')`).ok).toBe(true);
  ev(g, `_satKitchenViewState.city = '广州'; _satKitchenViewState.area = '番禺大学城'`);
  const html = ev(g, 'satKitchenHTML()');
  for (const t of ['卫星厨房', '挂靠大店', '内卷提醒', '开卫星厨房', '关停止损',
    '合计约多来', '租金预付到', '这座厨房已花']) {
    expect(html).toContain(t);
  }
  expect(html).toContain('data-sat-kitchen-act="open"');
  expect(html).toContain('data-sat-kitchen-act="close"');
  expect(html).not.toMatch(ARCH);
});
