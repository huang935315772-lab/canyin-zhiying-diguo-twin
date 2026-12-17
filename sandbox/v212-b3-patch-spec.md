# v2.12 B3 补丁规格（twin.html ← sandbox hq.js）

> 执行方：集成组。代码开发组只出规格，绝不直接改 twin.html。
> 事实源：`~/workspace/game-dev/sandbox/hq.js`（v2.12 开发活，含 B1/B2 回写）；
> 目标文件：`~/workspace/twin-repo/twin.html`（v2.11 HEAD `1a9e364`，38,028 行）。
> 生成方式：本文件由脚本逐字摘取两边原文生成，未做任何改写；行号为生成时实测行号。
> 生成时间：2026-12-11；twin.html md5 `e832d92e777a96a48e13c20136eda302`；sandbox hq.js md5 `969898537279213b5023c84205a669f9`。
> 替换方法：每处按“旧文本”整段精确匹配替换为“新文本”（含首尾行），替换后整文件行数变化 = 各处新旧行数差之和（F1 +9、F4 +1、F5 +2、F6 +3，合计 +15 行）。
> 替换后必跑：`scripts/check-hq-talent.mjs`（B4 校验脚本）应由报红转为全绿；再跑冒烟 15 项；F1 另须按下文浏览器实测。
> 更正说明：F6 旧文本实测止于 twin 3836 行（3837 行起为 `diag` 分支），任务简报“3817–3840”为误写，本规格以 3817–3836 为准。

---

## F1 · ceohub（CEO 经营指挥中枢）（`mod.sp === 'ceohub'`）

- 旧文本：twin.html 第 3272–3416 行，共 145 行。
- 新文本：sandbox hq.js 第 802–955 行，共 154 行。
- 差异要点：sandbox 版为守卫版：新增 `_fmtC/_fdC/_cashNow/_loanNow/_lead/_capMsg` 六个局部守卫；`fmt(GAME_CASH/GAME_LOAN)` 直读全部改为 `_fmtC(_cashNow()/_loanNow())`；`GAME.mut.money.repay` 调用前先判 `typeof GAME === 'undefined' || !GAME.mut || !GAME.mut.money || typeof GAME.mut.money.repay !== 'function'` 则直接 return；`renderSection/feedAdd/toastMsg/openSheet/closeSheet/$` 全部 typeof/空值守卫；`BIZ` 直读改为 typeof 守卫；`gDay/leadName/deptByName` 全部守卫；`window.twinOpenStoreDetail` 加 `typeof window !== 'undefined'` 守卫。功能语义不变。
- 验收：⚠ 替换后必须浏览器实测 CEO 指挥中枢才能放行：授信放款（借 ¥20 万 / ¥50 万）、提前还贷、终审（批准/驳回/执行）、督办（下发/催办）、指令派发、部门行点击跳转——六项全部走通、无 pageerror，方可合入。

### F1 旧文本（twin.html 3272–3416，逐字粘贴替换的源段）

