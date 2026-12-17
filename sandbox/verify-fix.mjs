/* 修后验证截图：门店总览 / 员工档案 / 总部总览 / 选址评估 / 成本中心 / 地图底栏 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots';
async function nav(idx) {
  await page.evaluate(ix => document.querySelectorAll('#rail button')[ix].click(), idx);
  await page.waitForTimeout(1500);
  try { await page.waitForFunction(() => (document.querySelector('#sheetBody') || {}).innerText.length > 50, null, { timeout: 8000 }); } catch {}
  await page.waitForTimeout(1200);
}
async function tab(lbl) {
  const ok = await page.evaluate(l => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === l);
    if (!b) return false; b.click(); return true;
  }, lbl);
  await page.waitForTimeout(1500);
  return ok;
}
try {
  await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  // 地图底栏副文案
  await page.screenshot({ path: `${SHOTS}/79-fix-bottom.png`, timeout: 60000 });
  // 门店总览：计数 + 城市列
  await nav(1);
  const cnt = await page.evaluate(() => (document.querySelector('#stCount') || {}).textContent);
  console.log('[修后] 门店总览计数：' + cnt);
  await page.screenshot({ path: `${SHOTS}/79-fix-stores.png`, timeout: 60000 });
  // 总部总览：品牌、待审批列、状态列
  await nav(3);
  try { await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 }); } catch {}
  await page.waitForTimeout(1000);
  const dept = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#deptTbl .tabulator-row')].slice(0, 13).map(r => r.innerText.replace(/\n/g, ' | '));
    return { sub: (document.querySelector('#sheetSub') || {}).textContent, h4: (document.querySelector('#sheetBody h4') || {}).textContent, rows };
  });
  console.log('[修后] 总部副标题：' + dept.sub + ' / ' + dept.h4);
  dept.rows.forEach(r => console.log('  ' + r));
  await page.screenshot({ path: `${SHOTS}/79-fix-hq.png`, timeout: 60000 });
  // 员工档案：表头与操作按钮
  await nav(5);
  await tab('员工档案');
  try { await page.waitForFunction(() => document.querySelectorAll('#empTbl .tabulator-row').length > 0, null, { timeout: 60000 }); } catch {}
  await page.waitForTimeout(1000);
  const ov = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('#empTbl *').forEach(el => {
      if (el.scrollWidth > el.clientWidth + 2 && el.children.length === 0 && el.textContent.trim()) {
        const r = el.getBoundingClientRect();
        if (r.width > 0) out.push(`${el.tagName} [${Math.round(r.width)}→${el.scrollWidth}] ${el.textContent.trim().slice(0, 20)}`);
      }
    });
    return out.slice(0, 12);
  });
  console.log('[修后] 员工档案溢出：' + (ov.length ? '\n  ' + ov.join('\n  ') : '无'));
  await page.screenshot({ path: `${SHOTS}/79-fix-roster.png`, timeout: 60000 });
  // 选址评估副标题 + 成本中心税费
  await nav(7);
  await tab('选址评估');
  console.log('[修后] 城市发展副标题：' + await page.evaluate(() => (document.querySelector('#sheetSub') || {}).textContent));
  await nav(2);
  await tab('成本中心');
  const tax = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.match(/税费其他[\s\S]{0,40}/)?.[0] || '');
  console.log('[修后] 成本中心税费：' + JSON.stringify(tax));
  await page.screenshot({ path: `${SHOTS}/79-fix-cost.png`, timeout: 60000 });
  console.log('[修后] pageerror ' + errs.length + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
} finally { await browser.close(); }
