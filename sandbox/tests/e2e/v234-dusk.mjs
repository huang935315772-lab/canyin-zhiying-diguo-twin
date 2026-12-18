/* 黄昏暖金幕墙实证：把游戏时钟存到 17:42 再重进，画面时刻即黄昏。 */
import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8932/twin.html';
const errs = [];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(8000);
await page.evaluate(() => {
  GAME.state.time.min = 17 * 60 + 42; if (typeof SIM !== 'undefined') SIM.min = 17 * 60 + 42; if (typeof gMin !== 'undefined') gMin = 17 * 60 + 42;
  if (typeof twinSaveNow === 'function') twinSaveNow();
});
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(16000);
const st = await page.evaluate(() => window.CITYREAL && CITYREAL.state ? CITYREAL.state() : null);
console.log('DUSK', JSON.stringify({ hour: st && +st.hour.toFixed(2), dispHour: st && st.dispHour, dark: st && st.dark, sunset: st && st.sunset, skyline: st && st.skyline, reflect: st && st.reflect }));
await page.screenshot({ timeout: 60000, animations: 'disabled', path: '/home/hatch/workspace/v234-dusk.png' });
console.log('PAGEERRORS', errs.length, errs.slice(0, 3));
await browser.close();
