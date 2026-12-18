/* 补测 cross2 剩余系统：Node 驱动逐个点，单次点击 20s 超时即记 HANG 并刷新重进 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-cross3.jsonl';
const SYS_IDS = process.argv.slice(2); // e.g. reg arch task perf risk
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 400)); }
const cash = () => page.evaluate(() => (document.querySelector('#stCash') || {}).textContent || '');

async function enterHub() {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('跨部门')); if (b) b.click(); });
  await sleep(1200);
}
async function enterSys(sysId) {
  await enterHub();
  const ok = await page.evaluate((sysId) => {
    const b = document.querySelector(`#sheetBody [data-sys="${sysId}"]`);
    if (!b) return false; b.click(); return true;
  }, sysId);
  await sleep(1500);
  return ok;
}
const listBtns = () => page.evaluate(() => {
  const body = document.querySelector('#sheetBody');
  if (!body) return [];
  return [...body.querySelectorAll('button, a, [role=button]')]
    .filter(el => el.offsetParent !== null)
    .map((el, i) => { const t = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40); return { i, t, f: t + ' #' + i }; })
    .filter(b => b.t);
});
const snap = () => page.evaluate(() => {
  const body = document.querySelector('#sheetBody');
  const txt = body ? body.textContent : '';
  return { len: txt.length, head: txt.slice(0, 150), cash: (document.querySelector('#stCash') || {}).textContent || '',
    modal: !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on, .popup.on, [class*=dialog].on'),
    toast: [...document.querySelectorAll('.toast, [class*=toast], [class*=tip], [class*=notice]')].map(e => e.textContent.trim()).filter(Boolean).slice(-3) };
});

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(5000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));
  for (const sysId of SYS_IDS) {
    console.log(`\n=== 系统 ${sysId} ===`);
    let ok = await enterSys(sysId);
    log('SYS_ENTER', { sys: sysId, ok });
    if (!ok) continue;
    const inv = await page.evaluate(() => {
      const body = document.querySelector('#sheetBody');
      return { sub: (document.querySelector('#sheetSub') || {}).textContent, textLen: (body?.textContent || '').length,
        buttons: [...body.querySelectorAll('button')].filter(b => b.offsetParent !== null).length,
        inputs: body.querySelectorAll('input, select, textarea').length,
        headings: [...body.querySelectorAll('h4')].map(h => h.textContent.trim().slice(0, 30)) };
    });
    log('INVENTORY', { sys: sysId, ...inv });
    const clicked = new Set();
    const DESTRUCTIVE = /删除|解雇|开除|辞退|注销|清空|解散/;
    const SKIP = /返回总部总览|返回跨部门系统/;
    for (let round = 0; round < 40; round++) {
      let btns;
      try { btns = await listBtns(); } catch (e) { log('LIST_FAIL', { sys: sysId, err: String(e).slice(0, 150) }); break; }
      const b = btns.find(x => !clicked.has(x.f));
      if (!b) break;
      clicked.add(b.f);
      if (DESTRUCTIVE.test(b.t)) { log('BTN', { sys: sysId, btn: b.t, fp: b.f, clicked: false, note: 'SKIP-破坏性' }); continue; }
      if (SKIP.test(b.t)) { log('BTN', { sys: sysId, btn: b.t, fp: b.f, clicked: false, note: 'SKIP-返回按钮' }); continue; }
      const before = await snap();
      let res;
      try {
        res = await page.evaluate((idx) => {
          const body = document.querySelector('#sheetBody');
          const els = [...body.querySelectorAll('button, a, [role=button]')].filter(el => el.offsetParent !== null);
          const el = els[idx];
          if (!el) return { found: false };
          el.click(); return { found: true };
        }, b.i, { timeout: 20000 });
      } catch (e) {
        log('BTN', { sys: sysId, btn: b.t, fp: b.f, clicked: false, note: 'HANG-点击后20s无响应', err: String(e).slice(0, 120) });
        // 刷新重进
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
        await page.waitForTimeout(4000);
        await enterSys(sysId);
        continue;
      }
      await sleep(700);
      let after = await snap();
      let modalStuck = false;
      if (after.modal) {
        await page.evaluate(() => { const c = document.querySelector('.modal.on [class*=close], #modalWrap.on [class*=close], .dlg.on [class*=close], .popup.on [class*=close]'); if (c) c.click(); }).catch(() => {});
        await sleep(300);
        after = await snap(); modalStuck = after.modal;
      }
      log('BTN', { sys: sysId, btn: b.t, fp: b.f, clicked: res.found,
        bodyLenBefore: before.len, bodyLenAfter: after.len,
        bodyChanged: before.head !== after.head || before.len !== after.len,
        toast: after.toast, modalOpened: after.modal, modalStuck,
        cashBefore: before.cash, cashAfter: after.cash });
      if (modalStuck) break;
    }
    console.log(`--- ${sysId} 完成`);
  }
  log('ERRORS', { errs });
} catch (e) {
  console.log('[cross3] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
