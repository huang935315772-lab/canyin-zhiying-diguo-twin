/* v2.18 手机端验收（新文件，与 mobile-verify.mjs 并存，不改旧文件）：
 * 跑 twin-repo/mobile.html（8898，844×390 横屏真触屏），覆盖 v2.18 手机端两项修复：
 *   A. 经营分析三页签有数、零 pageerror（修复 a：secMonthPL/secPLDisplay 补提后）
 *      ——断言口径与 mobile-verify.mjs 既有 4 项经营分析断言完全一致（该文件
 *      损益总览/单店对比/成本中心/城市市场 4 项），v2.18 验收时既有 mobile-verify.mjs
 *      应同步从基线 90/93 回到 93/93；本文件只补“有数”的三页签正向断言，不复制
 *      旧文件其余 89 项。
 *   B. #stCount 计数与实际行数一致（修复 b：门店表 8 行时显示「共 8 家门店」）
 *      ——根因：mobile-sections.js:793 / twin.html:2456 把 applyStoreFilter 当
 *      mountTable 的 onReady 回调，建表瞬间行尚未 active，getDataCount('active')
 *      为 0，盖掉了 :778 先写好的正确值「共 {list.length} 家门店」。
 *      落地修法（v218-scope §2.2，实测微调）：onReady 包一层订阅 dataFiltered
 *      后调 updateStoreCount（只刷新计数，不调 setFilter——回调里再调
 *      applyStoreFilter 会无限递归，实测 Maximum call stack size exceeded；
 *      §2.2 原定的 dataFiltered→applyStoreFilter 在实测中不成立）；
 *      无过滤条件且计数为 0 时不覆写已有文案，有过滤条件时 0 照写（真实空结果）。
 *      B4（搜不存在的店名 →「共 0 家门店」）与 B5（全程不闪 0，人工 + 截图）
 *      按 §2.5 验收标准补。
 * 结构复用 mobile-verify.mjs 的最小子集（stableBox/tap/openNav/openTab/
 * dismissOverlays/waitsheet），只保留本文件需要的部分；全程零 pageerror 才算通过。
 * 用法：cd sandbox && MOBILE_URL=http://127.0.0.1:8898/mobile.html node tests/e2e/v218-mobile-verify.mjs
 *   （8898 须在跑 twin-repo，见 v218-verify.mjs 的自起逻辑；8897 pmtiles 须在跑）
 * 在 v2.17 的 twin-repo 上跑应按预期失败：A1/A2/A3 报 secMonthPL is not defined，
 * B1–B3 的 #stCount 为「共 0 家门店」。
 * 注意（2026-12-12 00:28 测试组备注）：并行 v2.18 工作已把修复 (a)(b) 落进
 * 工作树（未提交）：mobile-sections.js 已补提 secMonthPL/secPLDisplay/secWan
 * 三函数，secStores 改走 updateStoreCount + dataFiltered 接线——故本文件现应全绿；
 * 若仍红，红项即为落地缺口（不是骨架问题）。
 * 失败截图存 tests/e2e/last-failure-v218-mobile-<tag>.png，非零码退出。
 */
import { chromium } from 'playwright';

const URL = process.env.MOBILE_URL || 'http://127.0.0.1:8898/mobile.html';
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer/;

