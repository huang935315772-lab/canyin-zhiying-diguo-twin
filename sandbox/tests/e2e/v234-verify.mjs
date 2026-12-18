/* v2.34 PC 浏览器实测：版本/标题/新入口/保存 toast/零报错 + 主界面与黄昏截图。 */
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:8932/twin.html';
const pageErrors = [], consoleErrors = [];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });

await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(16000);

const info = await page.evaluate(() => ({
  title: document.title,
  version: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null,
  law: typeof renderLawContracts === 'function' && typeof lawTick === 'function',
  qa: typeof renderFoodSafety === 'function' && typeof qaTick === 'function',
  ictrl: typeof ictrlTick === 'function',
  city: window.CITYREAL && CITYREAL.state ? CITYREAL.state() : null,
}));
console.log('INFO', JSON.stringify({ title: info.title, version: info.version, law: info.law, qa: info.qa, ictrl: info.ictrl,
  skyline: info.city && info.city.skyline, crowns: info.city && info.city.crowns, bridges: info.city && info.city.bridges, reflect: info.city && info.city.reflect, zoom: info.city && info.city.zoom }));

await page.screenshot({ timeout: 60000, animations: 'disabled', path: '/home/hatch/workspace/v234-live-main.png' });

/* 保存 toast */
const toast = await page.evaluate(() => {
  if (typeof twinSaveManual === 'function') { try { twinSaveManual(); } catch (e) {} }
  return document.body.innerText.includes('进度已保存');
});
await page.waitForTimeout(600);
const toastText = await page.evaluate(() => {
  const els = [...document.querySelectorAll('div')].map(e => e.textContent || '').filter(t => t.includes('进度已保存'));
  return els.length ? els[els.length - 1].slice(0, 80) : '';
});
console.log('TOAST', toast, toastText);

/* 黄昏暖金幕墙实证：反复压时钟到日落前，dispHour 限速趋近 */
await page.evaluate(() => {
  window.__duskTimer = setInterval(() => {
    try { if (window.CITYREAL && CITYREAL.syncClock) CITYREAL.syncClock(null, 17.7); } catch (e) {}
  }, 100);
});
for (let i = 0; i < 60; i++) {
  await page.waitForTimeout(2000);
  const dh = await page.evaluate(() => window.CITYREAL && CITYREAL.state ? CITYREAL.state().dispHour : null);
  if (dh != null && dh > 17.2) break;
}
const dusk = await page.evaluate(() => window.CITYREAL && CITYREAL.state ? CITYREAL.state() : null);
console.log('DUSK', JSON.stringify({ hour: dusk && dusk.hour, dispHour: dusk && dusk.dispHour, dark: dusk && dusk.dark, sunset: dusk && dusk.sunset }));
await page.screenshot({ timeout: 60000, animations: 'disabled', path: '/home/hatch/workspace/v234-dusk.png' });
await page.evaluate(() => clearInterval(window.__duskTimer));

console.log('PAGEERRORS', pageErrors.length, pageErrors.slice(0, 3));
console.log('CONSOLEERRORS', consoleErrors.length, consoleErrors.slice(0, 3));
await browser.close();
