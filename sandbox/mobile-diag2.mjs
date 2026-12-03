// Diagnostic v2: real touchscreen taps on twin mobile layout.
// Env: BROWSER=chromium|webkit  URL=http://...  TAG=suffix for screenshots
// Run: BROWSER=webkit URL=http://127.0.0.1:8899/twin.html TAG=live-wk node sandbox/mobile-diag2.mjs
import { chromium, webkit } from 'playwright';

const BROWSER = process.env.BROWSER || 'chromium';
const URL = process.env.URL || 'http://127.0.0.1:8896/twin.html';
const TAG = process.env.TAG || 'diag2';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/';

const errs = [];
const launcher = BROWSER === 'webkit' ? webkit : chromium;
const b = await launcher.launch(BROWSER === 'webkit' ? {} : { args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

async function probe(p, label, sel) {
  const info = await p.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false };
    const r = el.getBoundingClientRect();
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const stack = document.elementsFromPoint(cx, cy).slice(0, 5).map(e => {
      const cs = getComputedStyle(e);
      return (e.tagName.toLowerCase() + '#' + (e.id || '') + ' pe=' + cs.pointerEvents + ' z=' + cs.zIndex);
    });
    const top = document.elementFromPoint(cx, cy);
    return {
      found: true, cx: Math.round(cx), cy: Math.round(cy),
      w: Math.round(r.width), h: Math.round(r.height),
      topIsTarget: top === el || el.contains(top),
      topDesc: top ? (top.tagName.toLowerCase() + '#' + (top.id || '')) : 'none',
      stack,
    };
  }, sel);
  console.log('PROBE ' + label + ':', JSON.stringify(info));
  return info;
}

async function tap(p, label, sel, verify, waitMs = 700) {
  const info = await probe(p, label, sel);
  if (!info.found) { console.log('TAP ' + label + ': NOT FOUND'); return false; }
  await p.touchscreen.tap(info.cx, info.cy);
  await p.waitForTimeout(waitMs);
  let ok = null, detail = null;
  if (verify) {
    try { const r = await p.evaluate(verify); ok = r.ok; detail = r.detail; }
    catch (e) { ok = false; detail = 'verify threw: ' + e.message.slice(0, 100); }
  }
  console.log('TAP ' + label + ': hitTop=' + (info.topIsTarget ? 'target' : info.topDesc) + ' -> ' + (ok === null ? 'no-verify' : (ok ? 'PASS' : 'FAIL')) + (detail !== null && detail !== undefined ? ' ' + JSON.stringify(detail) : ''));
  return ok;
}

async function waitPanelIn(p) {
  try {
    await p.waitForFunction(() => {
      const el = document.querySelector('#cityPanel');
      const tf = getComputedStyle(el).transform;
      return el.classList.contains('open') && (tf === 'none' || tf === 'matrix(1, 0, 0, 1, 0, 0)');
    }, null, { timeout: 8000 });
    return true;
  } catch { return false; }
}

// ---------- landscape 844x390 ----------
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on('pageerror', e => errs.push('L:' + e.message.slice(0, 120)));
await p.goto(URL, { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(16000);

const boot = await p.evaluate(() => ({
  railBtns: document.querySelectorAll('#rail button').length,
  distBtns: document.querySelectorAll('#districts button').length,
  mapCanvas: !!document.querySelector('#crFull canvas, .maplibregl-canvas'),
  toastOn: document.getElementById('toast').classList.contains('on'),
  ua: navigator.userAgent.slice(0, 80),
}));
console.log('boot:', JSON.stringify(boot));

await probe(p, 'map-centre', '#crFull');
await tap(p, 'pause', '#btnPause', () => ({ ok: document.getElementById('btnPause').classList.contains('on') }));

// save: verify via localStorage, not the shared toast
const savedBefore = await p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('twin_save_v1') || 'null'); return s ? (s.savedAt || s.savedDay || '?') : null; } catch { return 'parse-err'; } });
console.log('save before:', JSON.stringify(savedBefore));
await tap(p, 'save', '#btnSave', () => {
  try {
    const s = JSON.parse(localStorage.getItem('twin_save_v1') || 'null');
    return { ok: !!s && !!s.savedAt, detail: s ? s.savedAt : null };
  } catch (e) { return { ok: false, detail: 'parse-err' }; }
}, 1200);

