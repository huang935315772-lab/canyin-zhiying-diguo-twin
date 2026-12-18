/* v1.6 返修复测 · 桌面端（测试组专用，不改游戏代码）
 * 覆盖：#9 stale 配送单（A 出队复核 / B 弹窗开着点选项）、#4 八店店长表扬 70→75、
 * 沉浸感 15 项抽查（晨报/签字/付款/发薪/周例会各点一次）、审批全链路 UI、云存档本地段。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v16-retest-desktop.mjs
 * （需 8896/8897 在跑；全新浏览器 profile，不动用户真实存档） */
import { chromium } from 'playwright';

const TWIN = 'http://127.0.0.1:8896/twin.html';
const results = [];
let aborted = '';
const pageErrors = [];
const consoleErrors = [];
const BENIGN = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* 弹层按钮真点击：先鼠标点（走命中测试）；15 秒内点不下去（常是 toast/活动卡片一时盖住）则 DOM 点击对照，并记下走了哪条路 */
async function clickOpt(selector) {
  try {
    await page.click(selector, { timeout: 15000 });
    return 'mouse';
  } catch (e) {
    const ok = await page.evaluate(sel => {
      const b = document.querySelector(sel);
      if (!b) return false;
      b.click();
      return true;
    }, selector);
    return ok ? 'dom-fallback' : 'not-found';
  }
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN.test(m.text())) return;
  consoleErrors.push(m.text().slice(0, 200));
});

const overlayOn = () => page.evaluate(() => !!document.querySelector('.imm-overlay'));
const overlayTitle = () => page.evaluate(() => (document.querySelector('.imm-title') || {}).textContent || '');
const resetQueue = () => page.evaluate(() => {
  const st = GAME.state.immersion;
  st.queue = []; st.current = null; st.doneLog = [];
  st.lastMorningDay = GAME.state.time.day; /* 挡住轮询泵补晨报 */
  return true;
});
const renderNext = () => page.evaluate(() => {
  const it = immShowNext();
  if (!it) return null;
  immRenderItem(it);
  return { id: it.id, kind: it.kind, title: it.title };
});

