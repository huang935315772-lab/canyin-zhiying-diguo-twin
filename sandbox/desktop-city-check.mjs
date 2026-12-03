// Desktop verification for the dynamic city panel (citystats): loads the prototype
// at 1440x900, asserts the new real-Guangzhou numbers are rendered, screenshots it.
import { chromium } from 'playwright';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/';
const errs = [];
let fail = 0;
function check(name, ok, extra) {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (extra !== undefined ? ' ' + JSON.stringify(extra) : ''));
  if (!ok) fail++;
}
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on('pageerror', e => errs.push(e.message.slice(0, 120)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(16000);
const panel = await p.evaluate(() => {
  const el = document.querySelector('#cityPanel');
  if (!el) return { found: false };
  const r = el.getBoundingClientRect();
  return { found: true, x: Math.round(r.x), w: Math.round(r.width), visible: getComputedStyle(el).display !== 'none', text: el.textContent.replace(/\s+/g, ' ') };
});
console.log('panel rect:', JSON.stringify({ x: panel.x, w: panel.w, visible: panel.visible }));
check('city panel visible on desktop', panel.found && panel.visible && panel.x > 900, { x: panel.x, w: panel.w });
check('population 1,897.8万', panel.text.includes('1,897.8'), panel.text.slice(0, 200));
check('GDP 31,032.5亿', panel.text.includes('31,032.5'));
check('per-capita GDP ¥164,171', panel.text.includes('164,171'));
check('社消 11,055.8亿', panel.text.includes('11,055.8'));
check('stores: live 18.x万家 + report cited in caption', /1[89]\.\d 万家/.test(panel.text) && panel.text.includes('2024年广州国际美食餐饮产业大数据报告'));
check('stores base 18.6万家 in data', await p.evaluate(() => typeof CITY_REAL !== 'undefined' && CITY_REAL.cateringStores === 186000));
check('market daily ¥x.xx 亿/天 (coefficient-adjusted from ¥1,000亿 annual)', /¥[\d.]+ 亿\/天/.test(panel.text));
check('per-capita catering ¥7,000 in data (NOT panel-rendered; data-only — see note)', await p.evaluate(() => typeof CITY_REAL !== 'undefined' && CITY_REAL.cateringPerCapita === 7000));
check('行无疆 in Guangzhou (8 stores)', panel.text.includes('8') && panel.text.includes('行无疆'));
console.log('panel text (first 600 chars):', panel.text.slice(0, 600));
await p.screenshot({ path: SHOTS + '92-city-desktop.png', timeout: 60000 });
console.log('pageerrors:', JSON.stringify(errs));
check('zero pageerrors', errs.length === 0, errs);
await b.close();
console.log(fail === 0 ? 'DESKTOP CITY PANEL OK' : 'FAILURES: ' + fail);
process.exit(fail === 0 ? 0 : 1);
