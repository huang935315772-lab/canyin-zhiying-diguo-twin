/* twin v3.46 B组 · 门店临街外观层与室内外切换雏形
 * （storeops/decor3d.js）：立面、品牌字加业态招牌、橱窗
 * 陈列、外摆位、门口等位区，面宽开间随面积四档，立面
 * 雨棚随墙面风格与品牌色、招牌随门头招牌样子；顶栏店内/
 * 店外切换镜头预设位，Esc 逐级返回。纯呈现不另造账：
 * 不扣钱、不进存档、开局零变化（不进场景数值逐位不变），
 * 旋转缩放平移漫游与家具摆放不破坏。文案只写店里世界的事。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const DECOR_SRC = fs.readFileSync(path.join(SB, 'storeops', 'decor3d.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(DECOR_SRC, g, { filename: 'decor3d.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 180, seats: 48,
      kind: '快餐', status: '营业中', rating: 4.5, revenue: 5800 },
    { id: 2, name: '行无疆·深圳2店', city: '深圳', area: 80, seats: 26,
      kind: '茶饮', status: '营业中', rating: 4.4, revenue: 3200 },
    { id: 3, name: '行无疆·上海1店', city: '上海', area: 260, seats: 78,
      kind: '烘焙', status: '营业中', rating: 4.6, revenue: 9200 },
    { id: 4, name: '行无疆·北京1店', city: '北京', area: 360, seats: 108,
      kind: '火锅', status: '营业中', rating: 4.7, revenue: 12800 },
  ];`);
  return g;
}
const json = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const extOf = (g, i, style, sign, items, opts) => {
  put(g, '__style', style === undefined ? undefined : style);
  put(g, '__sign', sign === undefined ? undefined : sign);
  put(g, '__items', items === undefined ? undefined : items);
  put(g, '__opts', opts === undefined ? undefined : opts);
  return json(g, `decor3dExteriorOf(GAME.state.stores.list[${i}],
    __style, __sign, __items, __opts)`);
};

test('面宽开间随面积四档：小店窄、旗舰宽，橱窗外摆等位处处递增', () => {
  const g = newGame();
  const exts = [1, 0, 2, 3].map(i => extOf(g, i));
  expect(exts.map(e => e.tier)).toEqual(
    ['small', 'standard', 'large', 'flagship']);
  expect(exts.map(e => e.facadeWidthM)).toEqual([10, 14, 18, 22]);
  expect(exts.map(e => e.bays)).toEqual([2, 4, 4, 6]);
  expect(exts.map(e => e.displays.length)).toEqual([1, 2, 3, 4]);
  expect(exts.map(e => e.outdoor.length)).toEqual([1, 2, 3, 4]);
  expect(exts.map(e => e.queue.slots)).toEqual([3, 4, 5, 6]);
  expect(exts.map(e => e.awnings.length)).toEqual([2, 4, 4, 6]);
  for (const e of exts) {
    /* 橱窗、外摆、等位都在临街面与人行道范围内，门口不挡 */
    for (const d of e.displays) {
      expect(Math.abs(d.x)).toBeLessThan(e.facadeWidthM / 2);
      expect(Math.abs(d.x)).toBeGreaterThan(1);
      expect(d.z).toBeGreaterThan(e.frontZ);
      expect(d.z).toBeLessThan(e.frontZ + 2.6);
    }
    for (const o of e.outdoor) {
      expect(Math.abs(o.x)).toBeLessThan(e.facadeWidthM / 2);
      expect(Math.abs(o.x)).toBeGreaterThan(1.6);
      expect(o.z).toBeGreaterThan(e.frontZ + 1.2);
      expect(o.z).toBeLessThan(e.frontZ + 2.6);
    }
    expect(e.queue.posts.length).toBe(e.queue.slots + 1);
    expect(e.piers[0]).toBe(-e.facadeWidthM / 2);
    expect(e.piers[e.piers.length - 1]).toBe(e.facadeWidthM / 2);
    expect(e.desc).toContain('临街面宽约' + e.facadeWidthM + '米');
  }
  /* 面积读不出按标准店临街面，不把店面缩没了 */
  put(g, '__bad', { name: '行无疆·广州1店', area: '大' });
  const bad = json(g, 'decor3dExteriorOf(__bad)');
  expect(bad.tier).toBe('standard');
  expect(bad.facadeWidthM).toBe(14);
});