```js
  if (mod.sp === 'ceohub') {
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof seedCross === 'function') seedCross();
    const stores = BIZ.storesX || [];
    const totalStores = typeof GAME_STORES !== 'undefined' ? GAME_STORES : 68;
    const openCnt = stores.filter(s => (s.status || '营业中') === '营业中').length;
    const stoppedCnt = stores.length - openCnt;
    const avgHealth = stores.length ? (stores.reduce((n, s) => n + (s.health || 85), 0) / stores.length).toFixed(1) : '88.0';
    const avgRating = stores.length ? (stores.reduce((n, s) => n + (s.rating || 4.3), 0) / stores.length).toFixed(1) : '4.3';
    const dayRevSum = stores.reduce((n, s) => n + (s.revenue || 0), 0);
    const scale = totalStores / Math.max(1, stores.length);
    const annRevYi = +((dayRevSum * scale * 365) / 100000000).toFixed(2);
    const lastSet = (typeof SIM !== 'undefined' && SIM.lastSettle) ? SIM.lastSettle : null;
    const liveToday = (typeof SIM !== 'undefined' && SIM.today) ? (SIM.today.rev || 0) : 0;
    const dailyInt = Math.round((GAME_LOAN || 0) * 0.0385 / 365);
    const paySum = (typeof SIM !== 'undefined' && SIM.calcPayrollSummary) ? SIM.calcPayrollSummary() : null;
    const monthlyFixed = (paySum ? paySum.totalCost * 0.35 : 687000) + stores.reduce((n, s) => n + ((s.area || 180) * 120), 0) * scale;
    const safeDays = monthlyFixed > 0 ? Math.max(0, Math.round(GAME_CASH / (monthlyFixed / 30))) : 99;

    // 2) Strategic OKRs & Plans
    const activePlans = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.filter(p => p.status === 'active') : [];
    const okrs = [
      ['全国门店规模目标', totalStores + ' / 100 家', Math.min(100, Math.round(totalStores))],
      ['年度营收目标（¥3.0 亿）', '年化 ¥' + annRevYi + ' 亿', Math.min(100, Math.round(annRevYi / 3 * 100))],
      ['门店平均健康度（目标 90）', avgHealth + ' 分 · 均分 ' + avgRating, Math.min(100, Math.round(+avgHealth))],
    ];

    // 3) CEO Sign-off Queue (APPR)
    const pendAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' || a.status === '已批准').sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, 5) : [];

    // 4) 14-Center Efficiency Leaderboard
    const deptRows = DEPTS.map(dp => {
      const eff = typeof deptEffLive === 'function' ? deptEffLive(dp) : dp.eff;
      const onJob = (typeof EMP !== 'undefined' && EMP) ? EMP.filter(e => e.dept === dp.id && e.status === '在职').length : dp.hc;
      const apCnt = (typeof APPR !== 'undefined' && APPR) ? APPR.filter(a => a.dept === dp.name && a.status === '待审批').length : 0;
      return { dp, eff, onJob, apCnt };
    }).sort((a, b) => b.eff - a.eff);

    // 5) Cross-center Red Flags
    const flags = [];
    stores.forEach(s => {
      if ((s.status || '营业中') !== '营业中') flags.push({ lv: '高', tx: s.name + ' 当前处于「' + s.status + '」状态', dept: '运营管理中心', act: () => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.id); } });
      else if ((s.health || 90) < 80 || (s.rating || 5) < 4) flags.push({ lv: '中', tx: s.name + ' 评分 ' + s.rating + ' / 健康度 ' + s.health + ' 分', dept: '运营管理中心', act: () => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.id); } });
    });
    (BIZ.inv || []).forEach(r => { if (r[4] === '告急') flags.push({ lv: '高', tx: '中央仓「' + r[0] + '」库存告急（仅够 ' + r[3].toFixed(1) + ' 天）', dept: '供应链中心', act: () => { openSheet('supply', '供应链'); } }); });
    if (typeof SIM !== 'undefined' && SIM.tax && SIM.tax.pendingReturns && SIM.tax.pendingReturns.length) {
      const rt = SIM.tax.pendingReturns[0];
      flags.push({ lv: rt.status === '逾期' ? '高' : '中', tx: rt.period + ' ' + rt.title + '（' + rt.status + ' · ' + fmt(rt.taxDue) + '）', dept: '财务管理中心', act: () => { curDept = deptById('fin'); renderSection('hq', '总部总览'); } });
    }
    if (typeof EMP !== 'undefined' && EMP && typeof computeIntent === 'function') {
      const highRisk = EMP.filter(e => e.potential === '高' && computeIntent(e) >= 65);
      if (highRisk.length) flags.push({ lv: '中', tx: '高潜骨干 ' + highRisk[0].name + ' 离职意愿偏高（' + computeIntent(highRisk[0]) + '%）', dept: '人力资源中心', act: () => { if (typeof openProfile === 'function') openProfile(highRisk[0].id); } });
    }

    // 6) CEO Directives (XTASK)
    const tasks = (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) ? XTASK.filter(t => t.pr < 100).slice(0, 5) : [];

    // 8) Executive Briefing (LIFE.feed / SIM.logArr)
    const feeds = (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.feed) && LIFE.feed.length)
      ? LIFE.feed.slice(0, 6).map(f => fmtDate(f.day) + ' · ' + f.dept + ' · ' + f.actor + ' ' + f.text)
      : (typeof SIM !== 'undefined' && SIM.logArr ? SIM.logArr.slice(0, 6).map(l => fmtDate(l.day) + ' ' + l.time + ' · [' + l.kind + '] ' + l.text) : []);

    el.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px">' +
        [['可用现金 / 安全天数', fmt(GAME_CASH), '可支撑约 ' + safeDays + ' 天'], ['银行贷款（3.85%）', fmt(GAME_LOAN), '日息约 ' + fmt(dailyInt)], ['今日实时 / 昨日营收', fmt(liveToday), lastSet ? ('昨日全店 ' + fmt(lastSet.rev) + ' · 净利 ' + fmt(lastSet.profit)) : ('8 店日均 ' + fmt(dayRevSum))], ['门店网络健康', totalStores + ' 家', '营业 ' + openCnt + ' / 异常停业 ' + stoppedCnt]].map(k => '<div class="kpiS glass" style="padding:7px 10px"><div class="l">' + k[0] + '</div><div class="v" style="font-size:15.5px">' + k[1] + '</div><div class="d">' + k[2] + '</div></div>').join('') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">年度战略目标与扩张管线</b>' +
          okrs.map(o => '<div style="margin-top:6px"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:700"><span>' + o[0] + '</span><b style="color:#EAF2FB">' + o[1] + '</b></div><div class="bar2" style="margin-top:3px"><i style="width:' + o[2] + '%"></i></div></div>').join('') +
          '<div class="kvR" style="margin-top:6px"><span>进行中扩张批次</span><b>' + (activePlans.length ? activePlans.length + ' 批筹建中' : '暂无进行中扩张') + '</b></div>' +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">资本运作与银行授信（年化 3.85%）</b>' +
          '<div class="kvR" style="margin-top:4px"><span>当前贷款余额</span><b>' + fmt(GAME_LOAN) + '（日息 ' + fmt(dailyInt) + '）</b></div>' +
          '<div class="kvR"><span>新开 1 家门店参考投资</span><b>¥116,000（当前现金可开 ' + Math.floor(GAME_CASH / 116000) + ' 家）</b></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="actBtn" id="ceoBorrow20">授信放款 +¥20万</button><button class="actBtn" id="ceoBorrow50">授信放款 +¥50万</button><button class="actBtn blue" id="ceoRepay20">提前还贷 ¥20万</button></div>' +
          '<div id="ceoCapMsg" style="font-size:11.5px;color:#7BC98F;font-weight:800;margin-top:5px"></div>' +
        '</div>' +
      '</div>' +
      '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;margin-bottom:10px">' +
        '<b style="font-size:12px;color:#FFD98A">CEO 终审与高额决策签批（待处理 ' + pendAppr.length + ' 件）</b>' +
        (pendAppr.length ? '<table class="pl" style="margin-top:5px"><tr><th>单号 · 事项</th><th>申请部门</th><th class="r">金额</th><th>状态</th><th></th></tr>' + pendAppr.map(a => '<tr><td>' + a.no + ' · ' + a.title + '</td><td>' + a.dept + '</td><td class="r">' + (a.amount ? fmt(a.amount) : '—') + '</td><td><span class="pill ' + (a.status === '待审批' ? 'mid' : '') + '">' + a.status + '</span></td><td class="r">' + (a.status === '待审批' ? '<button class="actBtn" data-ceo-ok="' + a.id + '" style="padding:2px 7px">批准</button> <button class="actBtn red" data-ceo-no="' + a.id + '" style="padding:2px 7px">驳回</button>' : '<button class="actBtn blue" data-ceo-ex="' + a.id + '" style="padding:2px 7px">执行</button>') + '</td></tr>').join('') + '</table>' : '<div class="cpNote" style="margin-top:4px">当前暂无需要 CEO 终审的待批单据。</div>') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">全公司跨中心红线预警（' + flags.length + ' 项）</b>' +
          (flags.length ? flags.slice(0, 4).map((fl, fi) => '<div class="kvR"><span><span class="pill ' + (fl.lv === '高' ? 'warn' : 'mid') + '">' + fl.lv + '</span> ' + fl.tx + '</span><span style="display:flex;gap:4px"><button class="actBtn" data-ceo-fl="' + fi + '" style="padding:2px 6px;font-size:10.5px">处理</button><button class="actBtn blue" data-ceo-sup="' + fi + '" style="padding:2px 6px;font-size:10.5px">督办</button></span></div>').join('') : '<div class="cpNote" style="margin-top:4px">各中心运营平稳，暂无重大红线预警。</div>') +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">下发重点督办 / 重点任务（' + tasks.length + ' 项）</b>' +
          '<div style="display:flex;gap:5px;margin:6px 0"><input id="ceoDirTxt" placeholder="输入督办指令…" style="flex:1;background:rgba(18,40,68,.75);border:1px solid var(--line);border-radius:6px;color:#fff;padding:4px 8px;font:inherit;font-size:11.5px"><select id="ceoDirDept" style="background:rgba(18,40,68,.75);border:1px solid var(--line);border-radius:6px;color:#FFD98A;padding:4px;font:inherit;font-size:11.5px">' + DEPTS.filter(x => x.id !== 'ceo').map(x => '<option>' + x.name + '</option>').join('') + '</select><button class="actBtn" id="ceoDirSend" style="padding:4px 9px">派发</button></div>' +
          tasks.slice(0, 3).map((t, ti) => '<div class="kvR"><span>' + t.name + '（' + t.dept + '）</span><span><b>' + t.pr + '%</b> <button class="actBtn" data-ceo-tk="' + ti + '" style="padding:1px 6px;font-size:10.5px;margin-left:4px">催办</button></span></div>').join('') +
        '</div>' +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1.1fr 1fr;gap:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">14 大中心执行力透视（点击进入）</b>' +
          '<table class="pl" style="margin-top:4px"><tr><th>中心 · 负责人</th><th class="r">效率</th><th class="r">在岗/编</th><th class="r">预算</th><th class="r">待批</th></tr>' +
          deptRows.map(r => '<tr data-ceo-dp="' + r.dp.id + '" style="cursor:pointer"><td>' + r.dp.name + ' · <span style="color:var(--mut)">' + portraitImg(leadName(r.dp), 24) + ' ' + leadName(r.dp) + '</span></td><td class="r" style="color:' + (r.eff >= 90 ? '#7BC98F' : r.eff < 80 ? '#FF9D9D' : '#FFD98A') + '"><b>' + r.eff + '</b></td><td class="r">' + r.onJob + '/' + r.dp.hc + '</td><td class="r">' + r.dp.used + '%</td><td class="r">' + (r.apCnt || '—') + '</td></tr>').join('') +
        '</table></div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">高管经营简报与近期大事</b>' +
          (feeds.length ? feeds.map(f => '<div style="font-size:11.5px;color:var(--mut);padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.07);line-height:1.5">' + f + '</div>').join('') : '<div class="cpNote" style="margin-top:4px">暂无新动态。</div>') +
        '</div>' +
      '</div>';

    // Wire interactions
    const borrowFn = amt => {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && GAME.mut.money.borrowOp385) {
        GAME.mut.money.borrowOp385(amt);
        renderMod(el, d, mod);
        $('#ceoCapMsg').textContent = '✔ 已获批银行授信放款 ' + fmt(amt) + '（年利率 3.85%），可用现金已增加。';
      }
    };
    $('#ceoBorrow20').addEventListener('click', () => borrowFn(200000));
    $('#ceoBorrow50').addEventListener('click', () => borrowFn(500000));
    $('#ceoRepay20').addEventListener('click', () => {
      if (GAME_LOAN <= 0) { $('#ceoCapMsg').style.color = '#F5C86B'; $('#ceoCapMsg').textContent = '当前无待还银行贷款。'; return; }
      const amt = Math.min(200000, GAME_LOAN);
      if (GAME_CASH < amt) { $('#ceoCapMsg').style.color = '#FF9D9D'; $('#ceoCapMsg').textContent = '⚠ 可用现金不足 ' + fmt(amt) + '。'; return; }
      GAME.mut.money.repay(amt);
      renderMod(el, d, mod);
      $('#ceoCapMsg').textContent = '✔ 已提前归还贷款 ' + fmt(amt) + '，年利息支出进一步降低。';
    });
    el.querySelectorAll('[data-ceo-ok]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.ceoOk, 'approve', 'CEO 办公室终审同意'); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-no]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.ceoNo, 'reject', 'CEO 办公室暂缓驳回'); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-ex]').forEach(b => b.addEventListener('click', () => { if (typeof execAppr === 'function') execAppr(+b.dataset.ceoEx); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-fl]').forEach(b => b.addEventListener('click', () => { const fl = flags[+b.dataset.ceoFl]; if (fl && fl.act) fl.act(); }));
    el.querySelectorAll('[data-ceo-sup]').forEach(b => b.addEventListener('click', () => {
      const fl = flags[+b.dataset.ceoSup];
      if (fl && typeof XTASK !== 'undefined') { XTASK.unshift({ name: 'CEO 督办：' + fl.tx, dept: fl.dept, owner: leadName(deptByName(fl.dept)), due: gDay + 2, pr: 0 }); toastMsg('已向「' + fl.dept + '」下发重点督办'); renderMod(el, d, mod); }
    }));
    $('#ceoDirSend').addEventListener('click', () => {
      const txt = ($('#ceoDirTxt').value || '').trim(), dpName = $('#ceoDirDept').value;
      if (!txt) { toastMsg('请输入指令内容'); return; }
      if (typeof XTASK !== 'undefined') XTASK.unshift({ name: 'CEO 指令：' + txt, dept: dpName, owner: leadName(deptByName(dpName)), due: gDay + 3, pr: 0 });
      if (typeof feedAdd === 'function') feedAdd('CEO 办公室', '创始人', '向 ' + dpName + ' 下发重点指令：「' + txt + '」', '决策');
      toastMsg('✔ 已下发指令至 ' + dpName);
      renderMod(el, d, mod);
    });
    el.querySelectorAll('[data-ceo-tk]').forEach(b => b.addEventListener('click', () => {
      const tk = tasks[+b.dataset.ceoTk];
      if (tk) { tk.pr = Math.min(100, (tk.pr || 0) + 25); toastMsg('已催办「' + tk.name + '」，当前进度 ' + tk.pr + '%'); renderMod(el, d, mod); }
    }));
    el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => {
      const target = deptById(tr.dataset.ceoDp);
      if (target) { curDept = target; renderSection('hq', '总部总览'); }
    }));
    return;
  }
```

