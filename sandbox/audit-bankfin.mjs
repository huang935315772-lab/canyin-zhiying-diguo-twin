/* 靶向补测：财务工作台 home 的 8 个模块逐个点开、扫内层按钮（贷款/核发/申报/信用/估值）+ 资本市场页签 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const OUT = 'audit-bankfin.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
function log(tag, obj) { const r = { tag, ...obj }; fs.appendFileSync(OUT, JSON.stringify(r) + '\n'); console.log(tag, JSON.stringify(obj).slice(0, 600)); }

async function sweepInner(ctx, maxRounds = 40) {
  const recs = await page.evaluate(async ({ ctx, maxRounds }) => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const DESTRUCTIVE = /删除|解雇|开除|辞退|注销|清空|解散/;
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
      return (el.textContent || '').trim().slice(0, 30) + ' @@ ' + (row ? row.textContent.replace(/\s+/g, ' ').slice(0, 60) : '');
    };
    const out = [];
    const clicked = new Set();
    for (let round = 0; round < maxRounds; round++) {
      // 内层按钮：排除顶部模块切换按钮（data-mod）与工作台导航（.wbNav）与返回
      const btns = [...document.querySelectorAll('#sheetBody button, #sheetBody a, #sheetBody [role=button]')]
        .filter(el => el.offsetParent !== null)
        .filter(el => !el.closest('.wbNav') && !el.hasAttribute('data-mod') && !/返回总部总览/.test(el.textContent || ''))
        .map(el => ({ el, t: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40), f: fp(el) }))
        .filter(b => b.t && !clicked.has(b.f));
      if (!btns.length) break;
      const b = btns[0];
      clicked.add(b.f);
      if (DESTRUCTIVE.test(b.t)) { out.push({ ctx, btn: b.t, fp: b.f, clicked: false, clickErr: 'SKIP-破坏性' }); continue; }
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
  for (const r of recs) log('BTN', { tag: 'BTN', ...r });
  return recs.length;
}

async function openFinHome() {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(1500);
  const ok = await page.evaluate(() => {
    const dept = DEPTS.find(x => x.id === 'fin');
    if (!dept) return false;
    curDept = dept; renderSection('hq', '');
    return true;
  });
  await sleep(1500);
  // 确保在 home 导航（部门工作台）
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody .wbNav button')].find(x => x.textContent.trim() === '部门工作台');
    if (b) b.click();
  });
  await sleep(1200);
  return ok;
}

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(5000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));
  const mods = ['三级财务核算', '三大报表与资金', '月度 / 年度经营总表', '税务筹划与申报', '薪酬与五险一金核发', '银行与融资', '企业信用', '企业估值'];
  for (const mod of mods) {
    console.log('\n=== 模块：' + mod + ' ===');
    await openFinHome();
    const clicked = await page.evaluate((mod) => {
      const b = [...document.querySelectorAll('#sheetBody [data-mod]')].find(x => x.textContent.trim() === mod);
      if (!b) return false; b.click(); return true;
    }, mod);
    await sleep(1500);
    if (!clicked) { log('MOD_MISSING', { mod }); continue; }
    const inv = await page.evaluate(() => {
      const body = document.querySelector('#sheetBody');
      const modBody = document.querySelector('#modBody');
      return { textLen: (modBody?.textContent || '').length,
        buttons: [...(modBody?.querySelectorAll('button') || [])].filter(b => b.offsetParent !== null).map(b => b.textContent.trim().slice(0, 30)),
        inputs: [...(modBody?.querySelectorAll('input, select') || [])].map(i => (i.id || i.name || i.type || '') + '=' + (i.value || '').slice(0, 20)),
        headings: [...(modBody?.querySelectorAll('h4') || [])].map(h => h.textContent.trim().slice(0, 40)) };
    });
    log('MOD_INV', { mod, ...inv });
    const n = await sweepInner(`财务/${mod}`);
    console.log(`--- ${mod} 内层点完 ${n} 个按钮`);
  }
  // 资本市场：页签与按钮形态
  await page.evaluate(() => document.querySelector('#rail button[data-k="capital"]').click());
  await sleep(2500);
  const cap = await page.evaluate(() => ({
    tabs: [...document.querySelectorAll('#sheetTabs button')].map(b => b.textContent.trim()),
    title: (document.querySelector('#sheetTitle') || {}).textContent,
    buttons: [...document.querySelectorAll('#sheetBody button')].filter(b => b.offsetParent !== null).map(b => b.textContent.trim().slice(0, 30)).slice(0, 30),
    textHead: (document.querySelector('#sheetBody') || {}).textContent.slice(0, 400),
  }));
  log('CAPITAL', cap);
  console.log('[bankfin] 完成，pageerror:', errs.length, errs.slice(0, 5));
} catch (e) {
  console.log('[bankfin] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
}
