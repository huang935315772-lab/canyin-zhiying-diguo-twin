/* twin v3.75 · 渲染接缝预留（render-seam375.js）：只读场景清单导出，
   坐标转换单点、统一对象 ID、资产登记；不写账不落键。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'render-seam375.js'), 'utf8');
function load(stores) {
  const ctx = createContext({
    TWIN_GAME_VERSION: 'v3.75',
    GAME: { state: { stores: { list: stores || [] } } }
  });
  runInContext(SRC + '\n;globalThis.__x={renderSeam375LngLatToLocal,renderSeam375LocalToLngLat,renderSeam375Manifest,renderSeam375RegisterPresenter,renderSeam375Present,RENDER_SEAM375_ORIGIN};', ctx);
  return ctx.__x;
}
test('原点转换到本地零点，往返一致', () => {
  const x = load();
  const o = x.RENDER_SEAM375_ORIGIN;
  expect(x.renderSeam375LngLatToLocal(o.lng, o.lat)).toEqual({ x: 0, y: 0, z: 0 });
  const p = x.renderSeam375LngLatToLocal(o.lng + 0.01, o.lat + 0.01);
  expect(p.x).toBeGreaterThan(900); expect(p.y).toBeGreaterThan(1000);
  const back = x.renderSeam375LocalToLngLat(p.x, p.y);
  expect(Math.abs(back.lng - (o.lng + 0.01))).toBeLessThan(0.00001);
  expect(Math.abs(back.lat - (o.lat + 0.01))).toBeLessThan(0.00001);
  expect(x.renderSeam375LngLatToLocal('x', null)).toBeNull();
});
test('清单只读：对象 ID 沿用经营账，缺坐标明说 null，不改入参', () => {
  const stores = [{ id: 'gz1', name: '行无疆·广州1店', lng: 113.33, lat: 23.14, area: 120 }, { id: 'x2', name: '无坐标店' }];
  const before = JSON.stringify(stores);
  const m = load(stores).renderSeam375Manifest();
  expect(m.manifestVersion).toBe(1);
  expect(m.saveFormat).toBe(1);
  expect(m.objects[0].id).toBe('gz1');
  expect(m.objects[0].local.x).toBeGreaterThan(0);
  expect(m.objects[1].lngLat).toBeNull();
  expect(m.objects[1].local).toBeNull();
  expect(m.assets.length).toBeGreaterThan(0);
  expect(m.assets.every(a => a.format === 'glb' && a.license)).toBe(true);
  expect(JSON.stringify(stores)).toBe(before);
});
test('渲染器注册接缝：未注册返回 null，注册后收到清单', () => {
  const x = load([]);
  expect(x.renderSeam375Present('ue5')).toBeNull();
  let got = null;
  expect(x.renderSeam375RegisterPresenter('ue5', m => { got = m; return 'ok'; })).toBe(true);
  expect(x.renderSeam375Present('ue5')).toBe('ok');
  expect(got.coordinateSystem.unit).toBe('m');
});