### F1 新文本（sandbox hq.js 802–955，逐字粘贴替换的目标段）

```js
  if (mod.sp === 'ceohub') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（CEO 经营指挥中枢）。全局量全部 typeof 守卫，
    // 沙箱里缺失时用 fallback，不抛错；不动总部总览 secHQ。
    const _fmtC = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const _fdC = (typeof fmtDate === 'function') ? fmtDate : function (d0) { return '第' + d0 + ' 天'; };
    const _cashNow = function () { return (typeof GAME_CASH !== 'undefined') ? GAME_CASH : 0; };
    const _loanNow = function () { return (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : 0; };
    const _lead = function (dp) { return (typeof leadName === 'function') ? leadName(dp) : (dp.lead || ''); };
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof seedCross === 'function') seedCross();
    const stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const totalStores = (typeof GAME_STORES !== 'undefined' ? GAME_STORES : 68);
    const openCnt = stores.filter(s => (s.status || '营业中') === '营业中').length;
    const stoppedCnt = stores.length - openCnt;
    const avgHealth = stores.length ? (stores.reduce((n, s) => n + (s.health || 85), 0) / stores.length).toFixed(1) : '88.0';
    const avgRating = stores.length ? (stores.reduce((n, s) => n + (s.rating || 4.3), 0) / stores.length).toFixed(1) : '4.3';
    const dayRevSum = stores.reduce((n, s) => n + (s.revenue || 0), 0);
    const scale = totalStores / Math.max(1, stores.length);
    const annRevYi = +((dayRevSum * scale * 365) / 100000000).toFixed(2);
    const lastSet = (typeof SIM !== 'undefined' && SIM.lastSettle) ? SIM.lastSettle : null;
    const liveToday = (typeof SIM !== 'undefined' && SIM.today) ? (SIM.today.rev || 0) : 0;
    const dailyInt = Math.round(_loanNow() * 0.0385 / 365);
    const paySum = (typeof SIM !== 'undefined' && SIM.calcPayrollSummary) ? SIM.calcPayrollSummary() : null;
    const monthlyFixed = (paySum ? paySum.totalCost * 0.35 : 687000) + stores.reduce((n, s) => n + ((s.area || 180) * 120), 0) * scale;
    const safeDays = monthlyFixed > 0 ? Math.max(0, Math.round(_cashNow() / (monthlyFixed / 30))) : 99;

    // 2) Strategic OKRs & Plans
    const activePlans = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.filter(p => p.status === 'active') : [];
    const okrs = [
      ['全国门店规模目标', totalStores + ' / 100 家', Math.min(100, Math.round(totalStores))],
      ['年度营收目标（¥3.0 亿）', '年化 ¥' + annRevYi + ' 亿', Math.min(100, Math.round(annRevYi / 3 * 100))],
      ['门店平均健康度（目标 90）', avgHealth + ' 分 · 均分 ' + avgRating, Math.min(100, Math.round(+avgHealth))],
    ];

    // 3) CEO Sign-off Queue (APPR)
    const pendAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' || a.status === '已批准').sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, 5) : [];

    // 4) 14-Center Efficiency Leaderboard
    const deptRows = DEPTS.map(dp => {
      const eff = typeof deptEffLive === 'function' ? deptEffLive(dp) : dp.eff;
      const onJob = (typeof EMP !== 'undefined' && EMP) ? EMP.filter(e => e.dept === dp.id && e.status === '在职').length : dp.hc;
      const apCnt = (typeof APPR !== 'undefined' && APPR) ? APPR.filter(a => a.dept === dp.name && a.status === '待审批').length : 0;
      return { dp, eff, onJob, apCnt };
    }).sort((a, b) => b.eff - a.eff);

    // 5) Cross-center Red Flags
    const flags = [];
    stores.forEach(s => {
      if ((s.status || '营业中') !== '营业中') flags.push({ lv: '高', tx: s.name + ' 当前处于「' + s.status + '」状态', dept: '运营管理中心', act: () => { if (typeof window !== 'undefined' && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.id); } });
      else if ((s.health || 90) < 80 || (s.rating || 5) < 4) flags.push({ lv: '中', tx: s.name + ' 评分 ' + s.rating + ' / 健康度 ' + s.health + ' 分', dept: '运营管理中心', act: () => { if (typeof window !== 'undefined' && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.id); } });
    });
    ((typeof BIZ !== 'undefined' && BIZ.inv) ? BIZ.inv : []).forEach(r => { if (r[4] === '告急') flags.push({ lv: '高', tx: '中央仓「' + r[0] + '」库存告急（仅够 ' + r[3].toFixed(1) + ' 天）', dept: '供应链中心', act: () => { if (typeof openSheet === 'function') openSheet('supply', '供应链'); } }); });
    if (typeof SIM !== 'undefined' && SIM.tax && SIM.tax.pendingReturns && SIM.tax.pendingReturns.length) {
      const rt = SIM.tax.pendingReturns[0];
      flags.push({ lv: rt.status === '逾期' ? '高' : '中', tx: rt.period + ' ' + rt.title + '（' + rt.status + ' · ' + _fmtC(rt.taxDue) + '）', dept: '财务管理中心', act: () => { curDept = deptById('fin'); if (typeof renderSection === 'function') renderSection('hq', '总部总览'); } });
    }
    if (typeof EMP !== 'undefined' && EMP && typeof computeIntent === 'function') {
      const highRisk = EMP.filter(e => e.potential === '高' && computeIntent(e) >= 65);
      if (highRisk.length) flags.push({ lv: '中', tx: '高潜骨干 ' + highRisk[0].name + ' 离职意愿偏高（' + computeIntent(highRisk[0]) + '%）', dept: '人力资源中心', act: () => { if (typeof openProfile === 'function') openProfile(highRisk[0].id); } });
    }

    // 6) CEO Directives (XTASK)
    const tasks = (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) ? XTASK.filter(t => t.pr < 100).slice(0, 5) : [];

    // 8) Executive Briefing (LIFE.feed / SIM.logArr)
    const feeds = (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.feed) && LIFE.feed.length)
      ? LIFE.feed.slice(0, 6).map(f => _fdC(f.day) + ' · ' + f.dept + ' · ' + f.actor + ' ' + f.text)
      : (typeof SIM !== 'undefined' && SIM.logArr ? SIM.logArr.slice(0, 6).map(l => _fdC(l.day) + ' ' + l.time + ' · [' + l.kind + '] ' + l.text) : []);

    el.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px">' +
        [['可用现金 / 安全天数', _fmtC(_cashNow()), '可支撑约 ' + safeDays + ' 天'], ['银行贷款（3.85%）', _fmtC(_loanNow()), '日息约 ' + _fmtC(dailyInt)], ['今日实时 / 昨日营收', _fmtC(liveToday), lastSet ? ('昨日全店 ' + _fmtC(lastSet.rev) + ' · 净利 ' + _fmtC(lastSet.profit)) : ('8 店日均 ' + _fmtC(dayRevSum))], ['门店网络健康', totalStores + ' 家', '营业 ' + openCnt + ' / 异常停业 ' + stoppedCnt]].map(k => '<div class="kpiS glass" style="padding:7px 10px"><div class="l">' + k[0] + '</div><div class="v" style="font-size:15.5px">' + k[1] + '</div><div class="d">' + k[2] + '</div></div>').join('') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">年度战略目标与扩张管线</b>' +
          okrs.map(o => '<div style="margin-top:6px"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:700"><span>' + o[0] + '</span><b style="color:#EAF2FB">' + o[1] + '</b></div><div class="bar2" style="margin-top:3px"><i style="width:' + o[2] + '%"></i></div></div>').join('') +
          '<div class="kvR" style="margin-top:6px"><span>进行中扩张批次</span><b>' + (activePlans.length ? activePlans.length + ' 批筹建中' : '暂无进行中扩张') + '</b></div>' +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">资本运作与银行授信（年化 3.85%）</b>' +
          '<div class="kvR" style="margin-top:4px"><span>当前贷款余额</span><b>' + _fmtC(_loanNow()) + '（日息 ' + _fmtC(dailyInt) + '）</b></div>' +
          '<div class="kvR"><span>新开 1 家门店参考投资</span><b>¥116,000（当前现金可开 ' + Math.floor(_cashNow() / 116000) + ' 家）</b></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="actBtn" id="ceoBorrow20">授信放款 +¥20万</button><button class="actBtn" id="ceoBorrow50">授信放款 +¥50万</button><button class="actBtn blue" id="ceoRepay20">提前还贷 ¥20万</button></div>' +
          '<div id="ceoCapMsg" style="font-size:11.5px;color:#7BC98F;font-weight:800;margin-top:5px"></div>' +
        '</div>' +
      '</div>' +
      '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;margin-bottom:10px">' +
        '<b style="font-size:12px;color:#FFD98A">CEO 终审与高额决策签批（待处理 ' + pendAppr.length + ' 件）</b>' +
        (pendAppr.length ? '<table class="pl" style="margin-top:5px"><tr><th>单号 · 事项</th><th>申请部门</th><th class="r">金额</th><th>状态</th><th></th></tr>' + pendAppr.map(a => '<tr><td>' + a.no + ' · ' + a.title + '</td><td>' + a.dept + '</td><td class="r">' + (a.amount ? _fmtC(a.amount) : '—') + '</td><td><span class="pill ' + (a.status === '待审批' ? 'mid' : '') + '">' + a.status + '</span></td><td class="r">' + (a.status === '待审批' ? '<button class="actBtn" data-ceo-ok="' + a.id + '" style="padding:2px 7px">批准</button> <button class="actBtn red" data-ceo-no="' + a.id + '" style="padding:2px 7px">驳回</button>' : '<button class="actBtn blue" data-ceo-ex="' + a.id + '" style="padding:2px 7px">执行</button>') + '</td></tr>').join('') + '</table>' : '<div class="cpNote" style="margin-top:4px">当前暂无需要 CEO 终审的待批单据。</div>') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">全公司跨中心红线预警（' + flags.length + ' 项）</b>' +
          (flags.length ? flags.slice(0, 4).map((fl, fi) => '<div class="kvR"><span><span class="pill ' + (fl.lv === '高' ? 'warn' : 'mid') + '">' + fl.lv + '</span> ' + fl.tx + '</span><span style="display:flex;gap:4px"><button class="actBtn" data-ceo-fl="' + fi + '" style="padding:2px 6px;font-size:10.5px">处理</button><button class="actBtn blue" data-ceo-sup="' + fi + '" style="padding:2px 6px;font-size:10.5px">督办</button></span></div>').join('') : '<div class="cpNote" style="margin-top:4px">各中心运营平稳，暂无重大红线预警。</div>') +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">下发重点督办 / 重点任务（' + tasks.length + ' 项）</b>' +
          '<div style="display:flex;gap:5px;margin:6px 0"><input id="ceoDirTxt" placeholder="输入督办指令…" style="flex:1;background:rgba(18,40,68,.75);border:1px solid var(--line);border-radius:6px;color:#fff;padding:4px 8px;font:inherit;font-size:11.5px"><select id="ceoDirDept" style="background:rgba(18,40,68,.75);border:1px solid var(--line);border-radius:6px;color:#FFD98A;padding:4px;font:inherit;font-size:11.5px">' + DEPTS.filter(x => x.id !== 'ceo').map(x => '<option>' + x.name + '</option>').join('') + '</select><button class="actBtn" id="ceoDirSend" style="padding:4px 9px">派发</button></div>' +
          tasks.slice(0, 3).map((t, ti) => '<div class="kvR"><span>' + t.name + '（' + t.dept + '）</span><span><b>' + t.pr + '%</b> <button class="actBtn" data-ceo-tk="' + ti + '" style="padding:1px 6px;font-size:10.5px;margin-left:4px">催办</button></span></div>').join('') +
        '</div>' +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1.1fr 1fr;gap:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">14 大中心执行力透视（点击进入）</b>' +
          '<table class="pl" style="margin-top:4px"><tr><th>中心 · 负责人</th><th class="r">效率</th><th class="r">在岗/编</th><th class="r">预算</th><th class="r">待批</th></tr>' +
          deptRows.map(r => '<tr data-ceo-dp="' + r.dp.id + '" style="cursor:pointer"><td>' + r.dp.name + ' · <span style="color:var(--mut)">' + portraitImg(_lead(r.dp), 24) + ' ' + _lead(r.dp) + '</span></td><td class="r" style="color:' + (r.eff >= 90 ? '#7BC98F' : r.eff < 80 ? '#FF9D9D' : '#FFD98A') + '"><b>' + r.eff + '</b></td><td class="r">' + r.onJob + '/' + r.dp.hc + '</td><td class="r">' + r.dp.used + '%</td><td class="r">' + (r.apCnt || '—') + '</td></tr>').join('') +
        '</table></div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">高管经营简报与近期大事</b>' +
          (feeds.length ? feeds.map(f => '<div style="font-size:11.5px;color:var(--mut);padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.07);line-height:1.5">' + f + '</div>').join('') : '<div class="cpNote" style="margin-top:4px">暂无新动态。</div>') +
        '</div>' +
      '</div>';

    // Wire interactions
    const _capMsg = function (txt, color) { const m = (typeof $ === 'function') ? $('#ceoCapMsg') : null; if (m) { if (color) m.style.color = color; m.textContent = txt; } };
    const borrowFn = amt => {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && GAME.mut.money.borrowOp385) {
        GAME.mut.money.borrowOp385(amt);
        renderMod(el, d, mod);
        _capMsg('✔ 已获批银行授信放款 ' + _fmtC(amt) + '（年利率 3.85%），可用现金已增加。');
      }
    };
    const _b20 = (typeof $ === 'function') ? $('#ceoBorrow20') : null; if (_b20) _b20.addEventListener('click', () => borrowFn(200000));
    const _b50 = (typeof $ === 'function') ? $('#ceoBorrow50') : null; if (_b50) _b50.addEventListener('click', () => borrowFn(500000));
    const _r20 = (typeof $ === 'function') ? $('#ceoRepay20') : null; if (_r20) _r20.addEventListener('click', () => {
      if (_loanNow() <= 0) { _capMsg('当前无待还银行贷款。', '#F5C86B'); return; }
      const amt = Math.min(200000, _loanNow());
      if (_cashNow() < amt) { _capMsg('⚠ 可用现金不足 ' + _fmtC(amt) + '。', '#FF9D9D'); return; }
      if (typeof GAME === 'undefined' || !GAME.mut || !GAME.mut.money || typeof GAME.mut.money.repay !== 'function') return;
      GAME.mut.money.repay(amt);
      renderMod(el, d, mod);
      _capMsg('✔ 已提前归还贷款 ' + _fmtC(amt) + '，年利息支出进一步降低。');
    });
    el.querySelectorAll('[data-ceo-ok]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.ceoOk, 'approve', 'CEO 办公室终审同意'); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-no]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.ceoNo, 'reject', 'CEO 办公室暂缓驳回'); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-ex]').forEach(b => b.addEventListener('click', () => { if (typeof execAppr === 'function') execAppr(+b.dataset.ceoEx); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-fl]').forEach(b => b.addEventListener('click', () => { const fl = flags[+b.dataset.ceoFl]; if (fl && fl.act) fl.act(); }));
    el.querySelectorAll('[data-ceo-sup]').forEach(b => b.addEventListener('click', () => {
      const fl = flags[+b.dataset.ceoSup];
      if (fl && typeof XTASK !== 'undefined') { XTASK.unshift({ name: 'CEO 督办：' + fl.tx, dept: fl.dept, owner: (typeof leadName === 'function' && typeof deptByName === 'function') ? leadName(deptByName(fl.dept)) : '', due: (typeof gDay !== 'undefined' ? gDay : 0) + 2, pr: 0 }); if (typeof toastMsg === 'function') toastMsg('已向「' + fl.dept + '」下发重点督办'); renderMod(el, d, mod); }
    }));
    const _dirSend = (typeof $ === 'function') ? $('#ceoDirSend') : null; if (_dirSend) _dirSend.addEventListener('click', () => {
      const txt = ($('#ceoDirTxt').value || '').trim(), dpName = $('#ceoDirDept').value;
      if (!txt) { if (typeof toastMsg === 'function') toastMsg('请输入指令内容'); return; }
      if (typeof XTASK !== 'undefined') XTASK.unshift({ name: 'CEO 指令：' + txt, dept: dpName, owner: (typeof leadName === 'function' && typeof deptByName === 'function') ? leadName(deptByName(dpName)) : '', due: (typeof gDay !== 'undefined' ? gDay : 0) + 3, pr: 0 });
      if (typeof feedAdd === 'function') feedAdd('CEO 办公室', '创始人', '向 ' + dpName + ' 下发重点指令：「' + txt + '」', '决策');
      if (typeof toastMsg === 'function') toastMsg('✔ 已下发指令至 ' + dpName);
      renderMod(el, d, mod);
    });
    el.querySelectorAll('[data-ceo-tk]').forEach(b => b.addEventListener('click', () => {
      const tk = tasks[+b.dataset.ceoTk];
      if (tk) { tk.pr = Math.min(100, (tk.pr || 0) + 25); if (typeof toastMsg === 'function') toastMsg('已催办「' + tk.name + '」，当前进度 ' + tk.pr + '%'); renderMod(el, d, mod); }
    }));
    el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => {
      const target = deptById(tr.dataset.ceoDp);
      if (target) { curDept = target; if (typeof renderSection === 'function') renderSection('hq', '总部总览'); }
    }));
    return;
  }
```