// settings gear: no id; check sheet opens with title 系统设置
await tap(p, 'settings-gear', '#top .tbtn:last-child', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on') && /设置/.test(document.getElementById('sheetTitle')?.textContent || ''), detail: document.getElementById('sheetTitle')?.textContent }));
await p.evaluate(() => { if (document.getElementById('sheetWrap').classList.contains('on')) document.getElementById('sheetX').click(); });
await p.waitForTimeout(400);

// district chip
await tap(p, 'district-tianhe', '#districts button:nth-child(2)', () => ({ ok: getComputedStyle(document.getElementById('tradeCard')).display !== 'none' }));
await tap(p, 'trade-close', '#tradeX', () => ({ ok: getComputedStyle(document.getElementById('tradeCard')).display === 'none' }));

// menu FAB + rail nav
await tap(p, 'menu-fab', '#btnMenu', () => ({ ok: document.getElementById('rail').classList.contains('mOpen') }));
await tap(p, 'rail-stores', '#rail button[data-k="stores"]', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on'), detail: document.getElementById('sheetTitle')?.textContent }));
await tap(p, 'sheet-close', '#sheetX', () => ({ ok: !document.getElementById('sheetWrap').classList.contains('on') }));

// city FAB, wait for slide-in transition, then close
await tap(p, 'city-fab', '#btnCity', () => ({ ok: document.getElementById('cityPanel').classList.contains('open') }));
const inDone = await waitPanelIn(p);
console.log('panel slide-in finished:', inDone);
await tap(p, 'city-close', '#cpClose', () => ({ ok: !document.getElementById('cityPanel').classList.contains('open') }));

// bottom row
await tap(p, 'bottom-events', '#btnEvents', () => ({ ok: document.getElementById('evPanel').classList.contains('on') }));
await tap(p, 'bottom-events-close', '#btnEvents', () => ({ ok: !document.getElementById('evPanel').classList.contains('on') }));
await tap(p, 'bottom-market', '#btnMarket', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on'), detail: document.getElementById('sheetTitle')?.textContent }));
await tap(p, 'sheet-close-2', '#sheetX', () => ({ ok: !document.getElementById('sheetWrap').classList.contains('on') }));
await tap(p, 'speed-2x', '.spd button[data-spd="2"]', () => ({ ok: document.querySelector('.spd button[data-spd="2"]').classList.contains('on') }));

await p.screenshot({ path: SHOTS + '92-mobile-diag-' + TAG + '-landscape.png' });
await p.close();

// ---------- portrait 390x844 ----------
const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p2 = await ctx2.newPage();
p2.on('pageerror', e => errs.push('P:' + e.message.slice(0, 120)));
await p2.goto(URL, { waitUntil: 'load', timeout: 90000 });
await p2.waitForTimeout(16000);
const hint = await p2.evaluate(() => {
  const h = document.getElementById('rotateHint');
  const b = document.getElementById('rhGo').getBoundingClientRect();
  return { disp: getComputedStyle(h).display, btnX: Math.round(b.x + b.width / 2), btnY: Math.round(b.y + b.height / 2) };
});
console.log('portrait hint:', JSON.stringify(hint));
await p2.touchscreen.tap(hint.btnX, hint.btnY);
await p2.waitForTimeout(500);
const dismissed = await p2.evaluate(() => document.getElementById('rotateHint').classList.contains('dismissed'));
console.log('TAP rhGo dismiss -> ' + (dismissed ? 'PASS' : 'FAIL'));
await p2.screenshot({ path: SHOTS + '92-mobile-diag-' + TAG + '-portrait.png' });

console.log('pageerrors:', JSON.stringify(errs));
await b.close();
