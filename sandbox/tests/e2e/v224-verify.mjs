/* v2.24 新入口浏览器实测（桌面端 twin-repo/twin.html，8899）：
 * ① 会员流失预警：会员运营页「快要不来的老会员」卡工单三按钮
 *    （电话回访/发专属券/请来试吃）渲染，点一单发专属券真派
 *    （扣现金、工单转处理中）。
 * ② 节日日历：「接下来几个节日」卡排期三档按钮渲染，点年货节
 *    「热闹一下」真排期（扣 ¥12,000、现取消按钮）。
 * ③ 收购留牌经营：走真实路径（转让市场挑 2 店标的→尽调→快进
 *    到出结论→报价→确认→签约付定金），「我方交易」页签
 *    「留牌经营」按钮可达，点按真交割（只付余款、2 家店挂牌并入）。
 * ④ 品牌近况卡：留牌牌子达标率行（已开的 N 家店里达标 M 家（x%…））渲染。
 * ⑤ 版本 v2.24、设置页版本、保存 toast「· v2.24」。
 * 全程零 pageerror/console error（已知图层噪音除外）。
 * 用法：先起服务 cd ~/workspace/twin-repo && python3 -m http.server 8899
 *       再跑 cd ~/workspace/game-dev/sandbox && node tests/e2e/v224-verify.mjs */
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
check('版本 v2.24', ver === 'v2.24', String(ver));
const settingsVer = await page.evaluate(() => {
  const d = document.createElement('div');
  try { secSettings(d); } catch (e) { return 'ERR:' + e.message; }
  const m = d.innerHTML.match(/游戏版本<\/span><b>([^<]+)<\/b>/);
  return m ? m[1] : null;
});
check('设置页版本 v2.24', settingsVer === 'v2.24', String(settingsVer));

// 新鲜开局主界面截图（注入任何状态之前）
await page.screenshot({ path: '/home/hatch/workspace/v224-live-main.png' });
check('主界面截图落盘', true, '/home/hatch/workspace/v224-live-main.png');

// 保存 toast：先逐个处理开局沉浸弹层（弹层在时 toast 被守卫吞掉），
// 再手动保存读 #sheetToast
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
check('保存 toast 带「· v2.24」', saveToast.ok && saveToast.text.includes('· v2.24'), saveToast.text || saveToast.err || '');