test('招牌写品牌字加业态：店名拆品牌与分店，旧店没业态不硬编', () => {
  const g = newGame();
  const e = extOf(g, 0);
  expect(e.sign.brand).toBe('行无疆');
  expect(e.sign.suffix).toBe('广州1店');
  expect(e.sign.kind).toBe('快餐');
  expect(e.sign.mainText).toBe('行无疆');
  expect(e.sign.subText).toBe('快餐 · 广州1店');
  expect(e.sign.bandText).toBe('行无疆 · 快餐');
  expect(e.desc).toContain('行无疆 · 快餐');
  /* 烘焙店橱窗摆面包、茶饮店摆杯饮、火锅店摆锅底鲜切 */
  expect(extOf(g, 2).displayKind).toBe('bakery');
  expect(extOf(g, 2).displays[0].label).toContain('面包');
  expect(extOf(g, 1).displayKind).toBe('tea');
  expect(extOf(g, 3).displayKind).toBe('hotpot');
  /* 旧店没有业态字段：副字写分店名，招牌带不编业态 */
  put(g, '__old', { name: '行无疆·杭州1店', area: 180 });
  const old = json(g, 'decor3dExteriorOf(__old)');
  expect(old.sign.kind).toBe('');
  expect(old.sign.subText).toBe('杭州1店');
  expect(old.sign.bandText).toBe('行无疆 · 杭州1店');
  /* 没店名、坏业态、带尖括号的名字都清洗干净 */
  put(g, '__junk', { name: '<script>行无疆·广州2店', area: 180, kind: 42 });
  const junk = json(g, 'decor3dExteriorOf(__junk)');
  expect(junk.sign.storeName).not.toContain('<');
  expect(junk.sign.kind).toBe('');
  put(g, '__none', null);
  const none = json(g, 'decor3dExteriorOf(__none)');
  expect(none.sign.brand).toBe('行无疆');
  expect(none.sign.subText).toBe('餐饮');
});

test('立面随墙面风格、招牌随门头招牌：换样子店外跟着换，品牌色都在', () => {
  const g = newGame();
  const base = extOf(g, 0);
  expect(base.wallStyle).toBe('warmPlaster');
  expect(base.signStyle).toBe('brandGlow');
  expect(base.palette.awningA).toBe(0x1e6b47);   // 品牌墨绿雨棚
  expect(base.sign.board).toBe('#174f36');
  const green = extOf(g, 0, { wall: 'greenPanel', floor: 'oakFloor' }, 'neonTube');
  expect(green.palette.panel).toBe(0x1e5c40);
  expect(green.sign.board).toBe('#221a38');
  expect(green.sign.ink).toBe('#ff9ec7');
  expect(green.sign.glow).toBeGreaterThan(base.sign.glow);
  const brick = extOf(g, 0, { wall: 'brandBrick', floor: 'checkerTile' }, 'woodCarved');
  expect(brick.palette.panel).toBe(0xa8503a);
  expect(brick.sign.board).toBe('#b98a58');
  const wood = extOf(g, 0, { wall: 'woodSlat', floor: 'darkWood' }, 'metal3d');
  expect(wood.palette.panel).toBe(0xc79a63);
  expect(wood.palette.awningA).toBe(0x1e6b47);
  /* 认不出的风格回开局样子，不把立面画坏 */
  const badStyle = extOf(g, 0, { wall: 'nope', floor: 'nope' }, 'nope');
  expect(badStyle.wallStyle).toBe('warmPlaster');
  expect(badStyle.signStyle).toBe('brandGlow');
  /* 店里已应用的风格招牌没传参也照着走 */
  ev(g, `GAME.state.stores.list[0].decor3d =
    { items: [], style: { wall: 'greenPanel', floor: 'greyStone' },
      sign: 'neonTube' };`);
  const applied = extOf(g, 0);
  expect(applied.wallStyle).toBe('greenPanel');
  expect(applied.signStyle).toBe('neonTube');
});

test('橱窗外摆处数照已摆件数对：摆得多店外热闹，封顶不溢出临街面', () => {
  const g = newGame();
  const items = [
    { uid: 1, id: 'dishWindow', x: 1, z: 8, rot: 0 },
    { uid: 2, id: 'bakeryWindow', x: 5, z: 8, rot: 0 },
    { uid: 3, id: 'greenWindow', x: 9, z: 8, rot: 0 },
    { uid: 4, id: 'outdoorSet', x: 1, z: 6, rot: 0 },
    { uid: 5, id: 'outdoorSet', x: 4, z: 6, rot: 0 },
    { uid: 6, id: 'outdoorSet', x: 7, z: 6, rot: 0 },
    { uid: 7, id: 'table4', x: 5, z: 4, rot: 0 },
    { uid: 8, id: 'nope', x: 0, z: 0, rot: 0 },
    null,
  ];
  const e = extOf(g, 0, undefined, undefined, items);
  expect(e.placedWindow).toBe(3);
  expect(e.placedOutdoor).toBe(3);
  expect(e.displays.length).toBe(3);   // 标准店原有 2 处，照摆的 3 处
  expect(e.outdoor.length).toBe(3);
  const many = Array.from({ length: 40 }, (_, i) =>
    ({ uid: i, id: i % 2 ? 'dishWindow' : 'outdoorSet', x: 0, z: 0, rot: 0 }));
  const capped = extOf(g, 0, undefined, undefined, many);
  expect(capped.displays.length).toBe(capped.bays);
  expect(capped.outdoor.length).toBe(6);
  for (const o of capped.outdoor) {
    expect(Math.abs(o.x)).toBeLessThan(capped.facadeWidthM / 2);
  }
});

