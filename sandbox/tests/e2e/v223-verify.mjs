/* v2.23 新入口浏览器实测（桌面端 twin-repo/twin.html，8899）：
 * ① 会员二期：会员运营页「久没来的老会员」卡 + 三档召回按钮 + 店群卡，
 *    点金卡档召回真办（扣现金、召回期开窗）。
 * ② 加盟深度背调：注入已做基础背调的候选人，行内「请第三方细查」入口
 *    可达，点按真扣 ¥12,000 进查证中、到期日 = 今天 + 5。
 * ③ 新牌子复制开店：走立项→试点→评审→筹备→首店开业，注入首店开满
 *    30 天达线状态，近况卡门槛明细 + 「再开一家」入口，点按真开第 2 家并入。
 * 全程零 pageerror/console error（已知图层噪音除外）。
 * 用法：先起服务 cd ~/workspace/twin-repo && python3 -m http.server 8899
 *       再跑 cd ~/workspace/game-dev/sandbox && node tests/e2e/v223-verify.mjs */
import { chromium } from 'playwright';

const URL = process.env.TWIN_URL || process.argv[2] || 'http://127.0.0.1:8899/twin.html';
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
page.on('pageerror', (e) => pageErrors.push((e.stack || e.message).slice(0, 600)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN.test(m.text())) { benign++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
page.on('dialog', async (d) => { await d.accept(); });

await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(6000);
await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(8000);
await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); else if (typeof SIM !== 'undefined') SIM.speed = 0; }).catch(() => {});

const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null));
check('版本 v2.23', ver === 'v2.23', String(ver));
const settingsVer = await page.evaluate(() => {
  const d = document.createElement('div');
  try { secSettings(d); } catch (e) { return 'ERR:' + e.message; }
  const m = d.innerHTML.match(/游戏版本<\/span><b>([^<]+)<\/b>/);
  return m ? m[1] : null;
});
check('设置页版本 v2.23', settingsVer === 'v2.23', String(settingsVer));

// 新鲜开局主界面截图（注入任何状态之前）
await page.screenshot({ path: '/home/hatch/workspace/v223-live-main.png' });
check('主界面截图落盘', true, '/home/hatch/workspace/v223-live-main.png');

// ① 会员二期：卡片渲染 + 点召回真办
const memb = await page.evaluate(() => {
  const out = {};
  try {
    GAME.state.money.cash = 5000000;
    const d = document.createElement('div');
    d.id = 'v223Memb';
    document.body.appendChild(d);
    memberCenterHome(d);
    out.hasCard = d.innerHTML.includes('久没来的老会员');
    out.hasGroup = d.innerHTML.includes('各店的会员群');
    out.recallBtns = d.querySelectorAll('[data-memb-recall]').length;
    out.groupBtns = d.querySelectorAll('[data-memb-group-act]').length;
    out.bands = GAME.sel.memberSleepBands();
    out.cash0 = GAME.state.money.cash;
    out.runs0 = memberState().recall ? memberState().recall.runs : 0;
    const btn = d.querySelector('[data-memb-recall="gold"]');
    out.btnText = btn ? btn.textContent.trim() : null;
    if (btn) btn.click();
    out.cash1 = GAME.state.money.cash;
    out.runs1 = memberState().recall.runs;
    const camp = memberState().recallCampaigns.filter(c => c.state === 'open')[0];
    out.camp = camp ? { targeted: camp.targeted, settleDay: camp.settleDay, scope: camp.scope } : null;
    out.day = GAME.state.time.day;
    out.cardAfter = d.innerHTML.includes('回店券有效期');
  } catch (e) { out.err = e.message; }
  return out;
});
console.log('  memb:', JSON.stringify(memb));
check('会员页「久没来的老会员」卡 + 店群卡渲染', memb.hasCard && memb.hasGroup && memb.recallBtns === 3 && memb.groupBtns === 3,
  memb.bands ? `可召回 ${memb.bands.recallable} 人` : (memb.err || ''));
