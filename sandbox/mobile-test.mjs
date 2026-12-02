import { chromium } from 'playwright';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/';
const errs = [];
let fail = 0;
function check(name, ok, extra) {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : ''));
  if (!ok) fail++;
}
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

// ---------- landscape 844x390 ----------
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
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

// open menu strip
await p.evaluate(() => document.getElementById('btnMenu').click());
await p.waitForTimeout(400);
const M = await p.evaluate(() => {
  const rail = document.querySelector('#rail');
  const btns = [...rail.querySelectorAll('button')].map(x => x.textContent.replace(/\s+/g, ''));
  return { open: rail.classList.contains('mOpen'), disp: getComputedStyle(rail).display, n: btns.length, labels: btns };
});
console.log('menu strip:', JSON.stringify(M));
check('menu strip opens', M.open && M.disp === 'flex', M);
check('menu strip has 9 nav items', M.n === 9, M.n);

// click 门店管理 in the strip -> sheet fullscreen, strip closes
await p.evaluate(() => [...document.querySelectorAll('#rail button')].find(x => x.dataset.k === 'stores').click());
await p.waitForTimeout(2500);
const S = await p.evaluate(() => {
  const s = document.querySelector('#sheet').getBoundingClientRect();
  return { w: Math.round(s.width), h: Math.round(s.height), wrapOn: document.querySelector('#sheetWrap').classList.contains('on'), stripClosed: !document.querySelector('#rail').classList.contains('mOpen') };
});
console.log('sheet:', JSON.stringify(S));
check('sheet fullscreen 844x390', S.w === 844 && S.h === 390, S);
check('menu strip auto-closes on nav click', S.stripClosed);
await p.evaluate(() => document.getElementById('sheetX').click());
await p.waitForTimeout(400);

// city panel slide-in + close (wait for the transform transition to finish;
// headless compositor starts transitions late under WebGL load)
await p.evaluate(() => document.getElementById('btnCity').click());
await p.waitForFunction(() => {
  const el = document.querySelector('#cityPanel');
  const tf = getComputedStyle(el).transform;
  return el.classList.contains('open') && (tf === 'none' || tf === 'matrix(1, 0, 0, 1, 0, 0)');
}, null, { timeout: 8000 });
const C = await p.evaluate(() => {
  const r = document.querySelector('#cityPanel').getBoundingClientRect();
  return { open: document.querySelector('#cityPanel').classList.contains('open'), x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) };
});
console.log('city panel:', JSON.stringify(C));
check('city panel slides in', C.open && C.x < 844 && C.w === 320, C);
check('city panel height within bound', C.h <= 390 - 120, C.h);
await p.evaluate(() => document.getElementById('cpClose').click());
await p.waitForTimeout(500);
const C2 = await p.evaluate(() => document.querySelector('#cityPanel').classList.contains('open'));
check('city panel closes via X', !C2);
await p.screenshot({ path: SHOTS + '83-mobile-landscape.png', timeout: 60000 });
await p.close();

// ---------- portrait 390x844 ----------
const q = await b.newPage({ viewport: { width: 390, height: 844 } });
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
await q.evaluate(() => document.getElementById('rhGo').click());
await q.waitForTimeout(300);
const P2 = await q.evaluate(() => getComputedStyle(document.querySelector('#rotateHint')).display);
check('hint dismissed after 继续竖屏查看', P2 === 'none', P2);
await q.close();

console.log('pageerrors:', JSON.stringify(errs));
check('zero pageerrors', errs.length === 0, errs);
await b.close();
console.log(fail === 0 ? 'ALL MOBILE CHECKS PASSED' : 'FAILURES: ' + fail);
process.exit(fail === 0 ? 0 : 1);