test('等位人数照此刻人气站：高峰照真实等位封顶，坏数回平常两位', () => {
  const g = newGame();
  expect(extOf(g, 0).queue.people).toBe(2);
  expect(extOf(g, 0, undefined, undefined, undefined,
    { queuePeople: 0 }).queue.people).toBe(0);
  expect(extOf(g, 0, undefined, undefined, undefined,
    { queuePeople: 3 }).queue.spots.length).toBe(3);
  const peak = extOf(g, 0, undefined, undefined, undefined,
    { queuePeople: 24 });
  expect(peak.queue.people).toBe(peak.queue.slots);
  expect(extOf(g, 0, undefined, undefined, undefined,
    { queuePeople: -5 }).queue.people).toBe(0);
  expect(extOf(g, 0, undefined, undefined, undefined,
    { queuePeople: '多' }).queue.people).toBe(2);
  for (const s of peak.queue.spots) {
    expect(s.x).toBeGreaterThan(1);
    expect(s.z).toBeGreaterThan(peak.frontZ);
    expect(s.z).toBeLessThan(peak.frontZ + 1.2);
  }
});

test('室内外切换状态：默认店内，Esc 店外回店内、店内才关界面', () => {
  const g = newGame();
  const next = (cur, act) => {
    put(g, '__cur', cur); put(g, '__act', act);
    return json(g, 'decor3dViewNext(__cur, __act)');
  };
  expect(ev(g, 'decor3dViewOf(undefined)')).toBe('interior');
  expect(ev(g, 'decor3dViewOf("exterior")')).toBe('exterior');
  expect(ev(g, 'decor3dViewOf("店外")')).toBe('interior');
  expect(next('interior', 'exterior')).toEqual({ view: 'exterior', close: false });
  expect(next('exterior', 'interior')).toEqual({ view: 'interior', close: false });
  expect(next('interior', 'toggle').view).toBe('exterior');
  expect(next('exterior', 'toggle').view).toBe('interior');
  expect(next('exterior', 'escape')).toEqual({ view: 'interior', close: false });
  expect(next('interior', 'escape')).toEqual({ view: 'interior', close: true });
  expect(next('exterior', 'nope')).toEqual({ view: 'exterior', close: false });
  expect(next(undefined, 'escape').close).toBe(true);
});

test('镜头预设位：店内与从前等轴视角一字不改，店外站街边看临街面', () => {
  const g = newGame();
  const cam = (view, i) => {
    put(g, '__view', view);
    return json(g, `decor3dViewCamOf(__view, GAME.state.stores.list[${i}])`);
  };
  expect(cam('interior', 0)).toEqual(
    { theta: 0.62, phi: 0.92, radius: 19, tx: 0, tz: 0.4, ty: 0 });
  expect(cam('interior', 1).radius).toBe(16);
  expect(cam('interior', 3).radius).toBe(26);
  const out = [1, 0, 2, 3].map(i => cam('exterior', i));
  expect(out.map(c => c.radius)).toEqual([14.5, 17, 20, 23]);
  for (const c of out) {
    expect(c.phi).toBeGreaterThan(0.92);      // 比店内更平，抬头看招牌
    expect(c.phi).toBeLessThanOrEqual(1.32);  // 还在拖动旋转的范围里
    expect(c.ty).toBe(1.7);                   // 盯着临街面中段
    expect(c.theta).toBeGreaterThan(0);
    expect(c.theta).toBeLessThan(0.62);       // 正对临街面稍偏一侧
  }
  expect(out[1].tz).toBe(4.5);                // 标准店盯着店门一线
  /* 坏视角回店内预设，不把镜头甩飞 */
  expect(cam('nope', 0)).toEqual(cam('interior', 0));
});

