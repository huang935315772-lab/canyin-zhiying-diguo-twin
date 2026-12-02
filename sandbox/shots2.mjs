import { chromium } from 'playwright';
const b = await chromium.launch();
const out = process.env.OUTDIR;
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click();
await p.waitForTimeout(2000);
await p.getByText('中式现炒快餐').first().click();
await p.waitForTimeout(1000);
await p.screenshot({ path: out + '/04-setup-track.png', fullPage: true });
const candidates = ['下一步', '继续', '确认', '开始创业', '进入', '完成'];
for (let step = 0; step < 6; step++) {
  let clicked = null;
  for (const t of candidates) {
    const el = p.getByText(t, { exact: false }).last();
    if (await el.count().catch(() => 0)) {
      try { await el.click({ timeout: 1500 }); clicked = t; break; } catch {}
    }
  }
  console.log('step', step, 'clicked:', clicked);
  await p.waitForTimeout(2500);
  await p.screenshot({ path: out + `/05-step${step}.png` });
  if (!clicked) break;
}
await b.close();
console.log('done');
