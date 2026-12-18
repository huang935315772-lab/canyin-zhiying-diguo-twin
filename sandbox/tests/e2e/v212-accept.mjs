/* v2.12 独立浏览器验收：跑 twin-repo/twin.html（8898）或 v2.11 归档 harness（8899）。
 * 用法：node /tmp/v212-accept.mjs <url> <label> [--shot <path>]
 * 只读核查 + 内存内点击，不改源码、不保存到磁盘（除手动保存 toast 步骤会写 localStorage，
 * 那是浏览器内存型测试档，不影响仓库文件）。 */
import { chromium } from 'playwright';

const URL = process.argv[2];
const LABEL = process.argv[3] || 'run';
const shotIdx = process.argv.indexOf('--shot');
const SHOT = shotIdx >= 0 ? process.argv[shotIdx + 1] : null;

const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
const errBefore = () => pageErrors.length + consoleErrors.length;

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 200));
});

try {
  console.log(`[验收 ${LABEL}] 加载 ${URL}`);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null));
  check('版本 TWIN_GAME_VERSION', ver === 'v2.12' || ver === 'v2.11', String(ver));
  const boot = await page.evaluate(() => ({
    cash: (document.querySelector('#stCash') || {}).textContent || '',
    canvas: document.querySelectorAll('canvas').length,
    cityreal: typeof CITYREAL !== 'undefined',
    mapCanvas: !!document.querySelector('.maplibregl-canvas'),
  }));
  check('首屏：顶栏现金牌 + 地图 canvas', boot.cash.includes('¥') && boot.canvas > 0, JSON.stringify(boot));

  // —— 总部管理入口 ——
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForTimeout(3000);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const firstRow = await page.evaluate(() => {
    const r = document.querySelector('#deptTbl .tabulator-row');
    return r ? r.innerText.slice(0, 80) : '';
  });
  check('总部管理：总览表渲染', firstRow.length > 0, '首行：' + firstRow.replace(/\n/g, ' | '));
  await page.evaluate(() => document.querySelector('#deptTbl .tabulator-row').click());
  await page.waitForTimeout(1500);
  const wb = await page.evaluate(() => ({
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
    body: (document.querySelector('#sheetBody') || {}).innerText || '',
  }));
  check('部门工作台：点总览首行进入工作台', wb.body.includes('部门工作台'), '副标题：' + wb.sub);

  // —— CEO 经营指挥中枢 ——
  const ceoNav = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody button, #sheetBody a, #sheetTabs button')]
      .find(x => x.textContent.trim() === 'CEO 经营指挥中枢');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  check('CEO 指挥中枢：工作台导航可点达', ceoNav);
  const ceo = await page.evaluate(() => ({
    borrow20: !!document.querySelector('#ceoBorrow20'),
    borrow50: !!document.querySelector('#ceoBorrow50'),
    repay20: !!document.querySelector('#ceoRepay20'),
    finalOk: document.querySelectorAll('[data-ceo-ok]').length,
    finalNo: document.querySelectorAll('[data-ceo-no]').length,
    sup: document.querySelectorAll('[data-ceo-sup]').length,
    dirSend: !!document.querySelector('#ceoDirSend'),
    dirTxt: !!document.querySelector('#ceoDirTxt'),
    execView: (document.querySelector('#sheetBody') || {}).innerText.includes('14 大中心执行力透视'),
  }));
  check('CEO 六项控件齐全（授信×2/提前还贷/终审/督办/指令派发）',
    ceo.borrow20 && ceo.borrow50 && ceo.repay20 && ceo.finalOk > 0 && ceo.sup > 0 && ceo.dirSend,
    JSON.stringify(ceo));
  if (SHOT) await page.screenshot({ path: SHOT, timeout: 60000 }).catch(e => console.log('截图失败：' + e.message));

  // 逐项点击（内存内操作，无报错即过）
  const clickNoErr = async (name, fn) => {
    const before = errBefore();
    await page.evaluate(fn);
    await page.waitForTimeout(900);
    const after = errBefore();
    check(name, after === before, after > before ? '新增错误：' + [...pageErrors, ...consoleErrors].slice(before).join(' | ') : '');
  };
  await clickNoErr('CEO 授信放款 +¥20万 可点无报错', () => document.querySelector('#ceoBorrow20').click());
  const capMsg = await page.evaluate(() => (document.querySelector('#ceoCapMsg') || {}).textContent || '');
  check('授信放款后提示文案', capMsg.includes('授信放款'), capMsg.slice(0, 60));
  await clickNoErr('CEO 提前还贷 ¥20万 可点无报错', () => document.querySelector('#ceoRepay20').click());
  const hasOk = await page.evaluate(() => !!document.querySelector('[data-ceo-ok]'));
  if (hasOk) await clickNoErr('CEO 终审批准 可点无报错', () => document.querySelector('[data-ceo-ok]').click());
  else check('CEO 终审批准 可点无报错', false, '当前无待终审单据（data-ceo-ok 不存在）');
  const hasSup = await page.evaluate(() => !!document.querySelector('[data-ceo-sup]'));
  if (hasSup) await clickNoErr('CEO 督办 可点无报错', () => document.querySelector('[data-ceo-sup]').click());
  else check('CEO 督办 可点无报错', false, '当前无红线预警（data-ceo-sup 不存在）');
  await clickNoErr('CEO 指令派发 可点无报错', () => {
    const t = document.querySelector('#ceoDirTxt'); if (t) t.value = '验收测试指令';
    document.querySelector('#ceoDirSend').click();
  });

  // —— 执行力透视：部门行点击落点（回归核对） ——
  const dp = await page.evaluate(() => {
    const tr = document.querySelector('[data-ceo-dp]');
    if (!tr) return null;
    const id = tr.dataset.ceoDp;
    tr.click();
    return id;
  });
  await page.waitForTimeout(1500);
  const landing = await page.evaluate(() => ({
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    sub: (document.querySelector('#sheetSub') || {}).textContent || '',
    hasWb: (document.querySelector('#sheetBody') || {}).innerText.includes('部门工作台'),
    head: ((document.querySelector('#sheetBody') || {}).innerText || '').slice(0, 150).replace(/\n/g, ' | '),
  }));
  check('执行力透视：点击部门行有落点', !!dp, `点击部门=${dp} 落点 title=${landing.title} sub=${landing.sub} 工作台=${landing.hasWb} | ${landing.head}`);
  console.log(`[落点 ${LABEL}] dept=${dp} title=${landing.title} sub=${landing.sub} hasWorkbench=${landing.hasWb}`);

  // —— 人才管理入口 ——
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await page.waitForTimeout(1500);
  const hr = await page.evaluate(() => ({
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    len: (document.querySelector('#sheetBody') || {}).innerText.length || 0,
  }));
  check('人才管理：入口点开无白屏', hr.len > 50, `${hr.title} ${hr.len}字`);

  // —— 跨部门系统 8 卡片 ——
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForTimeout(2000);
  const crossTab = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '跨部门系统');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  const cross = await page.evaluate(() => ({
    cards: document.querySelectorAll('.miniCard').length,
    names: [...document.querySelectorAll('.miniCard')].map(c => (c.innerText.split('\n')[0] || '')).join('、'),
    len: (document.querySelector('#sheetBody') || {}).innerText.length || 0,
  }));
  check('跨部门系统：8 卡片渲染无白屏', crossTab && cross.cards === 8, `卡片=${cross.cards} ${cross.names}`);
  const sysOk = await page.evaluate(() => {
    const b = document.querySelector('[data-sys="meet"]') || document.querySelector('[data-sys]');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  const sysBody = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.length || 0);
  check('跨部门系统：点进一个子系统无白屏', sysOk && sysBody > 50, sysBody + '字');

  // —— 手动保存 toast ——
  await page.evaluate(() => document.querySelector('#btnSave').click());
  await page.waitForTimeout(800);
  const toast = await page.evaluate(() => (document.querySelector('#sheetToast') || {}).textContent || '');
  check('手动保存 toast 显示版本', toast.includes('· v2.12') || toast.includes('· v2.11'), toast.slice(0, 80));

  // —— 设置页版本 ——
  await page.evaluate(() => document.querySelector('#rail button[data-k="settings"]').click());
  await page.waitForTimeout(1500);
  const st = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
  const m = st.match(/游戏版本\s*\n?\s*(v[\d.]+)/);
  check('设置页游戏版本', !!m, m ? m[1] : st.slice(0, 120).replace(/\n/g, ' | '));

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 验收执行异常：' + e.message.slice(0, 300));
  results.push({ name: '验收执行异常', ok: false });
} finally {
  await browser.close();
}
const passed = results.filter(r => r.ok).length;
console.log(`[验收 ${LABEL}] ${passed}/${results.length} 通过`);
if (passed !== results.length) process.exit(1);
