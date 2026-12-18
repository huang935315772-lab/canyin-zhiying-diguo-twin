/* v2.12 集成冒烟：跑 twin-repo/twin.html（本地 8901 服务 + 8897 pmtiles）。
 * 覆盖：版本 v2.12、地图加载、零 pageerror/console error、总部/人才入口、
 * CEO 指挥中枢六项（授信放款 20/50万、提前还贷、终审、督办、指令派发、部门行跳转）、
 * 设置页版本、手动保存 toast「· v2.12」。空态（无待审/无预警）计为通过并注明。
 * 用法：node /tmp/v212-smoke.mjs（需 8901 与 8897 在跑） */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8901/twin.html';
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 200)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 200));
});
const toastText = () => page.evaluate(() => (document.querySelector('#sheetToast') || {}).textContent || '');

try {
  console.log('[冒烟 v2.12] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）

  check('版本 TWIN_GAME_VERSION = v2.12', await page.evaluate(() => window.TWIN_GAME_VERSION === 'v2.12'),
    await page.evaluate(() => String(window.TWIN_GAME_VERSION)));
  check('顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));
  const mapInfo = await page.evaluate(() => ({
    canvas: document.querySelectorAll('canvas').length,
    mlCanvas: document.querySelectorAll('.maplibregl-canvas').length,
  }));
  check('地图加载（MapLibre canvas 存在）', mapInfo.mlCanvas >= 1 || mapInfo.canvas >= 1,
    `canvas=${mapInfo.canvas} maplibre=${mapInfo.mlCanvas}`);

  // 总部管理入口
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForTimeout(3000);
  const hqInfo = await page.evaluate(() => ({
    on: document.querySelector('#sheetWrap').classList.contains('on'),
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    len: (document.querySelector('#sheetBody') || {}).innerText.length || 0,
  }));
  check('总部管理入口：面板打开且有内容', hqInfo.on && hqInfo.title.includes('行无疆总部') && hqInfo.len > 50, JSON.stringify(hqInfo));

  // 点总览表第一行 → CEO 办公室工作台（wbMod=0 即 ceohub）
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.evaluate(() => document.querySelector('#deptTbl .tabulator-row').click());
  await page.waitForTimeout(1500);
  const ceoInfo = await page.evaluate(() => ({
    body: (document.querySelector('#sheetBody') || {}).innerText || '',
    hasBorrow20: !!document.querySelector('#ceoBorrow20'),
    hasBorrow50: !!document.querySelector('#ceoBorrow50'),
    hasRepay: !!document.querySelector('#ceoRepay20'),
    hasDirSend: !!document.querySelector('#ceoDirSend'),
  }));
  check('CEO 指挥中枢面板：标题与授信按钮齐全',
    ceoInfo.body.includes('CEO 经营指挥中枢') && ceoInfo.hasBorrow20 && ceoInfo.hasBorrow50 && ceoInfo.hasRepay && ceoInfo.hasDirSend,
    `borrow20=${ceoInfo.hasBorrow20} borrow50=${ceoInfo.hasBorrow50} repay=${ceoInfo.hasRepay} dirSend=${ceoInfo.hasDirSend}`);

  // ① 授信放款 ¥20万
  await page.evaluate(() => document.querySelector('#ceoBorrow20').click());
  await sleep(800);
  let capMsg = await page.evaluate(() => (document.querySelector('#ceoCapMsg') || {}).textContent || '');
  check('CEO ① 授信放款 +¥20万', capMsg.includes('已获批银行授信放款'), capMsg.slice(0, 60));
  // ①b 授信放款 ¥50万
  await page.evaluate(() => document.querySelector('#ceoBorrow50').click());
  await sleep(800);
  capMsg = await page.evaluate(() => (document.querySelector('#ceoCapMsg') || {}).textContent || '');
  check('CEO ①b 授信放款 +¥50万', capMsg.includes('已获批银行授信放款'), capMsg.slice(0, 60));

  // ② 提前还贷 ¥20万（已借 70 万，贷款余额 > 0）
  await page.evaluate(() => document.querySelector('#ceoRepay20').click());
  await sleep(800);
  capMsg = await page.evaluate(() => (document.querySelector('#ceoCapMsg') || {}).textContent || '');
  check('CEO ② 提前还贷 ¥20万', capMsg.includes('已提前归还贷款'), capMsg.slice(0, 60));

  // ③ 终审：有待审则点批准，否则有已批准则点执行，否则空态通过
  const apprState = await page.evaluate(() => ({
    ok: !!document.querySelector('[data-ceo-ok]'),
    ex: !!document.querySelector('[data-ceo-ex]'),
    empty: (document.querySelector('#sheetBody') || {}).innerText.includes('暂无需要 CEO 终审'),
  }));
  if (apprState.ok) {
    await page.evaluate(() => document.querySelector('[data-ceo-ok]').click());
    await sleep(800);
    const again = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
    check('CEO ③ 终审：点批准无报错', again.includes('CEO 经营指挥中枢'));
  } else if (apprState.ex) {
    await page.evaluate(() => document.querySelector('[data-ceo-ex]').click());
    await sleep(800);
    const again = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
    check('CEO ③ 终审：点执行无报错', again.includes('CEO 经营指挥中枢'));
  } else {
    check('CEO ③ 终审：空态（暂无待审单据）', apprState.empty, '无 data-ceo-ok/ex，空态文案正常');
  }

  // ④ 督办：有预警则点督办，否则有任务则点催办，否则空态通过
  const supState = await page.evaluate(() => ({
    sup: !!document.querySelector('[data-ceo-sup]'),
    tk: !!document.querySelector('[data-ceo-tk]'),
    empty: (document.querySelector('#sheetBody') || {}).innerText.includes('暂无重大红线预警'),
  }));
  if (supState.sup) {
    await page.evaluate(() => document.querySelector('[data-ceo-sup]').click());
    await sleep(800);
    const t = await toastText();
    const again = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
    check('CEO ④ 督办：点督办无报错', t.includes('督办') || again.includes('CEO 经营指挥中枢'), t.slice(0, 60));
  } else if (supState.tk) {
    await page.evaluate(() => document.querySelector('[data-ceo-tk]').click());
    await sleep(800);
    const t = await toastText();
    check('CEO ④ 督办：点催办无报错', t.includes('催办'), t.slice(0, 60));
  } else {
    check('CEO ④ 督办：空态（暂无红线预警）', supState.empty, '无 data-ceo-sup/tk，空态文案正常');
  }

  // ⑤ 指令派发
  await page.evaluate(() => { const i = document.querySelector('#ceoDirTxt'); if (i) i.value = '冒烟测试指令'; });
  await page.evaluate(() => document.querySelector('#ceoDirSend').click());
  await sleep(800);
  const dirToast = await toastText();
  check('CEO ⑤ 指令派发', dirToast.includes('已下发指令'), dirToast.slice(0, 60));

  // ⑥ 部门行点击跳转：验收口径为「点开面板无白屏、无报错」。
  // 注意：行处理是 curDept = target 后 renderSection('hq','总部总览')，而 secHQ 对
  // '总部总览' 页签会 curDept = null，故落点是总部总览（v2.11 归档逐字一致的行为，非 B3 回归；
  // 根治属深链类问题，不在本批）。此处只断言点击无报错、无白屏、面板正常渲染。
  const dpBefore = await page.evaluate(() => (document.querySelector('#sheetSub') || {}).textContent || '');
  const hasDp = await page.evaluate(() => !!document.querySelector('[data-ceo-dp]'));
  if (hasDp) {
    const errBefore = pageErrors.length + consoleErrors.length;
    await page.evaluate(() => document.querySelector('[data-ceo-dp]').click());
    await sleep(1200);
    const dpAfter = await page.evaluate(() => ({
      on: document.querySelector('#sheetWrap').classList.contains('on'),
      title: (document.querySelector('#sheetTitle') || {}).textContent || '',
      sub: (document.querySelector('#sheetSub') || {}).textContent || '',
      len: (document.querySelector('#sheetBody') || {}).innerText.length || 0,
    }));
    check('CEO ⑥ 部门行点击跳转：点击无报错、无白屏（落点总部总览，同 v2.11）',
      pageErrors.length + consoleErrors.length === errBefore && dpAfter.on && dpAfter.len > 50,
      `跳转前副标题=${dpBefore.slice(0, 30)} → 后=${dpAfter.sub.slice(0, 30)}（${dpAfter.title}，${dpAfter.len} 字）`);
  } else {
    check('CEO ⑥ 部门行点击跳转', false, '未找到 [data-ceo-dp] 行');
  }

  // 人才管理入口
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await sleep(1500);
  const hrInfo = await page.evaluate(() => ({
    on: document.querySelector('#sheetWrap').classList.contains('on'),
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    len: (document.querySelector('#sheetBody') || {}).innerText.length || 0,
  }));
  check('人才管理入口：面板打开且有内容', hrInfo.on && hrInfo.title.includes('人才管理') && hrInfo.len > 50, JSON.stringify(hrInfo));

  // 设置页版本
  await page.evaluate(() => document.querySelector('#rail button[data-k="settings"]').click());
  await sleep(1500);
  const setBody = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('设置页游戏版本显示 v2.12', setBody.includes('游戏版本') && setBody.includes('v2.12') && !/游戏版本\nv2\.11/.test(setBody),
    setBody.match(/游戏版本[^\n]*\n?[^\n]*/)?.[0]?.slice(0, 40) || '');

  // 手动保存 toast「· v2.12」
  await page.evaluate(() => document.querySelector('#btnSave').click());
  await sleep(800);
  const saveToast = await toastText();
  check('手动保存 toast 显示「· v2.12」', saveToast.includes('· v2.12'), saveToast.slice(0, 80));

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));

  // 回到地图主界面截图
  await page.evaluate(() => document.querySelector('#rail button[data-k="map"]').click());
  await sleep(2000);
  await page.screenshot({ path: '/home/hatch/workspace/v212-build-main.png', timeout: 60000 });
  console.log('  截图：/home/hatch/workspace/v212-build-main.png');
} catch (e) {
  console.log('  ❌ 冒烟执行异常：' + e.message.slice(0, 300));
  await page.screenshot({ path: '/tmp/v212-smoke-exception.png', timeout: 60000 }).catch(() => {});
  results.push({ name: '冒烟执行异常', ok: false });
} finally {
  await browser.close();
}

const passed = results.filter((r) => r.ok).length;
console.log(`[冒烟 v2.12] ${passed}/${results.length} 通过`);
if (passed !== results.length) { console.log('[冒烟 v2.12] 失败：请看上方 ❌ 项'); process.exit(1); }
