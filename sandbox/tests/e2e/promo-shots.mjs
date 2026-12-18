/* 真实游戏界面宣传截图：加载本地 twin.html，截取 4 张真实界面（非 AI 生成）。
 * 用法：node tests/e2e/promo-shots.mjs（需 8896/8897 服务在跑） */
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

async function clickRail(label) {
  const ok = await page.evaluate((label) => {
    const b = [...document.querySelectorAll('#rail button')].find(x => x.textContent.includes(label));
    if (!b) return false;
    b.click();
    return true;
  }, label);
  if (!ok) throw new Error('rail button not found: ' + label);
  await page.waitForTimeout(1800);
}

try {
  console.log('[截图] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动

  // 1. 城市地图主界面（3D 夜间孪生）
  await page.screenshot({ path: OUT + '/01-map-main.png' });
  console.log('1. 城市地图主界面 done');

  // 2. 资本市场 → 股票市场
  await clickRail('资本市场');
  const tabOk = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '股票市场');
    if (!b) return false;
    b.click();
    return true;
  });
  console.log('股票市场页签点击：' + tabOk);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + '/02-stocks.png' });
  console.log('2. 股票市场 done');

  // 3. 回地图并放大到街道视角
  await clickRail('城市地图');
  await page.waitForTimeout(1000);
  await page.mouse.move(720, 450);
  for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, -600); await page.waitForTimeout(600); }
  await page.waitForTimeout(2000);
  await page.screenshot({ path: OUT + '/03-map-zoom.png' });
  console.log('3. 地图放大视角 done');

  // 4. 总部管理
  await clickRail('总部管理');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: OUT + '/04-hq.png' });
  console.log('4. 总部管理 done');

  console.log('错误：' + (errs.length ? errs.join(' | ') : '无'));
} catch (e) {
  console.error('失败：' + e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
