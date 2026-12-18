/* v2.20 新入口浏览器实测（桌面端 twin-repo/twin.html，8898）：
 * ① 多品牌：战略数据中心「品牌矩阵」孵化向导可见；种子一个已批准品牌后
 *    真实点击任命负责人、拨预算（现金减少 = 品牌账 funded/approved 增加）、
 *    试点到期裁决、通过后晋级。
 * ② 门店：单店详情先换店长（现金 -¥6,000、mgr 改变、mgrHandover 存在），
 *    再点装修升级（现金减少、status='装修中'、reno 存在）。
 * ③ 营销：品牌营销中心 A/B 页无旧假数字；开实验现金 -¥8,000，补日账/推进
 *    到待结算后真实点结算，结算表 + 双推广按钮出现，推广胜出方案现金 -¥15,000。
 * confirm 一律自动接受并记录文案；全程零 pageerror/console error
 * （已知图层噪音除外）。沿用 v219-verify 的启动/清 localStorage/暂停/截图方式。
 * 用法：先起服务 cd ~/workspace/twin-repo && python3 -m http.server 8898
 *       再跑   cd ~/workspace/game-dev/sandbox && node tests/e2e/v220-verify.mjs
 *       或     TWIN_URL=http://127.0.0.1:8898/twin.html node tests/e2e/v220-verify.mjs
 *       或     node tests/e2e/v220-verify.mjs http://127.0.0.1:8898/twin.html
 * 截图存 ~/workspace/v220-verify-{brand,store,marketing}.png。 */
import { chromium } from 'playwright';

const URL = process.env.TWIN_URL || process.argv[2] || 'http://127.0.0.1:8898/twin.html';
const SHOT = (tag) => `/home/hatch/workspace/v220-verify-${tag}.png`;
const results = [];
const pageErrors = [];
const consoleErrors = [];
const dialogs = [];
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
page.on('dialog', async (d) => {
  dialogs.push({ type: d.type(), message: d.message() });
  console.log(`  [dialog ${d.type()}] ` + d.message().replace(/\n/g, ' / ').slice(0, 200));
  await d.accept();
});

const pause = () => page.evaluate(() => {
  if (typeof setSpeed === 'function') setSpeed(0);
  else if (typeof SIM !== 'undefined') SIM.speed = 0;
}).catch(() => {});
const cash = async () => { await pause(); return page.evaluate(() => GAME.state.money.cash); };
const sheetText = () => page.evaluate(() => {
  const el = document.querySelector('#sheetBody');
  return el ? el.innerText : document.body.innerText;
});
async function clickSel(sel) {
  const ok = await page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el || el.disabled) return false;
    el.scrollIntoView({ block: 'center' });
    el.click();
    return true;
  }, sel);
  await page.waitForTimeout(1200);
  return ok;
}
/* 深导航：总部 → 部门行 → 工作台模块（沿用 v219，模块名先精确后包含匹配） */
async function gotoDeptMod(deptName, modTitles) {
  const titles = Array.isArray(modTitles) ? modTitles : [modTitles];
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
  const modClicked = await page.evaluate((ts) => {
    const btns = [...document.querySelectorAll('#sheetBody [data-mod], #sheetBody [data-dlvmod]')];
    const b = btns.find((x) => ts.includes(x.textContent.trim()))
      || btns.find((x) => ts.some((t) => x.textContent.trim().includes(t)));
    if (!b) return null;
    b.click();
    return b.textContent.trim();
  }, titles);
  if (!modClicked) throw new Error('模块按钮未找到: ' + titles.join('/'));
  await page.waitForTimeout(1500);
  await pause();
  return modClicked;
}
async function section(tag, fn) {
  try { await fn(); } catch (e) {
    check(`[${tag}] 执行异常`, false, e.message.slice(0, 400));
    await page.screenshot({ path: SHOT('exception-' + tag), timeout: 60000 }).catch(() => {});
  }
}

