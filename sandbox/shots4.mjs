import { chromium } from 'playwright';
const b = await chromium.launch();
const out = process.env.OUTDIR;
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
await p.getByText('开启新创业').first().click();
await p.waitForTimeout(2000);
await p.getByText('中式现炒快餐').first().click(); await p.waitForTimeout(500);
await p.getByText('一线城市').first().click(); await p.waitForTimeout(500);
await p.getByText(/^上海/).first().click(); await p.waitForTimeout(500);
await p.getByText('居民区').first().click(); await p.waitForTimeout(500);
await p.getByText('签约立项').first().click();
await p.waitForTimeout(3000);
await p.screenshot({ path: out + '/07-main-top.png' });
await p.evaluate(() => { const s = document.querySelector('.main-scroll'); if (s) s.scrollTop = 700; });
await p.waitForTimeout(800);
await p.screenshot({ path: out + '/08-main-mid.png' });
await p.evaluate(() => { const s = document.querySelector('.main-scroll'); if (s) s.scrollTop = 1600; });
await p.waitForTimeout(800);
await p.screenshot({ path: out + '/09-main-lower.png' });
const tabs = ['门店运营', '菜品采购', '人事团队', '财务舆情', '总部扩张', '金融市场'];
for (const t of tabs) {
  try {
    await p.getByText(t, { exact: true }).first().click({ timeout: 2500 });
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = document.querySelector('.main-scroll'); if (s) s.scrollTop = 0; });
    await p.waitForTimeout(400);
    await p.screenshot({ path: out + `/tab-${t}.png` });
    console.log('tab ok', t);
  } catch (e) { console.log('tab fail', t); }
}
await b.close();
console.log('done');
