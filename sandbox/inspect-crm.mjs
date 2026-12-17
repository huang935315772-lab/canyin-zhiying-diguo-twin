/* 补拍：营销活动 → 会员 CRM（主巡检脚本的页签名写错了，实际为「会员 CRM」） */
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
try {
  await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(() => document.querySelectorAll('#rail button')[6].click());
  await page.waitForTimeout(2000);
  const ok = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '会员 CRM');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1500);
  const len = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.length || 0);
  await page.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/78-inspect-market-会员CRM.png', timeout: 60000 });
  console.log('[补拍] 会员 CRM 点击=' + ok + ' 内容 ' + len + ' 字，pageerror ' + errs.length);
} finally { await browser.close(); }