---

## F4 · expops（选址评估与工程督办）（`mod.sp === 'expops'`）

- 旧文本：twin.html 第 3742–3794 行，共 53 行。
- 新文本：sandbox hq.js 第 956–1009 行，共 54 行。
- 差异要点：sandbox 版为守卫版：`BIZ.sites` 改为 typeof 守卫；`$('#expGoPipe')` 等 `$` 调用加 `(typeof $ === 'function')` 守卫；`closeSheet/openSheet/renderSection` 加 typeof 守卫；`$('#expSt…')/$('#expMsg')` 写操作改为先取元素判空再写。v2.11 盯梢铺位标记与「付定金锁点」逻辑（twin 侧新增）在 sandbox 版中同样存在，两边一致，不属本处差异。
- 验收：替换后冒烟：进入拓展建设中心 → 选址评估页可正常渲染，付定金锁点按钮行为不变。

### F4 旧文本（twin.html 3742–3794，逐字粘贴替换的源段）

```js
  if (mod.sp === 'expops') {
    const sites = BIZ.sites || [];
    const activePlan = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.find(p => p.status === 'active') : null;
    // v2.11：盯梢中的铺位在评分旁加标记、附「付定金锁点」按钮（只读 rivals 域，不改选址流程）。
    let _rvSt = null; try { if (typeof rivalState === 'function') _rvSt = rivalState(); } catch (e) {}
    const _rvDay = (typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : 0;
    const _watchOf = (i) => {
      if (!_rvSt || !_rvSt.siteWatch) return null;
      const w = _rvSt.siteWatch[i];
      return (w && w.state === '盯梢中') ? w : null;
    };
    const _watchBrand = (w) => {
      try { if (typeof rivalBrand === 'function') { const b = rivalBrand(w.brandId); if (b) return b.name; } } catch (e) {}
      return '对手';
    };
    el.innerHTML = '<h4>选址评估与工程督办</h4>' +
      (activePlan ? '<div class="kvR"><span>当前筹建：' + activePlan.city + ' ' + activePlan.count + ' 家（' + (activePlan.stages[activePlan.cur] ? activePlan.stages[activePlan.cur].name : '') + '）</span><button class="actBtn" id="expGoPipe">进入开店管线 →</button></div>' : '<div class="cpNote">当前暂无进行中的新店筹建批次，可在下面选址立项或进入开店管线发起。</div>') +
      '<table class="pl" style="margin-top:8px"><tr><th>候选铺位</th><th>商圈</th><th class="r">月租</th><th class="r">评分</th><th></th></tr>' +
      sites.map((s, i) => {
        const w = _watchOf(i);
        const mark = w ? ' <span class="pill warn" id="expWatch' + i + '">「' + _watchBrand(w) + '已在接触 · 还剩 ' + Math.max(0, w.deadlineDay - _rvDay) + ' 天」</span>' : '';
        const lockBtn = (w && !(w.lockedUntil > 0)) ? ' <button class="actBtn" data-exp-lock="' + i + '">付定金锁点</button>' : '';
        return '<tr><td>' + s[0] + '</td><td>' + s[1] + '</td><td class="r">' + s[3] + '</td><td class="r"><b>' + s[6] + '</b>' + mark + '</td><td class="r" id="expSt' + i + '"><button class="actBtn" data-exp-site="' + i + '">立项签约</button>' + lockBtn + '</td></tr>';
      }).join('') + '</table><div id="expMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    const gp = $('#expGoPipe');
    if (gp) gp.addEventListener('click', () => { closeSheet(); openSheet('develop', '城市发展'); renderSection('develop', '开店管线'); });
    el.querySelectorAll('[data-exp-site]').forEach(b => b.addEventListener('click', () => {
      const s = sites[+b.dataset.expSite];
      if (typeof newAppr === 'function') newAppr('门店选址', '拓展建设中心', '刘志强', 116000, '选址立项：' + s[0], s[1] + ' · 面积 ' + s[2] + ' · 月租 ' + s[3]);
      // v2.11：盯梢中的铺位，立项当场保住（对手退出，标记随之消失；审批创建即保住，不等审批执行）
      try { if (typeof rivalKeepSite === 'function') rivalKeepSite(+b.dataset.expSite); } catch (e) {}
      const wEl = (typeof $ === 'function') ? $('#expWatch' + b.dataset.expSite) : null; if (wEl && wEl.remove) wEl.remove();
      $('#expSt' + b.dataset.expSite).innerHTML = '<span class="pill">已报批</span>';
      $('#expMsg').textContent = '✔ 已为「' + s[0] + '」提交选址立项审批。';
    }));
    el.querySelectorAll('[data-exp-lock]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.expLock;
      let ok = false;
      try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.lockSite === 'function') ok = GAME.mut.rivals.lockSite(i); } catch (e) { ok = false; }
      if (ok) {
        if (b.remove) b.remove();
        // 倒计时已延长 30 天，刷新行内标记
        let left = null;
        try { const w2 = rivalState().siteWatch[i]; if (w2) left = Math.max(0, w2.deadlineDay - ((typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : 0)); } catch (e) {}
        const wEl = (typeof $ === 'function') ? $('#expWatch' + i) : null;
        if (wEl && left != null) { const bn = (() => { try { const w3 = rivalState().siteWatch[i]; return w3 ? _watchBrand(w3) : '对手'; } catch (e) { return '对手'; } })(); wEl.textContent = '「' + bn + '已在接触 · 还剩 ' + left + ' 天」'; }
        const mEl = (typeof $ === 'function') ? $('#expMsg') : null; if (mEl) mEl.textContent = '✔ 已为「' + sites[i][0] + '」付定金锁点，30 天内不会签给别人。';
      } else {
        if (typeof toastMsg === 'function') toastMsg('可用现金不足，付不了这笔定金。');
      }
    }));
    return;
  }
```

