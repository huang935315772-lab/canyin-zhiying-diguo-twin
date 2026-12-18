/* v1.6 第二次返修 · 桌面端终测（测试组专用，不改游戏代码）
 * 覆盖：4 个 bug 专项（①晨报 ok 结案 ②投诉信 wait 结案 ③¥6万 pay-big 即时入队+17:00汇总 ④执行付款按钮默认视图/归档）、
 * 15 项沉浸感快速复核（#1–#15 各 1 项）、#9/#4 回归抽查、审批全链路、发薪单据、云存档本地段。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v16-retest2-desktop.mjs
 * （需 8896/8897 在跑；全新浏览器 profile，不动用户真实存档） */
import { chromium } from 'playwright';

const TWIN = 'http://127.0.0.1:8896/twin.html';
const results = [];
let aborted = '';
const pageErrors = [];
const consoleErrors = [];
const BENIGN = /Cannot style non-existing layer/;
const flags = {};
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* 弹层按钮真点击：先鼠标点（走命中测试）；15 秒内点不下去则 DOM 点击对照，并记下走了哪条路 */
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
const doneLog0 = () => page.evaluate(() => GAME.state.immersion.doneLog[0] || null);

try {
  console.log('[v16-retest2-desktop] 加载 ' + TWIN);
  await page.goto(TWIN, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(9000); /* 地图 + 沉浸感启动 */
  check('页面加载完成，顶栏现金牌渲染', true);
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click()); /* 暂停时间 */
  await page.waitForTimeout(300);
  const paused = await page.evaluate(async () => {
    const m0 = GAME.state.time.min;
    await new Promise(r => setTimeout(r, 3000));
    return { m0, m1: GAME.state.time.min };
  });
  check('暂停时间生效（3 秒内游戏分钟不动）', paused.m0 === paused.m1, JSON.stringify(paused));

  /* ================= Bug ① 晨报「知道了」 ================= */
  await resetQueue();
  await page.evaluate(() => { GAME.state.immersion.lastMorningDay = -1; immMorningBrief(GAME.state.time.day); return true; });
  const mo = await renderNext();
  check('① 晨报：弹出晨报', mo && mo.kind === 'morning', mo && mo.title);
  if (mo) {
    const clickM = await clickOpt('.imm-opt[data-imm-opt="ok"]'); /* 真实点「知道了」 */
    await sleep(800);
    const dlM = await doneLog0();
    check('① 晨报：点「知道了」关闭弹层', !(await overlayOn()), '点击方式：' + clickM);
    check('① 晨报：doneLog 记 ok', dlM && dlM.kind === 'morning' && dlM.result === 'ok', JSON.stringify(dlM));
    flags.morningOk = dlM && dlM.kind === 'morning' && dlM.result === 'ok';
  } else { flags.morningOk = false; }

  /* ================= Bug ② 投诉信「先晾着」 ================= */
  await resetQueue();
  const cashC0 = await page.evaluate(() => GAME_CASH);
  const comp = await page.evaluate(() => {
    const day = GAME.state.time.day;
    const id = 'C-TEST-' + day;
    const cs = custState();
    cs.complaints.push({ id: id, storeId: 1, day: day, kind: '1星差评', seg: 'office', handled: false, ref: null });
    const it = immComplaintLetter(id);
    return { id, itemId: it && it.id, title: it && it.title };
  });
  check('② 投诉信：1星投诉入队成信', !!comp.itemId, JSON.stringify(comp));
  const compRendered = await renderNext();
  check('② 投诉信：弹出顾客来信', compRendered && compRendered.kind === 'complaint', compRendered && compRendered.title);
  if (compRendered) {
    const clickC = await clickOpt('.imm-opt[data-imm-opt="wait"]'); /* 真实点「先晾着」 */
    await sleep(800);
    const dlC = await doneLog0();
    const compAfter = await page.evaluate(id => {
      const c = custState().complaints.filter(x => x.id === id)[0];
      return { cash: GAME_CASH, handled: c ? c.handled : null };
    }, comp.id);
    check('② 投诉信：点「先晾着」关闭弹层', !(await overlayOn()), '点击方式：' + clickC);
    check('② 投诉信：doneLog 记 wait', dlC && dlC.kind === 'complaint' && dlC.result === 'wait', JSON.stringify(dlC));
    check('② 投诉信：现金不变、投诉仍未处理', compAfter.cash === cashC0 && compAfter.handled === false,
      'cash ' + cashC0 + ' → ' + compAfter.cash + ' handled=' + compAfter.handled);
    flags.complaintWait = dlC && dlC.result === 'wait' && compAfter.cash === cashC0 && compAfter.handled === false;
  } else { flags.complaintWait = false; }

  /* ================= Bug ③ ¥6万大单 pay-big + 17:00 汇总 ================= */
  await resetQueue();
  const cashD0 = await page.evaluate(() => GAME_CASH);
  const bigId = await page.evaluate(() => {
    const a = newAppr('付款申请', '运营管理中心', '测试人', 60000, '复测大额付款', '测试');
    let guard = 0;
    while (a.status === '待审批' && guard++ < 10) apprAct(a.id, 'approve', '同意');
    return a.id;
  });
  const bigSt = await page.evaluate(id => {
    const a = GAME.state.approvals.list.find(x => x.id === id);
    return a && { status: a.status, execDone: a.execDone };
  }, bigId);
  check('③ 大单：¥6 万三级审批走完 → 已批准', bigSt && bigSt.status === '已批准', JSON.stringify(bigSt));
  const bigQ = await page.evaluate(id => {
    const it = immQueueList().find(x => x.sourceKey === 'pay-big-' + id);
    return it ? { id: it.id, kind: it.kind, title: it.title } : null;
  }, bigId);
  check('③ 大单：批准后请款即时入队（pay-big 项出现）', !!bigQ && bigQ.kind === 'pay', JSON.stringify(bigQ));
  const bigRendered = await renderNext();
  check('③ 大单：弹出大额请款', bigRendered && bigRendered.kind === 'pay' && (bigRendered.title || '').indexOf('大额请款') === 0,
    bigRendered && bigRendered.title);
  if (bigRendered) {
    await clickOpt('.imm-opt[data-imm-opt="payAll"]'); /* 真实点「付款」 */
    await sleep(1200);
    const bigAfter = await page.evaluate(id => ({
      cash: GAME_CASH,
      status: (GAME.state.approvals.list.find(x => x.id === id) || {}).status,
      overlay: !!document.querySelector('.imm-overlay'),
    }), bigId);
    check('③ 大单：付款后扣款 ¥60,000、单子已付款', bigAfter.status === '已付款' && cashD0 - bigAfter.cash === 60000,
      'cash ' + cashD0 + ' → ' + bigAfter.cash + ' status=' + bigAfter.status);
    flags.payBig = bigAfter.status === '已付款' && cashD0 - bigAfter.cash === 60000;
  } else { flags.payBig = false; }
  /* 17:00 汇总路径：小单（<¥5万，不触发 pay-big）批准后，immPayRequest（sim.js 17:00 调的同一函数）应照常汇总入队 */
  await resetQueue();
  const smallId = await page.evaluate(() => {
    const a = newAppr('付款申请', '运营管理中心', '测试人', 5000, '复测汇总小单', '测试');
    let guard = 0;
    while (a.status === '待审批' && guard++ < 10) apprAct(a.id, 'approve', '同意');
    return a.id;
  });
  const sumQ = await page.evaluate(() => {
    const it = immPayRequest();
    return it ? { id: it.id, sourceKey: it.sourceKey, total: it.payload && it.payload.total } : null;
  });
  const dayNow = await page.evaluate(() => GAME.state.time.day);
  check('③ 汇总：17:00 汇总路径不受影响（小单汇总入队，sourceKey pay-当天，总额 ¥5,000）',
    !!sumQ && sumQ.sourceKey === 'pay-' + dayNow && sumQ.total === 5000, JSON.stringify(sumQ));
  const sumRendered = await renderNext();
  check('③ 汇总：弹出汇总请款', sumRendered && sumRendered.kind === 'pay', sumRendered && sumRendered.title);
  if (sumRendered) {
    await clickOpt('.imm-opt[data-imm-opt="later"]'); /* 「先不付」：单子留待执行，不扣款 */
    await sleep(800);
    const smallAfter = await page.evaluate(id => ({
      status: (GAME.state.approvals.list.find(x => x.id === id) || {}).status,
      overlay: !!document.querySelector('.imm-overlay'),
    }), smallId);
    check('③ 汇总：先不付后单子仍为已批准待执行、弹层关闭', smallAfter.status === '已批准' && !smallAfter.overlay, JSON.stringify(smallAfter));
  }

  /* ================= Bug ④ 执行付款按钮（默认视图/归档） =================
   * 同时也是审批全链路回归：卡片批准 + 签字仪式走完 → 已批准。 */
  await resetQueue();
  const chainId = await page.evaluate(() => newAppr('付款申请', '运营管理中心', '测试人', 5000, '复测执行付款', '测试').id);
  await page.evaluate(() => document.querySelector('#rail button[data-k="hq"]').click());
  await sleep(1200);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '审批中心');
    if (b) b.click();
    return true;
  });
  await sleep(1200);
  let chainStatus = '';
  flags.signSeen = false;
  for (let i = 0; i < 4; i++) {
    const hasBtn = await page.evaluate(id => !!document.querySelector(`button[data-ok="${id}"]`), chainId);
    if (!hasBtn) break;
    await clickOpt(`button[data-ok="${chainId}"]`); /* 真实点卡片「批准」 */
    await page.waitForFunction(() => !!document.querySelector('.imm-overlay'), null, { timeout: 10000 }).catch(() => {});
    if (await overlayOn()) flags.signSeen = true;
    await clickOpt('.imm-opt[data-imm-opt="approve"]'); /* 签字仪式里点「签名批准」 */
    await page.waitForFunction(id => (GAME.state.approvals.list.find(x => x.id === id) || {}).status === '已批准', chainId, { timeout: 15000 }).catch(() => {});
    chainStatus = await page.evaluate(id => (GAME.state.approvals.list.find(x => x.id === id) || {}).status, chainId);
    if (chainStatus === '已批准') break;
  }
  check('④/全链路：卡片批准+签字仪式走完 → 已批准', chainStatus === '已批准', chainStatus);
  const cashE0 = await page.evaluate(() => GAME_CASH);
  const hasExec = await page.evaluate(id => !!document.querySelector(`button[data-ex="${id}"]`), chainId);
  check('④ 默认视图（待办事项）：已批准后出现「执行付款」按钮', hasExec);
  if (hasExec) {
    await clickOpt(`button[data-ex="${chainId}"]`); /* 真实点「执行付款」 */
    await page.waitForFunction(id => (GAME.state.approvals.list.find(x => x.id === id) || {}).status === '已付款', chainId, { timeout: 15000 }).catch(() => {});
    await sleep(800);
    const chainAfter = await page.evaluate(id => ({
      status: (GAME.state.approvals.list.find(x => x.id === id) || {}).status,
      cash: GAME_CASH,
      stillInDefault: !!document.querySelector(`button[data-ex="${id}"]`),
      titleGone: !((document.querySelector('#sheetBody') || {}).innerText || '').includes('复测执行付款'),
    }), chainId);
    check('④ 执行付款后扣款 ¥5,000、状态已付款', chainAfter.status === '已付款' && cashE0 - chainAfter.cash === 5000,
      chainAfter.status + ' cash ' + cashE0 + ' → ' + chainAfter.cash);
    check('④ 执行后移出默认视图（按钮消失、标题不在待办列表）',
      chainAfter.stillInDefault === false && chainAfter.titleGone === true, JSON.stringify(chainAfter));
    /* 切「全部状态」：应可见归档 */
    await page.evaluate(() => {
      const sel = document.querySelector('#afStatus');
      sel.value = '';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    });
    await sleep(900);
    const archived = await page.evaluate(() => {
      const txt = (document.querySelector('#sheetBody') || {}).innerText || '';
      return { hasTitle: txt.includes('复测执行付款'), hasPaid: txt.includes('已付款') };
    });
    check('④ 切「全部状态」可见归档（标题+已付款）', archived.hasTitle && archived.hasPaid, JSON.stringify(archived));
    /* 切回默认视图，不影响后续 */
    await page.evaluate(() => {
      const sel = document.querySelector('#afStatus');
      sel.value = '待办';
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    });
    await sleep(600);
  }

  /* ================= 15 项快速复核 ================= */
  check('#1 晨报：doneLog 有 morning/ok（见 Bug ①）', flags.morningOk === true);
  /* #2 员工主动请示：同店 3 日内未处理投诉 ≥3 条 → 店长请示。
   * 注意：immAskScan 一次扫出多类请示（现金/供应/离职等），队首不一定是差评项；
   * 须按 payload.sub === 'badreview' 定位本项，用 immOpenItem 直达渲染，别用 renderNext 取队首。 */
  await resetQueue();
  const ask = await page.evaluate(() => {
    const day = GAME.state.time.day;
    const cs = custState();
    for (let i = 0; i < 3; i++) cs.complaints.push({ id: 'C-ASK-' + day + '-' + i, storeId: 1, day: day, kind: '出餐慢', seg: 'office', handled: false, ref: null });
    const made = immAskScan(day);
    const it = immQueueList().find(x => x.kind === 'ask' && x.payload && x.payload.sub === 'badreview');
    return { made: made && made.length, itemId: it && it.id, title: it && it.title };
  });
  check('#2 请示：差评发酵入队（店长请示）', !!ask.itemId, JSON.stringify(ask));
  if (ask.itemId) {
    const askOpened = await page.evaluate(id => { const el = immOpenItem(id); return !!el; }, ask.itemId);
    check('#2 请示：直达弹出差评请示', askOpened && (await overlayTitle()).includes('差评'), await overlayTitle());
    await clickOpt('.imm-opt[data-imm-opt="watch"]'); /* 「先不管，盯着」 */
    await sleep(800);
    const dlA = await page.evaluate(id => {
      const dl = GAME.state.immersion.doneLog.find(d => d.id === id) || null;
      const stillQ = immQueueList().some(q => q.id === id);
      return { dl, stillQ };
    }, ask.itemId);
    check('#2 请示：点选项后结案进 doneLog（result watch）、出队', dlA.dl && dlA.dl.kind === 'ask' && dlA.dl.result === 'watch' && !dlA.stillQ, JSON.stringify(dlA));
    await page.evaluate(() => { if (document.querySelector('.imm-overlay')) ImmUI.close(); return true; }); /* 点完可能自动弹出队里下一件，清场 */
    await sleep(500);
  }
  check('#3 签字仪式：审批链路中签字仪式弹层出现（见 Bug ④）', flags.signSeen === true);
  /* #5 对手出招新闻推送 */
  await resetQueue();
  await page.evaluate(() => {
    immRivalFlash({ kind: 'open', brandId: 'weixiansheng', brandName: '味先生', storeId: 'rs-wei-kechun', anchorStoreId: 1, anchorStoreName: '行无疆·上海1店' });
    return true;
  });
  const rivalRendered = await renderNext();
  check('#5 对手快讯：贴身开店快讯弹出', rivalRendered && rivalRendered.kind === 'rival', rivalRendered && rivalRendered.title);
  if (rivalRendered) {
    const firstOpt = await page.evaluate(() => {
      const b = document.querySelector('.imm-opt');
      return b ? b.dataset.immOpt : null;
    });
    if (firstOpt) await clickOpt(`.imm-opt[data-imm-opt="${firstOpt}"]`);
    await sleep(800);
    const dlR = await doneLog0();
    check('#5 对手快讯：点选项后结案进 doneLog', dlR && dlR.kind === 'rival' && !(await overlayOn()), 'opt=' + firstOpt + ' dl=' + JSON.stringify(dlR));
  }
  /* #6 危机总监急报 */
  await resetQueue();
  const crisis = await page.evaluate(() => {
    const o = crisisRaiseOmen('食安', { storeId: 1, force: true, sub: '食安抽检' });
    const it = immQueueList().find(x => x.kind === 'crisis');
    return { omenId: o && o.id, itemId: it && it.id, title: it && it.title };
  });
  check('#6 危机急报：食安苗头登记后急报入队', !!crisis.itemId, JSON.stringify(crisis));
  const crisisRendered = await renderNext();
  if (crisisRendered) {
    await clickOpt('.imm-opt[data-imm-opt="watch"]'); /* 「先盯着」 */
    await sleep(800);
    const dlCr = await doneLog0();
    check('#6 危机急报：点选项后结案进 doneLog', dlCr && dlCr.kind === 'crisis' && !(await overlayOn()), JSON.stringify(dlCr));
  }
  /* #7 老板声望与头衔 */
  const prestige = await page.evaluate(() => {
    const p = immPrestige();
    return { value: p && p.value, title: p && p.title, top: (document.querySelector('#immPrestige') || {}).textContent || '' };
  });
  check('#7 声望：immPrestige 有数值/头衔、顶栏有显示', prestige.value != null && !!prestige.title && prestige.top.length > 0, JSON.stringify(prestige));
  /* #8 员工主动找老板 */
  await resetQueue();
  const talk = await page.evaluate(() => {
    const emps = (typeof _immEmps === 'function' ? _immEmps() : (GAME.state.employees.list || []));
    const e = emps[0];
    const it = immEnqueue({
      kind: 'talk', title: e.name + '想跟您聊聊', sourceKey: 'talk-leave-' + e.id + '-' + GAME.state.time.day,
      speaker: { name: e.name, pid: e.pid || 0, role: e.slot || e.pos || '', from: '' },
      body: '老板，我最近一直在想，是不是该换个环境了。',
      payload: { sub: 'leave', empId: e.id, empName: e.name, intent: 75 },
      options: [
        { id: 'raise', label: '留下来，我给你加薪', hint: '按薪档上浮一档' },
        { id: 'letgo', label: '好聚好散', hint: '不挽留，按正常流程走' },
      ],
    });
    return { empId: e.id, empName: e.name, itemId: it && it.id };
  });
  check('#8 找老板：离职风险谈话入队', !!talk.itemId, JSON.stringify(talk));
  const talkRendered = await renderNext();
  if (talkRendered) {
    await clickOpt('.imm-opt[data-imm-opt="letgo"]'); /* 「好聚好散」 */
    await sleep(800);
    const dlT = await doneLog0();
    check('#8 找老板：点选项后结案进 doneLog', dlT && dlT.kind === 'talk' && !(await overlayOn()), JSON.stringify(dlT));
  }
  /* #10 供应商亲自来谈价：伪造价格指数 8% 跌幅，触发谈价 */
  await resetQueue();
  const sup = await page.evaluate(() => {
    const day = GAME.state.time.day;
    const st = GAME.state.immersion;
    st.supplier.hist['肉类'] = [{ day: day - 1, idx: 100 }, { day: day, idx: 92 }];
    const it = _immSupplierMaybeTalk('肉类', day);
    return { itemId: it && it.id, title: it && it.title };
  });
  check('#10 供应商：指数异动后谈价入队', !!sup.itemId, JSON.stringify(sup));
  const supRendered = await renderNext();
  if (supRendered) {
    await clickOpt('.imm-opt[data-imm-opt="accept"]'); /* 「接受新价」 */
    await sleep(800);
    const dlS = await doneLog0();
    check('#10 供应商：点选项后结案进 doneLog', dlS && dlS.kind === 'supplier' && !(await overlayOn()), JSON.stringify(dlS));
  }
  check('#11 投诉信：doneLog 有 complaint/wait（见 Bug ②）', flags.complaintWait === true);
  check('#12 付款仪式：pay-big 付款完成（见 Bug ③）', flags.payBig === true);
  /* #13 发薪日仪式（见下节 H，这里先占位，H 跑完后补记） */
  /* #14 对手与媒体来信 */
  await resetQueue();
  const letter = await page.evaluate(() => {
    const it = immLetter('press');
    return { itemId: it && it.id, title: it && it.title };
  });
  check('#14 媒体来信：采访邀约入队', !!letter.itemId, JSON.stringify(letter));
  const letterRendered = await renderNext();
  if (letterRendered) {
    await clickOpt('.imm-opt[data-imm-opt="decline"]'); /* 「拒绝采访」 */
    await sleep(800);
    const dlL = await doneLog0();
    check('#14 媒体来信：点选项后结案进 doneLog', dlL && dlL.kind === 'letter' && !(await overlayOn()), JSON.stringify(dlL));
  }
  /* #15 周例会：切到周一（214 周四 → 218 周一） */
  await resetQueue();
  await page.evaluate(() => { GAME.mut.time.advanceDays(4); SIM.day = 218; return true; });
  await sleep(1500);
  await resetQueue();
  await page.evaluate(() => {
    immRivalFlash({ kind: 'open', brandId: 'weixiansheng', brandName: '味先生', storeId: 'rs-wei-kechun', anchorStoreId: 1, anchorStoreName: '行无疆·上海1店' });
    return true;
  }); /* 先埋一个对手急事，例会议程才有可拍板事项（上轮同款） */
  const mt = await page.evaluate(() => {
    const m = immWeeklyMeeting();
    return m && { id: m.id, agenda: (m.payload.agenda || []).length };
  });
  check('#15 周例会：周一例会入队且有议程', mt && mt.agenda >= 1, JSON.stringify(mt));
  const mtRendered = await renderNext();
  check('#15 周例会：弹出例会', mtRendered && mtRendered.kind === 'meeting', mtRendered && mtRendered.title);
  if (mtRendered) {
    await clickOpt('[data-imm-decide="0"]'); /* 第一项议程「就按这个办」 */
    await sleep(900);
    const dec = await page.evaluate(id => {
      const q = immQueueList().find(x => x.id === id);
      const ag = q && q.payload.agenda[0];
      return ag && ag.decided === true;
    }, mt.id);
    check('#15 周例会：议程拍板已决', dec === true);
    await clickOpt('.imm-opt[data-imm-opt="close-minutes"]'); /* 「散会，纪要进任务督办」 */
    await sleep(900);
    const task = await page.evaluate(() => XTASK.some(t => t.name.indexOf('周例会纪要：') === 0));
    check('#15 周例会：散会纪要进任务督办', task === true);
  }

  /* ================= #9/#4 回归抽查 ================= */
  /* #9-A：stale 出队时复核 */
  await resetQueue();
  const a = await page.evaluate(() => {
    delivState().orders.length = 0;
    const o = GAME.mut.delivery.placeOrder({ storeId: 1, type: 'delivery', amount: 40, distKm: 2 });
    deliveryTick(15);
    const handled = delivAnomalyHandle(o.id, 'rider_late');
    const item = immQueueList().find(x => x.kind === 'delivery' && x.payload && x.payload.orderId === o.id);
    const itemId = item ? item.id : null;
    const idx = delivState().orders.findIndex(x => x.id === o.id);
    if (idx >= 0) delivState().orders.splice(idx, 1);
    const next = immShowNext();
    const dl = GAME.state.immersion.doneLog[0] || {};
    return { orderId: o.id, handled, itemId, next, qLen: immQueueList().length, dlId: dl.id, dlResult: dl.result };
  });
  check('#9-A stale出队：immShowNext 返回 null、队列清空、doneLog 记 expired',
    a.next === null && a.qLen === 0 && a.dlId === a.itemId && a.dlResult === 'expired', JSON.stringify(a));
  await page.evaluate(() => { if (document.querySelector('.imm-overlay')) ImmUI.close(); return true; });
  await sleep(600);
  /* #9-B：弹窗开着时源订单消失，点选项 */
  await resetQueue();
  const b = await page.evaluate(() => {
    delivState().orders.length = 0;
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
  await page.waitForFunction(() => {
    const t = document.querySelector('#toast');
    const s = document.querySelector('#sheetToast');
    return (!t || !t.classList.contains('on')) && (!s || !s.classList.contains('on'));
  }, null, { timeout: 9000 }).catch(() => {});
  const clickB = await clickOpt('button[data-imm-opt="reassign"]');
  await sleep(1200);
  let b2 = await page.evaluate(() => ({
    overlay: !!document.querySelector('.imm-overlay'),
    overlayTitle: (document.querySelector('.imm-title') || {}).textContent || '',
    qLen: immQueueList().length,
    dl: GAME.state.immersion.doneLog[0] || {},
  }));
  if (b2.overlay && b2.overlayTitle.includes('配送出状况了')) {
    await page.evaluate(() => document.querySelector('button[data-imm-opt="reassign"]').click());
    await sleep(1200);
    b2 = await page.evaluate(() => ({
      overlay: !!document.querySelector('.imm-overlay'),
      overlayTitle: (document.querySelector('.imm-title') || {}).textContent || '',
      qLen: immQueueList().length,
      dl: GAME.state.immersion.doneLog[0] || {},
    }));
  }
  check('#9-B 点选项后弹窗关闭、不再卡住', !b2.overlay, 'overlay=' + b2.overlay + ' title=' + b2.overlayTitle + '（点击方式：' + clickB + '）');
  check('#9-B 点选项后队列清空、doneLog 记 expired',
    b2.qLen === 0 && b2.dl.id === b.itemId && b2.dl.result === 'expired', 'qLen=' + b2.qLen + ' dl=' + b2.dl.id + '/' + b2.dl.result);
  flags.stale9 = b2.qLen === 0 && b2.dl.id === b.itemId && b2.dl.result === 'expired' && a.next === null;
  /* #4：抽一家店（广州1店 马俊杰）表扬 70→75 */
  await resetQueue();
  const gzId = await page.evaluate(() => (GAME.state.stores.list.find(s => s.name === '行无疆·广州1店') || {}).id);
  await page.evaluate(id => window.twinOpenStoreDetail(id), gzId); /* 广州1店 */
  await sleep(1000);
  const before = await page.evaluate(() => {
    const v = document.querySelector('.imm-visit');
    const body = document.querySelector('#sheetBody');
    return { visit: v ? v.innerText : '', body: body ? body.innerText : '' };
  });
  const m0 = /满意度\s*(\d+)\s*·\s*心情\s*(\d+)/.exec(before.visit);
  check('#4 广州1店：视察见店长 马俊杰，读数 70/70',
    before.body.includes('马俊杰') && m0 && +m0[1] === 70 && +m0[2] === 70,
    (before.visit.match(/店长状态[^\n]*/) || [''])[0]);
  await clickOpt('button[data-imm-visit="praise"]');
  await sleep(900);
  const after = await page.evaluate(() => {
    const el = document.querySelector('.imm-visit');
    return el ? el.innerText : '';
  });
  const m1 = /满意度\s*(\d+)\s*·\s*心情\s*(\d+)/.exec(after);
  check('#4 广州1店：表扬后读数 75/75', m1 && +m1[1] === 75 && +m1[2] === 75,
    (after.match(/店长状态[^\n]*/) || [''])[0]);
  flags.praise4 = m1 && +m1[1] === 75 && +m1[2] === 75;
  check('#4 进店视察：表扬数值可见（见上两项）', flags.praise4 === true);
  check('#9 stale 配送单可关闭（见 #9-A/#9-B）', flags.stale9 === true);

  /* ================= 发薪单据（#13） ================= */
  await resetQueue();
  await page.evaluate(() => { GAME_CASH = 20000000; return GAME_CASH; }); /* 发薪总额 ¥3,345,035，须先拨足现金 */
  const pr = await page.evaluate(() => {
    const ok = immPayrollHold(GAME.state.time.day);
    const it = immQueueList().find(x => x.kind === 'payroll');
    return { ok, itemId: it && it.id, total: it && it.payload && it.payload.totalCost };
  });
  check('#13 发薪：发薪单入队', pr.ok === true && !!pr.itemId, JSON.stringify(pr));
  const cashP0 = await page.evaluate(() => GAME_CASH);
  const prRendered = await renderNext();
  check('#13 发薪：弹出薪单', prRendered && prRendered.kind === 'payroll', prRendered && prRendered.title);
  if (prRendered) {
    await clickOpt('.imm-opt[data-imm-opt="sign"]'); /* 「签字确认，发放」 */
    await sleep(1500);
    const prAfter = await page.evaluate(() => ({
      cash: GAME_CASH,
      signedDay: GAME.state.immersion.payrollSignedDay,
      day: GAME.state.time.day,
      slip: ((SIM.payroll && SIM.payroll.slips[0]) || {}).status,
      overlay: !!document.querySelector('.imm-overlay'),
    }));
    check('#13 发薪：签字后现金减少、弹窗关闭', prAfter.cash < cashP0 && !prAfter.overlay, 'cash ' + cashP0 + ' → ' + prAfter.cash + ' overlay=' + prAfter.overlay);
    check('#13 发薪：签字日记为当天', prAfter.signedDay === prAfter.day, 'signedDay=' + prAfter.signedDay + ' day=' + prAfter.day + ' slip=' + prAfter.slip);
    flags.payroll13 = prAfter.cash < cashP0 && !prAfter.overlay && prAfter.signedDay === prAfter.day;
  } else { flags.payroll13 = false; }
  check('#13 发薪日仪式：发薪单据全流程通过', flags.payroll13 === true);
} catch (e) {
  aborted = (e.message || String(e)).slice(0, 300);
  console.log('  ❌ 异常中断：' + aborted);
  await page.screenshot({ path: 'tests/e2e/last-failure-v16-retest2-desktop.png', timeout: 60000 }).catch(() => {});
  console.log('     截图：tests/e2e/last-failure-v16-retest2-desktop.png');
} finally {
  await ctx.close().catch(() => {});
}

/* ---------- 云存档本地段：全新 profile，桌面端 ---------- */
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p2 = await ctx2.newPage();
const perr2 = [];
p2.on('pageerror', e => perr2.push(e.message.slice(0, 200)));
try {
  console.log('[v16-retest2-cloud-local] 加载 ' + TWIN + '（全新 profile）');
  await p2.goto(TWIN, { waitUntil: 'load', timeout: 90000 });
  await p2.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await p2.waitForTimeout(8000);
  const before = await p2.evaluate(() => ({ day: GAME.state.time.day, cash: GAME_CASH, stores: GAME.state.stores.list.length }));
  await p2.evaluate(() => document.querySelector('#btnSave').click());
  await p2.waitForTimeout(1500);
  const saved = await p2.evaluate(() => {
    try {
      const raw = localStorage.getItem('twin_save_v1');
      if (!raw) return null;
      const p = JSON.parse(raw);
      return { format: p.format, savedDay: p.savedDay };
    } catch (e) { return { error: String(e) }; }
  });
  check('云存档本地段：手动保存写 twin_save_v1（format 1）', saved && saved.format === 1 && saved.savedDay === before.day, JSON.stringify(saved));
  await p2.reload({ waitUntil: 'load', timeout: 90000 });
  await p2.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await p2.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click());
  await p2.waitForTimeout(1500);
  const after = await p2.evaluate(() => ({ day: GAME.state.time.day, cash: GAME_CASH, stores: GAME.state.stores.list.length }));
  check('云存档本地段：重载后读档恢复（天/门店数一致，现金在活模拟进账容差内）',
    after.day === before.day && after.stores === before.stores && Math.abs(after.cash - before.cash) <= 100, JSON.stringify({ before, after }));
  if (perr2.length) console.log('  云存档段 pageerror：' + perr2.join(' | '));
} catch (e) {
  aborted = (e.message || String(e)).slice(0, 300);
  console.log('  ❌ 云存档本地段异常中断：' + aborted);
  await p2.screenshot({ path: 'tests/e2e/last-failure-v16-retest2-cloud.png', timeout: 60000 }).catch(() => {});
} finally {
  await ctx2.close().catch(() => {});
  await browser.close().catch(() => {});
}

console.log(`\n[v16-retest2-desktop] ${results.filter(r => r.ok).length}/${results.length} 通过；pageerror ${pageErrors.length} 条（console error ${consoleErrors.length} 条）`);
if (pageErrors.length) console.log('  pageerror：' + pageErrors.join(' | '));
if (consoleErrors.length) console.log('  console error：' + consoleErrors.join(' | '));
const failed = results.filter(r => !r.ok);
if (aborted) console.log('[v16-retest2-desktop] ❌ 中途异常中断：' + aborted);
if (failed.length || pageErrors.length || consoleErrors.length || aborted) { console.log('[v16-retest2-desktop] ❌ 未通过'); process.exit(1); }
console.log('[v16-retest2-desktop] ✅ 全部通过');
