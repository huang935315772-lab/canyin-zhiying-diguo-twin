/* v2.19 新入口浏览器实测（桌面端 twin-repo/twin.html，8898）：
 * ① 会员运营页点「办一期入会活动」走完 confirm，断言现金 -30000、会员 +1200
 * ② 加盟：状态注入开放后开一期招商，候选人行出现管线按钮，点背调状态真变
 * ③ 平台：签约后发一期满减活动，断言扣费与活动状态
 * 用法：cd sandbox && node tests/e2e/v219-verify.mjs
 * 截图存 ~/workspace/v219-test-*.png；全程零 pageerror/console error（已知图层噪音除外）。 */
import { chromium } from 'playwright';

const URL = process.env.TWIN_URL || 'http://127.0.0.1:8898/twin.html';
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benign = 0;
const BENIGN = /Cannot style non-existing layer/;
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 300)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN.test(m.text())) { benign++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
let dialogMsg = '';
page.on('dialog', async (d) => { dialogMsg = d.message(); await d.accept(); });

const cash = () => page.evaluate(() => GAME.state.money.cash);
async function gotoDeptMod(deptName, modTitle) {
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await page.waitForFunction(() => document.querySelectorAll('#deptTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const clicked = await page.evaluate((name) => {
    const row = [...document.querySelectorAll('#deptTbl .tabulator-row')].find((r) => r.innerText.includes(name));
    if (!row) return false;
    row.click();
    return true;
  }, deptName);
  if (!clicked) throw new Error('部门行未找到: ' + deptName);
  await page.waitForTimeout(1500);
  const modClicked = await page.evaluate((t) => {
    const b = [...document.querySelectorAll('#sheetBody [data-mod], #sheetBody [data-dlvmod]')].find((x) => x.textContent.trim() === t);
    if (!b) return false;
    b.click();
    return true;
  }, modTitle);
  if (!modClicked) throw new Error('模块按钮未找到: ' + modTitle);
  await page.waitForTimeout(1500);
}

try {
  console.log('[v219] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(10000);
  await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); else if (typeof SIM !== 'undefined') SIM.speed = 0; });
  check('版本 v2.19', (await page.evaluate(() => typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null)) === 'v2.19');

  // ① 会员入会活动
  await gotoDeptMod('品牌营销中心', '会员运营');
  const m0 = await page.evaluate(() => ({ cash: GAME.state.money.cash, total: memberState().total }));
  const hasBtn = await page.evaluate(() => !!document.querySelector('[data-memb-act="enroll"]'));
  check('① 会员运营页有「办一期入会活动」按钮', hasBtn);
  await page.evaluate(() => document.querySelector('[data-memb-act="enroll"]').click());
  await page.waitForTimeout(1200);
  const m1 = await page.evaluate(() => ({ cash: GAME.state.money.cash, total: memberState().total }));
  check('① confirm 弹窗出现且文案含费用/人数', dialogMsg.includes('办一期入会活动') && dialogMsg.includes('30,000'), dialogMsg.replace(/\n/g, ' / ').slice(0, 120));
  check('① 现金 -30000', m1.cash - m0.cash === -30000, `${m0.cash} → ${m1.cash} (Δ${m1.cash - m0.cash})`);
  check('① 会员 +1200', m1.total - m0.total === 1200, `${m0.total} → ${m1.total} (Δ${m1.total - m0.total})`);
  await page.screenshot({ path: '/home/hatch/workspace/v219-test-member.png', timeout: 60000 });

  // ② 加盟管线
  await gotoDeptMod('战略数据中心', '加盟事业');
  const frBefore = await page.evaluate(() => {
    const st = franchiseState();
    return { enabled: st.enabled, openState: st.openState, gates: frGates('广州').map((g) => g.label + ':' + (g.ok ? '过' : '未过')) };
  });
  console.log('  [加盟注入前] ' + JSON.stringify(frBefore));
  await page.evaluate(() => {
    const st = franchiseState();
    st.enabled = true; st.openDay = frDay(); st.openState = ''; st.filed = true; st.filedDay = frDay();
    // 新鲜开局广州无中央厨房供货、口碑未达门槛（注入前 gates 已记录），
    // 招商函数还会复查厨房覆盖，故同 v219-franchise 单测桩法注入覆盖口。
    GAME.sel.kitchenCoverage = function () { return { id: 'K-GZ', city: '广州' }; };
  });
  await gotoDeptMod('战略数据中心', '加盟事业');
  const hasQuota = await page.evaluate(() => !!document.querySelector('#frQuotaBtn'));
  check('② 开放后出现「开一期招商（广州）」', hasQuota);
  await page.evaluate(() => document.querySelector('#frQuotaBtn').click());
  await page.waitForTimeout(1200);
  const cand = await page.evaluate(() => {
    const st = franchiseState();
    const btns = [...document.querySelectorAll('[data-fr-act]')].map((b) => b.getAttribute('data-fr-act') + ':' + b.textContent.trim());
    return { n: st.candidates.length, first: st.candidates[0] ? { id: st.candidates[0].id, checked: st.candidates[0].checked, grade: st.candidates[0].interviewGrade } : null, btns: btns.slice(0, 8) };
  });
  check('② 招商后候选人出现且行内有管线按钮', cand.n > 0 && cand.btns.length > 0, `候选 ${cand.n} 人，按钮 ${JSON.stringify(cand.btns)}`);
  const cashBeforeCheck = await cash();
  await page.evaluate((id) => document.querySelector(`[data-fr-act="check"][data-fr-id="${id}"]`).click(), cand.first.id);
  await page.waitForTimeout(1200);
  const afterCheck = await page.evaluate((id) => {
    const c = franchiseState().candidates.find((x) => x.id === id);
    return { checked: c.checked, note: c.checkNote, cash: GAME.state.money.cash };
  }, cand.first.id);
  check('② 点背调后状态真变（checked 0→1 且有核验结论）', cand.first.checked === 0 && afterCheck.checked === 1 && !!afterCheck.note, JSON.stringify(afterCheck));
  check('② 背调扣费', afterCheck.cash < cashBeforeCheck, `${cashBeforeCheck} → ${afterCheck.cash} (Δ${afterCheck.cash - cashBeforeCheck})`);
  // 再点一步面谈
  await page.evaluate((id) => document.querySelector(`[data-fr-act="interview"][data-fr-id="${id}"]`).click(), cand.first.id);
  await page.waitForTimeout(1200);
  const grade = await page.evaluate((id) => franchiseState().candidates.find((x) => x.id === id).interviewGrade, cand.first.id);
  check('② 点面谈后评级落档', !!grade, '评级 ' + grade);
  await page.screenshot({ path: '/home/hatch/workspace/v219-test-franchise.png', timeout: 60000 });

  // ③ 平台签约 + 满减活动
  await gotoDeptMod('配送管理中心', '平台运营');
  const hasSign = await page.evaluate(() => !!document.querySelector('[data-platsign="meituan"]'));
  check('③ 平台页有美团「谈入驻」按钮', hasSign);
  await page.evaluate(() => document.querySelector('[data-platsign="meituan"]').click());
  await page.waitForTimeout(1200);
  const signed = await page.evaluate(() => {
    const c = platActiveContract('meituan');
    return { ok: !!c && c.status === '生效', commission: c ? c.commission : null, campCost: platCampaignCost('meituan', 'manjian'), cash: GAME.state.money.cash };
  });
  check('③ 签约后合同生效', signed.ok, JSON.stringify(signed));
  const hasCamp = await page.evaluate(() => !!document.querySelector('[data-platcamp="meituan:manjian"]'));
  check('③ 签约后出现满减活动按钮', hasCamp);
  await page.evaluate(() => document.querySelector('[data-platcamp="meituan:manjian"]').click());
  await page.waitForTimeout(1200);
  const camp = await page.evaluate(() => {
    const a = platActiveCampaign('meituan', platDay());
    return { cash: GAME.state.money.cash, label: a ? a.label : null, endDay: a ? a.endDay : null, day: platDay() };
  });
  check('③ 满减活动扣费 = 预算', camp.cash - signed.cash === -signed.campCost, `${signed.cash} → ${camp.cash} (Δ${camp.cash - signed.cash}，预算 ${signed.campCost})`);
  check('③ 活动状态生效中', !!camp.label && camp.endDay >= camp.day, JSON.stringify(camp));
  await page.screenshot({ path: '/home/hatch/workspace/v219-test-platform.png', timeout: 60000 });

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  check('全程零 console error', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | ') + (benign ? `（过滤已知图层噪音 ${benign} 条）` : ''));
} catch (e) {
  console.log('  ❌ 执行异常：' + e.message.slice(0, 400));
  results.push({ name: '执行异常', ok: false });
  await page.screenshot({ path: '/home/hatch/workspace/v219-test-exception.png', timeout: 60000 }).catch(() => {});
} finally {
  await page.evaluate(() => localStorage.clear()).catch(() => {});
  await browser.close();
}
const passed = results.filter((r) => r.ok).length;
console.log(`[v219-verify] ${passed}/${results.length} 通过`);
process.exit(passed === results.length ? 0 : 1);
