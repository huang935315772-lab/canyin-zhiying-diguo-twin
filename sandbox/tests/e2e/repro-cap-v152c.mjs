/* 量 #toast 黑块几何：强制触发 pushEvent 后量 rect/计算样式（mobile 844x390）。只读诊断。 */
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:8896/mobile.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
await page.waitForTimeout(1500);
await page.evaluate(() => { try { if (typeof pushEvent === 'function') pushEvent(); } catch (e) { return String(e); } });
await page.waitForTimeout(800);
const d = await page.evaluate(() => {
  const t = document.querySelector('#toast');
  if (!t) return { toast: null };
  const r = t.getBoundingClientRect(); const s = getComputedStyle(t);
  return { toast: { rect: { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }, cls: t.className, on: t.classList.contains('on'), style: { position: s.position, top: s.top, left: s.left, transform: s.transform, zIndex: s.zIndex, width: s.width, background: s.background, backgroundImage: s.backgroundImage, borderRadius: s.borderRadius, border: s.border, opacity: s.opacity }, text: (t.textContent || '').trim().slice(0, 80), btn: (document.querySelector('#toastBtn') || {}).textContent || '' } };
});
console.log(JSON.stringify(d, null, 2));
await page.screenshot({ path: '/home/hatch/workspace/game-dev/team-prep/v152/shots/mobile-toast-over-cap.png' });
await browser.close();
