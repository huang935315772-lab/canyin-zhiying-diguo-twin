/* 追加验证：PC 版 twin.html 在 844x390 手机横屏视口下打开（用户可能直接开了 PC 版链接）。
 * 只读诊断。 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const SHOTS = '/home/hatch/workspace/game-dev/team-prep/v152/shots';
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
await page.waitForTimeout(3000);
await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '资本市场');
  if (b) b.click();
});
await page.waitForTimeout(1200);
await page.evaluate(() => { const b = document.querySelector('[data-captab="stocks"]'); if (b) b.click(); });
await page.waitForTimeout(1200);
await page.screenshot({ path: SHOTS + '/twin-on-phone-844-stocks.png' });
const d = await page.evaluate(() => {
  const q = s => document.querySelector(s);
  const cs = el => el ? getComputedStyle(el) : null;
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
  const out = {};
  out.sheet = rect(q('#sheet'));
  out.sheetBody = rect(q('#sheetBody'));
  const sb = q('#sheetBody');
  if (sb) out.sheetBodyStyle = { overflowX: cs(sb).overflowX, scrollWidth: sb.scrollWidth, clientWidth: sb.clientWidth, scrollLeft: sb.scrollLeft };
  const tbl = q('#capBody table.tbl');
  out.table = rect(tbl);
  out.firstCol = [...document.querySelectorAll('#capBody table.tbl tr:nth-child(2) td')].map(td => ({ text: td.textContent.trim(), rect: rect(td) }));
  out.header0 = rect(document.querySelector('#capBody table.tbl tr:first-child th'));
  out.hasRealtime = document.body.innerText.includes('实时行情');
  // 视口左缘被什么盖住：沿 y=表中部从 x=0 扫过去，elementFromPoint
  out.leftEdgeScan = [];
  const tblR = tbl ? tbl.getBoundingClientRect() : null;
  if (tblR) {
    const y = tblR.top + 30;
    for (let x = 0; x <= 300; x += 20) {
      const hit = document.elementFromPoint(x, y);
      out.leftEdgeScan.push({ x, tag: hit ? hit.tagName : null, id: hit ? hit.id : '', cls: hit ? String(hit.className && hit.className.baseVal === undefined ? hit.className : '').slice(0, 50) : '', text: hit ? (hit.textContent || '').trim().slice(0, 20) : '' });
    }
  }
  // 左侧导航栏位置
  const nav = q('#nav') || q('.nav') || q('#rail');
  out.nav = nav ? { id: nav.id, cls: String(nav.className).slice(0, 40), rect: rect(nav), zIndex: cs(nav).zIndex, position: cs(nav).position } : null;
  return out;
});
console.log(JSON.stringify(d, null, 2));
console.log('pageErrors:', JSON.stringify(errs));
await browser.close();