function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
function skip(name, detail = '') {
  results.push({ name, ok: null, detail });
  console.log('  ⏭️  ' + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 300)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
async function failShot(tag) {
  const p = `tests/e2e/last-failure-v218-mobile-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
}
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
  let box = await loc.boundingBox({ timeout: 10000 });
  if (!box) throw new Error('no bounding box');
  for (let i = 0; i < 2; i++) {
    const ok = await loc.evaluate(el => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return !!hit && (hit === el || el.contains(hit));
    }).catch(() => true);
    if (ok) break;
    await loc.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {});
    await page.waitForTimeout(400);
    const b2 = await loc.boundingBox({ timeout: 10000 }).catch(() => null);
    if (b2) box = b2;
  }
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
const sheetText = () => page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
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
async function openTab(text) {
  await tapText('#sheetTabs button', text);
  await page.waitForTimeout(700);
}
const overlayInfo = () => page.evaluate(() => {
  const ov = document.querySelector('.imm-overlay');
  if (!ov) return null;
  return {
    title: (document.querySelector('.imm-title') || {}).textContent || '',
    hasSnooze: !!document.querySelector('[data-imm-snooze]'),
  };
});
async function dismissOverlays(maxRounds = 25) {
  for (let outer = 0; outer < 3; outer++) {
    for (let i = 0; i < maxRounds; i++) {
      const info = await overlayInfo();
      if (!info) break;
      if (info.hasSnooze) {
        await tap('[data-imm-snooze]');
      } else {
        const box = await stableBox(page.locator('.imm-opt').first());
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      }
      await page.waitForTimeout(1200);
    }
    await page.waitForTimeout(1600);
    if (!(await overlayInfo())) break;
  }
}
const stCount = () => page.evaluate(() => (document.querySelector('#stCount') || {}).textContent || '');
const storeRows = () => page.evaluate(() => document.querySelectorAll('#storeTbl .tabulator-row').length);

try {
  console.log('[v218-mobile] 加载 ' + URL + '（844×390 横屏真触屏）');
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__mobileReady === true, null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click());
  await page.waitForTimeout(300);
  await dismissOverlays(25);

  // ---------- A. 经营分析三页签有数（修复 a） ----------
  await openNav('analysis');
  let t = await sheetText();
  check('A1 经营分析：损益总览有数（合并损益表/净利润）', t.includes('合并损益表') && t.includes('净利润'), 'len=' + t.length);
  await openTab('成本中心');
  t = await sheetText();
  // 成本中心三分支均为合法产品状态（mobile-sections.js:941-951）：完整分支
  // 为 finMonthPL 写死的 6 个成本口径（食材成本/人力成本/租金/水电/其他运营/
  // 税费 + 成本合计），生产源码中不存在「营销推广」行（v2.18 总协调员裁定
  // 选 (a)：旧断言要求该行是按想象的渲染写的，改断言不改产品口径）；旧账
  // 只有营收与盈亏汇总、无成本明细时走 partial 分支（「没有成本明细，列不出
  // 成本构成」）；无账目时走「本月账目还没产生」。新鲜开局实测为 6 行完整
  // 成本明细 len=148。既有 mobile-verify.mjs 成本中心断言已按同一裁定改齐
  // （食材成本 && 人力成本 && 成本合计，或 partial 空态），见 ACCEPTANCE D2。
  check('A2 经营分析：成本中心有数（成本中心 + 成本行或合法空态）', t.includes('成本中心') && (t.includes('食材成本') || t.includes('没有成本明细') || t.includes('还没产生')), 'len=' + t.length);
  await openTab('城市市场');
  t = await sheetText();
  check('A3 经营分析：城市市场有数（广州）', t.includes('广州') && t.length > 200, 'len=' + t.length);

  // ---------- B. #stCount 计数与实际行数一致（修复 b） ----------
  await openNav('stores');
  await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length === 8, null, { timeout: 15000 }).catch(() => {});
  const rows0 = await storeRows();
  const cnt0 = await stCount();
  check('B1 门店表 8 行时 #stCount 显示「共 8 家门店」', rows0 === 8 && cnt0 === '共 8 家门店', `rows=${rows0} stCount=${JSON.stringify(cnt0)}`);
  if (rows0 !== 8 || cnt0 !== '共 8 家门店') await failShot('stcount-8');
  await page.locator('#stQ').fill('广州');
  await page.waitForTimeout(900);
  const rowsGz = await storeRows();
  const cntGz = await stCount();
  check('B2 搜索「广州」筛出 2 行时 #stCount 显示「共 2 家门店」', rowsGz === 2 && cntGz === '共 2 家门店', `rows=${rowsGz} stCount=${JSON.stringify(cntGz)}`);
  await page.locator('#stQ').fill('');
  await page.waitForTimeout(900);
  const rows1 = await storeRows();
  const cnt1 = await stCount();
  check('B3 清空搜索恢复 8 行时 #stCount 回到「共 8 家门店」', rows1 === 8 && cnt1 === '共 8 家门店', `rows=${rows1} stCount=${JSON.stringify(cnt1)}`);
  // B4（v218-scope §2.5）：搜不存在的店名 → 0 行时 #stCount 必须显示「共 0 家门店」
  // ——这是真实空结果，与 bug 的「8 行却显示 0」正好相反；守卫分支（有过滤条件
  // 时 0 照写）靠本项覆盖。搜完清空恢复 8 行。
  await page.locator('#stQ').fill('不存在的店名XYZ');
  await page.waitForTimeout(900);
  const rowsNone = await storeRows();
  const cntNone = await stCount();
  check('B4 搜索不存在的店名筛出 0 行时 #stCount 显示「共 0 家门店」（真实空结果）', rowsNone === 0 && cntNone === '共 0 家门店', `rows=${rowsNone} stCount=${JSON.stringify(cntNone)}`);
  await page.locator('#stQ').fill('');
  await page.waitForTimeout(900);
  const rows2 = await storeRows();
  const cnt2 = await stCount();
  check('B4b 清空后恢复 8 行且 #stCount 回到「共 8 家门店」', rows2 === 8 && cnt2 === '共 8 家门店', `rows=${rows2} stCount=${JSON.stringify(cnt2)}`);
  // B5（v218-scope §2.5）：新鲜开局进门店管理全程不闪「共 0 家门店」——人工 +
  // 截图确认（进页后连续截图核对右上角文案），本文件不做自动断言。
  skip('B5 新鲜开局进门店管理全程不闪「共 0 家门店」（人工 + 截图确认）', 'TODO(人工)：v218-scope §2.5，闪烁窗口 <1 秒，采样断言不可靠');

  // ---------- Z. 全程零报错 ----------
  check('Z1 全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 5).join(' | '));
  check('Z2 全程零 console error（已知地图噪音除外）', consoleErrors.length === 0, consoleErrors.slice(0, 5).join(' | '));
} catch (e) {
  console.log('  ❌ 异常中断：' + (e && e.message ? e.message : e));
  results.push({ name: '未异常中断', ok: false, detail: String(e && e.message ? e.message : e) });
  await failShot('exception').catch(() => {});
} finally {
  await browser.close().catch(() => {});
}

const failed = results.filter(r => r.ok === false);
const skipped = results.filter(r => r.ok === null);
console.log(`\n[v218-mobile] ${results.length - failed.length - skipped.length}/${results.length} 通过（${failed.length} 失败，${skipped.length} 跳过）；pageerror ${pageErrors.length} 条（console error ${consoleErrors.length} 条，无害噪音 ${benignConsole} 条）`);
if (skipped.length) console.log('[v218-mobile] 注意：含 ' + skipped.length + ' 项人工/待定（B5），完成前不得作为验收通过依据');
if (pageErrors.length) { console.log('  pageerror：'); pageErrors.slice(0, 10).forEach(m => console.log('   - ' + m)); }
if (consoleErrors.length) { console.log('  console error：'); consoleErrors.slice(0, 10).forEach(m => console.log('   - ' + m)); }
if (failed.length || pageErrors.length || consoleErrors.length) {
  console.log('[v218-mobile] ❌ 未通过');
  process.exit(1);
}
console.log('[v218-mobile] ✅ 全部通过');
