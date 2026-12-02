import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 110)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2000);
await p.tap('body'); // first gesture starts audio
await p.waitForTimeout(1600);
let st = await p.evaluate(() => ({ started: window.TUI_AUDIO.started, mode: window.TUI_AUDIO.mode, muted: window.TUI_AUDIO.muted }));
console.log('home:', JSON.stringify(st));
// go to store live -> mode should become 'store'
await p.evaluate(() => { document.querySelector('[data-v="stores"]').click(); });
await p.waitForTimeout(400);
await p.evaluate(() => { [...document.querySelectorAll('.seg button')].find(x => x.dataset.seg === 'live').click(); });
await p.waitForTimeout(1600);
st = await p.evaluate(() => window.TUI_AUDIO.mode);
console.log('store live mode:', st);
// HQ fullscreen -> 'hq'
await p.evaluate(() => { document.querySelector('[data-v="home"]').click(); });
await p.waitForTimeout(600);
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView());
await p.tap('#hqEnter');
await p.waitForTimeout(1600);
st = await p.evaluate(() => window.TUI_AUDIO.mode);
console.log('hq full mode:', st);
// mute toggle
await p.evaluate(() => document.getElementById('hqExit').click());
await p.waitForTimeout(400);
await p.tap('#sndBtn');
await p.waitForTimeout(400);
st = await p.evaluate(() => ({ muted: window.TUI_AUDIO.muted, saved: localStorage.getItem('tui_muted') }));
console.log('after mute:', JSON.stringify(st));
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