### F4 新文本（sandbox hq.js 956–1009，逐字粘贴替换的目标段）

```js
  if (mod.sp === 'expops') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（选址评估与工程督办）。全局量 typeof 守卫。
    const sites = (typeof BIZ !== 'undefined' && BIZ.sites) ? BIZ.sites : [];
    const activePlan = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.find(p => p.status === 'active') : null;
    // v2.11：盯梢中的铺位在评分旁加标记、附「付定金锁点」按钮（只读 rivals 域，不改选址流程）。
    let _rvSt = null; try { if (typeof rivalState === 'function') _rvSt = rivalState(); } catch (e) {}
    const _rvDay = (typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : 0;
    const _watchOf = (i) => {
      if (!_rvSt || !_rvSt.siteWatch) return null;
      const w = _rvSt.siteWatch[i];
      return (w && w.state === '盯梢中') ? w : null;
    };
    const _watchBrand = (w) => {
      try { if (typeof rivalBrand === 'function') { const b = rivalBrand(w.brandId); if (b) return b.name; } } catch (e) {}
      return '对手';
    };
    el.innerHTML = '<h4>选址评估与工程督办</h4>' +
      (activePlan ? '<div class="kvR"><span>当前筹建：' + activePlan.city + ' ' + activePlan.count + ' 家（' + (activePlan.stages[activePlan.cur] ? activePlan.stages[activePlan.cur].name : '') + '）</span><button class="actBtn" id="expGoPipe">进入开店管线 →</button></div>' : '<div class="cpNote">当前暂无进行中的新店筹建批次，可在下面选址立项或进入开店管线发起。</div>') +
      '<table class="pl" style="margin-top:8px"><tr><th>候选铺位</th><th>商圈</th><th class="r">月租</th><th class="r">评分</th><th></th></tr>' +
      sites.map((s, i) => {
        const w = _watchOf(i);
        const mark = w ? ' <span class="pill warn" id="expWatch' + i + '">「' + _watchBrand(w) + '已在接触 · 还剩 ' + Math.max(0, w.deadlineDay - _rvDay) + ' 天」</span>' : '';
        const lockBtn = (w && !(w.lockedUntil > 0)) ? ' <button class="actBtn" data-exp-lock="' + i + '">付定金锁点</button>' : '';
        return '<tr><td>' + s[0] + '</td><td>' + s[1] + '</td><td class="r">' + s[3] + '</td><td class="r"><b>' + s[6] + '</b>' + mark + '</td><td class="r" id="expSt' + i + '"><button class="actBtn" data-exp-site="' + i + '">立项签约</button>' + lockBtn + '</td></tr>';
      }).join('') + '</table><div id="expMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    const gp = (typeof $ === 'function') ? $('#expGoPipe') : null;
    if (gp) gp.addEventListener('click', () => { if (typeof closeSheet === 'function') closeSheet(); if (typeof openSheet === 'function') openSheet('develop', '城市发展'); if (typeof renderSection === 'function') renderSection('develop', '开店管线'); });
    el.querySelectorAll('[data-exp-site]').forEach(b => b.addEventListener('click', () => {
      const s = sites[+b.dataset.expSite];
      if (typeof newAppr === 'function') newAppr('门店选址', '拓展建设中心', '刘志强', 116000, '选址立项：' + s[0], s[1] + ' · 面积 ' + s[2] + ' · 月租 ' + s[3]);
      // v2.11：盯梢中的铺位，立项当场保住（对手退出，标记随之消失；审批创建即保住，不等审批执行）
      try { if (typeof rivalKeepSite === 'function') rivalKeepSite(+b.dataset.expSite); } catch (e) {}
      const wEl = (typeof $ === 'function') ? $('#expWatch' + b.dataset.expSite) : null; if (wEl && wEl.remove) wEl.remove();
      const stEl = (typeof $ === 'function') ? $('#expSt' + b.dataset.expSite) : null; if (stEl) stEl.innerHTML = '<span class="pill">已报批</span>';
      const mEl = (typeof $ === 'function') ? $('#expMsg') : null; if (mEl) mEl.textContent = '✔ 已为「' + s[0] + '」提交选址立项审批。';
    }));
    el.querySelectorAll('[data-exp-lock]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.expLock;
      let ok = false;
      try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.lockSite === 'function') ok = GAME.mut.rivals.lockSite(i); } catch (e) { ok = false; }
      if (ok) {
        if (b.remove) b.remove();
        // 倒计时已延长 30 天，刷新行内标记
        let left = null;
        try { const w2 = rivalState().siteWatch[i]; if (w2) left = Math.max(0, w2.deadlineDay - ((typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : 0)); } catch (e) {}
        const wEl = (typeof $ === 'function') ? $('#expWatch' + i) : null;
        if (wEl && left != null) { const bn = (() => { try { const w3 = rivalState().siteWatch[i]; return w3 ? _watchBrand(w3) : '对手'; } catch (e) { return '对手'; } })(); wEl.textContent = '「' + bn + '已在接触 · 还剩 ' + left + ' 天」'; }
        const mEl = (typeof $ === 'function') ? $('#expMsg') : null; if (mEl) mEl.textContent = '✔ 已为「' + sites[i][0] + '」付定金锁点，30 天内不会签给别人。';
      } else {
        if (typeof toastMsg === 'function') toastMsg('可用现金不足，付不了这笔定金。');
      }
    }));
    return;
  }
```

