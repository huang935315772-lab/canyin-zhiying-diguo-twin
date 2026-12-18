import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await p.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(6000);
const info = await p.evaluate(() => ({
  title: document.title,
  ver: (typeof TWIN_GAME_VERSION !== 'undefined') ? TWIN_GAME_VERSION : null,
  cross: !!document.getElementById('uiCrossStyle'),
  bodyLen: document.body.innerText.length,
}));
console.log(JSON.stringify(info));
console.log('errors:', JSON.stringify(errs.slice(0, 10)));
await p.screenshot({ path: '/home/hatch/workspace/v289-live-main.png', timeout: 90000, animations: 'disabled' });
await b.close();
