import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }));
await p.waitForTimeout(18000);
await p.evaluate(() => {
  const { scene } = window.__LM();
  scene.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(0xFF2222); o.material.metalness = 0; o.material.roughness = 1; o.material.needsUpdate = true; } });
  window.CITYREAL._map().jumpTo({ center: [113.3282, 23.1187], zoom: 15.0, pitch: 55 });
});
await p.waitForTimeout(9000);
await p.screenshot({ path: '../ui-framework/fw58-red-test.png', timeout: 90000 });
await b.close();
