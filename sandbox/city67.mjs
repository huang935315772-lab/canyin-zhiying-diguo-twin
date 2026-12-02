import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForFunction(() => window.CITYREAL._map() && window.CITYREAL._map().areTilesLoaded(), null, { timeout: 180000 });
await p.waitForTimeout(3000);
console.log(JSON.stringify(await p.evaluate(() => {
  const m = window.CITYREAL._map();
  const out = {};
  try {
    const f1 = m.querySourceFeatures('basemap', { sourceLayer: 'roads', filter: ['in', ['get', 'kind'], ['literal', ['highway', 'major_road']]] });
    out.filtered = f1.length;
    const kinds = {};
    let lines = 0, long = 0, maxL = 0;
    const R = 6371000, rad = Math.PI / 180;
    for (const f of f1) {
      kinds[f.properties.kind] = (kinds[f.properties.kind] || 0) + 1;
      const ls = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
      for (const line of ls) {
        lines++;
        let L = 0;
        for (let i = 1; i < line.length; i++) { const dx = (line[i][0] - line[i-1][0]) * rad * R * Math.cos(line[i][1] * rad), dy = (line[i][1] - line[i-1][1]) * rad * R; L += Math.hypot(dx, dy); }
        if (L > maxL) maxL = L;
        if (L > 130) long++;
      }
    }
    out.kinds = kinds; out.lines = lines; out.longSegs = long; out.maxL = Math.round(maxL);
  } catch (e) { out.err = e.message.slice(0, 200); }
  return out;
}), null, 1));
await b.close();