---

## F5 · lawreview（合同审查与证照合规）（`mod.sp === 'lawreview'`）

- 旧文本：twin.html 第 3795–3816 行，共 22 行。
- 新文本：sandbox hq.js 第 1010–1033 行，共 24 行。
- 差异要点：sandbox 版为守卫版：新增 `_fmtL` 局部守卫替代裸 `fmt(...)`；`BIZ.storesX` 改为 typeof 守卫；两处 `$('#lawMsg').textContent` 写操作改为先取元素判空再写。
- 验收：替换后冒烟：进入法务合规中心 → 合同审查页可正常渲染，法务审签按钮行为不变。

### F5 旧文本（twin.html 3795–3816，逐字粘贴替换的源段）

```js
  if (mod.sp === 'lawreview') {
    const stores = BIZ.storesX || [];
    const issues = stores.filter(s => (s.cert && s.cert !== '齐全') || (s.lease && s.lease.indexOf('2026') >= 0));
    const contracts = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' && (a.type === '合同审批' || a.amount >= 50000)) : [];
    el.innerHTML = '<h4>合同审查与门店证照/租约合规</h4>' +
      (issues.length ? '<table class="pl"><tr><th>门店</th><th>合规风险项</th><th></th></tr>' + issues.map((s, i) => '<tr><td>' + s.name + '</td><td style="color:#FF9D9D">' + (s.cert !== '齐全' ? s.cert : ('租约 ' + s.lease)) + '</td><td class="r"><button class="actBtn" data-law-fix="' + s.id + '">合规处理</button></td></tr>').join('') + '</table>' : '<div class="cpNote">全部门店证照与租约均处于合规有效期内。</div>') +
      '<div style="margin-top:10px"><b style="font-size:12px;color:#FFD98A">高额/合同待审（' + contracts.length + ' 份）</b>' +
      (contracts.length ? contracts.slice(0, 3).map(c => '<div class="kvR"><span>' + c.no + ' · ' + c.title + '（' + fmt(c.amount || 0) + '）</span><button class="actBtn blue" data-law-ok="' + c.id + '">法务审签</button></div>').join('') : '<div class="cpNote" style="margin-top:4px">当前无积压待审合同。</div>') +
      '</div><div id="lawMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    el.querySelectorAll('[data-law-fix]').forEach(b => b.addEventListener('click', () => {
      const s = stores.find(x => x.id === +b.dataset.lawFix);
      if (s) { s.cert = '齐全'; s.lease = '2029 年后'; s.health = Math.min(100, (s.health || 85) + 3); }
      renderMod(el, d, mod);
      $('#lawMsg').textContent = '✔ 已完成门店证照续期与租约备案，合规状态已更新。';
    }));
    el.querySelectorAll('[data-law-ok]').forEach(b => b.addEventListener('click', () => {
      if (typeof apprAct === 'function') apprAct(+b.dataset.lawOk, 'approve', '法务合规中心审查通过');
      renderMod(el, d, mod);
      $('#lawMsg').textContent = '✔ 合同法务审查已签署通过。';
    }));
    return;
  }
```

