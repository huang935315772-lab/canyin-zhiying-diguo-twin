/* v1.2.1 加载验证：零 pageerror / 版本号 / finreport / ceohub 放款还贷 / 门店 / 营销 / 员工档案 */
import { chromium } from 'playwright';
const SHOTS = '/home/hatch/workspace/game-dev/ui-framework/desktop-shots';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 250)));
const log = (...a) => console.log(...a);
async function rail(k) {
  await page.evaluate(kk => { const b = document.querySelector('#rail button[data-k="' + kk + '"]'); if (b) b.click(); }, k);
  await page.waitForTimeout(1200);
}
async function openDept(namePart) {
  const ok = await page.evaluate(np => {
    const rows = [...document.querySelectorAll('#deptTbl .tabulator-row')];
    const r = rows.find(x => (x.innerText || '').includes(np));
    if (!r) return false;
    (r.querySelector('.tabulator-cell') || r).click();
    return true;
  }, namePart);
  await page.waitForTimeout(1500);
  return ok;
}
async function openMod(textPart) {
  // mods may live under different wbNav tabs: scan current, then iterate nav tabs
  const tryClick = () => page.evaluate(tp => {
    const b = [...document.querySelectorAll('#sheetBody [data-mod]')].find(x => (x.textContent || '').includes(tp));
    if (!b) return false; b.click(); return true;
  }, textPart);
  if (await tryClick()) { await page.waitForTimeout(1500); return true; }
  const navCount = await page.evaluate(() => document.querySelectorAll('#sheetBody .wbNav button').length);
  for (let i = 0; i < navCount; i++) {
    await page.evaluate(ix => { const bs = document.querySelectorAll('#sheetBody .wbNav button'); if (bs[ix]) bs[ix].click(); }, i);
    await page.waitForTimeout(900);
    if (await tryClick()) { await page.waitForTimeout(1500); return true; }
  }
  return false;
}
try {
  await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(16000);
  const boot = await page.evaluate(() => ({
    title: document.title,
    ver: (typeof TWIN_GAME_VERSION !== 'undefined') ? TWIN_GAME_VERSION : 'N/A',
    fmtVer: (typeof TWIN_SAVE_FORMAT !== 'undefined') ? TWIN_SAVE_FORMAT : 'N/A',
    topOk: !!document.querySelector('#rail') && document.querySelectorAll('#rail button').length >= 8,
    bottomOk: !!document.querySelector('#ckDay'),
    mapCanvas: !!document.querySelector('#map canvas, .maplibregl-canvas, canvas.mapboxgl-canvas'),
    daySub: (typeof SIM !== 'undefined' && SIM._listeners && SIM._listeners.daySettle) ? SIM._listeners.daySettle.length : -1,
  }));
  log('[boot]', JSON.stringify(boot));
  await page.screenshot({ path: `${SHOTS}/98-v121-main.png`, timeout: 120000 });

  // ---- HQ → 财务中心 ----
  await rail('hq');
  try { await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 5, null, { timeout: 30000 }); } catch {}
  log('[hq] dept rows opened:', await openDept('财务管理中心'));
  log('[hq] open 三大报表 mod:', await openMod('三大报表与资金'));
  const finCard = await page.evaluate(() => (document.querySelector('#modBody') || {}).innerText || '');
  log('[fin card] has 实时值见:', finCard.includes('实时值见「月度 / 年度经营总表」'), '| has 28.1万:', finCard.includes('28.1'), '| has LOAN literal:', /(^|\s)LOAN(\s|$)/.test(finCard), '| loan text:', (finCard.match(/银行贷款[^\n]*/) || [''])[0]);
  log('[hq] open finreport mod:', await openMod('月度 / 年度经营总表'));
  try { await page.waitForFunction(() => { const t = document.querySelector('#frSummaryTbl'); return t && t.innerText.length > 100; }, null, { timeout: 20000 }); } catch {}
  const fr = await page.evaluate(() => ({
    tblNote: (document.querySelector('#frSummaryTbl') || {}).innerText?.slice(0, 80) || '',
    hasKpis: !!document.querySelector('#frLiveKpis'),
  }));
  log('[finreport]', JSON.stringify(fr));
  await page.screenshot({ path: `${SHOTS}/98-v121-finreport.png`, timeout: 120000 });

  // ---- HQ → CEO 办公室 → ceohub ----
  await page.evaluate(() => { const b = document.querySelector('#bkHub'); if (b) b.click(); });
  await page.waitForTimeout(1200);
  try { await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 5, null, { timeout: 20000 }); } catch {}
  log('[hq] CEO dept opened:', await openDept('CEO 办公室'));
  log('[hq] open ceohub mod:', await openMod('CEO 经营指挥中枢'));
  const ceo0 = await page.evaluate(() => ({
    hasBorrow20: !!document.querySelector('#ceoBorrow20'),
    hasBorrow50: !!document.querySelector('#ceoBorrow50'),
    hasRepay20: !!document.querySelector('#ceoRepay20'),
    loan: (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : null,
    cash: (typeof GAME_CASH !== 'undefined') ? GAME_CASH : null,
  }));
  log('[ceohub before]', JSON.stringify(ceo0));
  await page.evaluate(() => document.querySelector('#ceoBorrow20').click());
  await page.waitForTimeout(1200);
  const ceo1 = await page.evaluate(() => ({
    loan: (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : null,
    cash: (typeof GAME_CASH !== 'undefined') ? GAME_CASH : null,
    msg: (document.querySelector('#ceoCapMsg') || {}).textContent || '',
  }));
  log('[ceohub after borrow +20万]', JSON.stringify(ceo1), '| delta loan:', ceo1.loan - ceo0.loan, 'delta cash:', ceo1.cash - ceo0.cash);
  await page.evaluate(() => document.querySelector('#ceoRepay20').click());
  await page.waitForTimeout(1200);
  const ceo2 = await page.evaluate(() => ({
    loan: (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : null,
    msg: (document.querySelector('#ceoCapMsg') || {}).textContent || '',
  }));
  log('[ceohub after repay 20万]', JSON.stringify(ceo2), '| delta loan:', ceo2.loan - ceo1.loan);
  await page.screenshot({ path: `${SHOTS}/98-v121-ceohub.png`, timeout: 120000 });

  // ---- 门店管理 ----
  await rail('stores');
  const st = await page.evaluate(() => ({ title: (document.querySelector('#sheetTitle') || {}).textContent || '', bodyLen: (document.querySelector('#sheetBody') || {}).innerText?.length || 0 }));
  log('[stores]', JSON.stringify(st));

  // ---- 营销活动 ----
  await rail('market');
  const mk = await page.evaluate(() => ({ title: (document.querySelector('#sheetTitle') || {}).textContent || '', bodyLen: (document.querySelector('#sheetBody') || {}).innerText?.length || 0 }));
  log('[market]', JSON.stringify(mk));

  // ---- 人才管理 → 员工档案 + openProfile 找 TA 聊聊 ----
  await rail('hr');
  await page.waitForTimeout(800);
  const tabOk = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '员工档案');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1500);
  const prof = await page.evaluate(() => {
    if (typeof openProfile === 'function' && typeof EMP !== 'undefined' && EMP.length) openProfile(EMP[0].id);
    return (document.querySelector('#pfChat') || {}).textContent || '';
  });
  await page.waitForTimeout(800);
  log('[hr] tab 员工档案:', tabOk, '| pfChat text:', prof);

  log('[pageerror count]', errs.length);
  errs.slice(0, 10).forEach(e => log('  ERR:', e));
} catch (e) {
  log('[FATAL]', e.message.slice(0, 300));
  log('[pageerror count]', errs.length);
  errs.slice(0, 10).forEach(x => log('  ERR:', x));
} finally {
  await browser.close();
}
process.exit(0);
