/* v2.25 新入口浏览器实测（桌面端 twin-repo/twin.html，8899）：
 * ① 收购出价谈判入口：转让市场「报价谈判」点通，谈判单生成（对方点头/还价）。
 * ② 会员运营页「高峰给会员留位」卡：三档按钮渲染，点一档真开办（扣 ¥1,200）。
 * ③ 加盟细查送审：候选人「请第三方细查」点通→法务审批中、零扣费；
 *    法务工作台待审单与批/驳按钮可达。
 * ④ 版本 v2.25、设置页版本、保存 toast「· v2.25」、主界面截图。
 * 全程零 pageerror/console error（已知图层噪音除外）。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v225-verify.mjs */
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
await page.waitForTimeout(9000);
await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); else if (typeof SIM !== 'undefined') SIM.speed = 0; }).catch(() => {});

const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null));
check('版本 v2.25', ver === 'v2.25', String(ver));
const mapOk = await page.evaluate(() => !!document.querySelector('canvas'));
check('地图画布加载', mapOk);
const settingsVer = await page.evaluate(() => {
  const d = document.createElement('div');
  try { secSettings(d); } catch (e) { return 'ERR:' + e.message; }
  const m = d.innerHTML.match(/游戏版本<\/span><b>([^<]+)<\/b>/);
  return m ? m[1] : null;
});
check('设置页版本 v2.25', settingsVer === 'v2.25', String(settingsVer));

await page.screenshot({ path: '/home/hatch/workspace/v225-live-main.png' });
check('主界面截图落盘', true, '/home/hatch/workspace/v225-live-main.png');

for (let i = 0; i < 25; i++) {
  const has = await page.evaluate(() => !!document.querySelector('.imm-overlay'));
  if (!has) break;
  await page.evaluate(() => {
    const snooze = document.querySelector('[data-imm-snooze]');
    const opt = document.querySelector('.imm-opt');
    if (snooze) snooze.click(); else if (opt) opt.click();
  });
  await page.waitForTimeout(900);
}
await page.waitForTimeout(1600);
const saveToast = await page.evaluate(() => {
  try {
    const r = twinSaveManual();
    const el = document.querySelector('#sheetToast');
    return { ok: !!(r && r.ok), text: el ? el.textContent : '' };
  } catch (e) { return { err: e.message }; }
});
console.log('  saveToast:', JSON.stringify(saveToast));
check('保存 toast 带「· v2.25」', saveToast.ok && saveToast.text.includes('· v2.25'), saveToast.text || saveToast.err || '');

// ② 会员留位卡 + 点一档真开办
const memb = await page.evaluate(() => {
  const out = {};
  try {
    GAME.state.money.cash = 5000000;
    const cash0 = GAME.state.money.cash;
    const d = document.createElement('div');
    d.id = 'v225Memb';
    document.body.appendChild(d);
    memberCenterHome(d);
    out.hasSeatCard = d.innerHTML.includes('高峰给会员留位');
    const btns = [...d.querySelectorAll('[data-memb-seat]')];
    out.seatBtns = btns.map(b => b.dataset.membSeat + ':' + b.textContent.trim()).join('/');
    const target = btns.find(b => b.dataset.membSeat !== 'off');
    if (target) target.click();
    out.cashDelta = GAME.state.money.cash - cash0;
    out.seatState = JSON.stringify(memberState().exclusive).slice(0, 200);
    out.afterHasCard = d.innerHTML.includes('高峰给会员留位');
  } catch (e) { out.err = e.message + ' ' + (e.stack || '').slice(0, 300); }
  return out;
});
console.log('  memb:', JSON.stringify(memb));
check('会员页「高峰给会员留位」卡渲染', memb.hasSeatCard && memb.afterHasCard, memb.seatBtns || memb.err || '');
check('点档真开办扣 ¥1,200', memb.cashDelta === -1200, 'cashDelta=' + memb.cashDelta);

