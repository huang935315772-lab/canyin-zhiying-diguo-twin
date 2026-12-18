/* 夜景补拍：快进到深夜，截城市夜景总览（真实游戏画面）。 */
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(async () => { await SIM.fastForwardAsync(660); });
  await page.waitForTimeout(5000);
  const clock = await page.evaluate(() => document.body.innerText.match(/\d{2}:\d{2}/)?.[0]);
  console.log('时钟：' + clock);
  await page.screenshot({ path: '/home/hatch/workspace/promo-shots/06-map-night.png' });
  console.log('done');
} catch (e) {
  console.error('失败：' + e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