### F5 新文本（sandbox hq.js 1010–1033，逐字粘贴替换的目标段）

```js
  if (mod.sp === 'lawreview') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（合同审查与证照合规）。全局量 typeof 守卫。
    const _fmtL = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const issues = stores.filter(s => (s.cert && s.cert !== '齐全') || (s.lease && s.lease.indexOf('2026') >= 0));
    const contracts = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' && (a.type === '合同审批' || a.amount >= 50000)) : [];
    el.innerHTML = '<h4>合同审查与门店证照/租约合规</h4>' +
      (issues.length ? '<table class="pl"><tr><th>门店</th><th>合规风险项</th><th></th></tr>' + issues.map((s, i) => '<tr><td>' + s.name + '</td><td style="color:#FF9D9D">' + (s.cert !== '齐全' ? s.cert : ('租约 ' + s.lease)) + '</td><td class="r"><button class="actBtn" data-law-fix="' + s.id + '">合规处理</button></td></tr>').join('') + '</table>' : '<div class="cpNote">全部门店证照与租约均处于合规有效期内。</div>') +
      '<div style="margin-top:10px"><b style="font-size:12px;color:#FFD98A">高额/合同待审（' + contracts.length + ' 份）</b>' +
      (contracts.length ? contracts.slice(0, 3).map(c => '<div class="kvR"><span>' + c.no + ' · ' + c.title + '（' + _fmtL(c.amount || 0) + '）</span><button class="actBtn blue" data-law-ok="' + c.id + '">法务审签</button></div>').join('') : '<div class="cpNote" style="margin-top:4px">当前无积压待审合同。</div>') +
      '</div><div id="lawMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    el.querySelectorAll('[data-law-fix]').forEach(b => b.addEventListener('click', () => {
      const s = stores.find(x => x.id === +b.dataset.lawFix);
      if (s) { s.cert = '齐全'; s.lease = '2029 年后'; s.health = Math.min(100, (s.health || 85) + 3); }
      renderMod(el, d, mod);
      const mEl = (typeof $ === 'function') ? $('#lawMsg') : null; if (mEl) mEl.textContent = '✔ 已完成门店证照续期与租约备案，合规状态已更新。';
    }));
    el.querySelectorAll('[data-law-ok]').forEach(b => b.addEventListener('click', () => {
      if (typeof apprAct === 'function') apprAct(+b.dataset.lawOk, 'approve', '法务合规中心审查通过');
      renderMod(el, d, mod);
      const mEl = (typeof $ === 'function') ? $('#lawMsg') : null; if (mEl) mEl.textContent = '✔ 合同法务审查已签署通过。';
    }));
    return;
  }
```

