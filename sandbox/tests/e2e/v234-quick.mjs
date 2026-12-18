import { chromium } from 'playwright';
const errs = [];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
await page.goto('http://127.0.0.1:8932/twin.html', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(16000);
const info = await page.evaluate(() => {
  const st = window.CITYREAL && CITYREAL.state ? CITYREAL.state() : null;
  return { title: document.title, version: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null,
    law: typeof renderLawContracts === 'function', qa: typeof renderFoodSafety === 'function',
    traffic: st && st.traffic, carsOnRoad: st && st.carsOnRoad, skyline: st && st.skyline,
    crowns: st && st.crowns, bridges: st && st.bridges, reflect: st && st.reflect, hour: st && +st.hour.toFixed(2) };
});
console.log('INFO', JSON.stringify(info));
const toast = await page.evaluate(() => { if (typeof twinSaveManual === 'function') { try { twinSaveManual(); } catch (e) {} } return true; });
await page.waitForTimeout(700);
const toastText = await page.evaluate(() => {
  const els = [...document.querySelectorAll('div')].map(e => e.textContent || '').filter(t => t.includes('进度已保存'));
  return els.length ? els[els.length - 1].slice(0, 80) : '';
});
console.log('TOAST', toastText);
await page.screenshot({ timeout: 60000, animations: 'disabled', path: '/home/hatch/workspace/v234-live-main.png' });
console.log('ERRORS', errs.length, errs.slice(0, 3));
await browser.close();
