/* v1.5.2 诊断：资本市场 → 股票市场页签显示 bug 复现 + DOM 取证。
 * 只读诊断，不改游戏代码。用量：node repro-cap.mjs（需 8896/8897 在跑） */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const SHOTS = '/home/hatch/workspace/game-dev/team-prep/v152/shots';
fs.mkdirSync(SHOTS, { recursive: true });
const pageErrors = [];

async function waitNoToast(page) {
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    const s = document.querySelector('#sheetToast');
    return (!t || !t.classList.contains('on')) && (!s || !s.classList.contains('on'));
  }, null, { timeout: 9000 }).catch(() => {});
}

async function tap(page, loc) {
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  await page.waitForTimeout(350);
  const box = await loc.boundingBox({ timeout: 10000 });
  if (!box) throw new Error('no bounding box for ' + loc);
  await waitNoToast(page);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

/* 在页内做取证：表头/首列裁剪、滚动容器、黑块候选、顶层元素网格 */
function diagnose() {
  const out = {};
  const q = s => document.querySelector(s);
  const cs = el => el ? getComputedStyle(el) : null;
  const rect = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1) }; };
  out.bodyTextHasRealtime = document.body.innerText.includes('实时行情');
  out.bodyTextHasStocks = document.body.innerText.includes('股票市场');
  out.sheetWrap = rect(q('#sheetWrap'));
  out.sheet = rect(q('#sheet'));
  out.sheetBody = rect(q('#sheetBody'));
  const sb = q('#sheetBody');
  if (sb) { const s = cs(sb); out.sheetBodyStyle = { width: s.width, overflow: s.overflow, overflowX: s.overflowX, overflowY: s.overflowY, paddingLeft: s.paddingLeft, paddingRight: s.paddingRight, scrollWidth: sb.scrollWidth, clientWidth: sb.clientWidth, scrollLeft: sb.scrollLeft }; }
  const sw = q('#sheetWrap');
  if (sw) { const s = cs(sw); out.sheetWrapStyle = { position: s.position, left: s.left, right: s.right, width: s.width, transform: s.transform, overflow: s.overflow }; }
  const capBody = q('#capBody');
  out.capBody = rect(capBody);
  if (capBody) { const s = cs(capBody); out.capBodyStyle = { width: s.width, overflow: s.overflow, overflowX: s.overflowX, scrollWidth: capBody.scrollWidth, clientWidth: capBody.clientWidth }; }
  const tbl = q('#capBody table.tbl');
  out.table = rect(tbl);
  if (tbl) { const s = cs(tbl); out.tableStyle = { width: s.width, tableLayout: s.tableLayout, borderCollapse: s.borderCollapse, fontSize: s.fontSize }; }
  const ths = [...document.querySelectorAll('#capBody table.tbl tr:first-child th')];
  out.headers = ths.map(th => ({ text: th.textContent.trim(), rect: rect(th), style: { width: cs(th).width, padding: cs(th).padding, whiteSpace: cs(th).whiteSpace } }));
  const firstRow = [...document.querySelectorAll('#capBody table.tbl tr:nth-child(2) td')];
  out.firstRow = firstRow.map(td => ({ text: td.textContent.trim(), rect: rect(td), style: { width: cs(td).width, padding: cs(td).padding, whiteSpace: cs(td).whiteSpace, overflow: cs(td).overflow } }));
  // 每个祖先滚动容器的 scrollWidth/clientWidth：谁在裁？
  out.scrollChain = [];
  let el = tbl;
  while (el && el !== document.body) {
    const s = cs(el);
    out.scrollChain.push({ tag: el.tagName, id: el.id || '', cls: (el.className && el.className.baseVal !== undefined ? '' : String(el.className)).slice(0, 60), overflowX: s.overflowX, width: s.width, clientWidth: el.clientWidth, scrollWidth: el.scrollWidth, scrollLeft: el.scrollLeft, rect: rect(el) });
    el = el.parentElement;
  }
  // 黑块候选：深色背景 + 圆角 + 与股票表区域相交的元素
  const tblR = tbl ? tbl.getBoundingClientRect() : null;
  out.darkRounded = [];
  document.querySelectorAll('body *').forEach(n => {
    const r = n.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (tblR && (r.right < tblR.left || r.left > tblR.right || r.bottom < tblR.top - 200 || r.top > tblR.bottom + 200)) return;
    const s = cs(n);
    const bg = s.backgroundColor;
    const m = bg && bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return;
    const lum = (+m[1] + +m[2] + +m[3]) / 3; const a = m[4] === undefined ? 1 : +m[4];
    const br = parseFloat(s.borderRadius) || 0;
    if (lum < 40 && a > 0.5) {
      out.darkRounded.push({ tag: n.tagName, id: n.id || '', cls: String(n.className && n.className.baseVal === undefined ? n.className : '').slice(0, 80), rect: rect(n), bg, borderRadius: s.borderRadius, position: s.position, zIndex: s.zIndex, text: (n.textContent || '').trim().slice(0, 40) });
    }
  });
  // 顶层元素网格：在表区域取 5x3 采样点，elementFromPoint 看谁盖在最上面
  out.topAtGrid = [];
  if (tblR) {
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 5; gx++) {
      const x = tblR.left + (tblR.width * (gx + 0.5)) / 5, y = tblR.top + (tblR.height * (gy + 0.5)) / 3;
      const hit = document.elementFromPoint(x, y);
      if (!hit) continue;
      out.topAtGrid.push({ x: +x.toFixed(0), y: +y.toFixed(0), tag: hit.tagName, id: hit.id || '', cls: String(hit.className && hit.className.baseVal === undefined ? hit.className : '').slice(0, 60), text: (hit.textContent || '').trim().slice(0, 30) });
    }
  }
  // K 线区 / canvas
  const kl = q('#capKline');
  out.capKline = rect(kl);
  if (kl) { const s = cs(kl); out.capKlineStyle = { bg: s.backgroundColor, position: s.position, height: s.height }; }
  const cvs = [...document.querySelectorAll('#capBody canvas')].map(c => ({ rect: rect(c), w: c.width, h: c.height }));
  out.canvases = cvs;
  // 固定/绝对定位且与表区相交的元素
  out.fixedAbs = [];
  document.querySelectorAll('body *').forEach(n => {
    const s = cs(n); if (s.position !== 'fixed' && s.position !== 'absolute') return;
    const r = n.getBoundingClientRect(); if (!r.width || !r.height) return;
    if (tblR && (r.right < tblR.left || r.left > tblR.right || r.bottom < tblR.top || r.top > tblR.bottom)) return;
    out.fixedAbs.push({ tag: n.tagName, id: n.id || '', cls: String(n.className && n.className.baseVal === undefined ? n.className : '').slice(0, 60), rect: rect(n), position: s.position, zIndex: s.zIndex, bg: s.backgroundColor, display: s.display, visibility: s.visibility });
  });
  return out;
}