check('点召回真办：扣现金、召回期开窗', memb.runs1 === (memb.runs0 || 0) + 1 && memb.cash1 < memb.cash0 && !!memb.camp,
  memb.camp ? `找 ${memb.camp.targeted} 人，现金Δ${memb.cash1 - memb.cash0}，到第 ${memb.camp.settleDay} 天结算` : (memb.err || ''));

// ② 加盟深度背调：注入已基础背调候选人，入口可达 + 点按真扣
const fr = await page.evaluate(() => {
  const out = {};
  try {
    const st = franchiseState();
    st.enabled = true; st.filed = true; st.openDay = GAME.state.time.day - 30;
    const c = {
      id: 'FRC-V223', quotaId: 'FRQ-V223', name: '实测候选人', city: '广州', zone: '天河',
      funds: 2000000, exp: 60, local: 60, discipline: 70,
      hidden: { riskAppetite: 50, honesty: 70 },
      checked: 1, checkNote: '基础核验已过', interviewGrade: '', disclose: '如实',
      deepState: '', deepStartDay: 0, deepDueDay: 0, deepReport: null,
      state: '待面谈', siteScore: 80, siteAttempts: 0,
    };
    st.candidates = st.candidates.filter(x => x.id !== c.id);
    st.candidates.push(c);
    const d = document.createElement('div');
    d.id = 'v223Fr';
    document.body.appendChild(d);
    franchiseCenterHome(d);
    out.hasEntry = d.innerHTML.includes('请第三方细查');
    const btn = d.querySelector('[data-fr-act="deepCheck"][data-fr-id="FRC-V223"]');
    out.btnFound = !!btn;
    out.cash0 = GAME.state.money.cash;
    out.day = GAME.state.time.day;
    if (btn) btn.click();
    out.cash1 = GAME.state.money.cash;
    const c2 = franchiseState().candidates.find(x => x.id === 'FRC-V223');
    out.deepState = c2.deepState;
    out.deepDueDay = c2.deepDueDay;
    out.cardAfter = d.innerHTML.includes('第三方细查中');
    const sign = GAME.mut.franchise.signContract('FRC-V223');
    out.signBlocked = !!(sign && !sign.ok && /细查报告还没到/.test(sign.reason || ''));
  } catch (e) { out.err = e.message; }
  return out;
});
console.log('  fr:', JSON.stringify(fr));
check('加盟候选人「请第三方细查」入口可达', fr.hasEntry && fr.btnFound, fr.err || '');
check('点细查真扣 ¥12,000 进查证中、5 天出报告', fr.cash1 === fr.cash0 - 12000 && fr.deepState === '查证中' && fr.deepDueDay === fr.day + 5 && fr.cardAfter,
  `现金Δ${fr.cash1 - fr.cash0}，到期日 ${fr.deepDueDay}（今天 ${fr.day}）`);
check('查证中不可签约', fr.signBlocked === true);

