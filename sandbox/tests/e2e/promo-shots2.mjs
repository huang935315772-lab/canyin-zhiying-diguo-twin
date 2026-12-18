/* 补拍：天河商圈街道视角 + 快进到夜晚的城市夜景（真实游戏画面）。
 * 用法：node tests/e2e/promo-shots2.mjs（需 8896/8897 服务在跑） */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = '/home/hatch/workspace/promo-shots';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push('pageerror: ' + e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error' && !/Cannot style non-existing layer/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });

try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);

  // A. 飞到天河区，再放大到街道视角（门店集中区）
  const flew = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '天河区');
    if (!b) return false;
    b.click();
    return true;
  });
  console.log('飞天河区：' + flew);
  await page.waitForTimeout(2500);
  await page.mouse.move(720, 450);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -600); await page.waitForTimeout(700); }
  await page.waitForTimeout(2000);
  await page.screenshot({ path: OUT + '/03-map-street.png' });
  console.log('A. 天河街道视角 done');

  // B. 快进到夜晚（19:30 左右），拉远拍城市夜景总览
  const clockBefore = await page.evaluate(() => document.body.innerText.match(/\d{2}:\d{2}/)?.[0]);
  await page.evaluate(async () => { await SIM.fastForwardAsync(480); });
  await page.waitForTimeout(4000);
  const clockAfter = await page.evaluate(() => document.body.innerText.match(/\d{2}:\d{2}/)?.[0]);
  console.log('时钟：' + clockBefore + ' → ' + clockAfter);
  await page.mouse.move(720, 450);
  for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(700); }
  await page.waitForTimeout(2500);
  await page.screenshot({ path: OUT + '/05-map-night.png' });
  console.log('B. 城市夜景 done');

  console.log('错误：' + (errs.length ? errs.join(' | ') : '无'));
} catch (e) {
  console.error('失败：' + e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
