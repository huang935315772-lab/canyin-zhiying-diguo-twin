/* 页眉修复验证：总部页眉 = 行无疆总部 / 13 大中心 / 空（无「总部管理」）；副标题禁令其余项（工作台副标题/情景模拟脚注/部门设置/系统设置副标题）。
 * 用法：node fix-subtitle-check.mjs（需 8896/8897 服务在跑） */
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:8896/twin.html';
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

function check(name, ok, detail = '') {
  results.push({ name, ok });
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

const txt = sel => page.evaluate(s => (document.querySelector(s) || {}).textContent || '', sel);
const bodyTxt = () => page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText || '');
const clickTab = label => page.evaluate(l => {
  const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === l);
  if (!b) return false; b.click(); return true;
}, label);

try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  check('页面加载完成', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));

  // 总部管理总览：副标题 + 面包屑
  await page.evaluate(() => document.querySelectorAll('#rail button')[3].click());
  await page.waitForTimeout(3000);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const title = await txt('#sheetTitle');
  const sub = await txt('#sheetSub');
  const crumb = await txt('#sheetCrumb');
  check('总部总览页眉标题 = 行无疆总部（无「总部管理」）', title === '行无疆总部', JSON.stringify(title));
  check('总部总览副标题 = 13 大中心', sub === '13 大中心', JSON.stringify(sub));
  check('面包屑为空', crumb === '', JSON.stringify(crumb));
  await page.screenshot({ path: '../ui-framework/desktop-shots/81-fix-hq-header.png', timeout: 60000 });
  console.log('     截图：../ui-framework/desktop-shots/81-fix-hq-header.png');

  // 部门工作台：点第一行（CEO 办公室），副标题应仅为部门名
  await page.evaluate(() => document.querySelector('#deptTbl .tabulator-row').click());
  await page.waitForTimeout(1500);
  const wbSub = await txt('#sheetSub');
  check('工作台副标题 = CEO 办公室（无「独立工作台」）', wbSub === 'CEO 办公室', JSON.stringify(wbSub));

  // 审批中心页签
  await page.evaluate(() => document.querySelectorAll('#rail button')[3].click());
  await page.waitForTimeout(2500);
  check('切到审批中心页签', await clickTab('审批中心'));
  await page.waitForTimeout(2000);
  const apTitle = await txt('#sheetTitle');
  const apSub = await txt('#sheetSub');
  const apCrumb = await txt('#sheetCrumb');
  check('审批页签页眉 = 行无疆总部 / 13 大中心 / 空', apTitle === '行无疆总部' && apSub === '13 大中心' && apCrumb === '', JSON.stringify([apTitle, apSub, apCrumb]));

  // 组织架构 / 跨部门系统页签：页眉覆盖每次都生效
  check('切到组织架构页签', await clickTab('组织架构'));
  await page.waitForTimeout(1500);
  check('组织架构页签页眉 = 行无疆总部 / 13 大中心 / 空', (await txt('#sheetTitle')) === '行无疆总部' && (await txt('#sheetSub')) === '13 大中心' && (await txt('#sheetCrumb')) === '');
  check('切到跨部门系统页签', await clickTab('跨部门系统'));
  await page.waitForTimeout(1500);
  check('跨部门系统页签页眉 = 行无疆总部 / 13 大中心 / 空', (await txt('#sheetTitle')) === '行无疆总部' && (await txt('#sheetSub')) === '13 大中心' && (await txt('#sheetCrumb')) === '');

  // 战略数据中心工作台：企业估值行 + 情景模拟脚注
  await clickTab('总部总览');
  await page.waitForTimeout(2500);
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.evaluate(() => document.querySelectorAll('#deptTbl .tabulator-row')[11].click());
  await page.waitForTimeout(2000);
  const strBody = await bodyTxt();
  // 工作台首页只渲染第一个模块（经营情景模拟），企业估值在第二个模块「市场与预测」里，需先点开
  const modClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody button')].find(x => x.textContent.trim() === '市场与预测');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1500);
  const strBody2 = await bodyTxt();
  check('战略工作台含「企业估值」且无「内部模型」', modClicked && strBody2.includes('企业估值') && !strBody2.includes('内部模型'));
  check('情景模拟脚注已改（无「模型口径」）', strBody.includes('按当前趋势推算的结果，仅供参考。') && !strBody.includes('模型口径'));

  // 部门设置导航：工作台皮肤 → 界面配色
  const setClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetBody button')].find(x => x.textContent.trim() === '部门设置');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1500);
  const setBody = await bodyTxt();
  check('部门设置含「界面配色」且无「工作台皮肤/指挥中心深色」', setClicked && setBody.includes('界面配色') && !setBody.includes('工作台皮肤') && !setBody.includes('指挥中心深色'));

  // 系统设置：副标题已清空
  await page.evaluate(() => document.querySelectorAll('#rail button')[8].click());
  await page.waitForTimeout(1500);
  const sysSub = await txt('#sheetSub');
  check('系统设置副标题为空（无「偏好与系统」）', sysSub === '', JSON.stringify(sysSub));

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 3).join(' | ') : '');
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.length ? consoleErrors.slice(0, 3).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 执行异常：' + e.message.slice(0, 300));
  results.push({ name: '执行异常', ok: false });
} finally {
  await browser.close();
}
const passed = results.filter(r => r.ok).length;
console.log(`[副标题验证] ${passed}/${results.length} 通过`);
if (passed !== results.length) process.exit(1);
