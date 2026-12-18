/* 补拍：门店详情滚动到「今天后厨」卡再截图。*/
import { chromium } from 'playwright';
const SHOTS = '/home/hatch/workspace/v20-shots-final';
const URL = 'http://127.0.0.1:8896/twin.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200)));
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(() => document.querySelector('#rail button[data-k="stores"]').click());
  await page.waitForTimeout(2000);
  await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#storeTbl .tabulator-row')];
    const row = rows.find((r) => (r.textContent || '').includes('上海1店'));
    if (row) row.click();
  });
  await page.waitForTimeout(2000);
  // 关谈话弹窗（若有）
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === '稍后再说');
    if (b) b.click();
  });
  await page.waitForTimeout(500);
  const sc = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const cardEl = body ? [...body.querySelectorAll('.miniCard')].find((el) => (el.textContent || '').includes('今天后厨')) : null;
    if (!cardEl) return { ok: false };
    cardEl.scrollIntoView({ block: 'start' });
    const r = cardEl.getBoundingClientRect();
    return { ok: true, top: Math.round(r.top), text: cardEl.innerText.slice(0, 120) };
  });
  console.log('后厨卡定位：' + JSON.stringify(sc));
  await page.waitForTimeout(800);
  await page.screenshot({ path: SHOTS + '/02-kitchen.png', timeout: 60000 });
  console.log('截图：' + SHOTS + '/02-kitchen.png');
  console.log('pageerrors: ' + errs.length, errs.slice(0, 3));
} catch (e) { console.log('异常：' + (e && e.message)); } finally { await browser.close().catch(() => {}); }