// ③ 新牌子复制开店：首店开业后注入开满 30 天达线，近况卡入口 + 点按真开
const brand = await page.evaluate(() => {
  const out = {};
  try {
    GAME.state.money.cash = 5000000;
    const head = GAME.mut.brands.headCandidates(20)[0];
    const host = GAME.state.stores.list.find(s => s.city === '广州') || GAME.state.stores.list[0];
    const r = GAME.mut.brands.propose({ kind: '茶饮', name: '青禾茶饮', hostStoreId: host.id, headEmpId: head.id, budget: 60000 });
    out.proposeOk = !!(r && r.ok);
    const id = r.brand.id;
    out.brandId = id;
    GAME.mut.brands.approveSeed(id);
    GAME.mut.brands.startPilot(id, host.id);
    for (let i = 0; i < 21; i++) GAME.mut.brands.pilotRecord(id, { day: 214 + i, orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 });
    GAME.mut.brands.pilotVerdict(id);
    GAME.mut.brands.promoteStage(id, 'first');
    const b = GAME.sel.brandById(id);
    b.firstStore.status = '待选址开业'; // 筹备期满（日推进到期逻辑已由单元测试覆盖）
    const sites = GAME.sel.brandFirstStoreSites(id);
    const open = GAME.mut.brands.openFirstStore(id, sites[0].siteId);
    out.firstOpenOk = !!(open && open.ok);
    // 未满 30 天：门槛明细明示还差天数，近况卡无「再开一家」按钮
    out.gateEarly = GAME.sel.brandCopyGate(id);
    const d = document.createElement('div');
    d.id = 'v223Brand';
    document.body.appendChild(d);
    brandsCenterHome(d);
    out.earlyNoBtn = !d.querySelector('[data-brand-act="open-copy"]');
    out.earlyLines = d.innerHTML.includes('还差 30 天');
    // 注入首店开满 30 天且健康/评分达线
    const day = GAME.state.time.day;
    b.firstStore.openDay = day - 30;
    GAME.state.stores.list.filter(s => s.brandId === id).forEach(s => { s.openDay = day - 30; s.health = 90; s.rating = 4.6; });
    out.gate = GAME.sel.brandCopyGate(id);
    out.sites = GAME.sel.brandCopySites(id).length;
    brandsCenterHome(d);
    out.cardGateLine = d.innerHTML.includes('可以再开一家');
    out.cardSites = d.innerHTML.includes('能选的点位');
    const btn = d.querySelector('[data-brand-act="open-copy"]');
    out.btnFound = !!btn;
    out.total0 = GAME.state.stores.total;
    out.list0 = GAME.state.stores.list.length;
    out.cash0 = GAME.state.money.cash;
    if (btn) btn.click();
    out.totalDelta = GAME.state.stores.total - out.total0;
    out.listDelta = GAME.state.stores.list.length - out.list0;
    out.cashDelta = GAME.state.money.cash - out.cash0;
    const b2 = GAME.sel.brandById(id);
    out.stage = b2.stage;
    out.copyCount = (b2.copyStores || []).length;
    const ns = GAME.state.stores.list[GAME.state.stores.list.length - 1];
    out.newStore = ns ? { name: ns.name, city: ns.city, brandId: ns.brandId } : null;
    out.cardAfter = d.innerHTML.includes('第 2 家店在');
  } catch (e) { out.err = e.message; }
  return out;
});
console.log('  brand:', JSON.stringify(brand));
check('首店未满 30 天门槛明细明示、无假按钮', brand.firstOpenOk && brand.gateEarly && !brand.gateEarly.ok && brand.gateEarly.daysLeft === 30 && brand.earlyNoBtn && brand.earlyLines,
  brand.err || (brand.gateEarly ? brand.gateEarly.lines.join(' ') : ''));
check('达线后近况卡门槛明细 +「再开一家」入口', brand.gate && brand.gate.ok && brand.sites === 3 && brand.cardGateLine && brand.cardSites && brand.btnFound,
  brand.gate ? `健康 ${brand.gate.health} 评分 ${brand.gate.rating} 点位 ${brand.sites} 个` : (brand.err || ''));
check('点「再开一家」真开第 2 家并入经营', brand.totalDelta === 1 && brand.listDelta === 1 && brand.stage === 'replicate' && brand.copyCount === 1 && brand.cardAfter,
  brand.newStore ? `${brand.newStore.name}（${brand.newStore.city}）现金Δ${brand.cashDelta}` : (brand.err || ''));

check('零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
check('零 console error', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

const pass = results.filter(r => r.ok).length;
console.log(`\nv223-verify: ${pass}/${results.length} 通过（benign 图层噪音 ${benign} 条）`);
await browser.close();
process.exit(pass === results.length ? 0 : 1);
