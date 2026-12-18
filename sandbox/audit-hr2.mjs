/* 补测：人力靶向——协作矩阵格子 / 员工档案弹窗 / 指定继任 / 晋升考察可操作性 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-hr2.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 700)); }
const sheetText = () => page.evaluate(() => (document.querySelector('#sheetBody') || {}).textContent.replace(/\s+/g, ' ').slice(0, 1200));
async function openHR(tabName) {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await sleep(2500);
  if (tabName) {
    await page.evaluate((tabName) => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === tabName); if (b) b.click(); }, tabName);
    await sleep(2000);
  }
}

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hr"]'), null, { timeout: 30000 });
  await page.waitForTimeout(5000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));

  // 1) 薪酬与协作：点协作矩阵格子 .heatC
  await openHR('薪酬与协作');
  const heat = await page.evaluate(() => {
    const cells = [...document.querySelectorAll('#sheetBody .heatC')];
    if (!cells.length) return { n: 0 };
    const c = cells[3] || cells[0];
    const before = (document.querySelector('#sheetBody') || {}).textContent.length;
    c.click();
    return { n: cells.length, clicked: c.textContent.trim(), beforeLen: before };
  });
  await sleep(1200);
  log('HEAT_CLICK', { ...heat, afterLen: await page.evaluate(() => (document.querySelector('#sheetBody') || {}).textContent.length), afterText: await sheetText() });

  // 2) 员工档案：点人名行（openProfile 弹窗？）
  await openHR('员工档案');
  const prof = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const row = body.querySelector('tbody tr, .empRow, tr');
    if (!row) return { found: false };
    const before = body.textContent.length;
    row.click();
    return { found: true, rowText: row.textContent.replace(/\s+/g, ' ').slice(0, 80), beforeLen: before };
  });
  await sleep(1500);
  const modalInfo = await page.evaluate(() => ({
    modal: !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on, .popup.on'),
    modalText: (document.querySelector('.modal.on, #modalWrap.on, .dlg.on') || {}).textContent?.replace(/\s+/g, ' ').slice(0, 300) || '',
    bodyLen: (document.querySelector('#sheetBody') || {}).textContent.length,
  }));
  log('PROFILE_CLICK', { ...prof, ...modalInfo });
  // 关弹窗
  await page.evaluate(() => { const c = document.querySelector('.modal.on [class*=close], #modalWrap.on [class*=close], .dlg.on [class*=close]'); if (c) c.click(); }).catch(() => {});
  await sleep(500);

  // 3) 管理层与继任：点“指定继任”，看行内 succ 标志是否变化
  await openHR('管理层与继任');
  const succ = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const btn = [...body.querySelectorAll('button')].find(b => b.textContent.trim() === '指定继任');
    if (!btn) return { found: false };
    const row = btn.closest('tr, .kvR, div');
    const before = row ? row.textContent.replace(/\s+/g, ' ').slice(0, 120) : '';
    btn.click();
    return { found: true, before };
  });
  await sleep(1500);
  const succAfter = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const btn = [...body.querySelectorAll('button')].find(b => b.textContent.trim() === '指定继任');
    const row = btn ? btn.closest('tr, .kvR, div') : null;
    return { after: row ? row.textContent.replace(/\s+/g, ' ').slice(0, 120) : '', bodyLen: body.textContent.length,
      toast: [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean).slice(-2) };
  });
  log('SUCCESSOR', { ...succ, ...succAfter });

  // 4) 企业生态：晋升考察动态能否被玩家操作（找附近按钮）
  await openHR('企业生态');
  const promo = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const txt = body.textContent || '';
    const hits = [...txt.matchAll(/晋升考察/g)].map(m => txt.slice(Math.max(0, m.index - 40), m.index + 120).replace(/\s+/g, ' '));
    const btnsNear = [...body.querySelectorAll('button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim()).slice(0, 30);
    return { hits: hits.slice(0, 4), btnsNear, hasPromoBtn: /提名|考察|晋升/.test(btnsNear.join(' ')) };
  });
  log('PROMO_PROBE', promo);
  log('ERRORS', { errs });
} catch (e) {
  console.log('[hr2] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
