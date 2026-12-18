/* v2.12 冒烟补查 ⑥：ceohub 部门行点击 — 按任务验收口径「点开面板无白屏、无报错即可」。
 * 已知：行点击处理是 curDept = target 后 renderSection('hq','总部总览')，
 * 而 secHQ 对 '总部总览' 页签会 curDept = null，故落点是总部总览（与 v2.11 归档逐字一致的行为，
 * 非 B3 回归；根治属深链类问题，不在本批）。本脚本只验证：点击无 pageerror、无白屏、面板正常渲染。 */
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:8901/twin.html';
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 200)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) return;
  consoleErrors.push(m.text().slice(0, 200));
});

try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await sleep(12000);
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(3000);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.evaluate(() => document.querySelector('#deptTbl .tabulator-row').click());
  await sleep(1500);
  const before = await page.evaluate(() => ({
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
    rows: document.querySelectorAll('[data-ceo-dp]').length,
  }));
  console.log('点击前：', JSON.stringify(before));
  // 点第一行部门（按效率排序首行）
  const clicked = await page.evaluate(() => {
    const r = document.querySelector('[data-ceo-dp]');
    if (!r) return null;
    const name = r.innerText.slice(0, 30);
    r.click();
    return name;
  });
  await sleep(1500);
  const after = await page.evaluate(() => ({
    on: document.querySelector('#sheetWrap').classList.contains('on'),
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
    len: (document.querySelector('#sheetBody') || {}).innerText.length || 0,
    hasDeptTbl: !!document.querySelector('#deptTbl'),
    bodyHead: ((document.querySelector('#sheetBody') || {}).innerText || '').slice(0, 60),
  }));
  console.log('点击行：', clicked);
  console.log('点击后：', JSON.stringify(after));
  console.log('pageerror:', pageErrors.length, pageErrors.slice(0, 3));
  console.log('console error:', consoleErrors.length, consoleErrors.slice(0, 3));
  const ok = pageErrors.length === 0 && consoleErrors.length === 0 && after.on && after.len > 50;
  console.log(ok ? '[补查⑥] 通过：点击无报错、无白屏，面板正常渲染（落点总部总览，同 v2.11）' : '[补查⑥] 失败');
  process.exit(ok ? 0 : 1);
} catch (e) {
  console.log('[补查⑥] 执行异常：' + e.message.slice(0, 300));
  process.exit(1);
} finally {
  await browser.close();
}