const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const report = {};

/* ---------- 手机横屏 844x390：mobile.html ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push('mobile: ' + e.message.slice(0, 200)));
  console.log('[repro] mobile 844x390 加载 mobile.html');
  await page.goto('http://127.0.0.1:8896/mobile.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await tap(page, page.locator('.spd button[data-spd="0"]').first());
  await page.waitForTimeout(300);
  // 844x390 窄横屏：#rail 默认 display:none，须先点 #btnMenu 打开（mobile.html:466-467）
  await tap(page, page.locator('#btnMenu'));
  await page.waitForTimeout(500);
  await tap(page, page.locator('#rail button[data-k="capital"]'));
  await page.waitForTimeout(1000);
  const capTitle = await page.evaluate(() => (document.querySelector('#sheetTitle') || {}).textContent || '');
  console.log('[repro] mobile 资本市场弹层标题：' + capTitle);
  await page.screenshot({ path: path.join(SHOTS, 'mobile-cap-overview.png') });
  await tap(page, page.locator('[data-captab="stocks"]'));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(SHOTS, 'mobile-cap-stocks.png') });
  report.mobile = await page.evaluate(diagnose);
  report.mobile.title = capTitle;
  await ctx.close();
}

/* ---------- PC 1440x900：twin.html ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => pageErrors.push('pc: ' + e.message.slice(0, 200)));
  console.log('[repro] pc 1440x900 加载 twin.html');
  await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(3000);
  // PC 左导航：按文案找「资本市场」
  const clicked = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button, a, [role=button]')];
    const b = btns.find(x => x.textContent.trim() === '资本市场' || (x.textContent.includes('资本市场') && x.closest('#nav, .nav, nav')));
    if (b) { b.click(); return b.outerHTML.slice(0, 200); }
    return null;
  });
  console.log('[repro] pc 点资本市场：' + (clicked ? 'OK ' + clicked : '未找到按钮'));
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(SHOTS, 'pc-cap-overview.png') });
  const tabClicked = await page.evaluate(() => {
    const b = document.querySelector('[data-captab="stocks"]');
    if (b) { b.click(); return true; } return false;
  });
  console.log('[repro] pc 点股票市场页签：' + tabClicked);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(SHOTS, 'pc-cap-stocks.png') });
  report.pc = await page.evaluate(diagnose);
  await ctx.close();
}
await browser.close();
fs.writeFileSync('/home/hatch/workspace/game-dev/team-prep/v152/shots/diag.json', JSON.stringify(report, null, 2));
console.log('[repro] pageErrors: ' + JSON.stringify(pageErrors));
console.log('[repro] 完成，截图在 ' + SHOTS);