test('纯呈现零变化：派生不改店与摆法、不扣钱、来客与指标逐位不变', () => {
  const g = newGame();
  const before = ev(g, `JSON.stringify({
    store: GAME.state.stores.list[0],
    cash: GAME.sel.cash(),
    factor: decor3dTrafficFactor(GAME.state.stores.list[0]),
    metrics: decor3dMetrics(decor3dDefaultLayout(GAME.state.stores.list[0]),
      GAME.state.stores.list[0]),
  })`);
  ev(g, `for (var i = 0; i < 20; i++) {
    decor3dExteriorOf(GAME.state.stores.list[0],
      { wall: 'greenPanel', floor: 'greyStone' }, 'neonTube',
      decor3dDefaultLayout(GAME.state.stores.list[0]),
      { queuePeople: 9 });
    decor3dViewNext('exterior', 'escape');
    decor3dViewCamOf('exterior', GAME.state.stores.list[0]);
  }`);
  const after = ev(g, `JSON.stringify({
    store: GAME.state.stores.list[0],
    cash: GAME.sel.cash(),
    factor: decor3dTrafficFactor(GAME.state.stores.list[0]),
    metrics: decor3dMetrics(decor3dDefaultLayout(GAME.state.stores.list[0]),
      GAME.state.stores.list[0]),
  })`);
  expect(after).toBe(before);
  expect(ev(g, 'GAME.state.stores.list[0].decor3d')).toBeUndefined();
});

test('外观实景摆得出来：地面层与立面层分开，招牌字面与发光记号都在', () => {
  const g = newGame();
  put(g, '__THREE', THREE);
  const built = ev(g, `(() => {
    var ext = decor3dExteriorOf(GAME.state.stores.list[3],
      { wall: 'greenPanel', floor: 'oakFloor' }, 'neonTube', [],
      { queuePeople: 6 });
    var b = _d3BuildExterior(__THREE, ext, decor3dMoodOf('night'));
    function tally(root) {
      var meshes = 0, glow = 0, names = [];
      root.traverse(function (n) {
        if (n.isMesh) meshes += 1;
        if (n.name) names.push(n.name);
        var ms = Array.isArray(n.material) ? n.material
          : (n.material ? [n.material] : []);
        ms.forEach(function (m) {
          if (m.userData && m.userData.d3Glow) glow += 1;
        });
      });
      return { meshes: meshes, glow: glow, names: names };
    }
    return JSON.stringify({ ground: tally(b.ground), facade: tally(b.facade) });
  })()`);
  const r = JSON.parse(built);
  expect(r.ground.meshes).toBeGreaterThan(80);
  expect(r.facade.meshes).toBeGreaterThan(80);
  expect(r.facade.names).toContain('decor3d_exterior_band');
  expect(r.facade.names.filter(n => n === 'decor3d_exterior_blade').length)
    .toBe(2);
  expect(r.ground.names).toContain('decor3d_exterior_queue');
  expect(r.ground.names).toContain('decor3d_exterior_menu');
  /* 招牌、侧招、雨棚串灯、邻店亮窗都挂发光记号，夜里亮起来 */
  expect(r.facade.glow).toBeGreaterThan(5);
  expect(r.ground.glow).toBeGreaterThan(0);
});

test('界面接线：顶栏店内店外钮、Esc 返回、店外不误摆、文案无架构词', () => {
  expect(DECOR_SRC).toContain('data-act="viewIn"');
  expect(DECOR_SRC).toContain('data-act="viewOut"');
  expect(DECOR_SRC).toContain('>店内</button>');
  expect(DECOR_SRC).toContain('>店外</button>');
  expect(DECOR_SRC).toContain("decor3dViewNext(S.view, 'escape')");
  expect(DECOR_SRC).toContain('facadeGroup.visible = view === \'exterior\'');
  expect(DECOR_SRC).toContain('setView: function (next)');
  expect(DECOR_SRC).toContain('viewOf: function ()');
  /* 店外点临街面不选家具不放家具，挑家具先回店里 */
  expect(DECOR_SRC).toContain("if (view !== 'interior') return;");
  expect(DECOR_SRC).toContain("if (S.view === 'exterior') setViewUI('interior');");
  /* 外观层新文案逐段查：只写店里世界的事 */
  const start = DECOR_SRC.indexOf('门店临街外观层');
  const end = DECOR_SRC.indexOf('function openDecor3D');
  const section = DECOR_SRC.slice(start, end);
  const arch = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|渲染|组件|引擎|算法|系数|因子|模块|接口|数据库|缓存/;
  const strings = section.match(/'[^'\n]*[\u4e00-\u9fa5][^'\n]*'/g) || [];
  expect(strings.length).toBeGreaterThan(10);
  for (const s of strings) expect(s, s).not.toMatch(arch);
  const g = newGame();
  expect(extOf(g, 0).desc).not.toMatch(arch);
});