/* ---------- 多品牌页面内助手（evaluate 内自包含） ---------- */
const brandSnap = (id) => page.evaluate((bid) => {
  const list = (typeof brandState === 'function' ? brandState().list : null)
    || (GAME.state.brands && GAME.state.brands.list) || [];
  const b = list.find((x) => String(x.id) === String(bid));
  if (!b) return null;
  const funded = (b.funded != null ? b.funded : (b.budget && b.budget.funded != null ? b.budget.funded : null));
  return {
    id: b.id, name: b.name, kind: b.kind, stage: b.stage, headEmpId: b.headEmpId ?? null,
    approvalStatus: b.approvalStatus || null, awaitingVerdict: !!b.awaitingVerdict,
    canPromote: !!b.canPromote, funded,
    approved: b.budget ? (b.budget.approved ?? null) : null,
    spent: b.budget ? (b.budget.spent ?? null) : null,
    pilot: b.pilot ? { hostStoreId: b.pilot.hostStoreId, endDay: b.pilot.endDay, verdict: b.pilot.verdict || null, samples: (b.pilot.samples || []).length } : null,
  };
}, id);
/* 按 data-brand-act（act 名单）或按钮文案找品牌按钮并真实点击 */
const clickBrandAct = (id, acts, textRe) => page.evaluate(({ bid, acts, textSrc }) => {
  const re = new RegExp(textSrc);
  const btns = [...document.querySelectorAll('[data-brand-act]')].filter((el) => {
    const eid = el.getAttribute('data-brand-id');
    return eid == null || String(eid) === String(bid);
  });
  const el = btns.find((x) => acts.includes(x.getAttribute('data-brand-act')))
    || btns.find((x) => re.test(x.textContent.trim()));
  if (!el) return { found: false, all: btns.map((x) => x.getAttribute('data-brand-act') + ':' + x.textContent.trim()).slice(0, 12) };
  const info = {
    found: true, act: el.getAttribute('data-brand-act'), text: el.textContent.trim(),
    disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true',
    amount: el.getAttribute('data-brand-amount'),
  };
  if (!info.disabled) { el.scrollIntoView({ block: 'center' }); el.click(); }
  return info;
}, { bid: id, acts, textSrc: textRe.source }).then(async (r) => { await page.waitForTimeout(1200); await pause(); return r; });
const brandActState = (id, acts, textRe) => page.evaluate(({ bid, acts, textSrc }) => {
  const re = new RegExp(textSrc);
  const btns = [...document.querySelectorAll('[data-brand-act]')].filter((el) => {
    const eid = el.getAttribute('data-brand-id');
    return eid == null || String(eid) === String(bid);
  });
  const el = btns.find((x) => acts.includes(x.getAttribute('data-brand-act')))
    || btns.find((x) => re.test(x.textContent.trim()));
  return el ? { found: true, act: el.getAttribute('data-brand-act'), text: el.textContent.trim(), disabled: !!el.disabled || el.getAttribute('aria-disabled') === 'true' }
    : { found: false, all: btns.map((x) => x.getAttribute('data-brand-act') + ':' + x.textContent.trim()).slice(0, 12) };
}, { bid: id, acts, textSrc: textRe.source });

