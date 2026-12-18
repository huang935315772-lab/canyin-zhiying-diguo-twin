import { chromium } from 'playwright';
const mode = process.argv[2] || 'before'; // before | after
const pre = mode === 'after' ? '89-ui-polish-' : '89-ui-polish-before-';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(14000);
async function shot(name) {
  await p.screenshot({ path: SHOTS + pre + name + '.png', timeout: 60000 });
  console.log('shot', pre + name);
}
async function open(k, tab) {
  await p.evaluate(([k, tab]) => {
    if (k === 'map') { closeSheet(); return; }
    openSheet(k, document.querySelector('#rail button[data-k="' + k + '"]')?.textContent?.trim() || k);
    if (tab) renderSection(k, tab);
  }, [k, tab]);
  // wait for sheet body to have real content (Tabulator can be slow headless)
  try {
    await p.waitForFunction(() => {
      const el = document.querySelector('#sheetBody');
      return el && el.innerText.length > 300;
    }, { timeout: 30000 });
  } catch (e) { console.log('WARN content wait timed out for', k, tab); }
  await p.waitForTimeout(1800);
}
await shot('main');
await open('stores'); await shot('stores');
await open('analysis'); await shot('analysis');
await open('hq'); await shot('hq');
await open('hq', '审批中心'); await shot('approvals');
await open('hr'); await shot('hr');
await open('market'); await shot('market');
await open('develop', '开店管线'); await shot('pipeline');
await open('settings'); await shot('settings');
// dept workbench: HQ overview -> click first Tabulator row (div.tabulator-row)
await open('hq');
await p.evaluate(() => {
  const row = document.querySelector('#deptTbl .tabulator-row');
  if (row) row.click();
});
try {
  await p.waitForFunction(() => !!document.querySelector('.wbWrap'), { timeout: 15000 });
} catch (e) { console.log('WARN workbench did not open'); }
await p.waitForTimeout(1500);
await shot('workbench');
console.log('errors:', JSON.stringify(errs.slice(0, 8)));
await b.close();
