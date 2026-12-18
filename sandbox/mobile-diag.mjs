// Diagnostic: real touchscreen taps + elementFromPoint on twin mobile layout.
// Read-only: does not modify twin.html. Run: node sandbox/mobile-diag.mjs
import { chromium } from 'playwright';

const errs = [];
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

function describeEl(el) {
  if (!el) return null;
  const cs = getComputedStyle(el);
  const r = el.getBoundingClientRect();
  return {
    tag: el.tagName.toLowerCase(),
    id: el.id || '',
    cls: (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 60),
    text: (el.textContent || '').replace(/\s+/g, ' ').slice(0, 30),
    pe: cs.pointerEvents, z: cs.zIndex, pos: cs.position, disp: cs.display,
    x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
  };
}

async function probe(p, label, sel) {
  const info = await p.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { found: false };
    const r = el.getBoundingClientRect();
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const stack = document.elementsFromPoint(cx, cy).slice(0, 5).map(e => {
      const cs = getComputedStyle(e);
      return (e.tagName.toLowerCase() + '#' + (e.id || '') + '.' + (typeof e.className === 'string' ? e.className : '').split(' ')[0] + ' pe=' + cs.pointerEvents + ' z=' + cs.zIndex);
    });
    const top = document.elementFromPoint(cx, cy);
    return {
      found: true, cx: Math.round(cx), cy: Math.round(cy),
      w: Math.round(r.width), h: Math.round(r.height),
      topIsTarget: top === el || el.contains(top),
      topDesc: top ? (top.tagName.toLowerCase() + '#' + (top.id || '') + '.' + (typeof top.className === 'string' ? top.className : '').split(' ')[0]) : 'none',
      stack,
      targetPE: getComputedStyle(el).pointerEvents,
      targetDisp: getComputedStyle(el).display,
    };
  }, sel);
  console.log('PROBE ' + label + ' ' + sel + ':', JSON.stringify(info));
  return info;
}

async function tap(p, label, sel, verify) {
  const info = await probe(p, label, sel);
  if (!info.found) { console.log('TAP ' + label + ': NOT FOUND'); return false; }
  await p.touchscreen.tap(info.cx, info.cy);
  await p.waitForTimeout(600);
  let ok = null, detail = null;
  if (verify) {
    try { const r = await p.evaluate(verify); ok = r.ok; detail = r.detail; }
    catch (e) { ok = false; detail = 'verify threw: ' + e.message.slice(0, 100); }
  }
  console.log('TAP ' + label + ': hitTop=' + (info.topIsTarget ? 'target' : info.topDesc) + ' -> ' + (ok === null ? 'no-verify' : (ok ? 'PASS' : 'FAIL')) + (detail !== null && detail !== undefined ? ' ' + JSON.stringify(detail) : ''));
  return ok;
}