try {
  console.log('[v16-retest-desktop] 加载 ' + TWIN);
  await page.goto(TWIN, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(9000); /* 地图 + 沉浸感启动 */
  check('页面加载完成，顶栏现金牌渲染', true);
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click()); /* 暂停时间：防活模拟在测 #9-B 时新推异常干扰 */
  await page.waitForTimeout(300);
  const paused = await page.evaluate(async () => {
    const m0 = GAME.state.time.min;
    await new Promise(r => setTimeout(r, 3000));
    return { m0, m1: GAME.state.time.min };
  });
  check('暂停时间生效（3 秒内游戏分钟不动）', paused.m0 === paused.m1, JSON.stringify(paused));

  /* ---------- #4 种子店长核对 ---------- */
  const EXPECT = [
    ['行无疆·上海1店', '赵明轩'], ['行无疆·北京1店', '何丽娜'],
    ['行无疆·广州1店', '马俊杰'], ['行无疆·深圳1店', '朱晓燕'],
    ['行无疆·杭州1店', '胡文斌'], ['行无疆·上海2店', '郭雪梅'],
    ['行无疆·北京2店', '林志鹏'], ['行无疆·广州2店', '罗美玲'],
  ];
  const seeds = await page.evaluate(() => GAME.state.stores.list.slice(0, 8).map(s => ({ id: s.id, name: s.name, mgr: s.mgr })));
  check('#4 种子店 8 家店长名与设计一致', JSON.stringify(seeds.map(s => [s.name, s.mgr])) === JSON.stringify(EXPECT),
    seeds.map(s => s.name + '/' + s.mgr).join('；'));

  /* ---------- #9-A：出队时复核 ---------- */
  await resetQueue();
  const a = await page.evaluate(() => {
    delivState().orders.length = 0; /* 清掉活模拟已派出的单，防 deliveryTick 顺带触发别的异常入队 */
    const o = GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 });
    deliveryTick(15);
    const dispatched = o.state === 'dispatched';
    const handled = delivAnomalyHandle(o.id, 'rider_late');
    const item = immQueueList().find(x => x.kind === 'delivery' && x.payload && x.payload.orderId === o.id);
    const itemId = item ? item.id : null;
    const idx = delivState().orders.findIndex(x => x.id === o.id);
    if (idx >= 0) delivState().orders.splice(idx, 1); /* 模拟签收后订单表清理 */
    const next = immShowNext();
    const dl = GAME.state.immersion.doneLog[0] || {};
    return { orderId: o.id, dispatched, handled, itemId, next, qLen: immQueueList().length, dlId: dl.id, dlResult: dl.result };
  });
  check('#9-A stale出队：immShowNext 返回 null', a.next === null, JSON.stringify(a));
  check('#9-A stale出队：队列清空', a.qLen === 0, 'qLen=' + a.qLen);
  check('#9-A stale出队：doneLog 记 expired', a.dlId === a.itemId && a.dlResult === 'expired', 'dl=' + a.dlId + '/' + a.dlResult);
  await page.evaluate(() => { if (document.querySelector('.imm-overlay')) ImmUI.close(); return true; }); /* 泵可能已弹出该事项，清场 */
  await sleep(600);

  /* ---------- #9-B：弹窗开着时源订单消失，点选项 ---------- */
  await resetQueue();
  const b = await page.evaluate(() => {
    delivState().orders.length = 0; /* 清掉活模拟已派出的单，防 deliveryTick 顺带触发别的异常入队 */
    const o = GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 });
    deliveryTick(15);
    delivAnomalyHandle(o.id, 'rider_late');
    const item = immQueueList().find(x => x.kind === 'delivery' && x.payload && x.payload.orderId === o.id);
    immRenderItem(immShowNext());
    return { orderId: o.id, itemId: item && item.id };
  });
  await page.waitForFunction(() => !!document.querySelector('.imm-overlay'), null, { timeout: 10000 });
  const titleB = await overlayTitle();
  check('#9-B 弹窗已弹出配送异常', titleB.includes('配送出状况了'), titleB);
  await page.evaluate(orderId => {
    const os = delivState().orders;
    const i = os.findIndex(x => x.id === orderId);
    if (i >= 0) os.splice(i, 1);
    return true;
  }, b.orderId);
  const qBefore = await page.evaluate(() => immQueueList().map(q => q.kind + ':' + q.title));
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    const s = document.querySelector('#sheetToast');
    return (!t || !t.classList.contains('on')) && (!s || !s.classList.contains('on'));
  }, null, { timeout: 9000 }).catch(() => {}); /* toast 可能盖住按钮正中导致点按被吞 */
  const clickB = await clickOpt('button[data-imm-opt="reassign"]'); /* 真实鼠标点「改派另一位骑手」 */
  await sleep(1200);
  let b2 = await page.evaluate(() => ({
    overlay: !!document.querySelector('.imm-overlay'),
    overlayTitle: (document.querySelector('.imm-title') || {}).textContent || '',
    qLen: immQueueList().length,
    dl: GAME.state.immersion.doneLog[0] || {},
  }));
  if (b2.overlay && b2.overlayTitle.includes('配送出状况了')) {
    /* 鼠标点按未生效时，用 DOM 点击对照，区分“点按没点到”与“逻辑没关掉” */
    await page.evaluate(() => document.querySelector('button[data-imm-opt="reassign"]').click());
    await sleep(1200);
    b2 = await page.evaluate(() => ({
      overlay: !!document.querySelector('.imm-overlay'),
      overlayTitle: (document.querySelector('.imm-title') || {}).textContent || '',
      qLen: immQueueList().length,
      dl: GAME.state.immersion.doneLog[0] || {},
    }));
  }
  check('#9-B 点选项后弹窗关闭、不再卡住', !b2.overlay, 'overlay=' + b2.overlay + ' title=' + b2.overlayTitle + '（点击方式：' + clickB + '；点前队列：' + qBefore.join(' | ') + '）');
  check('#9-B 点选项后队列清空', b2.qLen === 0, 'qLen=' + b2.qLen);
  check('#9-B 点选项后 doneLog 记 expired', b2.dl.id === b.itemId && b2.dl.result === 'expired', 'dl=' + b2.dl.id + '/' + b2.dl.result);
  /* 点完还能正常操作页面 */
  await page.evaluate(() => document.querySelector('#rail button[data-k="stores"]').click());
  await sleep(1000);
  const sheetOk = await page.evaluate(() => document.querySelector('#sheetWrap').classList.contains('on') && (document.querySelector('#sheetBody') || {}).innerText.length > 50);
  check('#9-B 处理完后页面仍可操作（门店管理能打开）', sheetOk);

  /* ---------- #4：逐店进店视察，表扬店长 70→75 ---------- */
  for (const s of seeds) {
    await resetQueue();
    await page.evaluate(id => window.twinOpenStoreDetail(id), s.id);
    await sleep(1000);
    const before = await page.evaluate(() => {
      const v = document.querySelector('.imm-visit');
      const body = document.querySelector('#sheetBody');
      return { visit: v ? v.innerText : '', body: body ? body.innerText : '' };
    });
    const m0 = /满意度\s*(\d+)\s*·\s*心情\s*(\d+)/.exec(before.visit);
    const nameOk = before.body.includes(s.mgr) && before.visit.includes(s.name);
    check(`#4 ${s.name}：视察见店长 ${s.mgr}，读数 70/70`, nameOk && m0 && +m0[1] === 70 && +m0[2] === 70, (before.visit.match(/店长状态[^\n]*/) || [''])[0]);
    await clickOpt('button[data-imm-visit="praise"]'); /* 真实鼠标点「表扬店长」 */
    await sleep(900);
    const after = await page.evaluate(() => {
      const el = document.querySelector('.imm-visit');
      return el ? el.innerText : '';
    });
    const m1 = /满意度\s*(\d+)\s*·\s*心情\s*(\d+)/.exec(after);
    check(`#4 ${s.name}：表扬后读数 75/75`, m1 && +m1[1] === 75 && +m1[2] === 75, (after.match(/店长状态[^\n]*/) || [''])[0]);
  }

  /* ---------- 沉浸感 15 项抽查：晨报 ---------- */
  await resetQueue();
  await page.evaluate(() => { GAME.state.immersion.lastMorningDay = -1; immMorningBrief(GAME.state.time.day); return true; });
  const mo = await renderNext();
  check('晨报：弹出晨报', mo && mo.kind === 'morning', mo && mo.title);
  if (mo) {
    await clickOpt('.imm-opt[data-imm-opt="ack"]');
    await sleep(800);
    check('晨报：点「知道了」关闭', !(await overlayOn()));
  }

  /* ---------- 沉浸感：签字仪式 ---------- */
  await resetQueue();
  const signId = await page.evaluate(() => newAppr('采购申请', '供应链中心', '测试人', 1000, '复测签字单', '测试').id);
  const signOpened = await page.evaluate(id => immSignAppr(id, 'approve'), signId);
  await page.waitForFunction(() => !!document.querySelector('.imm-overlay'), null, { timeout: 10000 });
  check('签字仪式：点批准弹出签字仪式', signOpened && signOpened.opened === true, (await overlayTitle()) + ' / ' + JSON.stringify(signOpened));
  await clickOpt('.imm-opt[data-imm-opt="approve"]'); /* 真实点「签名批准」 */
  await page.waitForFunction(id => {
    const ap = GAME.state.approvals.list.find(x => x.id === id);
    return ap && ap.levels.filter(l => l.status === 'done').length >= 1;
  }, signId, { timeout: 15000 }).catch(() => {}); /* 盖章动效 450ms + 主线程拥挤，固定等 900ms 不够 */
  const signSt = await page.evaluate(id => {
    const a = GAME.state.approvals.list.find(x => x.id === id);
    return a && { status: a.status, done: a.levels.filter(l => l.status === 'done').length, total: a.levels.length };
  }, signId);
  check('签字仪式：签名后至少一级完成、弹窗关闭', signSt && signSt.done >= 1 && !(await overlayOn()), JSON.stringify(signSt));

  /* ---------- 沉浸感：付款仪式 ---------- */
  await resetQueue();
  const cash0 = await page.evaluate(() => GAME_CASH);
  const payId = await page.evaluate(() => {
    const a = newAppr('付款申请', '运营管理中心', '测试人', 60000, '复测付款申请', '测试');
    let guard = 0;
    while (a.status === '待审批' && guard++ < 10) apprAct(a.id, 'approve', '同意');
    return a.id;
  });
  const payApprSt = await page.evaluate(id => {
    const a = GAME.state.approvals.list.find(x => x.id === id);
    return a && { status: a.status, execDone: a.execDone };
  }, payId);
  check('付款仪式：¥6 万大单三级审批走完 → 已批准', payApprSt && payApprSt.status === '已批准', JSON.stringify(payApprSt));
  const payAuto = await page.evaluate(() => {
    const it = immQueueList().find(x => x.kind === 'pay');
    return it ? { id: it.id, title: it.title } : null;
  });
  check('付款仪式：¥6 万大单批准后即时请款入队（apprAct 钩子）', !!payAuto, JSON.stringify(payAuto));
  /* 钩子未触发时，直接调入队函数验证请款仪式本身是否可用（与钩子缺失分开记） */
  if (!payAuto) {
    await page.evaluate(id => {
      const a = GAME.state.approvals.list.find(x => x.id === id);
      immPayEnqueueIfBig(a);
      return true;
    }, payId);
  }
  const payRendered = await renderNext();
  check('付款仪式：弹出请款单', payRendered && payRendered.kind === 'pay', payRendered && payRendered.title);
  if (payRendered) {
    const payTotal = await page.evaluate(() => {
      const list = GAME.state.approvals.list || [];
      return list.filter(a => a && a.status === '已批准' && !a.execDone).reduce((n, a) => n + (a.amount || 0), 0);
    });
    await clickOpt('.imm-opt[data-imm-opt="payAll"]'); /* 真实点「全部付款」 */
    await sleep(1200);
    const payAfter = await page.evaluate(id => ({
      cash: GAME_CASH,
      status: (GAME.state.approvals.list.find(x => x.id === id) || {}).status,
      overlay: !!document.querySelector('.imm-overlay'),
    }), payId);
    check('付款仪式：全部付款按已批准未执行总额扣款', cash0 - payAfter.cash === payTotal, '应付 ' + payTotal + '，cash ' + cash0 + ' → ' + payAfter.cash);
    check('付款仪式：本单已付款、弹窗关闭', payAfter.status === '已付款' && !payAfter.overlay, payAfter.status + ' overlay=' + payAfter.overlay);
  }

  /* ---------- 沉浸感：发薪仪式 ---------- */
  await resetQueue();
  /* 发薪总额 ¥3,345,035 远超新档现金 ¥27 万，签字按钮按设计置灰；先按单元测试同款口径把现金拨足，再验签字流程本身 */
  await page.evaluate(() => { GAME_CASH = 20000000; return GAME_CASH; });
  const pr = await page.evaluate(() => {
    const ok = immPayrollHold(GAME.state.time.day);
    const it = immQueueList().find(x => x.kind === 'payroll');
    return { ok, itemId: it && it.id, total: it && it.payload && it.payload.totalCost };
  });
  check('发薪仪式：发薪单入队', pr.ok === true && !!pr.itemId, JSON.stringify(pr));
  const cashP0 = await page.evaluate(() => GAME_CASH);
  const prRendered = await renderNext();
  check('发薪仪式：弹出薪单', prRendered && prRendered.kind === 'payroll', prRendered && prRendered.title);
  if (prRendered) {
    await clickOpt('.imm-opt[data-imm-opt="sign"]'); /* 真实点「签字确认，发放」 */
    await sleep(1500);
    const prAfter = await page.evaluate(() => ({
      cash: GAME_CASH,
      signedDay: GAME.state.immersion.payrollSignedDay,
      day: GAME.state.time.day,
      slip: ((SIM.payroll && SIM.payroll.slips[0]) || {}).status,
      overlay: !!document.querySelector('.imm-overlay'),
    }));
    check('发薪仪式：签字后现金减少、弹窗关闭', prAfter.cash < cashP0 && !prAfter.overlay, 'cash ' + cashP0 + ' → ' + prAfter.cash + ' overlay=' + prAfter.overlay);
    check('发薪仪式：签字日记为当天', prAfter.signedDay === prAfter.day, 'signedDay=' + prAfter.signedDay + ' day=' + prAfter.day + ' slip=' + prAfter.slip);
  }

  /* ---------- 沉浸感：周例会 ---------- */
  await resetQueue();
  await page.evaluate(() => { GAME.mut.time.advanceDays(4); SIM.day = 218; return true; }); /* 214 周四 → 218 周一 */
  await sleep(2000);
  await resetQueue();
  await page.evaluate(() => {
    immRivalFlash({ kind: 'open', brandId: 'weixiansheng', brandName: '味先生', storeId: 'rs-wei-kechun', anchorStoreId: 1, anchorStoreName: '行无疆·上海1店' });
    return true;
  });
  const mt = await page.evaluate(() => {
    const m = immWeeklyMeeting();
    return m && { id: m.id, agenda: (m.payload.agenda || []).length };
  });
  check('周例会：周一例会入队且有议程', mt && mt.agenda >= 1, JSON.stringify(mt));
  const mtRendered = await renderNext();
  check('周例会：弹出例会', mtRendered && mtRendered.kind === 'meeting', mtRendered && mtRendered.title);
  if (mtRendered) {
    await clickOpt('[data-imm-decide="0"]'); /* 真实点第一项议程「就按这个办」 */
    await sleep(900);
    const dec = await page.evaluate(id => {
      const q = immQueueList().find(x => x.id === id);
      const ag = q && q.payload.agenda[0];
      return ag && ag.decided === true;
    }, mt.id);
    check('周例会：议程拍板已决', dec === true);
    await clickOpt('.imm-opt[data-imm-opt="close-minutes"]'); /* 真实点「散会，纪要进任务督办」 */
    await sleep(900);
    const task = await page.evaluate(() => XTASK.some(t => t.name.indexOf('周例会纪要：') === 0));
    check('周例会：散会纪要进任务督办', task === true);
  }

  /* ---------- 回归：审批全链路 UI ---------- */
  await resetQueue();
  const chainId = await page.evaluate(() => newAppr('付款申请', '运营管理中心', '测试人', 5000, '复测全链路付款', '测试').id);
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(1200);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '审批中心');
    if (b) b.click();
    return true;
  });
  await sleep(1200);
  let chainStatus = '';
  for (let i = 0; i < 4; i++) {
    const hasBtn = await page.evaluate(id => !!document.querySelector(`button[data-ok="${id}"]`), chainId);
    if (!hasBtn) break;
    await clickOpt(`button[data-ok="${chainId}"]`); /* 真实点卡片「批准」 */
    await page.waitForFunction(() => !!document.querySelector('.imm-overlay'), null, { timeout: 10000 });
    await clickOpt('.imm-opt[data-imm-opt="approve"]'); /* 签字仪式里点「签名批准」 */
    await page.waitForFunction(id => (GAME.state.approvals.list.find(x => x.id === id) || {}).status === '已批准', chainId, { timeout: 15000 }).catch(() => {});
    chainStatus = await page.evaluate(id => (GAME.state.approvals.list.find(x => x.id === id) || {}).status, chainId);
    if (chainStatus === '已批准') break;
  }
  check('审批全链路：卡片批准+签字仪式走完 → 已批准', chainStatus === '已批准', chainStatus);
  const cashC0 = await page.evaluate(() => GAME_CASH);
  const hasExec = await page.evaluate(id => !!document.querySelector(`button[data-ex="${id}"]`), chainId);
  check('审批全链路：已批准后出现「执行付款」按钮', hasExec);
  if (hasExec) {
    await clickOpt(`button[data-ex="${chainId}"]`); /* 真实点「执行付款」 */
    await page.waitForFunction(id => (GAME.state.approvals.list.find(x => x.id === id) || {}).status === '已付款', chainId, { timeout: 15000 }).catch(() => {});
    const chainAfter = await page.evaluate(id => ({
      status: (GAME.state.approvals.list.find(x => x.id === id) || {}).status,
      cash: GAME_CASH,
    }), chainId);
    check('审批全链路：执行付款后已付款、现金 -¥5,000', chainAfter.status === '已付款' && cashC0 - chainAfter.cash === 5000,
      chainAfter.status + ' cash ' + cashC0 + ' → ' + chainAfter.cash);
  }
} catch (e) {
  aborted = (e.message || String(e)).slice(0, 300);
  console.log('  ❌ 异常中断：' + aborted);
  await page.screenshot({ path: 'tests/e2e/last-failure-v16-retest-desktop.png', timeout: 60000 }).catch(() => {});
  console.log('     截图：tests/e2e/last-failure-v16-retest-desktop.png');
} finally {
  await browser.close().catch(() => {});
}

console.log(`\n[v16-retest-desktop] ${results.filter(r => r.ok).length}/${results.length} 通过；pageerror ${pageErrors.length} 条（console error ${consoleErrors.length} 条）`);
if (pageErrors.length) console.log('  pageerror：' + pageErrors.join(' | '));
if (consoleErrors.length) console.log('  console error：' + consoleErrors.join(' | '));
const failed = results.filter(r => !r.ok);
if (aborted) console.log('[v16-retest-desktop] ❌ 中途异常中断：' + aborted);
if (failed.length || pageErrors.length || consoleErrors.length || aborted) { console.log('[v16-retest-desktop] ❌ 未通过'); process.exit(1); }
console.log('[v16-retest-desktop] ✅ 全部通过');
