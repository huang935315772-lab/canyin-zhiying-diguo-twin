/* twin.html 端到端冒烟：真实浏览器加载 → 10 个导航逐一打开 → 企业生态 → 部门工作台。
 * 全程零 pageerror、零 console error 才算通过；失败时截图留证并以非零码退出。
 * 用法：node tests/e2e/twin-smoke.mjs（需 8896/8897 服务在跑，见 test-all.sh） */
import { chromium } from 'playwright';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8896/twin.html';
const NAV = [
  ['map', '城市地图'], ['stores', '门店管理'], ['analysis', '经营分析'], ['hq', '总部管理'],
  ['supply', '供应链'], ['delivery', '配送'], ['hr', '人才管理'], ['market', '营销活动'], ['develop', '城市发展'], ['settings', '系统设置'],
];
// 总部页眉已按用户要求改为「行无疆总部」（2026-12-03），标题不再含导航标签「总部管理」
const TITLE = { hq: '行无疆总部' };
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
// 已知的无害噪音：cityreal 昼夜调色与图层创建竞态，偶发 "Cannot style non-existing layer winlights/mallglow/cars-glow"，
// 地图与功能不受影响（历史记录多次确认），不计入失败。
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
let shot = 0;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 200));
});

async function failShot(tag) {
  const p = `tests/e2e/last-failure-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
}

try {
  console.log('[冒烟] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）
  check('页面加载完成，顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));

  // 10 个导航逐一打开：按 data-k 语义键定位（左栏新增「资本市场」后纯索引会顶偏，禁用索引）
  for (let i = 0; i < NAV.length; i++) {
    const [key, label] = NAV[i];
    await page.evaluate(({ k, label }) => {
      const b = document.querySelector(`#rail button[data-k="${k}"]`)
        || [...document.querySelectorAll('#rail button')].find(x => x.textContent.includes(label));
      if (!b) throw new Error('rail button not found: ' + k);
      b.click();
    }, { k: key, label });
    await page.waitForTimeout(1500);
    if (key === 'map') {
      const closed = await page.evaluate(() => !document.querySelector('#sheetWrap').classList.contains('on'));
      check('导航「城市地图」：回到地图（面板关闭）', closed);
      continue;
    }
    const info = await page.evaluate(() => ({
      on: document.querySelector('#sheetWrap').classList.contains('on'),
      title: (document.querySelector('#sheetTitle') || {}).textContent || '',
      len: (document.querySelector('#sheetBody') || {}).innerText.length || 0,
    }));
    const ok = info.on && info.title.includes(TITLE[key] || label) && info.len > 50;
    check(`导航「${label}」：面板打开且有内容（${info.len} 字）`, ok, ok ? '' : JSON.stringify(info));
    if (!ok) await failShot('nav-' + key);
  }

  // 人才管理 → 企业生态页签（按 data-k 语义键定位）
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await page.waitForTimeout(1200);
  const ecoClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '企业生态');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  const eco = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  check('人才管理「企业生态」：动态与自主行动区渲染', ecoClicked && eco.includes('企业实时动态') && eco.includes('自主行动进行中'));

  // 总部管理 → 部门工作台（点总览表第一行）
  // 注意：无头 Chromium 下页面约 3fps，Tabulator 初始化慢，用 60s 上限等行出现
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForTimeout(3000);
  // v3.82–v3.84 新卡都在总部页摆出来（v3.85 冒烟补新卡）
  const newCards = await page.evaluate(() => {
    const ids = ['supplier382Box', 'member382Box', 'ingredient382Box',
      'chain383aBox', 'chain383bBox', 'asset383Box',
      'chain384aBox', 'chain384bBox', 'asset384Box'];
    return ids.map(id => {
      const e = document.getElementById(id);
      return id + ':' + (e ? (e.textContent || '').trim().length : -1);
    });
  });
  check('总部新卡 v3.82–v3.84 九卡齐备有内容',
    newCards.every(x => Number(x.split(':')[1]) > 50), newCards.join(' '));
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  // Tabulator 行用 Playwright 真实点击会卡在动作检查上（虚拟 DOM 重渲染），改用 DOM click 走 #deptTbl 的委托监听（项目既定做法）
  await page.evaluate(() => document.querySelector('#deptTbl .tabulator-row').click());
  await page.waitForTimeout(1500);
  const wb = await page.evaluate(() => ({
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
    body: (document.querySelector('#sheetBody') || {}).innerText || '',
  }));
  // 副标题已按文案禁令改为仅部门名（2026-12-03，不再带「独立工作台」）；工作台身份由导航首项「部门工作台」表明
  check('部门工作台：点总览行进入工作台', wb.sub && !wb.sub.includes('工作台') && wb.body.includes('部门工作台'), wb.sub);

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 冒烟执行异常：' + e.message.slice(0, 300));
  await failShot('exception');
  results.push({ name: '冒烟执行异常', ok: false });
} finally {
  await browser.close();
}

const passed = results.filter(r => r.ok).length;
console.log(`[冒烟] ${passed}/${results.length} 通过`);
if (passed !== results.length) { console.log('[冒烟] 失败：请看上方 ❌ 项与截图'); process.exit(1); }