// ①② 会员：预警工单卡三按钮 + 点一单真派；节日卡排期按钮 + 点一档真排
const memb = await page.evaluate(() => {
  const out = {};
  try {
    GAME.state.money.cash = 5000000;
    const d = document.createElement('div');
    d.id = 'v224Memb';
    document.body.appendChild(d);
    memberCenterHome(d);
    out.hasChurnCard = d.innerHTML.includes('快要不来的老会员');
    out.hasFestCard = d.innerHTML.includes('接下来几个节日');
    const churnBtns = [...d.querySelectorAll('[data-memb-churn]')];
    out.churnBtns = churnBtns.length;
    out.churnKinds = [...new Set(churnBtns.map(b => b.dataset.membChurnKind))].sort().join(',');
    out.churnBtnTexts = [...new Set(churnBtns.map(b => b.textContent.trim()))].join('/');
    out.openTickets = memberState().churnWatch.filter(t => t.state === '待处理').length;
    const festBtns = [...d.querySelectorAll('[data-memb-fest]')];
    out.festBtns = festBtns.length;
    out.festNodes = [...new Set(festBtns.map(b => b.dataset.membFest))].join(',');
    out.festTiers = [...new Set(festBtns.map(b => b.dataset.membFestTier))].sort().join(',');
    // 点第一张待处理工单的「发专属券」
    const btn = d.querySelector('[data-memb-churn][data-memb-churn-kind="coupon"]');
    out.ticketId = btn ? btn.dataset.membChurn : null;
    const plan = out.ticketId ? membChurnPlan(out.ticketId, 'coupon') : null;
    out.plan = plan ? { targeted: plan.targeted, upfront: plan.upfront, rescued: plan.rescued } : null;
    out.cash0 = GAME.state.money.cash;
    out.runs0 = memberState().churn.runs;
    if (btn) btn.click();
    out.cash1 = GAME.state.money.cash;
    out.runs1 = memberState().churn.runs;
    const t = memberState().churnWatch.find(x => x.id === out.ticketId);
    out.ticketState = t ? t.state : null;
    out.settleDay = t ? t.settleDay : null;
    out.day = GAME.state.time.day;
    out.cardAfterChurn = d.innerHTML.includes('客服正在招呼');
    // 点年货节「热闹一下」真排期（新鲜开局第 214 天，年货节还有 17 天）
    const festBtn = d.querySelector('[data-memb-fest="newyeargoods"][data-memb-fest-tier="light"]')
      || d.querySelector('[data-memb-fest][data-memb-fest-tier="light"]');
    out.festNodeClicked = festBtn ? festBtn.dataset.membFest : null;
    out.cash2 = GAME.state.money.cash;
    if (festBtn) festBtn.click();
    out.cash3 = GAME.state.money.cash;
    out.planned = memberState().calendar.filter(e => e.planState === '已排期')
      .map(e => ({ nodeId: e.nodeId, tier: e.tier, budget: e.budget, festDay: e.festDay }));
    out.cancelBtn = !!d.querySelector('[data-memb-fest-cancel]');
  } catch (e) { out.err = e.message; }
  return out;
});
console.log('  memb:', JSON.stringify(memb));
check('会员页「快要不来的老会员」卡工单三按钮渲染', memb.hasChurnCard && memb.openTickets > 0
  && memb.churnBtns === memb.openTickets * 3 && memb.churnKinds === 'call,coupon,tasting',
  `待处理 ${memb.openTickets} 单，按钮 ${memb.churnBtns} 个（${memb.churnBtnTexts}）` + (memb.err ? ' ' + memb.err : ''));
check('点一单发专属券真派：扣现金、工单转处理中', memb.plan && memb.cash1 === memb.cash0 - memb.plan.upfront
  && memb.runs1 === memb.runs0 + 1 && memb.ticketState === '处理中' && memb.settleDay === memb.day + 7 && memb.cardAfterChurn,
  memb.plan ? `招呼 ${memb.plan.targeted} 人，现金Δ${memb.cash1 - memb.cash0}，预计回来 ${memb.plan.rescued} 人，到第 ${memb.settleDay} 天看结果` : (memb.err || ''));
check('「接下来几个节日」卡排期三档按钮渲染', memb.hasFestCard && memb.festBtns >= 3 && memb.festTiers === 'grand,light,standard',
  `可排节点 ${memb.festNodes}，按钮 ${memb.festBtns} 个`);
check('点排期真办：扣 ¥12,000、现取消按钮', memb.cash3 === memb.cash2 - 12000
  && memb.planned && memb.planned.length === 1 && memb.planned[0].budget === 12000 && memb.cancelBtn,
  memb.planned && memb.planned[0] ? `${memb.festNodeClicked} ${memb.planned[0].tier}，节日第 ${memb.planned[0].festDay} 天，现金Δ${memb.cash3 - memb.cash2}` : (memb.err || ''));