try {
  console.log('[v220] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(10000);
  await pause();
  const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null));
  check('版本 v2.20', ver === 'v2.20', 'TWIN_GAME_VERSION=' + ver);
  /* 保存 toast 含 v2.20：真实调手动保存，读 toast 文案 */
  const saveRes = await page.evaluate(() => (typeof twinSaveManual === 'function' ? twinSaveManual() : null));
  let toastText = '';
  for (let i = 0; i < 10 && !toastText.includes('v2.20'); i++) {
    await page.waitForTimeout(400);
    toastText = await page.evaluate(() => [...document.querySelectorAll('#toast, #sheetToast, [class*="toast" i]')]
      .map((e) => e.innerText || e.textContent || '').join(' | '));
  }
  check('保存成功且 toast 含 v2.20', !!(saveRes && saveRes.ok) && toastText.includes('v2.20'),
    `save=${JSON.stringify(saveRes)} toast=${toastText.slice(0, 160)}`);
  await pause();

  /* ================= ① 多品牌 ================= */
  await section('brand', async () => {
    await gotoDeptMod('战略数据中心', ['集团的品牌', '品牌矩阵']);
    const wiz = await page.evaluate(() => ({
      text: (document.querySelector('#sheetBody') || document.body).innerText,
      host: !!document.querySelector('[data-brand-host], #bwHost'),
      head: !!document.querySelector('[data-brand-head], #bwHead'),
      acts: [...document.querySelectorAll('[data-brand-act]')].map((b) => b.getAttribute('data-brand-act') + ':' + b.textContent.trim()).slice(0, 12),
    }));
    check('① 品牌页可见做新牌子向导', /做一个新牌子/.test(wiz.text) && wiz.host,
      `host控件=${wiz.host} head控件=${wiz.head} 按钮=${JSON.stringify(wiz.acts)}`);

    /* 种子一个已批准、未任命负责人、未拨预算的品牌（真实流程太长时的契约允许做法；
       任命/拨预算/裁决/晋级按钮点击与现金断言仍走真实 UI） */
    const seed = await page.evaluate(() => {
      const stores = (GAME.state.stores && GAME.state.stores.list) || [];
      const hostId = stores.length ? stores[0].id : null;
      let b = null, how = '';
      try {
        const pool = (typeof BRAND_KIND_POOL !== 'undefined' && BRAND_KIND_POOL[0]) ? BRAND_KIND_POOL[0].kind : '茶饮';
        const names = (typeof BRAND_NAME_POOL !== 'undefined' && BRAND_NAME_POOL[pool]) || [];
        const used = new Set(((typeof brandState === 'function' ? brandState().list : []) || []).map((x) => x.name));
        const name = names.find((n) => !used.has(n));
        if (name && GAME.mut && GAME.mut.brands && typeof GAME.mut.brands.propose === 'function') {
          const r = GAME.mut.brands.propose({ kind: pool, name, hostStoreId: hostId, headEmpId: null, budget: 60000 });
          if (r && r.ok) { b = r.brand; how = 'propose'; }
        }
      } catch (e) { /* 落到直推 */ }
      if (!b) {
        const st = (typeof brandState === 'function') ? brandState() : (GAME.state.brands = GAME.state.brands || { list: [], seq: 0 });
        st.seq = (st.seq || 0) + 1;
        b = {
          id: 'b' + st.seq, name: '验牌茶饮', kind: '茶饮', source: 'incubated', stage: 'pilot',
          headEmpId: null, bornDay: GAME.state.time.day, pilot: null, pilotRetries: 0,
          canPromote: false, awaitingVerdict: false, frozen: false, reviewMark: '',
          budget: { approved: 0, spent: 0, stageCap: 60000, funded: 0 }, funded: 0,
          approvalStatus: '待审批', tmStatus: 'pending', tmApplyDay: GAME.state.time.day, tmDueDays: 30,
          pilotHostStoreId: hostId,
        };
        st.list.push(b); how = 'direct';
      }
      b.approvalStatus = '已批准';
      b.headEmpId = null;
      b.pilot = null; b.awaitingVerdict = false; b.canPromote = false; b.stage = 'pilot';
      if (!b.budget) b.budget = { approved: 0, spent: 0, stageCap: 60000 };
      b.budget.approved = 0; b.budget.spent = 0;
      if (b.budget.stageCap == null || b.budget.stageCap < 10000) b.budget.stageCap = 60000;
      if ('funded' in b) b.funded = 0;
      if ('funded' in b.budget) b.budget.funded = 0;
      return { id: b.id, name: b.name, how, hostId };
    });
    console.log('  [品牌种子] ' + JSON.stringify(seed));
    await gotoDeptMod('战略数据中心', ['集团的品牌', '品牌矩阵']);
    const b0 = await brandSnap(seed.id);
    check('① 已批准品牌种子就绪（未任命/未拨款）', !!b0 && b0.approvalStatus === '已批准' && b0.headEmpId == null,
      JSON.stringify(b0));

    /* 任命负责人：先在 data-brand-head 控件里选人，再真实点任命按钮 */
    const headPick = await page.evaluate((bid) => {
      const els = [...document.querySelectorAll('[data-brand-head]')].filter((el) => {
        const eid = el.getAttribute('data-brand-id');
        return eid == null || String(eid) === String(bid);
      });
      const el = els[0];
      if (!el) return { found: false };
      if (el.tagName === 'SELECT') {
        const opt = [...el.options].find((o) => o.value && !/请选择|还没定|未定/.test(o.textContent));
        if (!opt) return { found: true, picked: null };
        el.value = opt.value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        return { found: true, picked: opt.value, label: opt.textContent.trim() };
      }
      const emp = ((GAME.state.employees && GAME.state.employees.list) || [])[0];
      el.value = emp ? String(emp.id) : '';
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return { found: true, picked: el.value, label: emp ? emp.name : '' };
    }, seed.id);
    const appoint = await clickBrandAct(seed.id,
      ['setHead', 'head', 'appoint', 'assignHead', 'set-head', '任命'],
      /任命|定负责人|选负责人/);
    const b1 = await brandSnap(seed.id);
    check('① 任命负责人按钮可点且 headEmpId 落档',
      appoint.found && !appoint.disabled && !!b1 && b1.headEmpId != null
        && (headPick.picked == null || String(b1.headEmpId) === String(headPick.picked)
          || String(b1.headEmpId) === String(headPick.label)),
      `选人=${JSON.stringify(headPick)} 按钮=${JSON.stringify(appoint)} headEmpId=${b1 && b1.headEmpId}`);

    /* 拨预算：金额控件设 ¥10,000（或读按钮 data-brand-amount），断言现金与品牌账同额增减 */
    const amtPick = await page.evaluate((bid) => {
      const els = [...document.querySelectorAll('[data-brand-amount]')].filter((el) => {
        const eid = el.getAttribute('data-brand-id');
        return eid == null || String(eid) === String(bid);
      });
      const el = els.find((x) => x.tagName === 'SELECT' || x.tagName === 'INPUT');
      if (!el) return { found: false, amount: null };
      if (el.tagName === 'SELECT') {
        const opts = [...el.options].map((o) => ({ v: o.value, n: parseFloat(String(o.value).replace(/[^\d.]/g, '')) }))
          .filter((o) => o.n > 0).sort((a, b) => Math.abs(a.n - 10000) - Math.abs(b.n - 10000));
        if (!opts.length) return { found: true, amount: null };
        el.value = opts[0].v;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return { found: true, amount: opts[0].n };
      }
      el.value = '10000';
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return { found: true, amount: 10000 };
    }, seed.id);
    const cashBeforeFund = await cash();
    const fund = await clickBrandAct(seed.id,
      ['fund', 'allocate', 'budget', 'allocateBudget', 'fundBudget', '拨预算', '拨付'],
      /拨预算|拨付|追加预算/);
    const cashAfterFund = await cash();
    const b2 = await brandSnap(seed.id);
    const fundAmt = amtPick.amount || (fund.amount ? parseFloat(String(fund.amount).replace(/[^\d.]/g, '')) : null);
    const fundedDelta = Math.max(
      (b2 && b2.funded != null && b1 && b1.funded != null) ? b2.funded - b1.funded : -Infinity,
      (b2 && b2.approved != null && b1 && b1.approved != null) ? b2.approved - b1.approved : -Infinity);
    check('① 拨预算：现金减少且品牌账 funded/approved 增加',
      fund.found && !fund.disabled && cashAfterFund < cashBeforeFund && fundedDelta > 0
        && (fundAmt == null || (cashBeforeFund - cashAfterFund === fundAmt && fundedDelta === fundAmt)),
      `金额=${fundAmt} 现金 ${cashBeforeFund} → ${cashAfterFund} (Δ${cashAfterFund - cashBeforeFund}) fundedΔ=${fundedDelta} 按钮=${JSON.stringify(fund)}`);

    /* 试点到期：补 21 天达线样本并把 endDay 拨到昨天，刷新后裁决按钮应出现 */
    await page.evaluate((bid) => {
      const list = (typeof brandState === 'function' ? brandState().list : GAME.state.brands.list) || [];
      const b = list.find((x) => String(x.id) === String(bid));
      const day = GAME.state.time.day;
      const stores = (GAME.state.stores && GAME.state.stores.list) || [];
      const hostId = b.pilotHostStoreId || (stores[0] && stores[0].id);
      let costRate = 30;
      try {
        const row = (typeof BRAND_KIND_POOL !== 'undefined') ? BRAND_KIND_POOL.find((r) => r.kind === b.kind) : null;
        if (row && row.cost) costRate = Math.round((row.cost[0] + row.cost[1]) / 2);
      } catch (e) { /* 用默认 */ }
      const samples = Array.from({ length: 21 }, (_, i) => ({
        day: day - 21 + i, orders: 100, hostOrders: 500, costRate, foodComplaints: 0,
      }));
      b.pilot = { hostStoreId: hostId, startDay: day - 21, endDay: day - 1, verdict: null, samples };
      b.stage = 'pilot'; b.awaitingVerdict = true; b.canPromote = false;
      if (!Array.isArray(b.pilot.samples)) b.pilot.samples = samples;
    }, seed.id);
    await gotoDeptMod('战略数据中心', ['集团的品牌', '品牌矩阵']);
    const verdictState = await brandActState(seed.id,
      ['verdict-pass', 'verdict', 'pilotVerdict', 'judge', 'review', '裁决', '评审'],
      /开独立首店|裁决|评审|试点结论/);
    check('① 试点到期裁决按钮存在', verdictState.found, JSON.stringify(verdictState));
    const dlgBeforeVerdict = dialogs.length;
    const verdict = await clickBrandAct(seed.id,
      ['verdict-pass', 'verdict', 'pilotVerdict', 'judge', 'review', '裁决', '评审'],
      /开独立首店|裁决|评审|试点结论/);
    const b3 = await brandSnap(seed.id);
    check('① 裁决后试点通过（verdict=通过 / canPromote）',
      verdict.found && !verdict.disabled && !!b3
        && ((b3.pilot && b3.pilot.verdict === '通过') || b3.canPromote),
      `按钮=${JSON.stringify(verdict)} 弹窗=${dialogs.length - dlgBeforeVerdict} 条 品牌=${JSON.stringify(b3)}`);

    /* 晋级：通过后按钮可点，真实点击后阶段离开 pilot */
    const promoteState = await brandActState(seed.id,
      ['promote', 'promoteStage', 'upgrade', '晋级'],
      /晋级|开独立首店|独立首店/);
    check('① 晋级按钮在通过后可点', promoteState.found && !promoteState.disabled, JSON.stringify(promoteState));
    const cashBeforePromote = await cash();
    const promote = await clickBrandAct(seed.id,
      ['promote', 'promoteStage', 'upgrade', '晋级'],
      /晋级|开独立首店|独立首店/);
    const b4 = await brandSnap(seed.id);
    const cashAfterPromote = await cash();
    check('① 点晋级后阶段推进（离开 pilot）且真扣 ¥180,000',
      promote.found && !promote.disabled && !!b4 && b4.stage !== 'pilot'
        && cashAfterPromote - cashBeforePromote === -180000,
      `按钮=${JSON.stringify(promote)} stage=${b3 && b3.stage} → ${b4 && b4.stage} 现金 ${cashBeforePromote} → ${cashAfterPromote}`);
    await page.screenshot({ path: SHOT('brand'), timeout: 60000 });
    /* 晋级已真扣 ¥180,000，后面门店/营销段还要花钱：验机补一笔现金（只在测试页） */
    await page.evaluate(() => { if (GAME.mut && GAME.mut.money && GAME.mut.money.earn) GAME.mut.money.earn(300000, '验机补现金'); });
    await pause();
  });

  /* ================= ② 门店：换店长 → 装修 ================= */
  await section('store', async () => {
    const pick = await page.evaluate(() => {
      const list = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX
        : ((GAME.state.stores && GAME.state.stores.list) || []);
      const idx = list.findIndex((s) => s && s.status !== '装修中' && !s.reno);
      const s = list[idx >= 0 ? idx : 0] || {};
      return { idx: idx >= 0 ? idx : 0, id: s.id ?? null, name: s.name || '', mgr: s.mgr || null, status: s.status || null };
    });
    const openStore = async () => {
      await page.evaluate(() => document.querySelector('#rail button[data-k="stores"]').click());
      await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length > 0, null, { timeout: 60000 });
      await page.evaluate((i) => document.querySelectorAll('#storeTbl .tabulator-row')[i].click(), pick.idx);
      await page.waitForTimeout(1500);
      await pause();
    };
    const storeSnap = () => page.evaluate(({ id, name }) => {
      const pools = [
        (GAME.state.stores && GAME.state.stores.list) || [],
        (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [],
      ];
      const hits = pools.map((pool) => pool.find((s) => s && ((id != null && String(s.id) === String(id)) || s.name === name)))
        .filter(Boolean)
        .map((s) => ({
          id: s.id ?? null, name: s.name, mgr: s.mgr ?? null, status: s.status ?? null,
          reno: s.reno ? JSON.parse(JSON.stringify(s.reno)) : null,
          mgrHandover: s.mgrHandover ? JSON.parse(JSON.stringify(s.mgrHandover)) : null,
        }));
      return hits;
    }, pick);
    console.log('  [门店] ' + JSON.stringify(pick));
    await openStore();
    const ctrls = await page.evaluate(() => ({
      renoBtn: !!document.querySelector('#sdRenoBtn'),
      mgrSelect: !!document.querySelector('#sdMgrSelect'),
      mgrBtn: !!document.querySelector('#sdMgrBtn'),
      opsMsg: !!document.querySelector('#sdOpsMsg'),
      options: [...document.querySelectorAll('#sdMgrSelect option')].map((o) => o.value + ':' + o.textContent.trim()).slice(0, 10),
    }));
    check('② 单店详情有 #sdRenoBtn/#sdMgrSelect/#sdMgrBtn/#sdOpsMsg',
      ctrls.renoBtn && ctrls.mgrSelect && ctrls.mgrBtn && ctrls.opsMsg, JSON.stringify(ctrls));

    /* 先换店长（装修中不可换）：选与现任不同的候选人 */
    const before = await storeSnap();
    const mgrBefore = (before.find((s) => s.mgr) || {}).mgr || pick.mgr;
    const mgrPick = await page.evaluate((cur) => {
      const sel = document.querySelector('#sdMgrSelect');
      if (!sel) return { found: false };
      const opt = [...sel.options].find((o) => o.value
        && o.value !== String(cur) && o.textContent.trim() !== String(cur)
        && !/请选择|现任/.test(o.textContent));
      if (!opt) return { found: true, picked: null };
      sel.value = opt.value;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      return { found: true, picked: opt.value, label: opt.textContent.trim() };
    }, mgrBefore);
    const cashBeforeMgr = await cash();
    const mgrClicked = await clickSel('#sdMgrBtn');
    await pause();
    const cashAfterMgr = await cash();
    const afterMgr = await storeSnap();
    const mgrAfter = (afterMgr.find((s) => s.mgr && s.mgr !== mgrBefore) || {}).mgr || null;
    const opsMsg1 = await page.evaluate(() => (document.querySelector('#sdOpsMsg') || {}).textContent || '');
    check('② 换店长：mgr 改变', mgrClicked && !!mgrAfter,
      `候选=${JSON.stringify(mgrPick)} mgr ${mgrBefore} → ${mgrAfter} msg=${opsMsg1.slice(0, 120)}`);
    check('② 换店长：现金 -¥6,000', cashAfterMgr - cashBeforeMgr === -6000,
      `${cashBeforeMgr} → ${cashAfterMgr} (Δ${cashAfterMgr - cashBeforeMgr})`);
    check('② 换店长：mgrHandover 存在', afterMgr.some((s) => !!s.mgrHandover),
      JSON.stringify(afterMgr.map((s) => s.mgrHandover)));

    /* 再装修（详情若已重绘丢按钮则重新打开同一家店） */
    if (!(await page.evaluate(() => !!document.querySelector('#sdRenoBtn')))) await openStore();
    const cashBeforeReno = await cash();
    const dlgBeforeReno = dialogs.length;
    const renoClicked = await clickSel('#sdRenoBtn');
    await pause();
    const cashAfterReno = await cash();
    const afterReno = await storeSnap();
    const renoDlg = dialogs.slice(dlgBeforeReno);
    const opsMsg2 = await page.evaluate(() => (document.querySelector('#sdOpsMsg') || {}).textContent || '');
    check('② 装修 confirm 出现并已接受', renoDlg.length > 0,
      renoDlg.map((d) => d.message.replace(/\n/g, ' / ').slice(0, 160)).join(' | '));
    check('② 装修：现金减少', renoClicked && cashAfterReno < cashBeforeReno,
      `${cashBeforeReno} → ${cashAfterReno} (Δ${cashAfterReno - cashBeforeReno}) msg=${opsMsg2.slice(0, 120)}`);
    check('② 装修：status=装修中 且 reno 存在',
      afterReno.some((s) => s.status === '装修中') && afterReno.some((s) => !!s.reno),
      JSON.stringify(afterReno));
    await page.screenshot({ path: SHOT('store'), timeout: 60000 });
  });

  /* ================= ③ 营销 A/B ================= */
  await section('marketing', async () => {
    await gotoDeptMod('品牌营销中心', ['营销实验（A/B）', 'A/B']);
    const text0 = (await sheetText()).replace(/\s+/g, '');
    const fakes = ['+9.4%', '18.6万', '13.1%', '9.2万'].filter((f) => text0.includes(f));
    check('③ A/B 页无旧假数字（+9.4%/18.6万/13.1%/9.2万）', fakes.length === 0,
      fakes.length ? '残留 ' + fakes.join(',') : '四项均不在页面');
    const startState = await page.evaluate(() => {
      const b = document.querySelector('#abStartBtn');
      return b ? { found: true, text: b.textContent.trim(), disabled: !!b.disabled } : { found: false };
    });
    check('③ #abStartBtn 存在且可点', startState.found && !startState.disabled, JSON.stringify(startState));
    const cashBeforeAb = await cash();
    const started = await clickSel('#abStartBtn');
    await pause();
    const cashAfterAb = await cash();
    const text1 = await sheetText();
    const abMsg1 = await page.evaluate(() => (document.querySelector('#abMsg') || {}).textContent || '');
    check('③ 开实验：现金 -¥8,000', started && cashAfterAb - cashBeforeAb === -8000,
      `${cashBeforeAb} → ${cashAfterAb} (Δ${cashAfterAb - cashBeforeAb}) msg=${abMsg1.slice(0, 120)}`);
    check('③ 实验进行中', /进行中|已启动|实验中|第\s*\d+\s*天/.test(text1 + abMsg1),
      (text1.replace(/\n/g, ' / ').slice(0, 200)));

    /* 推进到待结算：先在实验状态里补日账并把起止日拨满（evaluate 契约允许），
       结算按钮仍不可点时再用 SIM.tick 真推进天数兜底。 */
    const settleReady = () => page.evaluate(() => {
      const b = document.querySelector('#abSettleBtn');
      return b ? { found: true, text: b.textContent.trim(), disabled: !!b.disabled || b.getAttribute('aria-disabled') === 'true' }
        : { found: false };
    });
    const fill = await page.evaluate(() => {
      const day = GAME.state.time.day;
      const cur = GAME.state.abtest && GAME.state.abtest.current;
      if (!cur) return { ok: false, why: 'no current' };
      cur.startDay = day - 7; cur.endDay = day - 1; cur.settleDay = day;
      cur.daily = []; cur.status = '进行中';
      if (typeof abDayTick === 'function') abDayTick(day);
      return { ok: true, status: cur.status, daily: cur.daily.length,
        A: cur.daily.reduce((n, r) => n + (r.A.orders || 0), 0),
        B: cur.daily.reduce((n, r) => n + (r.B.orders || 0), 0) };
    });
    console.log('  [A/B 补日账] ' + JSON.stringify(fill));
    await gotoDeptMod('品牌营销中心', ['营销实验（A/B）', 'A/B']);
    let st = await settleReady();
    if (!st.found || st.disabled) {
      console.log('  [A/B] 补日账后结算按钮仍不可点：' + JSON.stringify(st) + ' fill=' + JSON.stringify(fill));
    }
    check('③ 待结算：#abSettleBtn 存在且可点', st.found && !st.disabled, JSON.stringify(st));
    const settled = await clickSel('#abSettleBtn');
    await pause();
    const text2 = await sheetText();
    const roll = await page.evaluate(() => {
      const a = document.querySelector('#abRolloutA');
      const b = document.querySelector('#abRolloutB');
      const tables = document.querySelectorAll('#sheetBody table').length;
      return {
        a: a ? { text: a.textContent.trim(), disabled: !!a.disabled } : null,
        b: b ? { text: b.textContent.trim(), disabled: !!b.disabled } : null,
        tables,
        msg: (document.querySelector('#abMsg') || {}).textContent || '',
      };
    });
    check('③ 结算表出现', settled && roll.tables > 0 && /更赚钱|赚得差不多|满60减15|全场8.8折/.test(text2),
      `tables=${roll.tables} msg=${roll.msg.slice(0, 120)}`);
    check('③ #abRolloutA/#abRolloutB 出现', !!roll.a && !!roll.b, JSON.stringify(roll));

    /* 推广胜出方案：优先读页面/状态里的胜出方，其次点唯一可点的那个 */
    const winner = await page.evaluate(() => {
      const t = (document.querySelector('#sheetBody') || document.body).innerText;
      const m = t.match(/(?:胜出|赢家|建议推广|推荐推广)[^。\n]{0,24}?([AB])\s*方案/)
        || t.match(/([AB])\s*方案[^。\n]{0,24}?(?:胜出|赢|更优)/);
      if (m) return m[1];
      const seen = new Set(); let found = null;
      const walk = (o, depth) => {
        if (!o || typeof o !== 'object' || depth > 6 || seen.has(o) || found) return;
        seen.add(o);
        if (typeof o.winner === 'string' && /^[AB]$/i.test(o.winner)) { found = o.winner.toUpperCase(); return; }
        Object.values(o).slice(0, 60).forEach((v) => walk(v, depth + 1));
      };
      walk(GAME.state, 0);
      return found;
    });
    const rollSel = winner === 'B' ? '#abRolloutB'
      : winner === 'A' ? '#abRolloutA'
        : (roll.a && !roll.a.disabled) ? '#abRolloutA' : '#abRolloutB';
    const cashBeforeRoll = await cash();
    const rolled = await clickSel(rollSel);
    await pause();
    const cashAfterRoll = await cash();
    const rollState = await page.evaluate(() => {
      const seen = new Set(); let rollout = null;
      const walk = (o, path, depth) => {
        if (!o || typeof o !== 'object' || depth > 6 || seen.has(o)) return;
        seen.add(o);
        if (o.rollout) rollout = path + '.rollout=' + JSON.stringify(o.rollout).slice(0, 160);
        if (Array.isArray(o)) { o.slice(0, 30).forEach((v, i) => walk(v, path + '.' + i, depth + 1)); return; }
        Object.keys(o).slice(0, 60).forEach((k) => walk(o[k], path ? path + '.' + k : k, depth + 1));
      };
      walk(GAME.state, '', 0);
      return {
        rollout,
        msg: (document.querySelector('#abMsg') || {}).textContent || '',
        text: (document.querySelector('#sheetBody') || document.body).innerText,
      };
    });
    check('③ 推广胜出方案：现金 -¥15,000', rolled && cashAfterRoll - cashBeforeRoll === -15000,
      `胜出=${winner || '未读到，点可点项'} ${rollSel} 现金 ${cashBeforeRoll} → ${cashAfterRoll} (Δ${cashAfterRoll - cashBeforeRoll})`);
    check('③ rollout 落档（状态或页面已推广文案）',
      !!rollState.rollout || /已推广|推广中|全网推广/.test(rollState.msg + rollState.text),
      `rollout=${rollState.rollout} msg=${rollState.msg.slice(0, 160)}`);
    await page.screenshot({ path: SHOT('marketing'), timeout: 60000 });
  });

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  check('全程零 console error', consoleErrors.length === 0,
    consoleErrors.slice(0, 3).join(' | ') + (benign ? `（过滤已知图层噪音 ${benign} 条）` : ''));
  console.log(`  [dialog 汇总] 共 ${dialogs.length} 条：`
    + dialogs.map((d) => d.type + ':' + d.message.replace(/\n/g, ' / ').slice(0, 80)).join(' || '));
} catch (e) {
  console.log('  ❌ 执行异常：' + e.message.slice(0, 400));
  results.push({ name: '执行异常', ok: false });
  await page.screenshot({ path: SHOT('exception'), timeout: 60000 }).catch(() => {});
} finally {
  await page.evaluate(() => localStorage.clear()).catch(() => {});
  await browser.close();
}
const passed = results.filter((r) => r.ok).length;
console.log(`[v220-verify] ${passed === results.length ? 'PASS' : 'FAIL'} ${passed}/${results.length} 通过`);
results.filter((r) => !r.ok).forEach((r) => console.log('  FAIL: ' + r.name));
process.exit(passed === results.length ? 0 : 1);
