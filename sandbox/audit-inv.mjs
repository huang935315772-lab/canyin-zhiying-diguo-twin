/* 摸底：版本 / rail / 总部页签 / 部门列表 / 首个工作台结构（含内部导航选择器探测） */
import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8896/twin.html';
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push('PAGEERR: ' + e.message.slice(0, 150)));
page.on('console', m => { if (m.type() === 'error' && !/Cannot style non-existing layer|pmtiles|tile/i.test(m.text())) errs.push('CONSOLE: ' + m.text().slice(0, 150)); });
page.on('crash', () => console.log('PAGE CRASHED'));
// 挡掉重型地图瓦片，只测面板交互（地图不在本路范围）
await page.route(/\.pmtiles|tiles?\/|tilejson/, r => r.abort().catch(() => {}));
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
await page.waitForTimeout(6000);
console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION ?? document.title));
console.log('RAIL:', await page.evaluate(() => [...document.querySelectorAll('#rail button')].map(b => (b.dataset.k || '') + '=' + b.textContent.trim()).join(' | ')));
await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
await page.waitForTimeout(4000);
console.log('HQ TITLE:', await page.evaluate(() => document.querySelector('#sheetTitle')?.textContent));
console.log('HQ TABS:', await page.evaluate(() => [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).join(' | ')));
console.log('DEPTTBL:', await page.evaluate(() => !!document.querySelector('#deptTbl')));
try {
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  console.log('DEPTS:', await page.evaluate(() => [...document.querySelectorAll('#deptTbl .tabulator-row')].map(r => r.innerText.replace(/\n/g, ' / ').slice(0, 100)).join('\n  ')));
  await page.evaluate(() => document.querySelector('#deptTbl .tabulator-row').click());
  await page.waitForTimeout(2000);
  console.log('WB SUB:', await page.evaluate(() => document.querySelector('#sheetSub')?.textContent));
  console.log('WB TABS:', await page.evaluate(() => [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()).join(' | ')));
  console.log('WB NAV CANDIDATES:', await page.evaluate(() => {
    const sels = ['#sheetBody .wbnav button', '#sheetBody .wb-nav button', '#sheetBody [class*=wbnav] button', '#sheetBody nav button', '#sheetBody .subnav button', '#sheetBody .wbtabs button', '#sheetBody .wb-tabs button', '#sheetBody aside button', '#sheetBody .side button'];
    const out = {};
    for (const s of sels) { const n = document.querySelectorAll(s).length; if (n) out[s] = [...document.querySelectorAll(s)].map(b => b.textContent.trim().slice(0, 20)); }
    return JSON.stringify(out);
  }));
  console.log('WB BODY FIRST 600:', await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.slice(0, 600).replace(/\n/g, ' ⏎ ')));
  console.log('WB BUTTONS:', await page.evaluate(() => [...document.querySelectorAll('#sheetBody button')].slice(0, 40).map(b => b.textContent.trim().slice(0, 25)).join(' | ')));
} catch (e) { console.log('ROWS WAIT FAILED:', e.message.slice(0, 200)); }
console.log('ERRORS:', errs.length ? errs.join('\n') : 'none');
await browser.close();
