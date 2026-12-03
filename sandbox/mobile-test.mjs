// Mobile hit-test suite: every interaction below uses a REAL touchscreen tap at
// the element's centre (page.touchscreen.tap) plus an elementFromPoint assertion.
// DOM .click() bypasses hit-testing and once hid a real overlay bug, so it is
// NOT used for interaction checks here. Run: node sandbox/mobile-test.mjs
// (also run by ./test-all.sh)
import { chromium } from 'playwright';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/';
const errs = [];
let fail = 0;
function check(name, ok, extra) {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : ''));
  if (!ok) fail++;
}
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

// tap the centre of `sel` with a real touchscreen tap; assert the topmost
// element at that point is the target itself (nothing covers it)
async function hitTap(p, label, sel, verify, waitMs = 700) {
  const info = await p.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false };
    const r = el.getBoundingClientRect();
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const top = document.elementFromPoint(cx, cy);
    return { found: true, cx: Math.round(cx), cy: Math.round(cy), hit: top === el || el.contains(top), topDesc: top ? (top.tagName.toLowerCase() + '#' + (top.id || '')) : 'none' };
  }, sel);
  check('hit-test ' + label + ' (top element is the button)', info.found && info.hit, info);
  if (!info.found) return false;
  await p.touchscreen.tap(info.cx, info.cy);
  await p.waitForTimeout(waitMs);
  if (!verify) return true;
  const r = await p.evaluate(verify);
  check('tap ' + label + ' works', !!r.ok, r.detail);
  return !!r.ok;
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
const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
p.on('pageerror', e => errs.push('L:' + e.message.slice(0, 120)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(16000);
const L = await p.evaluate(() => {
  const cs = s => getComputedStyle(document.querySelector(s));
  const r = s => document.querySelector(s).getBoundingClientRect();
  const vis = s => { const el = document.querySelector(s); return !!el && cs(s).display !== 'none' && el.getBoundingClientRect().width > 0; };
  return {
    topH: Math.round(r('#top').height),
    bottomH: Math.round(r('#bottom').height),
    menuBtn: vis('#btnMenu'), cityBtn: vis('#btnCity'),
    brandSubHidden: cs('.brand .bm').display === 'none' && cs('.brand .bs').display === 'none',
    revHidden: [...document.querySelectorAll('.tstat.blue')].every(e => getComputedStyle(e).display === 'none'),
    railHidden: cs('#rail').display === 'none',
    panelOff: r('#cityPanel').x > 844,
    districtsRight: Math.round(r('#districts').right),
    mapCanvas: !!document.querySelector('#crFull canvas, .maplibregl-canvas'),
    cash: document.querySelector('#stCash')?.textContent,
  };
});
console.log('landscape state:', JSON.stringify(L));
check('top bar height 44', L.topH === 44, L.topH);
check('bottom strip height 56', L.bottomH === 56, L.bottomH);
check('menu FAB visible', L.menuBtn);
check('city FAB visible', L.cityBtn);
check('brand sub-lines hidden', L.brandSubHidden);
check('revenue/store stats hidden', L.revHidden);
check('rail hidden by default', L.railHidden);
check('city panel off-screen by default', L.panelOff);
check('districts do not overflow viewport', L.districtsRight <= 844, L.districtsRight);
check('map canvas present', L.mapCanvas);
check('cash still rendered', !!L.cash, L.cash);

// top bar: pause + save (save verified via localStorage, the toast is shared/auto-hiding)
await hitTap(p, 'pause', '#btnPause', () => ({ ok: document.getElementById('btnPause').classList.contains('on') }));
const savedBefore = await p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('twin_save_v1') || 'null'); return s ? s.savedAt : null; } catch { return null; } });
await hitTap(p, 'save', '#btnSave', null, 1200);
const savedAfter = await p.evaluate(() => { try { const s = JSON.parse(localStorage.getItem('twin_save_v1') || 'null'); return s ? s.savedAt : null; } catch { return null; } });
check('tap save works', !!savedAfter && (!savedBefore || savedAfter > savedBefore), { before: savedBefore, after: savedAfter });
// settings gear (was dead: no handler at all before the fix)
await hitTap(p, 'settings-gear', '#btnSettings', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on') && /设置/.test(document.getElementById('sheetTitle')?.textContent || ''), detail: document.getElementById('sheetTitle')?.textContent }));
await hitTap(p, 'sheet-close', '#sheetX', () => ({ ok: !document.getElementById('sheetWrap').classList.contains('on') }));

// district chip -> trade card
await hitTap(p, 'district-tianhe', '#districts button:nth-child(2)', () => ({ ok: getComputedStyle(document.getElementById('tradeCard')).display !== 'none' }));
await hitTap(p, 'trade-close', '#tradeX', () => ({ ok: getComputedStyle(document.getElementById('tradeCard')).display === 'none' }));

// menu strip (real tap) + screenshot
await hitTap(p, 'menu-fab', '#btnMenu', () => ({ ok: document.getElementById('rail').classList.contains('mOpen') }));
const M = await p.evaluate(() => {
  const rail = document.querySelector('#rail');
  const btns = [...rail.querySelectorAll('button')].map(x => x.textContent.replace(/\s+/g, ''));
  return { open: rail.classList.contains('mOpen'), disp: getComputedStyle(rail).display, n: btns.length, labels: btns };
});
console.log('menu strip:', JSON.stringify(M));
check('menu strip opens', M.open && M.disp === 'flex', M);
check('menu strip has 9 nav items', M.n === 9, M.n);
await p.screenshot({ path: SHOTS + '92-mobile-fix-menu.png', timeout: 60000 });

// click 门店管理 in the strip -> sheet fullscreen, strip closes
await hitTap(p, 'rail-stores', '#rail button[data-k="stores"]', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on'), detail: document.getElementById('sheetTitle')?.textContent }));
await p.waitForTimeout(1500);
const S = await p.evaluate(() => {
  const s = document.querySelector('#sheet').getBoundingClientRect();
  return { w: Math.round(s.width), h: Math.round(s.height), wrapOn: document.querySelector('#sheetWrap').classList.contains('on'), stripClosed: !document.querySelector('#rail').classList.contains('mOpen') };
});
console.log('sheet:', JSON.stringify(S));
check('sheet fullscreen 844x390', S.w === 844 && S.h === 390, S);
check('menu strip auto-closes on nav click', S.stripClosed);
await p.screenshot({ path: SHOTS + '92-mobile-fix-sheet.png', timeout: 60000 });
await hitTap(p, 'sheet-close-2', '#sheetX', () => ({ ok: !document.getElementById('sheetWrap').classList.contains('on') }));

// city panel slide-in; the FAB must hide while open (it used to cover the X)
await hitTap(p, 'city-fab', '#btnCity', () => ({ ok: document.getElementById('cityPanel').classList.contains('open') }));
check('panel slide-in transition finishes', await waitPanelIn(p));
const C = await p.evaluate(() => {
  const r = document.querySelector('#cityPanel').getBoundingClientRect();
  return { open: document.querySelector('#cityPanel').classList.contains('open'), x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), fabHidden: getComputedStyle(document.getElementById('btnCity')).display === 'none' };
});
console.log('city panel:', JSON.stringify(C));
check('city panel slides in', C.open && C.x < 844 && C.w === 320, C);
check('city panel height within bound', C.h <= 390 - 120, C.h);
check('city FAB hidden while panel open (no longer covers X)', C.fabHidden, C.fabHidden);
await p.screenshot({ path: SHOTS + '92-mobile-fix-city.png', timeout: 60000 });
await hitTap(p, 'city-close', '#cpClose', () => ({ ok: !document.getElementById('cityPanel').classList.contains('open') && getComputedStyle(document.getElementById('btnCity')).display !== 'none' }));

// bottom row: events panel + market sheet + speed 2x
await hitTap(p, 'bottom-events', '#btnEvents', () => ({ ok: document.getElementById('evPanel').classList.contains('on') }));
await hitTap(p, 'bottom-events-close', '#btnEvents', () => ({ ok: !document.getElementById('evPanel').classList.contains('on') }));
await hitTap(p, 'bottom-market', '#btnMarket', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on'), detail: document.getElementById('sheetTitle')?.textContent }));
await hitTap(p, 'sheet-close-3', '#sheetX', () => ({ ok: !document.getElementById('sheetWrap').classList.contains('on') }));
await hitTap(p, 'speed-2x', '.spd button[data-spd="2"]', () => ({ ok: document.querySelector('.spd button[data-spd="2"]').classList.contains('on') }));

await p.screenshot({ path: SHOTS + '83-mobile-landscape.png', timeout: 60000 });
await p.close();

// ---------- portrait 390x844 ----------
const q = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
q.on('pageerror', e => errs.push('P:' + e.message.slice(0, 120)));
await q.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await q.waitForTimeout(12000);
const P1 = await q.evaluate(() => {
  const h = document.querySelector('#rotateHint');
  const cs = getComputedStyle(h);
  return { disp: cs.display, text: h.textContent.replace(/\s+/g, ' ').slice(0, 60), z: cs.zIndex };
});
console.log('portrait hint:', JSON.stringify(P1));
check('rotate hint shown in portrait', P1.disp === 'flex', P1.disp);
check('hint text correct', P1.text.includes('建议横屏查看'), P1.text);
await q.screenshot({ path: SHOTS + '84-mobile-portrait.png', timeout: 60000 });
await hitTap(q, 'rhGo-dismiss', '#rhGo', () => ({ ok: getComputedStyle(document.querySelector('#rotateHint')).display === 'none' }));
await q.close();

console.log('pageerrors:', JSON.stringify(errs));
check('zero pageerrors', errs.length === 0, errs);
await b.close();
console.log(fail === 0 ? 'ALL MOBILE CHECKS PASSED' : 'FAILURES: ' + fail);
process.exit(fail === 0 ? 0 : 1);