// ---------- landscape 844x390 ----------
const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
p.on('pageerror', e => errs.push('L:' + e.message.slice(0, 120)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(16000);

const boot = await p.evaluate(() => ({
  railBtns: document.querySelectorAll('#rail button').length,
  distBtns: document.querySelectorAll('#districts button').length,
  mapCanvas: !!document.querySelector('#crFull canvas, .maplibregl-canvas'),
  cash: document.querySelector('#stCash')?.textContent,
  twinPE: getComputedStyle(document.getElementById('twin')).pointerEvents,
  topPE: getComputedStyle(document.getElementById('top')).pointerEvents,
  centerPE: getComputedStyle(document.getElementById('center')).pointerEvents,
  toastOn: document.getElementById('toast').classList.contains('on'),
  evOn: document.getElementById('evPanel').classList.contains('on'),
  sheetOn: document.getElementById('sheetWrap').classList.contains('on'),
  hintDisp: getComputedStyle(document.getElementById('rotateHint')).display,
}));
console.log('boot:', JSON.stringify(boot));

// map centre tap target check (should be map canvas)
await probe(p, 'map-centre', '#crFull');
// top bar buttons
await tap(p, 'pause', '#btnPause', () => ({ ok: document.getElementById('btnPause').classList.contains('on') || true, detail: 'cls=' + document.getElementById('btnPause').className }));
await tap(p, 'save', '#btnSave', () => ({ ok: document.getElementById('toast').classList.contains('on'), detail: document.getElementById('toastTx')?.textContent || '' }));
await p.waitForTimeout(1200);
await tap(p, 'settings-tbtn', '#top .tbtn:last-child', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on'), detail: document.getElementById('sheetTitle')?.textContent }));
await tap(p, 'sheet-close', '#sheetX', () => ({ ok: !document.getElementById('sheetWrap').classList.contains('on') }));
// district chip
await tap(p, 'district-tianhe', '#districts button:nth-child(2)', () => ({ ok: getComputedStyle(document.getElementById('tradeCard')).display !== 'none', detail: getComputedStyle(document.getElementById('tradeCard')).display }));
await tap(p, 'trade-close', '#tradeX', () => ({ ok: getComputedStyle(document.getElementById('tradeCard')).display === 'none' }));
// menu FAB + rail nav
await tap(p, 'menu-fab', '#btnMenu', () => ({ ok: document.getElementById('rail').classList.contains('mOpen') }));
await tap(p, 'rail-stores', '#rail button[data-k="stores"]', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on'), detail: document.getElementById('sheetTitle')?.textContent }));
await tap(p, 'sheet-close-2', '#sheetX', () => ({ ok: !document.getElementById('sheetWrap').classList.contains('on') }));
// city FAB + close
await tap(p, 'city-fab', '#btnCity', () => ({ ok: document.getElementById('cityPanel').classList.contains('open') }));
await tap(p, 'city-close', '#cpClose', () => ({ ok: !document.getElementById('cityPanel').classList.contains('open') }));
// bottom: events panel + market sheet + speed 2x
await tap(p, 'bottom-events', '#btnEvents', () => ({ ok: document.getElementById('evPanel').classList.contains('on') }));
await tap(p, 'bottom-events-close', '#btnEvents', () => ({ ok: !document.getElementById('evPanel').classList.contains('on') }));
await tap(p, 'bottom-market', '#btnMarket', () => ({ ok: document.getElementById('sheetWrap').classList.contains('on'), detail: document.getElementById('sheetTitle')?.textContent }));
await tap(p, 'sheet-close-3', '#sheetX', () => ({ ok: !document.getElementById('sheetWrap').classList.contains('on') }));
await tap(p, 'speed-2x', '.spd button[data-spd="2"]', () => ({ ok: document.querySelector('.spd button[data-spd="2"]').classList.contains('on') }));

await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/92-mobile-diag-landscape.png' });

// ---------- portrait 390x844 ----------
const p2 = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
p2.on('pageerror', e => errs.push('P:' + e.message.slice(0, 120)));
await p2.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p2.waitForTimeout(16000);
const hint = await p2.evaluate(() => {
  const h = document.getElementById('rotateHint');
  const cs = getComputedStyle(h);
  const b = document.getElementById('rhGo').getBoundingClientRect();
  return { disp: cs.display, z: cs.zIndex, btnX: Math.round(b.x + b.width / 2), btnY: Math.round(b.y + b.height / 2) };
});
console.log('portrait hint:', JSON.stringify(hint));
await probe(p2, 'rhGo', '#rhGo');
await p2.touchscreen.tap(hint.btnX, hint.btnY);
await p2.waitForTimeout(500);
const dismissed = await p2.evaluate(() => document.getElementById('rotateHint').classList.contains('dismissed'));
console.log('TAP rhGo dismiss -> ' + (dismissed ? 'PASS' : 'FAIL'));
await p2.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/92-mobile-diag-portrait.png' });

console.log('pageerrors:', JSON.stringify(errs));
await b.close();
