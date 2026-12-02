import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(12000);
const r = await p.evaluate(() => {
  const out = { DEPT_POS: typeof DEPT_POS, DEPT_VP: typeof DEPT_VP, DEPT_AVG_SAL: typeof DEPT_AVG_SAL, DEPT_ASSETS: typeof DEPT_ASSETS, DEPT_MISSION: typeof DEPT_MISSION };
  try { const x = deptX(DEPTS[1]); out.deptX = { staffed: x.staffed, pos: x.pos.length }; } catch (e) { out.deptXErr = e.message; }
  return out;
});
console.log(JSON.stringify(r));
console.log('errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
