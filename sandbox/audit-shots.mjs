/* 取证截图 + 两个待核实点：finreport 范围按钮是否只影响图表 / 员工档案弹窗 */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8896/twin.html';
const SHOTS = '/home/hatch/workspace/game-dev/team-prep/audit-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
const cash = () => page.evaluate(() => (document.querySelector('#stCash') || {}).textContent || '');
async function openFinHome() {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(2000);
  await page.evaluate(() => { const dept = DEPTS.find(x => x.id === 'fin'); curDept = dept; renderSection('hq', ''); });
  await sleep(2000);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetBody .wbNav button')].find(x => x.textContent.trim() === '部门工作台'); if (b) b.click(); });
  await sleep(1500);
}
async function openMod(name) {
  await openFinHome();
  await page.evaluate((name) => { const b = [...document.querySelectorAll('#sheetBody [data-mod]')].find(x => x.textContent.trim() === name); if (b) b.click(); }, name);
  await sleep(2000);
}

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => !!document.querySelector('#rail button[data-k="hq"]'), null, { timeout: 30000 });
  await page.waitForTimeout(6000);
  console.log('VERSION:', await page.evaluate(() => window.TWIN_GAME_VERSION));

  // 1) finreport：90天前后图表容器对比 + 截图
  await openMod('月度 / 年度经营总表');
  const chartBefore = await page.evaluate(() => {
    const mb = document.querySelector('#modBody');
    const chart = mb.querySelector('canvas, svg, [id*=chart], [class*=chart]');
    return { chartHtmlLen: chart ? chart.outerHTML.length : -1, bodyLen: mb.textContent.length };
  });
  await page.screenshot({ timeout: 90000, path: SHOTS + '/finreport-before-90d.png' });
  await page.evaluate(() => { const b = [...document.querySelectorAll('#modBody button')].find(x => x.textContent.trim() === '90天'); if (b) b.click(); });
  await sleep(2500);
  const chartAfter = await page.evaluate(() => {
    const mb = document.querySelector('#modBody');
    const chart = mb.querySelector('canvas, svg, [id*=chart], [class*=chart]');
    return { chartHtmlLen: chart ? chart.outerHTML.length : -1, bodyLen: mb.textContent.length };
  });
  await page.screenshot({ timeout: 90000, path: SHOTS + '/finreport-after-90d.png' });
  console.log('FINREPORT_90D', JSON.stringify({ chartBefore, chartAfter }));

  // 2) 员工档案：等行渲染出来再点人名
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await sleep(2000);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '员工档案'); if (b) b.click(); });
  try {
    await page.waitForFunction(() => {
      const b = document.querySelector('#sheetBody');
      return b && b.querySelectorAll('tbody tr').length > 5;
    }, null, { timeout: 60000 });
    console.log('HR_ROWS_READY');
  } catch (e) { console.log('HR_ROWS_TIMEOUT'); }
  const prof = await page.evaluate(() => {
    const row = document.querySelector('#sheetBody tbody tr');
    if (!row) return { found: false, bodyLen: (document.querySelector('#sheetBody') || {}).textContent.length };
    const t = row.textContent.replace(/\s+/g, ' ').slice(0, 60);
    row.click();
    return { found: true, rowText: t };
  });
  await sleep(1500);
  const modalInfo = await page.evaluate(() => ({
    modal: !!document.querySelector('.modal.on, [class*=modal].on, .dlg.on, #modalWrap.on, .popup.on'),
    modalText: (document.querySelector('.modal.on, #modalWrap.on, .dlg.on, .popup.on') || {}).textContent?.replace(/\s+/g, ' ').slice(0, 200) || '',
  }));
  console.log('PROFILE', JSON.stringify({ ...prof, ...modalInfo }));
  await page.screenshot({ timeout: 90000, path: SHOTS + '/hr-profile-modal.png' });
  await page.evaluate(() => { const c = document.querySelector('.modal.on [class*=close], #modalWrap.on [class*=close], .dlg.on [class*=close], .popup.on [class*=close]'); if (c) c.click(); }).catch(() => {});
  await sleep(600);

  // 3) 管理层与继任截图（指定继任无反馈）
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '管理层与继任'); if (b) b.click(); });
  await sleep(3000);
  await page.screenshot({ timeout: 90000, path: SHOTS + '/hr-successor.png' });

  // 4) 跨部门绩效系统截图（绩效面谈无反馈）
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(2000);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('跨部门')); if (b) b.click(); });
  await sleep(1500);
  await page.evaluate(() => { const b = document.querySelector('#sheetBody [data-sys="perf"]'); if (b) b.click(); });
  await sleep(2500);
  await page.screenshot({ timeout: 90000, path: SHOTS + '/cross-perf.png' });

  // 5) 审批：走一单 ¥1,000 到已批准，截图执行按钮（证明执行入口藏在筛选后）
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim().includes('审批中心')); if (b) b.click(); });
  await sleep(2000);
  await page.evaluate(() => {
    const set = (sel, v) => { const el = document.querySelector(sel); if (!el) return; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    set('#naType', '采购申请'); set('#naDept', '供应链中心');
    set('#naWho', '审计测试员'); set('#naAmt', '1000');
    set('#naTitle', '审计取证采购'); set('#naDetail', '截图取证');
    document.querySelector('#naGo').click();
  });
  await sleep(1500);
  const no = await page.evaluate(() => {
    const c = [...document.querySelectorAll('#apprList .miniCard')].find(x => x.textContent.includes('审计取证采购'));
    const m = c ? c.textContent.match(/SP-2026-\d+/) : null;
    return m ? m[0] : null;
  });
  console.log('SHOT_APPR_NO', no);
  if (no) {
    for (let lv = 0; lv < 3; lv++) {
      const r = await page.evaluate((no) => {
        const card = [...document.querySelectorAll('#apprList .miniCard')].find(x => x.textContent.includes(no));
        if (!card) return { found: false };
        const btn = card.querySelector('[data-ok]');
        if (!btn) return { found: true, btn: false };
        btn.click(); return { found: true, btn: true };
      }, no);
      await sleep(1500);
      if (!r.btn) break;
    }
    await page.evaluate(() => {
      const sel = document.querySelector('#afStatus');
      if (sel) { sel.value = '已批准'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    });
    await sleep(2000);
    await page.screenshot({ timeout: 90000, path: SHOTS + '/approval-approved-exec.png' });
    console.log('SHOT_APPR_DONE', JSON.stringify({ cash: await cash() }));
  }
} catch (e) {
  console.log('[shots] 异常：' + e.message.slice(0, 400));
} finally {
  await browser.close();
  console.log('SHOTS:', fs.readdirSync(SHOTS).join(', '));
}