// ③④ 收购留牌真实路径 + 品牌近况卡达标率行
const acq = await page.evaluate(() => {
  const out = {};
  try {
    GAME.state.money.cash = 20000000;
    const m = acqState().market.filter(t => t.storeCount === 2).sort((a, b) => b.repEst - a.repEst);
    const tid = (m[0] || acqState().market[0]).id;
    out.targetId = tid;
    const dd = GAME.mut.acquire.startDD(tid);
    out.ddOk = !!(dd && dd.ok);
    GAME.mut.time.advanceDays(dd.doneDay - GAME.state.time.day);
    const deal = acqOpenDealFor(tid);
    const t = acqTargetById(tid);
    const offer = t.askC - (deal.ddKnownFixC || 0);
    const off = GAME.mut.acquire.makeOffer(tid, offer);
    out.offerOk = !!(off && off.ok);
    GAME.mut.acquire.acceptDeal(deal.id);
    const sign = GAME.mut.acquire.signDeal(deal.id);
    out.signOk = !!(sign && sign.ok);
    out.dealId = deal.id;
    out.priceC = offer;
    out.depositC = sign.depositC;
    // 「我方交易」页签渲染，「留牌经营」按钮可达
    acqTab = 'deals';
    const d = document.createElement('div');
    d.id = 'v224Acq';
    document.body.appendChild(d);
    acqMarketHome(d);
    const btn = d.querySelector('[data-acq-keep="' + deal.id + '"]');
    out.keepBtnFound = !!btn;
    out.keepBtnText = btn ? btn.textContent.trim() : null;
    out.cash0 = GAME.state.money.cash;
    out.list0 = GAME.state.stores.list.length;
    out.total0 = GAME.state.stores.total;
    if (btn) btn.click();
    out.cashDelta = GAME.state.money.cash - out.cash0;
    out.expectDelta = -(out.priceC - out.depositC) / 100;
    out.listDelta = GAME.state.stores.list.length - out.list0;
    out.totalDelta = GAME.state.stores.total - out.total0;
    const holding = acqState().holdings.find(h => h.dealId === deal.id);
    out.holdingMode = holding ? holding.mode : null;
    out.brandId = holding ? holding.brandId : null;
    const brand = out.brandId ? GAME.sel.brandById(out.brandId) : null;
    out.brand = brand ? { name: brand.name, source: brand.source, stage: brand.stage } : null;
    out.brandStores = out.brandId ? GAME.sel.brandStores(out.brandId).length : 0;
    // 品牌近况卡达标率行
    const bd = document.createElement('div');
    bd.id = 'v224Brand';
    document.body.appendChild(bd);
    brandsCenterHome(bd);
    const mm = bd.innerHTML.match(/已开的 (\d+) 家店里达标 (\d+) 家（(\d+)%/);
    out.rateLine = mm ? mm[0] : null;
    out.cardHasBrand = brand ? bd.innerHTML.includes(brand.name) : false;
    out.cardHasHandover = bd.innerHTML.includes('收购接手的牌子');
  } catch (e) { out.err = e.message; }
  return out;
});
console.log('  acq:', JSON.stringify(acq));
check('收购真实路径到签约（尽调→报价→确认→签约付定金）', acq.ddOk && acq.offerOk && acq.signOk,
  `标的 ${acq.targetId}，成交价 ${(acq.priceC / 100).toLocaleString()} 元，定金 ${(acq.depositC / 100).toLocaleString()} 元` + (acq.err ? ' ' + acq.err : ''));
check('「留牌经营」按钮可达', acq.keepBtnFound && acq.keepBtnText === '留牌经营', acq.err || '');
check('点留牌真交割：只付余款、2 家店挂牌并入', acq.cashDelta === acq.expectDelta && acq.listDelta === 2
  && acq.holdingMode === 'keep' && acq.brand && acq.brand.source === 'acquired' && acq.brandStores === 2,
  acq.brand ? `牌子「${acq.brand.name}」${acq.brand.stage}，名下 ${acq.brandStores} 家，现金Δ${acq.cashDelta}，门店总数Δ${acq.totalDelta}` : (acq.err || ''));
check('品牌近况卡达标率行渲染', !!acq.rateLine && acq.cardHasBrand && acq.cardHasHandover,
  acq.rateLine || (acq.err || '未找到达标率行'));

check('零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
check('零 console error', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

const pass = results.filter(r => r.ok).length;
console.log(`\nv224-verify: ${pass}/${results.length} 通过（benign 图层噪音 ${benign} 条）`);
await browser.close();
process.exit(pass === results.length ? 0 : 1);