---

## F6 · audcheck（专项审计与风控核查）（`mod.sp === 'audcheck'`）

- 旧文本：twin.html 第 3817–3836 行，共 20 行。
- 新文本：sandbox hq.js 第 1034–1056 行，共 23 行。
- 差异要点：sandbox 版为守卫版：新增 `_fmtA` 局部守卫替代裸 `fmt(...)`；`BIZ.storesX` 改为 typeof 守卫；`gDay` 改为 `(typeof gDay !== 'undefined' ? gDay : 0) + 3`；`$('#audSt…')/$('#audMsg')` 写操作改为先取元素判空再写（`#audMsg` 写操作另加 `it` 判空）。注意：本处旧文本止于 twin 3836 行（`}` 闭合），3837 行起已是 `diag` 分支——任务简报所写“3817–3840”为误写，以此处实测为准。
- 验收：替换后冒烟：进入审计风控中心 → 专项审计页可正常渲染，立案按钮行为不变。

### F6 旧文本（twin.html 3817–3836，逐字粘贴替换的源段）

```js
  if (mod.sp === 'audcheck') {
    const hiBud = DEPTS.filter(x => x.used >= 70);
    const lossSt = (BIZ.storesX || []).filter(s => (s.profit || 0) < 0 || (s.health || 90) < 80);
    const bigAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' && (a.amount || 0) >= 100000) : [];
    const items = [
      ...hiBud.map(x => ({ kind: '预算预警', target: x.name, desc: '本月预算已消耗 ' + x.used + '%', dept: x.name })),
      ...lossSt.map(s => ({ kind: '经营异常', target: s.name, desc: '利润 ' + fmt(s.profit) + ' · 健康度 ' + s.health + ' 分', dept: '运营管理中心' })),
      ...bigAppr.map(a => ({ kind: '大额审批', target: a.no + ' · ' + a.title, desc: '金额 ' + fmt(a.amount), dept: a.dept })),
    ];
    el.innerHTML = '<h4>专项审计与全公司风控扫描（发现 ' + items.length + ' 项）</h4>' +
      (items.length ? '<table class="pl"><tr><th>类别</th><th>审计对象</th><th>风险说明</th><th></th></tr>' + items.slice(0, 6).map((it, i) => '<tr><td><span class="pill warn">' + it.kind + '</span></td><td>' + it.target + '</td><td style="color:var(--mut);font-size:11.5px">' + it.desc + '</td><td class="r" id="audSt' + i + '"><button class="actBtn red" data-aud="' + i + '">专项核查</button></td></tr>').join('') + '</table>' : '<div class="cpNote">经审计扫描，各中心预算与大额支出均在受控范围内。</div>') +
      '<div id="audMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    el.querySelectorAll('[data-aud]').forEach(b => b.addEventListener('click', () => {
      const it = items[+b.dataset.aud];
      if (it && typeof XTASK !== 'undefined') XTASK.unshift({ name: '审计核查：' + it.target, dept: '审计风控中心', owner: '郑丽娟', due: gDay + 3, pr: 0 });
      $('#audSt' + b.dataset.aud).innerHTML = '<span class="pill">已立案</span>';
      $('#audMsg').textContent = '✔ 已对「' + it.target + '」下发专项审计整改督办。';
    }));
    return;
  }
```

### F6 新文本（sandbox hq.js 1034–1056，逐字粘贴替换的目标段）

```js
  if (mod.sp === 'audcheck') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（专项审计与风控核查）。全局量 typeof 守卫；
    // 督办 owner 用审计总监郑丽娟（花名册无“周审”其人，与 twin.html v1.2.1 修复同步）。
    const _fmtA = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const hiBud = DEPTS.filter(x => x.used >= 70);
    const lossSt = ((typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : []).filter(s => (s.profit || 0) < 0 || (s.health || 90) < 80);
    const bigAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' && (a.amount || 0) >= 100000) : [];
    const items = [
      ...hiBud.map(x => ({ kind: '预算预警', target: x.name, desc: '本月预算已消耗 ' + x.used + '%', dept: x.name })),
      ...lossSt.map(s => ({ kind: '经营异常', target: s.name, desc: '利润 ' + _fmtA(s.profit) + ' · 健康度 ' + s.health + ' 分', dept: '运营管理中心' })),
      ...bigAppr.map(a => ({ kind: '大额审批', target: a.no + ' · ' + a.title, desc: '金额 ' + _fmtA(a.amount), dept: a.dept })),
    ];
    el.innerHTML = '<h4>专项审计与全公司风控扫描（发现 ' + items.length + ' 项）</h4>' +
      (items.length ? '<table class="pl"><tr><th>类别</th><th>审计对象</th><th>风险说明</th><th></th></tr>' + items.slice(0, 6).map((it, i) => '<tr><td><span class="pill warn">' + it.kind + '</span></td><td>' + it.target + '</td><td style="color:var(--mut);font-size:11.5px">' + it.desc + '</td><td class="r" id="audSt' + i + '"><button class="actBtn red" data-aud="' + i + '">专项核查</button></td></tr>').join('') + '</table>' : '<div class="cpNote">经审计扫描，各中心预算与大额支出均在受控范围内。</div>') +
      '<div id="audMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    el.querySelectorAll('[data-aud]').forEach(b => b.addEventListener('click', () => {
      const it = items[+b.dataset.aud];
      if (it && typeof XTASK !== 'undefined') XTASK.unshift({ name: '审计核查：' + it.target, dept: '审计风控中心', owner: '郑丽娟', due: (typeof gDay !== 'undefined' ? gDay : 0) + 3, pr: 0 });
      const stEl = (typeof $ === 'function') ? $('#audSt' + b.dataset.aud) : null; if (stEl) stEl.innerHTML = '<span class="pill">已立案</span>';
      const mEl = (typeof $ === 'function') ? $('#audMsg') : null; if (mEl && it) mEl.textContent = '✔ 已对「' + it.target + '」下发专项审计整改督办。';
    }));
    return;
  }
```

---

## 附：twin 3909 文末空行（B4 处理）

twin.html 第 3909 行为 1 个空行（renderMod 闭合 `}` 在 3908 行，其后空 1 行再接 secSupply 注释）；sandbox hq.js 文末为 `}` + 换行，无额外空行。B4 选定：**不在 sandbox 补空行，校验脚本容忍单行文末空白差**（归一化后再比对）。本规格不含该空行的改动。
