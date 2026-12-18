/* 靶向补测：跨部门 8 系统逐个进入（按位置点“进入”，不按文本去重）+ 每系统内按钮逐个点 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-cross2.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function rec(r) { fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(JSON.stringify(r)); }

async function sweepByFingerprint(ctx, maxRounds = 60) {
  const recs = await page.evaluate(async ({ ctx, maxRounds }) => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const DESTRUCTIVE = /删除|解雇|开除|辞退|注销|清空|解散/;
    const SKIP = /返回总部总览|返回跨部门系统/;
    const snap = () => {
      const body = document.querySelector('#sheetBody');
      const txt = body ? body.textContent : '';
      const toast = [...document.querySelectorAll('.toast, [class*=toast], [class*=tip], [class*=notice]')].map(e => e.textContent.trim()).filter(Boolean).slice(-3);
      const modal = !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on, .popup.on, [class*=dialog].on');
      return { len: txt.length, head: txt.slice(0, 150), toast, modal, cash: (document.querySelector('#stCash') || {}).textContent || '' };
    };
    const closeModal = () => {
      const c = document.querySelector('.modal.on [class*=close], #modalWrap.on [class*=close], .dlg.on [class*=close], .popup.on [class*=close]');
      if (c) { c.click(); return true; }
      return false;
    };
    const fp = el => {
      const row = el.closest('tr, .kvR, .miniCard, .kbCard, div');
      const ctxTxt = row ? row.textContent.replace(/\s+/g, ' ').slice(0, 60) : '';
      return (el.textContent || '').trim().slice(0, 30) + ' @@ ' + ctxTxt;
    };
    const out = [];
    const clicked = new Set();
    for (let round = 0; round < maxRounds; round++) {
      const btns = [...document.querySelectorAll('#sheetBody button, #sheetBody a, #sheetBody [role=button]')]
        .filter(el => el.offsetParent !== null)
        .map(el => ({ el, t: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40), f: fp(el) }))
        .filter(b => b.t && !clicked.has(b.f));
      if (!btns.length) break;
      const b = btns[0];
      clicked.add(b.f);
      if (DESTRUCTIVE.test(b.t)) { out.push({ ctx, btn: b.t, fp: b.f, clicked: false, clickErr: 'SKIP-破坏性' }); continue; }
      if (SKIP.test(b.t)) { out.push({ ctx, btn: b.t, fp: b.f, clicked: false, clickErr: 'SKIP-返回按钮' }); continue; }
      const before = snap();
      let clickErr = '';
      try { b.el.click(); } catch (e) { clickErr = String(e).slice(0, 120); }
      await sleep(700);
      const after = snap();
      let modalStuck = false;
      if (after.modal) { closeModal(); await sleep(300); modalStuck = snap().modal; }
      out.push({ ctx, btn: b.t, fp: b.f, clicked: !clickErr, clickErr,
        bodyLenBefore: before.len, bodyLenAfter: after.len,
        bodyChanged: before.head !== after.head || before.len !== after.len,
        toast: after.toast, modalOpened: after.modal, modalStuck,
        cashBefore: before.cash, cashAfter: after.cash });
      if (modalStuck) break;
    }
    return out;
  }, { ctx, maxRounds });
  for (const r of recs) rec({ tag: 'BTN', ...r });
  return recs.length;
}

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(5000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForTimeout(3000);
  const tabs = await page.evaluate(() => [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()));
  console.log('TABS:', tabs.join(' / '));
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('跨部门')); if (b) b.click(); });
  await sleep(1500);
  const sysNames = await page.evaluate(() => [...document.querySelectorAll('#sheetBody [data-sys]')].map(b => {
    const card = b.closest('.miniCard');
    return { id: b.dataset.sys, name: card ? card.textContent.slice(0, 60).replace(/\s+/g, ' ') : b.dataset.sys };
  }));
  console.log('SYSTEMS:', JSON.stringify(sysNames));
  rec({ tag: 'SYSLIST', systems: sysNames });
  for (let i = 0; i < sysNames.length; i++) {
    const sys = sysNames[i];
    console.log(`\n=== 进入 ${sys.id} (${sys.name.slice(0, 30)}) ===`);
    // 回到跨部门 hub 再按位置点第 i 个进入
    await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('跨部门')); if (b) b.click(); });
    await sleep(1200);
    const entered = await page.evaluate((i) => {
      const b = document.querySelectorAll('#sheetBody [data-sys]')[i];
      if (!b) return false; b.click(); return true;
    }, i);
    await sleep(1500);
    const inv = await page.evaluate(() => {
      const body = document.querySelector('#sheetBody');
      return { sub: (document.querySelector('#sheetSub') || {}).textContent, textLen: (body?.textContent || '').length,
        buttons: [...body.querySelectorAll('button')].filter(b => b.offsetParent !== null).length,
        inputs: body.querySelectorAll('input, select, textarea').length,
        headings: [...body.querySelectorAll('h4')].map(h => h.textContent.trim().slice(0, 30)) };
    });
    console.log('INV:', JSON.stringify(inv));
    rec({ tag: 'INVENTORY', sys: sys.id, ...inv });
    const n = await sweepByFingerprint(`跨部门系统/${sys.id}`);
    console.log(`--- ${sys.id} 点完 ${n} 个按钮`);
    // 回 hub
    await page.evaluate(() => { const b = document.querySelector('#sheetBody #bkCross'); if (b) b.click(); });
    await sleep(800);
  }
  console.log('[cross2] 完成，pageerror:', errs.length, errs.slice(0, 5));
} catch (e) {
  console.log('[cross2] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
