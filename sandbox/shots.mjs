import { chromium } from 'playwright';
const b = await chromium.launch();
const out = process.env.OUTDIR;
// phone portrait
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(4000);
await p.screenshot({ path: out + '/01-home-phone.png' });
// try start new game
try {
  await p.getByText('开启新创业').first().click({ timeout: 5000 });
  await p.waitForTimeout(3000);
  await p.screenshot({ path: out + '/02-after-start-phone.png' });
} catch (e) { console.log('start click failed:', e.message.split('\n')[0]); }
await p.close();
// desktop
const d = await b.newPage({ viewport: { width: 1440, height: 900 } });
await d.goto('http://127.0.0.1:8898/', { waitUntil: 'load', timeout: 60000 });
await d.waitForTimeout(4000);
await d.screenshot({ path: out + '/03-home-desktop.png' });
await d.close();
await b.close();
console.log('done');
