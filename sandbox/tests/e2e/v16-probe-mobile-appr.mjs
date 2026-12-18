/* 探针：手机端审批「批准」是否走签字仪式（v1.6）—— mobile-verify 审批段两连败的定性。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v16-probe-mobile-appr.mjs */
import { chromium } from 'playwright';
const MOB = 'http://127.0.0.1:8896/mobile.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
async function waitNoToast() {
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    const s = document.querySelector('#sheetToast');
    return (!t || !t.classList.contains('on')) && (!s || !s.classList.contains('on'));
  }, null, { timeout: 9000 }).catch(() => {});
}
async function stableBox(loc) {
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
  await page.waitForTimeout(350);
  const box = await loc.boundingBox({ timeout: 10000 });
  if (!box) throw new Error('no bounding box');
  return box;
}
async function tap(selector, nth = 0) {
  const loc = page.locator(selector).nth(nth);
  const box = await stableBox(loc);
  await waitNoToast();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
async function tapText(selector, text) {
  const loc = page.locator(selector).filter({ hasText: text });
  const box = await stableBox(loc.first());
  await waitNoToast();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
const sheetOpen = () => page.evaluate(() => document.querySelector('#sheetWrap').classList.contains('on'));
async function waitSheet() {
  await page.waitForFunction(() => document.querySelector('#sheetWrap').classList.contains('on') && ((document.querySelector('#sheetBody') || {}).innerText || '').length > 40, null, { timeout: 15000 });
  await page.waitForTimeout(400);
}
async function openNav(key) {
  if (await sheetOpen()) { await tap('#sheetX'); await page.waitForTimeout(400); }
  await tap('#btnMenu');
  await page.waitForTimeout(400);
  await tap(`#rail button[data-k="${key}"]`);
  if (key !== 'map') await waitSheet();
  else await page.waitForTimeout(600);
}
const overlayInfo = () => page.evaluate(() => {
  const ov = document.querySelector('.imm-overlay');
  if (!ov) return null;
  return { title: (document.querySelector('.imm-title') || {}).textContent || '', opts: [...document.querySelectorAll('.imm-opt')].map(b => b.dataset.immOpt + ':' + b.textContent.trim().slice(0, 10)) };
});
async function dismissOverlays(maxRounds = 25) {
  const done = [];
  for (let outer = 0; outer < 3; outer++) {
    for (let i = 0; i < maxRounds; i++) {
      const info = await overlayInfo();
      if (!info) break;
      done.push(info.title);
      if (await page.evaluate(() => !!document.querySelector('[data-imm-snooze]'))) await tap('[data-imm-snooze]');
      else {
        const box = await stableBox(page.locator('.imm-opt').first());
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      }
      await page.waitForTimeout(1200);
    }
    await page.waitForTimeout(1600);
    if (!(await overlayInfo())) break;
  }
  return done;
}
const apprHist = () => page.evaluate(() => {
  const a = APPR.find(x => x.status === '待审批');
  return a ? { id: a.id, hist: a.history.length, pend: APPR.filter(x => x.status === '待审批').length, status: a.status } : { id: -1, hist: -1, pend: 0, status: '' };
});

try {
  console.log('[probe-mobile-appr] 加载 ' + MOB);
  await page.goto(MOB, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click());
  await page.waitForTimeout(300);
  const dismissed = await dismissOverlays(25);
  console.log('  开局弹层处理：' + dismissed.length + ' 个：' + dismissed.join(' | ').slice(0, 200));
  await openNav('hq');
  await tapText('#sheetTabs button', '审批中心');
  await page.waitForTimeout(900);
  const h0 = await apprHist();
  console.log('  点批准前：' + JSON.stringify(h0));
  await tap('#apprList [data-ok]');
  await page.waitForTimeout(1000);
  const ov1 = await overlayInfo();
  console.log('  点批准后弹层：' + JSON.stringify(ov1));
  const h1 = await apprHist();
  console.log('  点批准后记录（未签名前）：' + JSON.stringify(h1));
  if (ov1) {
    /* 仪式里点「签名批准」 */
    const signBtn = await page.evaluate(() => {
      const b = document.querySelector('.imm-opt[data-imm-opt="approve"]');
      return b ? b.textContent.trim().slice(0, 20) : null;
    });
    console.log('  仪式批准按钮：' + signBtn);
    if (signBtn) {
      await tap('.imm-opt[data-imm-opt="approve"]');
      await page.waitForTimeout(1500);
      const h2 = await apprHist();
      console.log('  签名后记录：' + JSON.stringify(h2));
      console.log('  签名后弹层：' + JSON.stringify(await overlayInfo()));
      console.log('  结论：点批准不开记录、签名后记录增长 = 脚本未接签字仪式（游戏流正常）；反之 = 游戏 bug');
    }
  } else {
    console.log('  结论：点批准后无仪式弹层，记录也不变 = 批准点击本身失效（游戏 bug 或移动端接线缺失）');
  }
  if (errs.length) console.log('  pageerror：' + errs.join(' | '));
} catch (e) {
  console.log('  ❌ 探针异常：' + (e.message || e).slice(0, 300));
  await page.screenshot({ path: 'tests/e2e/last-failure-mobile-probe-appr.png', timeout: 60000 }).catch(() => {});
} finally {
  await browser.close().catch(() => {});
}
