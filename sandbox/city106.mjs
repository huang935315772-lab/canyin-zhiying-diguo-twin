import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITYREAL === 'object', null, { timeout: 90000 });
await p.evaluate(() => { window.CITYREAL.open({ province: '广东省', city: '广州市', status: 'in', stores: ['广州天河店'], rev: 61.7, score: 88 }); window.CITYREAL.setTime(12.2); });
for (let i = 0; i < 6; i++) {
  await p.waitForTimeout(6000);
  await p.mouse.move(100 + i * 30, 380);
  console.log('t' + (i + 1) * 6 + 's:', JSON.stringify(await p.evaluate(() => window.CITYREAL.state())));
}
await b.close();