// ① 收购报价谈判入口点通
const acq = await page.evaluate(() => {
  const out = {};
  try {
    const d = document.createElement('div');
    d.id = 'v225Acq';
    document.body.appendChild(d);
    acqMarketHome(d);
    const btns = [...d.querySelectorAll('[data-acq-offer]')];
    out.offerBtns = btns.length;
    out.btnText = btns[0] ? btns[0].textContent.trim() : '';
    if (btns[0]) btns[0].click();
    const st = GAME.state.acquire || {};
    const deals = st.deals || [];
    out.deals = deals.length;
    const dl = deals[deals.length - 1];
    out.deal = dl ? { stage: dl.stage, round: dl.round, myOfferC: dl.myOfferC, theirAskC: dl.theirAskC } : null;
    out.afterHasNegotiate = d.innerHTML.includes('谈判') || d.innerHTML.includes('还价') || d.innerHTML.includes('我方交易');
  } catch (e) { out.err = e.message + ' ' + (e.stack || '').slice(0, 300); }
  return out;
});
console.log('  acq:', JSON.stringify(acq));
check('收购「报价谈判」入口渲染', acq.offerBtns > 0, 'btns=' + acq.offerBtns + ' ' + (acq.btnText || acq.err || ''));
check('点报价生成谈判单（对方点头/还价）', acq.deals > 0 && !!acq.deal, JSON.stringify(acq.deal));

// ③ 加盟细查送审 + 法务待审单
const fr = await page.evaluate(() => {
  const out = {};
  try {
    const st = franchiseState();
    st.enabled = true; st.filed = true; st.openDay = GAME.state.time.day - 30;
    // 新局广州无中央厨房、招商开不了（franchiseOpenQuota 会拒），照 v223 注入已基础核验候选人
    const c = {
      id: 'FRC-V225', quotaId: 'FRQ-V225', name: '实测候选人', city: '广州', zone: '天河',
      funds: 2000000, exp: 60, local: 60, discipline: 70,
      hidden: { riskAppetite: 50, honesty: 70 },
      checked: 1, checkNote: '基础核验已过', interviewGrade: '', disclose: '如实',
      deepState: '', deepStartDay: 0, deepDueDay: 0, deepReport: null,
      deepApprId: null, deepApprDay: 0, deepApprReadyDay: 0,
      deepReviewApprId: null, deepReviewReadyDay: 0, deepNote: '',
      state: '待面谈', siteScore: 80, siteAttempts: 0,
    };
    st.candidates = st.candidates.filter(x => x.id !== c.id);
    st.candidates.push(c);
    out.cand = c.name;
    const cash0 = GAME.state.money.cash;
    const d = document.createElement('div');
    d.id = 'v225Fr';
    document.body.appendChild(d);
    franchiseCenterHome(d);
    const btn = d.querySelector('[data-fr-act="deepCheck"]');
    out.hasDeepBtn = !!btn;
    out.deepBtnText = btn ? btn.textContent.trim().slice(0, 60) : '';
    if (btn) btn.click();
    out.deepState = c ? c.deepState : null;
    out.cashDelta = GAME.state.money.cash - cash0;
    const dl = document.createElement('div');
    document.body.appendChild(dl);
    franchiseLegalHome(dl);
    out.legalHasPending = dl.innerHTML.includes('细查');
    out.legalOkBtn = !!dl.querySelector('[data-fr-deep-ok]');
    out.legalNoBtn = !!dl.querySelector('[data-fr-deep-no]');
  } catch (e) { out.err = e.message + ' ' + (e.stack || '').slice(0, 400); }
  return out;
});
console.log('  fr:', JSON.stringify(fr));
check('加盟「请第三方细查」送审入口渲染', fr.hasDeepBtn, fr.deepBtnText || fr.err || '');
check('送审后法务审批中且零扣费', fr.deepState === '法务审批中' && fr.cashDelta === 0, 'state=' + fr.deepState + ' cashDelta=' + fr.cashDelta);
check('法务工作台待审单批/驳按钮可达', fr.legalHasPending && fr.legalOkBtn && fr.legalNoBtn);

check('零 pageerror', pageErrors.length === 0, pageErrors.join(' | '));
check('零 console error（已知图层噪音除外）', consoleErrors.length === 0, consoleErrors.join(' | ') + (benign ? ' benign=' + benign : ''));

const passed = results.filter(r => r.ok).length;
console.log(`\n[v225-verify] ${passed}/${results.length} 通过`);
await browser.close();
process.exit(passed === results.length ? 0 : 1);
