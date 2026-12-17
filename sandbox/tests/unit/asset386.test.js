/* 物件总册第三步 v3.86 测试：设备/家具/建筑三册逐件登记、
 * 照现账数、数不到明说暂缺、食材批次流水四类照原单排、
 * 编号校验、复用同编号、纯看样子不带经营数值、只读不落
 * 键、界面无架构词。 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const SRC = readFileSync(new URL('../../asset386.js', import.meta.url), 'utf8');
const SRC383 = readFileSync(new URL('../../asset383.js', import.meta.url), 'utf8');

function load(fixtures, with383) {
  const ctx = { console };
  vm.createContext(ctx);
  if (with383) vm.runInContext(SRC383, ctx);
  vm.runInContext(SRC, ctx);
  Object.assign(ctx, fixtures || {});
  return ctx;
}
function fullFixtures() {
  return {
    GAME: { state: {
      time: { day: 214 },
      stores: { list: [
        { id: 's1', name: '行无疆·广州1店', status: '营业中', area: 180,
          decor3d: { items: [
            { id: 'stove', x: 0, z: 0 }, { id: 'fridge', x: 9, z: 0 },
            { id: 'booth4', x: 0, z: 3 }, { id: 'booth4', x: 2, z: 3 },
            { id: '不存在的件', x: 1, z: 1 },
          ] } },
        { id: 's2', name: '行无疆·广州2店', status: '营业中', area: 90,
          decor3d: { items: [{ id: 'stove', x: 0, z: 0 }] } },
        { id: 's3', name: '筹备店', status: '筹备中' },
      ] },
      cross: {
        supply356: { orders: [
          { docNo: 'CG-20261201-001', storeId: 's1', inv: '牛腩',
            supName: '华南肉联', qty: 40, arriveDay: 210 },
          { docNo: 'CG-20261210-002', storeId: 's1', inv: '青菜',
            supName: '江南菜场', qty: 25, arriveDay: 213 },
          { docNo: 'CG-未来-003', storeId: 's1', inv: '鸡蛋',
            qty: 10, arriveDay: 999 }, // 还没到货，不进流水
          { docNo: '', storeId: 's2', inv: '大米', qty: 100, arriveDay: 209 },
        ] },
        ingredient380: { entries: [
          { docNo: 'IG-20261209-001', kind: 'usefirst', storeId: 's1',
            storeName: '行无疆·广州1店', inv: '青菜', qty: 6, day: 212 },
          { docNo: 'IG-20261209-002', kind: 'scrap', storeId: 's1',
            storeName: '行无疆·广州1店', inv: '牛奶', qty: 3, day: 212 },
          { docNo: 'IG-坏-003', kind: '乱办', inv: '鸡蛋', qty: 1, day: 212 },
        ] },
        inv358: { entries: [
          { docNo: 'PD-20261208-001', kind: 'count', storeId: 's1',
            storeName: '行无疆·广州1店', inv: '牛腩',
            bookQty: 38, actualQty: 36, qty: 2, day: 211 },
          { docNo: 'PD-20261208-002', kind: 'scrap', storeId: 's1',
            storeName: '行无疆·广州1店', inv: '鸡蛋', qty: 12, day: 211 },
        ] },
        ingredient382: { entries: [
          { docNo: 'QD-20261207-001', kind: 'check', storeId: 's1',
            storeName: '行无疆·广州1店', trackKey: 'chinese',
            trackName: '中餐', calledBefore: 32, missingBefore: 4, day: 210 },
        ] },
      },
    } },
    DECOR3D_CATALOG: [
      { id: 'stove', cat: 'kitchen', name: '商用猛火灶台', price: 12800,
        seats: 0, comfort: 0, desc: '火力足，出餐快' },
      { id: 'fridge', cat: 'kitchen', name: '双门冷藏柜', price: 9600,
        seats: 0, comfort: 0, desc: '食材保鲜，取用顺手' },
      { id: 'cashier', cat: 'counter', name: '智能收银主吧台', price: 8800,
        seats: 0, comfort: 0.03, desc: '点单结账快，队伍不堵门' },
      { id: 'booth4', cat: 'seats', name: '原木四人卡座', price: 2400,
        seats: 4, comfort: 0.12, desc: '靠墙一格一格坐，聊天不吵' },
      { id: 'boothRound', cat: 'seats', name: '半圆合围桌卡座', price: 3800,
        seats: 6, comfort: 0.15, desc: '一家人围坐，私密性好' },
      { id: 'plant', cat: 'green', name: '落地绿植', price: 650,
        seats: 0, comfort: 0.08, desc: '角落添生气' },
    ],
    DECOR3D_TIERS: [
      { id: 'small', name: '小店', areaMin: 40, areaMax: 119,
        desc: '店面紧凑' },
      { id: 'standard', name: '标准店', areaMin: 120, areaMax: 199,
        desc: '后厨出品靠后墙' },
      { id: 'large', name: '大店', areaMin: 200, areaMax: 319,
        desc: '堂食宽敞' },
      { id: 'flagship', name: '旗舰店', areaMin: 320, areaMax: Infinity,
        desc: '各成一区' },
    ],
  };
}
function bookOf(ctx, key) {
  return ctx.asset386Books().find((b) => b.key === key);
}
function entryOf(ctx, bookKey, id) {
  return bookOf(ctx, bookKey).entries.find((e) => e.id === id);
}

test('头尾标记 v3.86，源码不写账不落键、不调清洗补种子的入口', () => {
  expect(SRC).toContain('物件总册第三步（sandbox/asset386.js）v3.86');
  expect(SRC).toContain('物件总册第三步结束 v3.86');
  expect(SRC).not.toMatch(/GAME\.state\.[A-Za-z_$][\w$]*\s*=[^=]/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
  expect(SRC).not.toMatch(/ingredient380View\(|ingredient382View\(|inv358View\(|supply356\w*\(|decor3dDefaultLayout\(/);
});

test('三册逐件登记：编号由册码类别原名拼成、驼峰转小写、校验过', () => {
  const ctx = load(fullFixtures());
  expect(ctx.ASSET386_BOOKS.map((b) => b.key))
    .toEqual(['equipment', 'furniture', 'building']);
  expect(bookOf(ctx, 'equipment').registered).toBe(3);
  expect(bookOf(ctx, 'furniture').registered).toBe(3);
  expect(bookOf(ctx, 'building').registered).toBe(4);
  expect(entryOf(ctx, 'equipment', 'xw-eqp-kitchen-stove-001').name)
    .toBe('商用猛火灶台');
  expect(entryOf(ctx, 'equipment', 'xw-eqp-counter-cashier-001').catName)
    .toBe('收银吧台');
  expect(entryOf(ctx, 'furniture', 'xw-fur-seats-boothround-001').name)
    .toBe('半圆合围桌卡座');
  expect(entryOf(ctx, 'building', 'xw-bld-store-flagship-001').name)
    .toBe('旗舰店店面');
  ctx.asset386Books().forEach((b) => {
    expect(['近看细致', '中景清楚', '远看简洁']).toContain(b.tierName);
    expect(b.reuse).toContain('同一编号');
    b.entries.forEach((e) => {
      expect(e.idOk).toBe(true);
      expect(ctx.asset386IdCheck(e.id, b.key)).toMatchObject({ bookKey: b.key });
    });
  });
  const v = ctx.asset386View();
  expect(v.registered).toBe(10);
  expect(v.check).toEqual({ ok: true, total: 10, bad: [], dup: [] });
  expect(v.checkText).toContain('没有重号');
});

test('照现账数：摆了多少照已保存摆法、建筑照面积对档', () => {
  const ctx = load(fullFixtures());
  const stove = entryOf(ctx, 'equipment', 'xw-eqp-kitchen-stove-001');
  expect(stove.count).toBe(2);
  expect(stove.examples).toEqual(['行无疆·广州1店', '行无疆·广州2店']);
  expect(stove.note).toContain('开局摆法不算亲手摆的');
  expect(entryOf(ctx, 'equipment', 'xw-eqp-counter-cashier-001').count).toBe(0);
  expect(entryOf(ctx, 'furniture', 'xw-fur-seats-booth4-001').count).toBe(2);
  expect(entryOf(ctx, 'building', 'xw-bld-store-standard-001').count).toBe(1);
  expect(entryOf(ctx, 'building', 'xw-bld-store-standard-001').examples[0])
    .toContain('180㎡');
  expect(entryOf(ctx, 'building', 'xw-bld-store-small-001').count).toBe(1);
  expect(entryOf(ctx, 'building', 'xw-bld-store-large-001').count).toBe(0);
  expect(entryOf(ctx, 'building', 'xw-bld-store-large-001').note)
    .toContain('还有1家店没记面积');
  expect(entryOf(ctx, 'building', 'xw-bld-store-flagship-001').countText)
    .toContain('320㎡起');
  // 纯看样子不带经营数值：造价座位舒适分不进登记
  const booth = entryOf(ctx, 'furniture', 'xw-fur-seats-booth4-001');
  expect(booth.price).toBeUndefined();
  expect(booth.seats).toBeUndefined();
  expect(booth.comfort).toBeUndefined();
});

test('现账全缺：三册与流水明说暂缺不编，选中回退第一册', () => {
  const ctx = load();
  const v = ctx.asset386View();
  expect(v.registered).toBe(0);
  expect(v.knownCount).toBe(0);
  v.books.forEach((b) => {
    expect(b.status).toBe('missing');
    expect(b.countText).toContain('先不报数');
  });
  expect(v.flow.status).toBe('missing');
  expect(v.flow.text).toContain('暂缺，不编流水');
  expect(v.text).toContain('食材批次流水眼下暂缺');
  expect(v.checkText).toContain('先不说对得上');
  expect(v.selected.key).toBe('equipment');
  expect(ctx.asset386View('__proto__').selected.key).toBe('equipment');
  expect(ctx.asset386CardHTML()).toContain('暂缺');
});

test('图册在摆法不在：件照样登记，眼下摆了多少暂缺', () => {
  const fx = fullFixtures();
  fx.GAME.state.stores.list.forEach((s) => { delete s.decor3d; });
  delete fx.GAME.state.cross;
  const ctx = load(fx);
  const stove = entryOf(ctx, 'equipment', 'xw-eqp-kitchen-stove-001');
  expect(stove.count).toBeNull();
  expect(stove.countText).toContain('暂缺');
  // 建筑照面积对档不受摆法影响
  expect(entryOf(ctx, 'building', 'xw-bld-store-standard-001').count).toBe(1);
  // 门店名单不在：建筑件照样登记，几家是这一档暂缺
  const ctx2 = load({ DECOR3D_TIERS: fx.DECOR3D_TIERS });
  const std = entryOf(ctx2, 'building', 'xw-bld-store-standard-001');
  expect(std.count).toBeNull();
  expect(std.countText).toContain('暂缺');
});

test('食材批次流水：四类照原单按日子排、单号编食材册编号', () => {
  const ctx = load(fullFixtures());
  const flow = ctx.asset386FoodFlow();
  // 到货 3（未来单不进）+ 领料报损 2（坏种类不进）+ 盘点报废 2 + 核对 1
  expect(flow.total).toBe(8);
  expect(flow.status).toBe('registered');
  expect(flow.missingSources).toEqual([]);
  expect(flow.byKind).toMatchObject({
    '到货入仓': 3, '临期优先领料': 1, '报损登记': 1,
    '盘点登记': 1, '报废登记': 1, '赛道清单核对': 1,
  });
  // 从新到旧：最近一笔是到货的青菜
  expect(flow.rows[0].inv).toBe('青菜');
  expect(flow.rows[0].kindName).toBe('到货入仓');
  expect(flow.rows[0].storeName).toBe('行无疆·广州1店');
  expect(flow.rows[0].supName).toBe('江南菜场');
  expect(flow.rows[0].dateTxt).toMatch(/年.*月.*日/);
  expect(flow.rows[0].id).toMatch(/^xw-fod-flow-f[0-9a-z]+-001$/);
  expect(ctx.asset386IdCheck(flow.rows[0].id, 'food'))
    .toMatchObject({ bookKey: 'food' });
  // 单号暂缺的那笔不编编号
  const rice = flow.rows.find((r) => r.inv === '大米');
  expect(rice.id).toBeNull();
  expect(rice.idText).toContain('单号暂缺');
  // 盘点摆账面实盘、核对摆调用缺口
  const count = flow.rows.find((r) => r.kindName === '盘点登记');
  expect(count.note).toContain('账面 38');
  expect(count.note).toContain('实盘 36');
  const check = flow.rows.find((r) => r.kindName === '赛道清单核对');
  expect(check.inv).toBe('中餐赛道清单');
  expect(check.note).toContain('菜单调用 32 味');
  expect(check.note).toContain('没登记 4 味');
  // 编号不重号
  const ids = flow.rows.map((r) => r.id).filter(Boolean);
  expect(new Set(ids).size).toBe(ids.length);
});

test('流水账缺一本明说那一类暂缺；账在零笔明说是零', () => {
  const fx = fullFixtures();
  delete fx.GAME.state.cross.inv358;
  delete fx.GAME.state.cross.ingredient382;
  const ctx = load(fx);
  const flow = ctx.asset386FoodFlow();
  expect(flow.missingSources).toEqual(['盘点与报废登记', '赛道食材清单核对']);
  expect(flow.text).toContain('那一类暂缺');

  const ctx2 = load({ GAME: { state: { time: { day: 214 }, cross: {
    supply356: { orders: [] }, ingredient380: { entries: [] },
    inv358: { entries: [] }, ingredient382: { entries: [] },
  } } } });
  const flow2 = ctx2.asset386FoodFlow();
  expect(flow2.status).toBe('empty');
  expect(flow2.total).toBe(0);
  expect(flow2.text).toContain('明说是零');
});

test('编号校验：坏样子、错册、重号查得出；同名重件顺延不重号', () => {
  const ctx = load(fullFixtures(), true);
  expect(ctx.asset386IdCheck('xw-eqp-kitchen-stove-001', 'equipment'))
    .toMatchObject({ cat: 'kitchen', name: 'stove', seq: 1 });
  expect(ctx.asset386IdCheck('xw-eqp-kitchen-stove-001', 'furniture')).toBeNull();
  expect(ctx.asset386IdCheck('xw-chr-staff-store-001')).toBeNull(); // 不是这三册
  expect(ctx.asset386IdCheck('xw-eqp-kitchen-stove-000')).toBeNull();
  expect(ctx.asset386IdCheck('xw-eqp-Kitchen-stove-001')).toBeNull();
  expect(ctx.asset386IdCheck('__proto__')).toBeNull();
  expect(ctx.asset386IdCheck(null)).toBeNull();
  const bad = ctx.asset386Validate([
    { id: 'xw-fur-seats-booth4-001', bookKey: 'furniture' },
    { id: 'xw-fur-seats-booth4-001', bookKey: 'furniture' },
    { id: 'xw-fur-seats-booth4-001', bookKey: 'equipment' },
    { id: '乱编的号', bookKey: 'building' },
  ]);
  expect(bad.ok).toBe(false);
  expect(bad.dup).toEqual(['xw-fur-seats-booth4-001']);
  expect(bad.bad.length).toBe(2);
  // 与总册编号认法对得上
  ctx.asset386Books().forEach((b) => {
    b.entries.forEach((e) => {
      expect(ctx.asset383IdParse(e.id)).toMatchObject({ libKey: b.key });
    });
  });
  ctx.asset386FoodFlow().rows.forEach((r) => {
    if (r.id) expect(ctx.asset383IdParse(r.id)).toMatchObject({ libKey: 'food' });
  });
  // 图册同名重件：序号顺延，两件编号不同
  const fx = fullFixtures();
  fx.DECOR3D_CATALOG.push({ id: 'stove', cat: 'kitchen',
    name: '另一台灶台', desc: '同名重件' });
  const ctx2 = load(fx);
  const stoves = bookOf(ctx2, 'equipment').entries
    .filter((e) => e.refId === 'stove');
  expect(stoves.map((e) => e.id)).toEqual([
    'xw-eqp-kitchen-stove-001', 'xw-eqp-kitchen-stove-002']);
});

test('真实装修图册：设备 11 件、家具 23 件、建筑 4 件逐件登记', () => {
  const decor = readFileSync(
    new URL('../../storeops/decor3d.js', import.meta.url), 'utf8');
  const catBlock = decor.split('var DECOR3D_CATALOG = [')[1]
    .split('var DECOR3D_CATS')[0];
  const catalog = [...catBlock.matchAll(
    /\{\s*id:\s*'([^']+)',\s*cat:\s*'([^']+)',\s*(?:zone:\s*'[^']+',\s*)?name:\s*'([^']+)'/g)]
    .map((m) => ({ id: m[1], cat: m[2], name: m[3] }));
  expect(catalog.length).toBe(34);
  const tierBlock = decor.split('var DECOR3D_TIERS = [')[1]
    .split('var _d3TierById')[0];
  const tiers = [...tierBlock.matchAll(
    /\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*areaMin:\s*(\d+),\s*areaMax:\s*(\d+|Infinity)/g)]
    .map((m) => ({ id: m[1], name: m[2], areaMin: +m[3],
      areaMax: m[4] === 'Infinity' ? Infinity : +m[4] }));
  expect(tiers.length).toBe(4);
  const ctx = load({ DECOR3D_CATALOG: catalog, DECOR3D_TIERS: tiers }, true);
  expect(bookOf(ctx, 'equipment').registered).toBe(11);
  expect(bookOf(ctx, 'furniture').registered).toBe(23);
  expect(bookOf(ctx, 'building').registered).toBe(4);
  const v = ctx.asset386View();
  expect(v.registered).toBe(38);
  expect(v.check).toEqual({ ok: true, total: 38, bad: [], dup: [] });
  v.books.forEach((b) => {
    b.entries.forEach((e) => {
      expect(ctx.asset383IdParse(e.id)).toMatchObject({ libKey: b.key });
    });
  });
});

test('只看不落键：看卡点册不动现账', () => {
  const fx = fullFixtures();
  const before = JSON.stringify(fx.GAME);
  const ctx = load(fx);
  ctx.asset386View('foodflow');
  ctx.asset386CardHTML('building');
  ctx.asset386FoodFlow();
  const btn = {
    attrs: { 'data-a386-book': 'foodflow' },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { this.fn = fn; },
  };
  const root = { querySelectorAll: () => [btn], innerHTML: '' };
  let redraws = 0;
  ctx.asset386Bind(root, () => { redraws++; });
  ctx.asset386Bind(root, () => { redraws += 100; }); // 重绑不叠
  btn.fn();
  expect(redraws).toBe(1);
  expect(ctx.asset386View().selectedFlow).toBe(true);
  expect(JSON.stringify(fx.GAME)).toBe(before);
  expect(ctx.asset386Mount(null)).toBe(false);
  expect(ctx.asset386Mount({ appendChild() {} })).toBe(false); // 无 document
});

test('卡片文案：三册与流水展开点名、复用同编号、无架构词、名字转义', () => {
  const fx = fullFixtures();
  fx.GAME.state.stores.list[0].name = '<script>广州1店</script>';
  const ctx = load(fx);
  const html = ctx.asset386CardHTML('equipment');
  expect((html.match(/data-a386-book=/g) || []).length).toBe(4);
  expect(html).toContain('设备册');
  expect(html).toContain('商用猛火灶台');
  expect(html).toContain('xw-eqp-kitchen-stove-001');
  expect(html).toContain('亲手摆了2件');
  expect(html).toContain('同一编号');
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<script>广州1店');
  expect(html).not.toContain('12800'); // 造价不进纯看样子的卡
  const bld = ctx.asset386CardHTML('building');
  expect(bld).toContain('标准店店面');
  expect(bld).toContain('还没逐栋编进来');
  const flow = ctx.asset386CardHTML('foodflow');
  expect(flow).toContain('食材批次流水');
  expect(flow).toContain('到货入仓 · 青菜');
  expect(flow).toContain('先到期先出');
  expect(flow).toContain('赛道清单核对');
  expect(flow).toContain('单号暂缺');
  [html, bld, flow].forEach((h) => {
    expect(h).not.toMatch(/GLB|LOD|PBR|glTF|实例化|骨骼|贴图|三角面|draw ?call|引擎|模型口径|状态机/i);
  });
});
