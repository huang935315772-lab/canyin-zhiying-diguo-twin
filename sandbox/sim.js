/* ================= 实时模拟引擎 SIM · 连续运转的机器 =================
 * 把四个系统串成一台引擎：
 *   ① 连续时间推进 —— SIM.tick(dtMin) 按游戏分钟推进，速度与顶栏共用同一套语义（0 暂停 / 1× / 2× / 4×）；
 *      日边界与小时边界各触发一次回调，所有子系统读同一天。
 *   ② 事件调度 —— SIM.schedule / SIM.runDue，优先队列 + 链式后续事件。
 *   ③ 门店经营结算与实时流程 —— 日结算（客流×客单价×健康×天气/季节/节假日 − 租金/人工/食材）；
 *      小时客流曲线驱动顾客：到店→排队→下单→厨房（厨师数限流）→出餐/配送（骑手池）→结账；
 *      全店跑聚合流量，旗舰店跑逐客明细（与 live3d.js 的 3D 流程同构，只做数据层）。
 *   ④ 员工行为更新 —— 日边界调 lifeTick（若存在），小时边界漂移精力/压力，状态机随引擎事件切换。
 *   ⑤ 总部协同 —— 每天扫描业务信号，部门主动发起审批/任务/项目/预算动作，落到真实记录里。
 *
 * 数据适配：引擎不直接拥有数据。通过 SIM.data 读数——有中央数据仓 GAME 就读 GAME，
 * 没有就读现有全局量（gDay、gMin、GAME_CASH、GAME_LOAN、BIZ、DEPTS、EMP）。
 * GAME 的形状约定：{ time:{day,min}, money:{cash,loan}, stores:[], depts:[], employees:[], inventory:[], pos:[] }；
 * 任一字段缺失即回退到全局量。切仓时只改 SIM.data 这一层。
 * 本文件不依赖 DOM，可在浏览器与 node:vm 测试沙箱里直接加载。
 */
function _simRng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function _clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
/* V24：游戏门店 id 是字符串（'st_…'），原型门店 id 是数字；SIM 两处把 id 当
 * 数字用（客流抖动、旗舰店随机种子），字符串会算出 NaN。数字 id 原样返回，
 * 字符串 id 取确定性哈希，保证同店同日抖动稳定、数值 id 行为与旧版一致。 */
function _simIdNum(id) { if (typeof id === 'number' && isFinite(id)) return id; var s = String(id == null ? '' : id), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _hasGame() { return typeof GAME !== 'undefined' && GAME && typeof GAME === 'object'; }
/* v2.72：GAME 对象单次解析（data.* 原每方法调 _gs + _hasGame 两轮全局检查） */
function _gameObj() { return (typeof GAME !== 'undefined' && GAME && typeof GAME === 'object') ? GAME : null; }
/* GAME 的两种可读形状：集成后 GAME.state（store.js：state.time/money/stores.list/depts.list/employees.list/inventory.items/orders + GAME.sel）与文档约定的扁平 GAME.time/GAME.stores；state 优先，扁平其次，最后回退全局量。写操作仍走全局量代理（gDay/gMin/GAME_CASH），代理会写回 GAME.state 并发事件。 */
function _gs() { const g = _gameObj(); return (g && g.state && typeof g.state === 'object') ? g.state : null; }
function _gNum(name) { return undefined; } // 保留桩：数值全局量一律用 typeof 直接读（见 SIM.data），不用 eval

/* SIM V2 阶段 5 整切：V1 固定规则回退开关（模块级 var，不被 SIM.reset() 清）。
 * 生产恒 false；只许测试夹具（无 cust2 的阶段 1 世界）与回退流程置 true。
 * 守卫：SIM_V1_FALLBACK === true && (typeof CUST2_READY === 'undefined' || !CUST2_READY)。 */
var SIM_V1_FALLBACK = false;

const SIM = {
  engineVersion: 2,
  speed: 1, running: true,
  day: 214, min: 630, lastHour: 10,
  queue: [], logArr: [], seq: 0,
  today: { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 },
  lastSettle: null, cashHistory: [],
  flags: {}, settled: {}, flows: {},
  flagshipId: null,
  // 性能：可播种主随机数（默认 0 时行为与旧版完全一致）、固定步累加器、对象池、脏标记、计数器
  seed: 0, _rng: null, _flowAcc: 0,
  _custPool: [], _poolStats: { created: 0, reused: 0 },
  _sig: {}, _listeners: {}, _perf: { deptScanned: 0, deptSkipped: 0, ticks: 0, totalMs: 0, maxTickMs: 0, lastTickMs: 0, v1FallbackConflict: 0 },
  _logPool: [],
  _sliceEnv: null, // v2.71 性能：单切片环境（见 _mkSliceEnv），切片外恒 null
  _curveSum: 0, _curveNorm: null, _dayFactorCache: {},
  AVG_TICKET: 33, RENT_PER_SQM: 120, LABOR_PER_DAY: 150, FOOD_COST_RATE: 0.38,
  // 小时客流曲线（0–23 时，归一化后和为 1）：午市 11–13、晚市 17–20 双峰
  HOUR_CURVE: [0.008, 0.006, 0.004, 0.004, 0.006, 0.015, 0.035, 0.06, 0.045, 0.035, 0.05, 0.115, 0.145, 0.09, 0.05, 0.04, 0.04, 0.085, 0.125, 0.105, 0.065, 0.04, 0.02, 0.012],
  _weatherCache: {},
};
/* 曲线归一化只算一次：旧代码每店每步都 reduce(24) 求和，是快进的第一大热点 */
SIM._curveSum = SIM.HOUR_CURVE.reduce((a, b) => a + b, 0);
SIM._curveNorm = SIM.HOUR_CURVE.map(v => v / SIM._curveSum);
SIM._curvePerMin = SIM._curveNorm.map(v => v / 60); // 每分钟到店占比，步进里不再重复除 60
/* 确定性随机数：主种子（默认 0 时天气/旗舰店随机流与旧版完全一致）。
 * SIM.setSeed(s) 后，同一种子跑出完全相同的一天（便于复现、回放与测试）。 */
SIM.setSeed = function (seed) {
  SIM.seed = seed >>> 0;
  SIM._rng = _simRng(SIM.seed);
  SIM._weatherCache = {}; SIM._dayFactorCache = {}; SIM._wxDelivDay = -1;
  Object.keys(SIM.flows).forEach(k => { delete SIM.flows[k]._expDay; delete SIM.flows[k]._jitterDay; });
  /* 阶段 2：顾客专用流按切片重取种子，重置即清切片缓存（cust2ResetRng） */
  if (typeof cust2ResetRng === 'function') { try { cust2ResetRng(); } catch (e) {} }
  /* 阶段 3：员工流按 (SIM.seed, storeId, seq) 重派生，无持久流状态要清（emp3ResetRng 为空实现，留调用点，SPEC §2.6） */
  if (typeof emp3ResetRng === 'function') { try { emp3ResetRng(); } catch (e) {} }
  return SIM.seed;
};
/* 顾客对象池：逐客明细的顾客对象复用，消灭每 tick 的大量分配与 GC 抖动。
 * 阶段 2：池对象字段在字面量一次建齐（seg/channel/storeId/rivalId/patienceMin/
 * waitMin/arriveMin/causeSeq/cookMin/dishId/seq），运行时不加属性；_custNew 复用时逐字段重置。 */
SIM._custNew = function () {
  const c = SIM._custPool.pop();
  if (c) {
    SIM._poolStats.reused++;
    c.state = 'queued'; c.t = 0; c.delivery = false; c.ticket = SIM.AVG_TICKET;
    c.seg = 'office'; c.channel = 'dine'; c.storeId = null; c.rivalId = null;
    c.patienceMin = 10; c.waitMin = 0; c.arriveMin = 0; c.causeSeq = 0; c.cookMin = 8; c.dishId = null; c.seq = 0;
    c._emp3OrderAbs = null; c._emp3ChefId = null; c._emp3CookMin = null; c._emp3AssignAbs = null;
    c._emp3QueueWaitMin = 0; c._emp3Reassigned = false; c._emp3ServerId = null; c._emp3FulfilMin = null;
    c._emp3ServeMin = null; c._orderEv = null;
    return c;
  }
  SIM._poolStats.created++;
  return { id: 0, state: 'queued', t: 0, delivery: false, ticket: SIM.AVG_TICKET, seg: 'office', channel: 'dine', storeId: null, rivalId: null, patienceMin: 10, waitMin: 0, arriveMin: 0, causeSeq: 0, cookMin: 8, dishId: null, seq: 0, _emp3OrderAbs: null, _emp3ChefId: null, _emp3CookMin: null, _emp3AssignAbs: null, _emp3QueueWaitMin: 0, _emp3Reassigned: false, _emp3ServerId: null, _emp3FulfilMin: null, _emp3ServeMin: null, _orderEv: null };
};
SIM._custFree = function (c) { if (SIM._custPool.length < 500) SIM._custPool.push(c); };

/* ================= 适配层：读 GAME，否则读全局量 ================= */
SIM.data = {
  day() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.time && typeof s.time.day === 'number') return s.time.day; if (g && g.time && typeof g.time.day === 'number') return g.time.day; return (typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : SIM.day; },
  min() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.time && typeof s.time.min === 'number') return s.time.min; if (g && g.time && typeof g.time.min === 'number') return g.time.min; return (typeof gMin !== 'undefined' && typeof gMin === 'number') ? gMin : SIM.min; },
  setDay(d) { if (_hasGame() && GAME.time) GAME.time.day = d; else if (typeof gDay !== 'undefined') gDay = d; SIM.day = d; },
  setMin(m) { if (_hasGame() && GAME.time) GAME.time.min = m; else if (typeof gMin !== 'undefined') gMin = m; SIM.min = m; },
  cash() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.money && typeof s.money.cash === 'number') return s.money.cash; if (g && g.money && typeof g.money.cash === 'number') return g.money.cash; return (typeof GAME_CASH !== 'undefined' && typeof GAME_CASH === 'number') ? GAME_CASH : 0; },
  /* 阶段1：addCash 保留函数名，新增 acct/bizRef 形参登记科目（S0 本体负责转发 LEDGER；
   * 本文件的主链调用点一律带科目调用，不再裸调）。
   * S0 转发实现：本体已转 LEDGER.post（直写清零，ledger.js 未加载时回退旧直写）。
   * bridge.js 的包装在本函数之外叠加（保存 _bridgeAddCashOrig 后替换本函数）：
   * v24 时包装层拦截不落账；非 v24 时最终仍落到这里进总账，现金只动一次。 */
  addCash(n, acct, bizRef) {
    const amt = +n || 0;
    /* v3.25 B 组：无限数/天文数不进现金（与资金出口封顶同界） */
    if (!isFinite(amt) || Math.abs(amt) > 1e12) return 0;
    if (amt && typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function' && _hasGame() && GAME.state) {
      const entry = LEDGER.post({ acct: acct || 'misc', amountC: Math.round(amt * 100), bizRef: bizRef || { type: 'legacy' }, memo: 'SIM.data.addCash' });
      if (entry) { if (GAME.emit) GAME.emit('money', { type: 'ledger', entry: entry, cash: GAME.state.money.cash, loan: GAME.state.money.loan }); return amt; }
    }
    if (_hasGame() && GAME.money && typeof GAME.money.cash === 'number') GAME.money.cash += amt; else if (typeof GAME_CASH !== 'undefined') GAME_CASH += amt;
    return amt;
  },
  loan() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.money && typeof s.money.loan === 'number') return s.money.loan; if (g && g.money && typeof g.money.loan === 'number') return g.money.loan; return (typeof GAME_LOAN !== 'undefined' && typeof GAME_LOAN === 'number') ? GAME_LOAN : 0; },
  stores() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.stores && Array.isArray(s.stores.list)) return s.stores.list; if (g && Array.isArray(g.stores)) return g.stores; try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX; } catch (e) {} return []; },
  depts() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.depts && Array.isArray(s.depts.list)) return s.depts.list; if (g && Array.isArray(g.depts)) return g.depts; try { if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) return DEPTS; } catch (e) {} return []; },
  emps() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.employees && Array.isArray(s.employees.list)) return s.employees.list; if (g && Array.isArray(g.employees)) return g.employees; try { if (typeof EMP !== 'undefined' && Array.isArray(EMP)) return EMP; } catch (e) {} return []; },
  inv() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.inventory && Array.isArray(s.inventory.items)) return s.inventory.items; if (g && Array.isArray(g.inventory)) return g.inventory; try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.inv)) return BIZ.inv; } catch (e) {} return []; },
  pos() { const g = _gameObj(), s = (g && g.state && typeof g.state === 'object') ? g.state : null; if (s && s.inventory && Array.isArray(s.inventory.orders)) return s.inventory.orders; if (g && Array.isArray(g.pos)) return g.pos; try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.pos)) return BIZ.pos; } catch (e) {} return []; },
  eff(d) { if (_hasGame() && GAME.select && typeof GAME.select.deptEff === 'function') return GAME.select.deptEff(d); if (typeof deptEffLive === 'function') return deptEffLive(d); return d.eff || 85; },
  feed(dept, actor, text, kind) {
    if (typeof feedAdd === 'function') { feedAdd(dept, actor, text, kind); return true; }
    SIM.log(kind || '经营', dept + ' · ' + actor + ' ' + text);
    return false;
  },
  appr(type, dept, applicant, amount, title, detail) {
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof newAppr === 'function') return newAppr(type, dept, applicant, amount, title, detail);
    SIM.log('审批', '发起 ' + type + ' 未执行（审批单递不上去）：' + title + ' · ' + detail);
    return null;
  },
  addTask(task) {
    if (typeof seedCross === 'function') { try { seedCross(); } catch (e) {} }
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) { XTASK.unshift(task); return true; }
    SIM.log('任务', '下发任务未执行（督办那边还没人接）：' + task.name);
    return false;
  },
};

/* ================= SIM V2 阶段1：事件结算 / 聚合批次 / 发薪单据 =================
 * 契约（PROGRESS-v14 阶段0）：LEDGER.post({acct, amountC, bizRef, memo}) 是资金唯一入口；
 * EVLOG.record(ev) 落 Tier A；GAME.state.sim2 是 V2 自有域（懒种子，存档 format=1 不变）。
 * LEDGER/EVLOG 由 S0 的 ledger.js 提供；未加载时 _post 退回带科目的 addCash（S0 版 addCash
 * 内部同样转发 LEDGER），_ev 只进运行时缓冲——最终口径以 S0 落地为准。 */
SIM._post = function (acct, amountC, bizRef, memo) {
  amountC = Math.round(amountC || 0);
  if (!isFinite(amountC) || Math.abs(amountC) > 1e14) return null; /* v3.25 B 组 */
  if (!amountC) return null;
  if (typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function') {
    return LEDGER.post({ acct: acct, amountC: amountC, bizRef: bizRef || { type: 'legacy' }, memo: memo || '' });
  }
  SIM.data.addCash(amountC / 100, acct, bizRef);
  return { acct: acct, amountC: amountC, bizRef: bizRef || { type: 'legacy' }, memo: memo || '', fallback: true };
};
/* v2.71 性能：切片环境——把「某模块在不在场」的全局就绪检查从每店每切片
 * （68 店 × 288 切片 ≈ 2 万次/天，其中未加载模块的 typeof 缺失全局在
 * vm 沙箱里尤其贵，实测 GAME/EVLOG/SIM2 三处缺失检查合计约 15–20ms/天）
 * 提到每切片一次：_flowAll 进切片时解析一次、存 SIM._sliceEnv，切片结束
 * 恢复旧值（可重入）；切片外（日界/结算/UI 直调）_sliceEnv 恒 null，
 * 各函数走原逐次检查路径。语义：就绪旗与函数引用在一个 5 分钟切片内
 * 视为恒定（与 _flowAll 早已按切片缓存 hasDeliv/delivF 同口径）；旗帜在
 * 切片之间翻转（模块加载完成、测试置位、读档/新开局）下一切片即生效，
 * 不存在跨档残留——环境对象每切片新建、从不入存档。函数本体仍逐店逐客
 * 现调（价格/设计/系数等随店变化的值不缓存），只省存在性检查。 */
/* v3.30 结伴下馆子客单单一出口：群体套餐增量已含设计那截，
 * 堂食与外卖同走这一处；结伴那摊不在场时退回设计系数。 */
function _simTicketFactor(store) {
  try {
    if (typeof popSocialCombinedTicketFactor === 'function') return popSocialCombinedTicketFactor(store);
  } catch (e) {}
  return ((typeof STOREOPS_READY !== 'undefined' && STOREOPS_READY && typeof storeDesignTicketFactor === 'function') ? storeDesignTicketFactor(store) : 1);
}
SIM._mkSliceEnv = function () {
  const game = (typeof GAME !== 'undefined' && GAME) ? GAME : null;
  const evlog = (typeof EVLOG !== 'undefined' && EVLOG) ? EVLOG : null;
  const sim2 = (typeof SIM2 !== 'undefined' && SIM2) ? SIM2 : null;
  /* v2.72：同一就绪旗只查一次（缺失全局的 typeof 在 vm 沙箱里尤其贵） */
  const c2ready = (typeof CUST2_READY !== 'undefined' && !!CUST2_READY);
  const storeopsReady = (typeof STOREOPS_READY !== 'undefined' && !!STOREOPS_READY);
  const emp3Ready = (typeof EMP3_READY !== 'undefined' && !!EMP3_READY);
  const evTierB = (evlog && typeof evlog.recordTierB === 'function') ? evlog.recordTierB : null;
  const tierBArr = (sim2 && Array.isArray(sim2.tierB)) ? sim2.tierB : null;
  return {
    c2ready: c2ready,
    v1fb: (typeof SIM_V1_FALLBACK !== 'undefined' && SIM_V1_FALLBACK === true),
    game: game,
    verFn: (game && typeof game.version === 'function') ? game.version : null,
    dishReady: (typeof DISH_READY !== 'undefined' && !!DISH_READY),
    priceFn: (typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalGetPriceFactor === 'function') ? rivalGetPriceFactor : null,
    designFn: _simTicketFactor,
    platFn: (typeof PLATFORM_READY !== 'undefined' && PLATFORM_READY && typeof platFromFlow === 'function') ? platFromFlow : null,
    opsFn: (storeopsReady && typeof storeOpsTrafficFactor === 'function') ? storeOpsTrafficFactor : null,
    abFn: (typeof ABTEST_READY !== 'undefined' && ABTEST_READY && typeof abTrafficFactor === 'function') ? abTrafficFactor : null,
    brandFn: (typeof BRANDS_READY !== 'undefined' && BRANDS_READY && typeof brandDailyFlowFactor === 'function') ? brandDailyFlowFactor : null,
    wevFn: (typeof WEV_READY !== 'undefined' && WEV_READY && typeof wevFactors === 'function') ? wevFactors : null,
    digitalFn: (typeof digitalStoreEffect === 'function') ? digitalStoreEffect : null,
    riskFn: (typeof riskmgmtStoreTrafficFactor === 'function') ? riskmgmtStoreTrafficFactor : null,
    dlgFn: (typeof fdr2DelegatedOpsFactor === 'function') ? fdr2DelegatedOpsFactor : null,
    staffFn: (typeof staffServiceFactor === 'function') ? staffServiceFactor : null,
    mealFn: (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custJourneyMealMin === 'function') ? custJourneyMealMin : null,
    evObj: evlog,
    evRecord: (evlog && typeof evlog.record === 'function') ? evlog.record : null,
    evTierB: evTierB,
    sim2Obj: sim2,
    nextSeqFn: (sim2 && typeof sim2.nextSeq === 'function') ? sim2.nextSeq : null,
    tierBArr: tierBArr,
    /* v2.72：Tier B 最终落点数组按切片解析一次（无 EVLOG.recordTierB 时
     * 才有值；SIM._tierB 尚不存在时为 null，首条事件时由 _ev/_evB 建好
     * 并回填本环境，后续事件不再逐条查 SIM._tierB）。 */
    tierBFinal: evTierB ? null : (tierBArr || SIM._tierB || null),
    /* v2.72 性能二期：逐客/配送/员工钩子的就绪检查同款提到每切片一次
     * （原 _custTick 内每客每事件重复 typeof 全局检查，全栈一天数万次）。
     * 捕获口径与各调用点原守卫逐字一致：cust2 通知函数只看函数在不在
     * （无就绪旗），emp3 钩子看 EMP3_READY 旗 + 函数，配送看 DELIV_READY
     * 旗；函数本体仍逐客现调，旗帜切片间翻转下一切片即生效。 */
    delivReady: (typeof DELIV_READY !== 'undefined' && !!DELIV_READY),
    delivSignFn: (typeof delivSignFromFlow === 'function') ? delivSignFromFlow : null,
    cust2DemandFn: (c2ready && typeof cust2DemandSlice === 'function') ? cust2DemandSlice : null,
    takePendingFn: (typeof _cust2TakePending === 'function') ? _cust2TakePending : null,
    noteLostFn: (typeof _cust2NoteLost === 'function') ? _cust2NoteLost : null,
    noteArrivedFn: (typeof _cust2NoteArrived === 'function') ? _cust2NoteArrived : null,
    noteWaitFn: (typeof _cust2NoteWait === 'function') ? _cust2NoteWait : null,
    notePaidFn: (typeof _cust2NotePaid === 'function') ? _cust2NotePaid : null,
    noteReviewFn: (typeof _cust2NoteReview === 'function') ? _cust2NoteReview : null,
    reviewStarsFn: (typeof _cust2ReviewStarsFor === 'function') ? _cust2ReviewStarsFor : null,
    emp3NoteLostFn: (emp3Ready && typeof emp3NoteLost === 'function') ? emp3NoteLost : null,
    emp3AssignFn: (emp3Ready && typeof emp3AssignCook === 'function') ? emp3AssignCook : null,
    emp3CookDoneFn: (emp3Ready && typeof emp3CookDone === 'function') ? emp3CookDone : null,
    emp3ServeStartFn: (emp3Ready && typeof emp3ServeStart === 'function') ? emp3ServeStart : null,
    emp3ServeDoneFn: (emp3Ready && typeof emp3ServeDone === 'function') ? emp3ServeDone : null,
    emp3PayDoneFn: (emp3Ready && typeof emp3PayDone === 'function') ? emp3PayDone : null,
    emp3RestFn: (emp3Ready && typeof emp3RestTick === 'function') ? emp3RestTick : null,
  };
};
SIM._ev = function (kind, storeId, payload, causeSeq) {
  const ev = { seq: 0, day: SIM.day, min: SIM.min, kind: kind, actor: 'SIM', storeId: storeId == null ? null : storeId, payload: payload || {}, causeSeq: causeSeq || 0 };
  const _env = SIM._sliceEnv;
  if (_env) {
    if (_env.evRecord) { try { _env.evRecord.call(_env.evObj, ev); } catch (e) {} }
    if (_env.evTierB) { try { _env.evTierB.call(_env.evObj, ev); } catch (e) {} }
    else {
      const _tb = _env.tierBFinal || (_env.tierBFinal = (SIM._tierB = SIM._tierB || []));
      _tb.push(ev); if (_tb.length > 21000) _tb.splice(0, _tb.length - 20000);
    }
    return ev;
  }
  if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') { try { EVLOG.record(ev); } catch (e) {} }
  /* 阶段 2：Tier B 只留一份缓冲（SIM2.tierB；SIM._tierB 是它的引用，不另建第三份）。
   * _ev 的 Tier B 侧与 _evB 一样只经 EVLOG.recordTierB 写一份（7 天 / 120,000 条上限，
   * 旧的 20,000 条双推即收敛于此）；EVLOG 未加载时回退直推（bench/sim-demo 世界）：
   * 上限执行须分批——在 cap 处每推一条就 splice(0,1) 是 O(n)/条，实测 68 店世界
   * 第 3 天起每天多出约 4 秒；改为超 cap 1,000 条才一次批量裁到 20,000，摊还 O(1)/条。 */
  if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.recordTierB === 'function') { try { EVLOG.recordTierB(ev); } catch (e) {} }
  else if (typeof SIM2 !== 'undefined' && SIM2 && Array.isArray(SIM2.tierB)) { SIM2.tierB.push(ev); if (SIM2.tierB.length > 21000) SIM2.tierB.splice(0, SIM2.tierB.length - 20000); }
  else { (SIM._tierB = SIM._tierB || []).push(ev); if (SIM._tierB.length > 21000) SIM._tierB.splice(0, SIM._tierB.length - 20000); }
  return ev;
};
/* 阶段 2：逐客事件 Tier B 专写通道（SIMV2-STAGE2-SPEC §2.5/§4.2）。只经
 * EVLOG.recordTierB 写一份缓冲，绝不进 Tier A、绝不进主存档；返回带 seq 的事件对象
 * （seq 由 SIM2.nextSeq 分配，供 causeSeq 链路用）。 */
SIM._evB = function (kind, storeId, payload, causeSeq) {
  const ev = { seq: 0, day: SIM.day, min: SIM.min, kind: kind, actor: 'SIM', storeId: storeId == null ? null : storeId, payload: payload || {}, causeSeq: causeSeq || 0 };
  const _env = SIM._sliceEnv;
  if (_env) {
    if (_env.nextSeqFn) { try { ev.seq = _env.nextSeqFn.call(_env.sim2Obj); } catch (e) {} }
    if (_env.evTierB) { try { _env.evTierB.call(_env.evObj, ev); } catch (e) {} }
    else {
      const _tb = _env.tierBFinal || (_env.tierBFinal = (SIM._tierB = SIM._tierB || []));
      _tb.push(ev); if (_tb.length > 21000) _tb.splice(0, _tb.length - 20000);
    }
    return ev;
  }
  if (typeof SIM2 !== 'undefined' && SIM2 && typeof SIM2.nextSeq === 'function') { try { ev.seq = SIM2.nextSeq(); } catch (e) {} }
  if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.recordTierB === 'function') { try { EVLOG.recordTierB(ev); } catch (e) {} }
  else if (typeof SIM2 !== 'undefined' && SIM2 && Array.isArray(SIM2.tierB)) { SIM2.tierB.push(ev); if (SIM2.tierB.length > 21000) SIM2.tierB.splice(0, SIM2.tierB.length - 20000); }
  else { (SIM._tierB = SIM._tierB || []).push(ev); if (SIM._tierB.length > 21000) SIM._tierB.splice(0, SIM._tierB.length - 20000); }
  return ev;
};
SIM._sim2 = function () {
  const s = _gs();
  if (s) {
    if (!s.sim2 || typeof s.sim2 !== 'object') s.sim2 = { seqNext: 1, snapMarks: [], aggSeeded: false };
    return s.sim2;
  }
  if (!SIM._sim2Local) SIM._sim2Local = { seqNext: 1, snapMarks: [], aggSeeded: false };
  return SIM._sim2Local;
};
/* ---- 结账事件（store.pay）：详细店营收的唯一来源 ---- */
SIM._payAgg = {};   // day -> storeId -> {n, amtC}
/* 已签收外卖菜品金额（day -> storeId -> delivC，分）：与 _payAgg 同源、同天累计。
 * 用途（2026-12-10 口径裁决 A3/A4）：外卖单签收时 _delivSettle 已把菜品金额
 * （order.amount，另加配送费）经 money.earn 记入现金/总账（misc 科目）；而
 * _payAgg 全量含外卖签收金额，settleDay 若按全量 revC 再发 rev_store，同一笔
 * 菜品收入就进现金两次。settleDay 发 rev_store 时扣减这里的 delivC（只发堂食/
 * 自提部分入总账现金）；_payAgg 与 lastSettle.rev 仍为全量（报表口径不变）。
 * 只在 _custTick（CUST2 就绪路径）的切片末 _emitPay 处累计——旧 _flowStep
 * 路径的外卖单不进 _payAgg，本来就不双算。 */
SIM._delivSettledC = {}; // day -> storeId -> delivC（分）
SIM.delivSettledC = function (day, storeId) { const d = SIM._delivSettledC[day] || {}; return d[storeId] || 0; };
SIM._payEvents = []; // 原始结账事件（保留近 3 天供对账/自检）
SIM._emitPay = function (store, count, amountC, min) {
  if (!(count > 0) || !amountC) return;
  const day = SIM.day, sid = store.id;
  const byStore = SIM._payAgg[day] || (SIM._payAgg[day] = {});
  const a = byStore[sid] || (byStore[sid] = { n: 0, amtC: 0 });
  a.n += count; a.amtC += amountC;
  const payload = { count: count, amountC: amountC };
  SIM._payEvents.push({ day: day, min: (min != null ? min : SIM.min), kind: 'store.pay', storeId: sid, payload: payload });
  SIM._ev('store.pay', sid, payload);
};
SIM.payEventsFor = function (day, storeId) { return SIM._payEvents.filter(e => e.day === day && e.storeId === storeId); };
SIM.paySumC = function (day, storeId) { const a = (SIM._payAgg[day] || {})[storeId]; return a ? a.amtC : 0; };
/* ---- 聚合店（L1 批次保真）----
 * 名单来源：权威总数 GAME.state.stores.total（68，公司口径）− 详细店 GAME.state.stores.list；
 * 差额即聚合店数（现行口径 60）。每家聚合记录的城市/商圈/业态按详细店名单循环取样
 * （详细店本身即 6 城样本，见 suite.js/expand.js 的 PLAN_CITIES 与 STORE_KINDS 口径），
 * 座位/员工/面积/健康以种子 RNG 在模板附近抖动，id 固定 agg_1…，同种子稳定重演。 */
SIM._aggById = {};
SIM.aggStores = function () {
  const s2 = SIM._sim2();
  if (s2.aggSeeded && Array.isArray(s2.aggStores) && s2.aggStores.length) { SIM._aggById = {}; s2.aggStores.forEach(a => { SIM._aggById[a.id] = a; }); return s2.aggStores; }
  const detailed = SIM.data.stores();
  const s = _gs();
  const total = (s && s.stores && typeof s.stores.total === 'number') ? s.stores.total : Math.max(detailed.length, 68);
  const n = Math.max(0, total - detailed.length);
  const cities = ['广州', '上海', '北京', '深圳', '杭州', '成都'];
  const kinds = (typeof STORE_KINDS !== 'undefined' && Array.isArray(STORE_KINDS)) ? STORE_KINDS : ['粉面', '快餐', '米线', '茶饮', '烧烤', '面馆', '烘焙', '酒馆'];
  const out = [];
  for (let i = 0; i < n; i++) {
    const tpl = detailed.length ? detailed[i % detailed.length] : null;
    const rng = _simRng((SIM.seed >>> 0) * 100003 + (i + 1) * 7919 + 17);
    const city = tpl ? (tpl.city || cities[i % cities.length]) : cities[i % cities.length];
    out.push({
      id: 'agg_' + (i + 1), agg: true,
      name: (typeof BRAND !== 'undefined' ? BRAND : '行无疆') + '·' + city + '聚合' + (i + 1) + '店',
      city: city, zone: tpl ? (tpl.zone || '') : '', kind: tpl ? (tpl.kind || kinds[i % kinds.length]) : kinds[i % kinds.length],
      seats: Math.max(20, Math.min(120, (tpl && tpl.seats || 50) + Math.floor(rng() * 21) - 10)),
      staff: Math.max(5, (tpl && tpl.staff || 12) + Math.floor(rng() * 5) - 2),
      area: Math.max(60, (tpl && tpl.area || 180) + Math.floor(rng() * 61) - 30),
      health: Math.max(55, Math.min(98, (tpl && tpl.health || 85) + Math.floor(rng() * 11) - 5)),
      rating: tpl && tpl.rating || 4.3, status: '营业中', mgr: tpl && tpl.mgr || '',
    });
  }
  s2.aggStores = out; s2.aggSeeded = true;
  SIM._aggById = {}; out.forEach(a => { SIM._aggById[a.id] = a; });
  return out;
};
SIM._aggBatches = [];       // 批次事件（近 7 天）
SIM._aggGenDays = {};       // day -> true，已生成去重
SIM.AGG_HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]; // 营业时段每小时 1 批（拍板定案）
SIM._aggGenDay = function (day) {
  if (SIM._aggGenDays[day]) return;
  SIM._aggGenDays[day] = true;
  const aggs = SIM.aggStores();
  /* v2.72 性能二期：整日批次生成共用一份切片环境（价格/设计系数函数与
   * _evB 路由只解析一次，原每批 840 次重复 typeof 全局检查）；expectedTraffic
   * 与 _evB 在环境内走与切片内同款路径，函数本体仍逐店逐批现调。结束恢复
   * 旧环境（可重入，日界外直调时恢复为 null）。 */
  const _prevEnv = SIM._sliceEnv;
  const _myEnv = SIM._mkSliceEnv();
  SIM._sliceEnv = _myEnv;
  try {
    const priceFn = _myEnv.priceFn, designFn = _myEnv.designFn;
    const weather = SIM.weatherFactor(day);
    const curveNorm = SIM._curveNorm, aggHours = SIM.AGG_HOURS, avgTicket = SIM.AVG_TICKET;
    const idx = (SIM._aggDayIndex || (SIM._aggDayIndex = {}))[day] || ((SIM._aggDayIndex)[day] = {});
    const seed31 = (SIM.seed >>> 0) * 31 + day * 1441 + 7;
    for (let i = 0; i < aggs.length; i++) {
      const st = aggs[i];
      if (st.status === '停业整顿' || st.status === '装修中') continue;
      const expDay = SIM.expectedTraffic(st, day); // 系数快照走 expectedTraffic 现有口径（竞争/口碑/菜品同点）
      const f = SIM.flowState(st);
      const snap = { health: st.health, comp: (f && f._expCompV != null) ? f._expCompV : 1, repF: (f && f._expRepV != null) ? f._expRepV : 1, menuF: (f && f._expMenuFV != null) ? f._expMenuFV : 1, weather: weather };
      const ia = idx[st.id] || (idx[st.id] = { n: 0, amtC: 0 });
      const idBase = seed31 + _simIdNum(st.id) * 131;
      for (let h = 0; h < aggHours.length; h++) {
        const hour = aggHours[h];
        /* _simRng 内联展开（与闭包版逐位同序：orders 取第 1 个、lost 第 2 个、
         * bad 仅 orders>0 时取第 3 个；省每批一个闭包分配 + 三次调用）。 */
        let _ra = (idBase + hour * 17) >>> 0, _rt, _r;
        _ra |= 0; _ra = _ra + 0x6D2B79F5 | 0; _rt = Math.imul(_ra ^ _ra >>> 15, 1 | _ra); _rt = _rt + Math.imul(_rt ^ _rt >>> 7, 61 | _rt) ^ _rt; _r = ((_rt ^ _rt >>> 14) >>> 0) / 4294967296;
        const orders = Math.max(0, Math.round(expDay * curveNorm[hour] * (0.85 + _r * 0.3)));
        const amountC = Math.round(orders * avgTicket * 100 * (priceFn ? priceFn.call(undefined, st) : 1) * (designFn ? designFn.call(undefined, st) : 1)); // v2.38 设计定位改每桌花费
        _ra |= 0; _ra = _ra + 0x6D2B79F5 | 0; _rt = Math.imul(_ra ^ _ra >>> 15, 1 | _ra); _rt = _rt + Math.imul(_rt ^ _rt >>> 7, 61 | _rt) ^ _rt; _r = ((_rt ^ _rt >>> 14) >>> 0) / 4294967296;
        const lost = Math.round(orders * _r * 0.08);
        let bad = 0;
        if (orders > 0) {
          _ra |= 0; _ra = _ra + 0x6D2B79F5 | 0; _rt = Math.imul(_ra ^ _ra >>> 15, 1 | _ra); _rt = _rt + Math.imul(_rt ^ _rt >>> 7, 61 | _rt) ^ _rt; _r = ((_rt ^ _rt >>> 14) >>> 0) / 4294967296;
          bad = Math.round(orders * _r * 0.03);
        }
        const payload = { orders: orders, amountC: amountC, lost: lost, bad: bad, snap: snap };
        SIM._aggBatches.push({ day: day, min: hour * 60, kind: 'agg.batch', storeId: st.id, payload: payload });
        ia.n += orders; ia.amtC += amountC;
        /* 阶段 5：批次事件只进 Tier B（_evB），不再进 Tier A——60 家聚合店每小时 1 批、
         * 每天约 840 条 × 30 天会把主存档撑爆（ledger.js 设计稿：批次事件只进 Tier B）；
         * 对账仍走 SIM._aggBatches（aggBatchesFor），不受影响。 */
        SIM._evB('agg.batch', st.id, payload);
      }
    }
  } finally { if (SIM._sliceEnv === _myEnv) SIM._sliceEnv = _prevEnv; }
  if (SIM._aggDayIndex) { const cut2 = day - 7; Object.keys(SIM._aggDayIndex).forEach(d => { if (+d <= cut2) delete SIM._aggDayIndex[d]; }); }
  const cut = day - 7;
  SIM._aggBatches = SIM._aggBatches.filter(e => e.day > cut);
};
SIM.aggBatchesFor = function (day, storeId) { return SIM._aggBatches.filter(e => e.day === day && e.storeId === storeId); };
/* ---- 发薪单据（总部 + 门店统一）---- */
SIM.payroll = { slips: [], arrears: [], storeAccruedC: {}, lastSlipDay: -1 };
SIM.payrollNetFor = function (empId) {
  if (!SIM.payroll) return null;
  const ym = (typeof SIM._taxYm === 'function') ? SIM._taxYm(SIM.day).ym : '';
  for (let i = 0; i < SIM.payroll.slips.length; i++) {
    const sl = SIM.payroll.slips[i];
    if (sl.status !== '已发') continue;
    if (ym && sl.ym !== ym) continue;
    const en = (sl.entries || []).find(x => x.id === empId);
    return en ? en.net : 0;
  }
  return 0; // 单据体系在场但本月无已发单据：实发为 0，不许无中生有
};

/* ================= 引擎日志（不依赖任何 UI） ================= */
/* 引擎日志（不依赖任何 UI）：上限 100 条，超出的条目对象回收进池复用，不再每条 new 一个对象 */
SIM.log = function (kind, text) {
  const hh = String(Math.floor(SIM.min / 60)).padStart(2, '0'), mm = String(Math.floor(SIM.min % 60)).padStart(2, '0');
  const e = SIM._logPool.pop() || {};
  e.day = SIM.day; e.time = hh + ':' + mm; e.kind = kind; e.text = text;
  SIM.logArr.unshift(e);
  if (SIM.logArr.length > 100) {
    const dropped = SIM.logArr.splice(100);
    for (let i = 0; i < dropped.length && SIM._logPool.length < 100; i++) SIM._logPool.push(dropped[i]);
  }
};
SIM.say = function (dept, actor, text, kind) { SIM.data.feed(dept, actor, text, kind); };

/* ================= 时间：日期/天气/季节/节假日系数 ================= */
/* 游戏内日历兜底：sim.js 独立加载（sim-demo.html / bench-sim.mjs，未加载 store.js）时才生效。
 * 正常加载（twin.html、测试 harness）时 store.js 已定义 gameDate，此处不重复定义。
 * 锚点以 store.js 的 GAME_ANCHOR 为准；改锚点时同步此处数字（2026-12-03 = 第 214 天）。 */
if (typeof gameDate !== 'function') {
  var gameDate = function (day) { return new Date(2026, 11, 3 + (day - 214)); };
  var fmtDate = function (day) { var dt = gameDate(day); return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日'; };
  var fmtDateShort = function (day) { var dt = gameDate(day); return (dt.getMonth() + 1) + '/' + dt.getDate(); };
  var gameWeekday = function (day) { return gameDate(day).getDay(); };
}
SIM.dateOf = function (day) { return gameDate(day); };
SIM.weekdayOf = function (day) { return gameDate(day).getDay(); }; // 0=周日 … 6=周六；第 1 天=2026-05-04 周一
/* v2.97 C1 大盘天气与城市天气同源：DynCity 在场时，大盘系数就是
 * 广州当天天气的到店系数（WX_OPS 唯一表），逐店再乘 wxStoreFactor
 * 的城市偏离与品类——界面明说的幅度与经营实际同数，不双计不漏压。
 * 旧独立随机档与广州实际天气毫无关系（暴雨多半不压、晴天反被压），
 * 只在 DynCity 不在场（lean 世界）时回退，且回退值不缓存，
 * DynCity 后加载时同源口径自动接管。 */
SIM.weatherFactor = function (day) {
  if (SIM._weatherCache[day] !== undefined) return SIM._weatherCache[day];
  try {
    if (typeof DynCity !== 'undefined' && DynCity &&
        typeof DynCity.wxForecast === 'function' && typeof DynCity.wxOpsFactors === 'function') {
      const f = DynCity.wxOpsFactors(DynCity.wxForecast(day, { city: '广州' })).dine;
      if (isFinite(f) && f > 0) { SIM._weatherCache[day] = f; return f; }
    }
  } catch (e) {}
  const r = _simRng(SIM.seed + day * 13 + 5)();
  return r < 0.6 ? 1.0 : r < 0.8 ? 0.92 : r < 0.92 ? 0.85 : 0.72;
};
SIM.seasonFactor = function (day) { return [0.95, 0.96, 1.0, 1.02, 1.05, 1.06, 1.08, 1.06, 1.03, 1.0, 0.97, 0.95][SIM.dateOf(day).getMonth()]; };
SIM.holidayFactor = function (day) {
  const dt = SIM.dateOf(day), m = dt.getMonth() + 1, d = dt.getDate();
  if (m === 10 && d <= 7) return 1.3;                    // 国庆
  if ((m === 1 && d >= 28) || (m === 2 && d <= 4)) return 1.15; // 春节
  if (m === 5 && d <= 5) return 1.2;                     // 五一
  return 1.0;
};
/* 按天缓存的系数：周末/天气/季节/节假日一天内不变。旧代码每店每步都 new 两个 Date
 * （seasonFactor + holidayFactor 各调一次 dateOf），是快进的第二大热点。 */
SIM._dayFactor = function (day) {
  let d = SIM._dayFactorCache[day];
  if (d) {
    /* v2.97 C1 缓存是在 DynCity 加载前用回退档算的，DynCity 到场后自愈。 */
    if (SIM._weatherCache[day] === undefined && typeof DynCity !== 'undefined' && DynCity && DynCity.wxForecast) {
      const wf = SIM.weatherFactor(day);
      if (wf !== d.weather) { d.weather = wf; d.all = d.wk * d.weather * d.season * d.holiday; }
    }
    return d;
  }
  const wd = SIM.weekdayOf(day);
  d = {
    wk: (wd === 0 || wd === 6) ? 1.12 : 1.0,
    weather: SIM.weatherFactor(day),
    season: SIM.seasonFactor(day),
    holiday: SIM.holidayFactor(day),
  };
  d.all = d.wk * d.weather * d.season * d.holiday;
  SIM._dayFactorCache[day] = d;
  return d;
};
SIM.trafficFactor = function (day, health) {
  const hf = 0.6 + (_clamp(health, 0, 100) / 100) * 0.6; // 健康 100→1.2，80→1.08，60→0.96，40→0.84
  const mkt = (SIM._mktBoostUntil && day <= SIM._mktBoostUntil) ? 1.08 : 1.0;
  /* v2.44 节日装饰与夜景灯光招来的人（dyncity 演算，成本已在那边真扣）；
     按天+小时缓存，DynCity 未就绪时为 1。 */
  let dynF = 1;
  if (typeof DynCity !== 'undefined' && DynCity.festFlowFactor) {
    const hour = Math.floor((SIM.min || 0) / 60) % 24;
    const key = day + ':' + hour;
    if (SIM._dynFlowKey !== key) {
      SIM._dynFlowKey = key;
      try { SIM._dynFlowVal = DynCity.festFlowFactor(day) * DynCity.lightFlowFactor(day, hour); }
      catch (e) { SIM._dynFlowVal = 1; }
    }
    dynF = SIM._dynFlowVal || 1;
  }
  return hf * SIM._dayFactor(day).all * mkt * dynF;
};
SIM.expectedTraffic = function (store, day, f) {
  // 按店+天+健康+三系数缓存：一天内同店同健康同系数只算一次。
  // 内部调用可把已取到的 flowState 传进来，避免重复查表。
  f = f || SIM.flowState(store);
  /* 停业整顿/封店期间客流为零（门店既有停业口径）：crisisClosedUntil 由
   * sandbox/crisis/crisis.js 的停业整顿/封店动作写，未加载危机模块时字段不存在、恒不触发 */
  if (store && typeof store.crisisClosedUntil === 'number' && day <= store.crisisClosedUntil) return 0;
  const health = (typeof store.health === 'number') ? store.health : 80;
  const seats = store.seats || 40;
  /* 三系数子缓存：系数只随天 / GAME 版本（mut 写操作）/ 菜单版本变化，
   * 子缓存命中时不重复调用三家纯函数（系数口径与逐次调用完全一致）。 */
  const _env = SIM._sliceEnv;
  const _fver = _env ? (_env.verFn ? _env.verFn.call(_env.game) : 0)
    : ((typeof GAME !== 'undefined' && GAME && typeof GAME.version === 'function') ? GAME.version() : 0);
  /* 性能（v2.2 性能专项）：menuVer 只读 GAME.state.dishes 的数字字段，不走 dishState()。
   * dishState() 每次做十余项字段补齐 + Object.keys(stock)，且库存影子为空时重跑
   * dishShadowInit；本函数在 brandRep 路径上每切片每店都被调（实测 68 店全栈日
   * 约 3.5 万次，dishState 调用占当天 24.8%）。等价性：dishState() 种子后 menuVer
   * 即为该字段值（初值 0）；未种子/旧档缺字段时读不到回落 0，与 dishState() 补齐后
   * 的 0 一致；种子副作用仍由缓存未命中时调的 dishMenuFactor（内部调 dishState）承担。 */
  const _menuVerNow = _env
    ? ((_env.dishReady && _env.game && _env.game.state && _env.game.state.dishes
      && typeof _env.game.state.dishes.menuVer === 'number') ? _env.game.state.dishes.menuVer : 0)
    : ((typeof DISH_READY !== 'undefined' && DISH_READY
      && typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.dishes
      && typeof GAME.state.dishes.menuVer === 'number')
      ? GAME.state.dishes.menuVer : 0);
  if (f._expFDay !== day || f._expFVer !== _fver || f._expFMenuVer !== _menuVerNow) {
    /* 竞争系数：日内恒定（只在日推进时重算），纯函数调用 */
    /* 竞争压力（未钳制连乘积）：由 rivalPressureParts 逐来源现算，
     * 与加盟分流 franchisePressure 连乘后共享下限 0.72（FRANCHISE §10），
     * 不再各享一个下限叠到 0.52。RIVALS 未就绪时 raw=1、行为与旧版一致。 */
    var _rivalRaw = 1;
    if (typeof RIVALS !== 'undefined' && typeof RIVALS_READY !== 'undefined' && RIVALS_READY
        && typeof rivalPressureParts === 'function') {
      var _parts = rivalPressureParts(store, day);
      for (var _pi = 0; _pi < _parts.length; _pi++) _rivalRaw *= _parts[_pi].factor;
    }
    var _priceF = (typeof RIVALS !== 'undefined' && typeof RIVALS_READY !== 'undefined' && RIVALS_READY)
      ? RIVALS.priceTrafficFactor(store) : 1;
    f._expCompV = (typeof FRANCHISE !== 'undefined' && typeof FRANCHISE_READY !== 'undefined' && FRANCHISE_READY)
      ? franchiseCombinedFactor(store, _rivalRaw) * _priceF
      : Math.max(0.72, _rivalRaw) * _priceF;
    /* 口碑系数：纯函数、无副作用；未加载 customers 时恒为 1 */
    f._expRepV = (typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY)
      ? CUST.repFactor(store) : 1;
    /* 菜单系数（一期只有售罄损失，无售罄恒 1） */
    f._expMenuFV = (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishMenuFactor === 'function')
      ? dishMenuFactor(store, day) : 1;
    f._expFDay = day; f._expFVer = _fver; f._expFMenuVer = _menuVerNow;
  }
  const comp = f._expCompV, repF = f._expRepV, menuF = f._expMenuFV, menuVer = _menuVerNow;
  /* v2.20：装修/交接/完工招客与营销实验/推广系数，每次现算不进子缓存（状态一变立刻生效） */
  var _opsF = 1, _abF = 1, _brandF = 1;
  try { if (_env) { if (_env.opsFn) _opsF = _env.opsFn.call(undefined, store, day); } else if (typeof STOREOPS_READY !== 'undefined' && STOREOPS_READY && typeof storeOpsTrafficFactor === 'function') _opsF = storeOpsTrafficFactor(store, day); } catch (e) {}
  try { if (_env) { if (_env.abFn) _abF = _env.abFn.call(undefined, store, day); } else if (typeof ABTEST_READY !== 'undefined' && ABTEST_READY && typeof abTrafficFactor === 'function') _abF = abTrafficFactor(store, day); } catch (e) {}
  /* v2.30 品牌家底进每日客流：只乘家底来客一项（0.90–1.12），
   * 会员互通多回来的客人那截只在互通日结入账、这里不乘复购，
   * 同一增量不计两次（对账见 brands.js brandFlowReconcile）。
   * 与运营/实验系数同款每次现算不进子缓存，家底一变立刻生效；
   * 顾客需求路径在 customer/cust2.js custDemandBase 同口径乘一次，
   * 两条路径互斥、不会叠乘。 */
  try { if (_env) { if (_env.brandFn) _brandF = _env.brandFn.call(undefined, store); } else if (typeof BRANDS_READY !== 'undefined' && BRANDS_READY && typeof brandDailyFlowFactor === 'function') _brandF = brandDailyFlowFactor(store); } catch (e) {}
  if (!(_brandF > 0) || !isFinite(_brandF)) _brandF = 1;
  /* v2.37 城里的动静：对手低价/口味变化/商圈冷清/新商场开业改客流，
   * wevFactors(store) 按店现算（商圈类只牵连那片商圈的店），与运营/品牌
   * 同款不进子缓存，事件一变立刻生效；world/events.js 未拼入时恒 1。 */
  var _wevF = 1;
  try { if (_env) { if (_env.wevFn) _wevF = _env.wevFn.call(undefined, store).traffic; } else if (typeof WEV_READY !== 'undefined' && WEV_READY && typeof wevFactors === 'function') _wevF = wevFactors(store).traffic; } catch (e) {}
  if (!(_wevF > 0) || !isFinite(_wevF)) _wevF = 1;
  /* v2.49 换新设备出餐更快：来客只乘这一截（出餐快 25% 封顶来客 +5%），
   * 与 cust2 需求基数同口径、两条路径互斥不叠乘；没换过的店恒 1。 */
  var _dgF = 1;
  try { if (_env) { if (_env.digitalFn) _dgF = 1 + (_env.digitalFn.call(undefined, store.id).speedPct || 0) * 0.002; } else if (typeof digitalStoreEffect === 'function') _dgF = 1 + (digitalStoreEffect(store.id).speedPct || 0) * 0.002; } catch (e) {}
  if (!(_dgF > 0) || !isFinite(_dgF)) _dgF = 1;
  /* v2.58 门店出险停业：停业期来客真变少，只乘这一截；停业期间照付的
   * 房租人工已在出险时真扣（riskmgmt），少卖的钱体现在这里的客流里，
   * 两边分工不双计；与 cust2 需求基数同口径、两条路径互斥不叠乘；
   * 没出过事的店恒 1。 */
  var _riskF = 1;
  try { if (_env) { if (_env.riskFn) _riskF = _env.riskFn.call(undefined, store.id, day); } else if (typeof riskmgmtStoreTrafficFactor === 'function') _riskF = riskmgmtStoreTrafficFactor(store.id, day); } catch (e) {}
  if (!(_riskF >= 0) || !isFinite(_riskF)) _riskF = 1;
  /* v2.65 退居二线代行：接班人代行日常事，来客随他的路子与本事
   * 小幅浮动（封顶 ±2%，founder2 单一出口）；与运营/品牌/出险
   * 等系数同排在这一处合并，亲政/没代行/暂停代行恒 1。v2.66 起
   * 顾客需求基数（customer/cust2.js custDemandBase）乘同一个值，
   * 两条路径互斥不叠乘，一笔来客只进一条。 */
  var _dlgF = 1;
  try { if (_env) { if (_env.dlgFn) _dlgF = _env.dlgFn.call(undefined, day); } else if (typeof fdr2DelegatedOpsFactor === 'function') _dlgF = fdr2DelegatedOpsFactor(day); } catch (e) {}
  if (!(_dlgF > 0) || !isFinite(_dlgF)) _dlgF = 1;
  /* v2.73 员工满意度进门店来客，v2.74 细到单店：只乘
   * staffServiceFactor(store) 这一截（本店平均 65–80 分寻常
   * 日子恒 1，开局各店回退全公司平均不变；封顶见 talent.js）。
   * 与 cust2 需求基数乘同一个单店值，两条路径互斥不叠乘。 */
  var _staffF = 1;
  try { if (_env) { if (_env.staffFn) _staffF = _env.staffFn.call(undefined, store); } else if (typeof staffServiceFactor === 'function') _staffF = staffServiceFactor(store); } catch (e) {}
  if (!(_staffF > 0) || !isFinite(_staffF)) _staffF = 1;
  /* v2.96 天气进门店来客：只乘 DynCity.wxStoreFactor 这一截（本城与
   * 广州的天气差 + 高温饮品/寒潮火锅的品类拉动，封顶 0.8–1.2）；
   * 全国大盘天气压制已在 trafficFactor 的天气系数里，不重复压。
   * 与 cust2 需求基数乘同一个值，两条路径互斥不叠乘；各城同天气
   * 且非高温寒潮时恒 1，开局常态零变化。 */
  var _wxF = 1;
  try { if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxStoreFactor === 'function') _wxF = DynCity.wxStoreFactor(store, day); } catch (e) {}
  if (!(_wxF > 0) || !isFinite(_wxF)) _wxF = 1;
  if (!(_opsF > 0)) return 0;
  const repKey = Math.round(repF * 1000);
  if (f._expDay === day && f._expHealth === health && f._expSeats === seats
    && f._expComp === comp && f._expRep === repKey && f._expMenuF === menuF && f._expMenuVer === menuVer) return Math.round(f._expTraffic * _opsF * _abF * _brandF * _wevF * _dgF * _riskF * _dlgF * _staffF * _wxF);
  const v = Math.max(0, Math.round(seats * 4.5 * SIM.trafficFactor(day, health) * comp * repF * menuF));
  f._expDay = day; f._expHealth = health; f._expSeats = seats;
  f._expComp = comp; f._expRep = repKey; f._expMenuF = menuF; f._expMenuVer = menuVer; f._expTraffic = v;
  return Math.round(v * _opsF * _abF * _brandF * _wevF * _dgF * _riskF * _dlgF * _staffF * _wxF);
};

/* ================= 连续时间推进 ================= */

SIM.getCashSeries = function (days) {
  days = [7, 15, 30, 60, 90].includes(+days) ? +days : 30;
  const hist = SIM.cashHistory || [];
  const out = [];
  const stores = SIM.data.stores();
  const baseRev = stores.reduce((n, s) => n + (s.revenue || 0), 0) || 85000;
  const baseProf = stores.reduce((n, s) => n + (s.profit || 0), 0) || 26000;
  let curCash = SIM.data.cash();
  const byDay = {};
  for (let i = 0; i < hist.length; i++) byDay[hist[i].day] = hist[i];
  // Build backwards from SIM.day - 1, then reverse
  let rollCash = curCash;
  for (let off = 0; off < days; off++) {
    const d = SIM.day - off;
    const rec = byDay[d];
    if (rec) {
      out.push({ day: d, label: fmtDateShort(d), rev: rec.rev, profit: rec.profit, cash: rec.cash });
      rollCash = rec.cash - rec.profit;
    } else if (off === 0 && SIM.today && SIM.today.rev > 0) {
      const estProf = Math.round(SIM.today.rev * 0.12);
      out.push({ day: d, label: fmtDateShort(d) + '(今)', rev: Math.round(SIM.today.rev), profit: estProf, cash: Math.round(curCash) });
      rollCash = curCash - estProf;
    } else {
      const wave = 0.88 + ((Math.abs(Math.sin(d * 0.43)) * 24) / 100);
      const rev = Math.round(baseRev * wave);
      const profit = Math.round(baseProf * (wave - 0.04));
      out.push({ day: d, label: fmtDateShort(d), rev, profit, cash: Math.round(Math.max(0, rollCash)) });
      rollCash -= profit;
    }
  }
  return out.reverse();
};
SIM.getRangeStats = function (days) {
  const series = SIM.getCashSeries(days);
  let sumRev = 0, sumProf = 0, peakProf = -Infinity, peakLabel = '—';
  for (let i = 0; i < series.length; i++) {
    const r = series[i];
    sumRev += r.rev; sumProf += r.profit;
    if (r.profit > peakProf) { peakProf = r.profit; peakLabel = r.label; }
  }
  const n = Math.max(1, series.length);
  return {
    days: n, series,
    avgRev: Math.round(sumRev / n),
    avgProfit: Math.round(sumProf / n),
    peakProfit: peakProf === -Infinity ? 0 : Math.round(peakProf),
    peakLabel
  };
};
SIM.nowAbs = function () { return SIM.day * 1440 + SIM.min; };
SIM.setSpeed = function (s) { SIM.speed = [0, 1, 2, 4].includes(s) ? s : 1; return SIM.speed; };
SIM.on = function (ev, fn) {
  if (typeof fn !== 'function') return fn;
  (SIM._listeners[ev] = SIM._listeners[ev] || []).push(fn);
  return fn;
};
SIM.off = function (ev, fn) {
  const arr = SIM._listeners[ev];
  if (!arr) return;
  const i = arr.indexOf(fn);
  if (i >= 0) arr.splice(i, 1);
};
SIM.emit = function (ev, data) {
  const arr = SIM._listeners[ev];
  if (!arr || !arr.length) return;
  for (let i = 0; i < arr.length; i++) {
    try { arr[i](data); } catch (e) {}
  }
};
/* v1.2.1 恢复：每日结算后刷新底栏与城市面板。v1.1 同款订阅在 Gemini 新包里被删
   （时钟区注释称“已移走”，但订阅本身并不存在）；放此处（SIM.on 已定义）而非时钟区顶层，
   避免在 const SIM 声明前同步访问 SIM 触发 TDZ 错误导致主脚本块中断。 */
if (typeof SIM !== 'undefined' && typeof SIM.on === 'function') {
  SIM.on('daySettle', () => {
    if (typeof refreshBottom === 'function') refreshBottom();
    if (typeof refreshCityPanel === 'function') refreshCityPanel();
  });
}
SIM.stats = function () {
  const p = SIM._perf;
  return {
    day: SIM.day, min: SIM.min, speed: SIM.speed,
    ticks: p.ticks, lastTickMs: +p.lastTickMs.toFixed(2), maxTickMs: +p.maxTickMs.toFixed(2),
    avgTickMs: p.ticks ? +(p.totalMs / p.ticks).toFixed(2) : 0,
    queueLen: SIM.queue.length, poolReused: SIM._poolStats.reused, poolCreated: SIM._poolStats.created,
    deptScanned: p.deptScanned, deptSkipped: p.deptSkipped
  };
};
SIM.snapshot = function () {
  const stores = SIM.data.stores();
  const emps = SIM.data.emps();
  const inv = SIM.data.inv();
  let inStore = 0, cooking = 0, queued = 0, openCnt = 0;
  for (let i = 0; i < stores.length; i++) {
    const s = stores[i];
    if ((s.status || '营业中') === '营业中') openCnt++;
    const f = SIM.flows[s.id];
    if (f) { inStore += (f.seated || 0) + (f.served || 0); cooking += (f.cooking || 0); queued += (f.queue || 0); }
  }
  let avgEnergy = 0, avgStress = 0;
  if (emps.length) {
    for (let i = 0; i < emps.length; i++) { avgEnergy += emps[i].energy || 75; avgStress += emps[i].stress || 35; }
    avgEnergy = Math.round(avgEnergy / emps.length); avgStress = Math.round(avgStress / emps.length);
  }
  const lowInv = inv.filter(r => r[4] === '告急' || r[4] === '偏低').length;
  return {
    version: SIM.engineVersion, day: SIM.day, min: SIM.min,
    openStores: openCnt, totalStores: stores.length,
    todayRev: SIM.today.rev, todayOrders: SIM.today.orders, todayCustomers: SIM.today.customers,
    inStore, cooking, queued, lowInv, avgEnergy, avgStress,
    lastSettle: SIM.lastSettle
  };
};
SIM.tick = function (dtMin) {
  if (!SIM.running || SIM.speed === 0 || !(dtMin > 0)) return;
  /* v3.29 B 组：无限数/天文分钟逐段磨永不返回（挂死）。拒无限
   * 数，单次推进封顶一年且不越存档天数上限 36500（与时钟
   * advanceDays 同界）；正常快进至多 30 天，不受影响。 */
  if (!isFinite(dtMin)) return;
  dtMin = Math.min(dtMin, 1440 * 370,
    Math.max(0, (36500 - SIM.day) * 1440 + (1439 - SIM.min)));
  if (!(dtMin > 0)) return;
  const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  let rem = dtMin;
  while (rem > 0) {
    const step = Math.min(rem, 60);
    SIM._advance(step);
    rem -= step;
  }
  const elapsed = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
  SIM._perf.ticks++; SIM._perf.totalMs += elapsed; SIM._perf.lastTickMs = elapsed;
  if (elapsed > SIM._perf.maxTickMs) SIM._perf.maxTickMs = elapsed;
};
SIM.fastForwardAsync = function (totalMin, opts) {
  opts = opts || {};
  const chunkMin = Math.max(5, opts.chunkMin || 240);
  /* v3.29 B 组：无限数/天文分钟同 tick 封顶，否则分片永不结束 */
  let left = isFinite(totalMin) ? Math.min(Math.max(0, totalMin || 0), 1440 * 370) : 0;
  return new Promise(resolve => {
    const run = () => {
      if (left <= 0 || !SIM.running) {
        if (opts.onDone) opts.onDone(SIM.stats());
        resolve(SIM.stats());
        return;
      }
      const step = Math.min(left, chunkMin);
      const prevSpeed = SIM.speed;
      if (SIM.speed === 0) SIM.speed = 1;
      SIM.tick(step);
      SIM.speed = prevSpeed;
      left -= step;
      if (opts.onProgress) opts.onProgress(1 - left / (totalMin || 1), SIM.day, SIM.min);
      setTimeout(run, 0);
    };
    run();
  });
};
SIM._advance = function (m) {
  // 固定时间步累加器：客流只按 5 分钟固定切片推进，与调用步长（1/5/60 分钟）解耦；
  // 跨午夜时先把旧日的流量补完再切天，午夜后的流量按新日的天气/季节系数算。
  let rem = m;
  while (rem > 0) {
    const toMidnight = 1440 - SIM.min;
    const chunk = Math.min(rem, toMidnight);
    const prevMin = SIM.min;
    SIM.min += chunk;
    SIM._flowAcc += chunk;
    /* 每个 5 分钟切片用该切片起始分钟所在的小时，而不是 SIM.min（chunk 末尾）：
     * 切片起始 = SIM.min − _flowAcc（未结算的最早 5 分钟）。否则 tick(1440) 的
     * 60 分钟 chunk 里 12 个切片全用 chunk 末尾小时的曲线，与 tick(5) 跑同一天
     * 结果差 6%（实测）。该推导不依赖额外状态，跨午夜的尾巴在切天前补完。 */
    while (SIM._flowAcc >= 5) { SIM._flowAll(5, Math.floor(((SIM.min - SIM._flowAcc) % 1440) / 60) % 24); SIM._flowAcc -= 5; }
    rem -= chunk;
    if (SIM.min >= 1440) {
      if (SIM._flowAcc > 0) { SIM._flowAll(SIM._flowAcc, Math.floor(((SIM.min - SIM._flowAcc) % 1440) / 60) % 24); SIM._flowAcc = 0; }
      SIM.min -= 1440; SIM.day++;
      SIM.data.setDay(SIM.day); SIM.data.setMin(SIM.min);
      SIM._onDayBoundary(SIM.day);
    } else {
      SIM.data.setMin(SIM.min);
      const h0 = Math.floor(prevMin / 60), h1 = Math.floor(SIM.min / 60);
      if (h1 !== h0) SIM._onHourBoundary(h1 % 24);
    }
  }
  /* 配送推进：个体订单的状态机在这里走（SIM.tick 暂停时不进这里）。 */
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) { try { deliveryTick(m); } catch (err) { SIM.log('错误', '配送推进失败：' + (err && err.message)); } }
  if (SIM.queue.length) SIM.runDue();
};

/* ================= 餐饮行业标准纳税体系（真实按月/按季申报） =================
 * 现实征期规则：
 *   1. 一般纳税人：增值税及附加税费【按月申报】（每月1–15日申报上月）；企业所得税【按季预缴】（1/4/7/10月1–15日预缴上季）。
 *   2. 小规模纳税人：增值税及附加税费【按季申报】（季含税 ≤ ¥30万免征）；企业所得税【按季预缴】。
 *   3. 逾期规则：超过征期15日未申报标记逾期，按日加收万分之五（0.05%）滞纳金。
 */
SIM.TAX_RATES = {
  vatGeneral: 0.06,
  vatSmall: 0.01,
  smallExemptMonthly: 100000,
  smallExemptQuarterly: 300000,
  inputFoodRate: 0.09,
  inputRentRate: 0.09,
  inputUtilRate: 0.13,
  surtaxUrban: 0.07,
  surtaxEdu: 0.03,
  surtaxLocalEdu: 0.02,
  citSmallMicro: 0.05,
  citStandard: 0.25,
  lateFeeRatePerDay: 0.0005,
};
SIM.tax = {
  taxpayerType: 'general', // 'general' 一般纳税人 | 'small' 小规模纳税人
  invoiceRatio: 0.80,
  smallMicroCit: true,
  surtaxHalf: true,
  carryoverCredit: 0,
  lastCalKey: '',          // 'YYYY-MM'
  accruedMonth: { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 },
  accruedQuarter: { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 },
  pendingReturns: [],      // [{ id, kind:'vat'|'cit', freq:'月报'|'季报', period:'2026年11月', dueDay, taxDue, detail, status:'待申报'|'逾期', base }]
  paidTotal: 0,
  history: [],
};
SIM._taxYmCache = {};
SIM._taxYm = function (day) {
  let c = SIM._taxYmCache[day];
  if (c) return c;
  const dt = SIM.dateOf(day);
  const y = dt.getFullYear(), m = dt.getMonth() + 1, d = dt.getDate();
  const q = Math.ceil(m / 3);
  c = { y, m, d, q, ym: y + '-' + String(m).padStart(2, '0'), yq: y + '年Q' + q };
  SIM._taxYmCache[day] = c;
  return c;
};
SIM.calcTax = function (opts) {
  opts = opts || {};
  const R = SIM.TAX_RATES;
  const revGross = Math.max(0, Number(opts.rev) || 0);
  const foodCost = Math.max(0, Number(opts.food) || 0);
  const rentCost = Math.max(0, Number(opts.rent) || 0);
  const laborCost = Math.max(0, Number(opts.labor) || 0);
  const utilCost = Math.max(0, Number(opts.util != null ? opts.util : revGross * 0.06) || 0);
  const otherCost = Math.max(0, Number(opts.other) || 0);
  const tp = opts.taxpayerType || SIM.tax.taxpayerType || 'general';
  const periodType = opts.periodType || (tp === 'small' ? 'quarter' : 'month');
  const invRatio = _clamp(opts.invoiceRatio != null ? opts.invoiceRatio : SIM.tax.invoiceRatio, 0, 1);
  const carryIn = Math.max(0, Number(opts.carryoverCredit != null ? opts.carryoverCredit : 0) || 0);
  const smallMicro = opts.smallMicroCit != null ? !!opts.smallMicroCit : !!SIM.tax.smallMicroCit;
  const surtaxHalf = opts.surtaxHalf != null ? !!opts.surtaxHalf : !!SIM.tax.surtaxHalf;

  let revExTax = revGross, outputVat = 0, inputVat = 0, vatDue = 0, nextCarry = 0, exempt = false;
  if (tp === 'small') {
    const exemptCap = periodType === 'quarter' ? R.smallExemptQuarterly : R.smallExemptMonthly;
    if (revGross <= exemptCap) {
      exempt = true; revExTax = revGross; vatDue = 0;
    } else {
      revExTax = revGross / (1 + R.vatSmall);
      outputVat = revExTax * R.vatSmall;
      vatDue = outputVat;
    }
  } else {
    revExTax = revGross / (1 + R.vatGeneral);
    outputVat = revExTax * R.vatGeneral;
    const foodInput = (foodCost / (1 + R.inputFoodRate)) * R.inputFoodRate * invRatio;
    const rentInput = (rentCost / (1 + R.inputRentRate)) * R.inputRentRate * (invRatio * 0.9);
    const utilInput = (utilCost / (1 + R.inputUtilRate)) * R.inputUtilRate * invRatio;
    inputVat = foodInput + rentInput + utilInput;
    const netVat = outputVat - inputVat - carryIn;
    if (netVat > 0) { vatDue = netVat; nextCarry = 0; }
    else { vatDue = 0; nextCarry = Math.abs(netVat); }
  }

  const surtaxMul = (tp === 'small' || surtaxHalf) ? 0.5 : 1;
  const urbanTax = vatDue * R.surtaxUrban * surtaxMul;
  const eduTax = vatDue * R.surtaxEdu * surtaxMul;
  const localEduTax = vatDue * R.surtaxLocalEdu * surtaxMul;
  const surtaxTotal = urbanTax + eduTax + localEduTax;

  const preTaxProfit = revExTax - (foodCost - (tp === 'general' ? (foodCost / (1 + R.inputFoodRate)) * R.inputFoodRate * invRatio : 0))
    - (rentCost - (tp === 'general' ? (rentCost / (1 + R.inputRentRate)) * R.inputRentRate * (invRatio * 0.9) : 0))
    - (utilCost - (tp === 'general' ? (utilCost / (1 + R.inputUtilRate)) * R.inputUtilRate * invRatio : 0))
    - laborCost - otherCost - surtaxTotal;
  const citRate = smallMicro ? R.citSmallMicro : R.citStandard;
  const citDue = preTaxProfit > 0 ? preTaxProfit * citRate : 0;

  const totalTax = vatDue + surtaxTotal + citDue;
  const burdenRate = revGross > 0 ? totalTax / revGross : 0;
  return {
    taxpayerType: tp, periodType, exempt,
    revGross: Math.round(revGross), revExTax: Math.round(revExTax),
    outputVat: Math.round(outputVat), inputVat: Math.round(inputVat),
    vatDue: Math.round(vatDue), nextCarry: Math.round(nextCarry),
    urbanTax: Math.round(urbanTax), eduTax: Math.round(eduTax), localEduTax: Math.round(localEduTax),
    surtaxTotal: Math.round(surtaxTotal),
    preTaxProfit: Math.round(preTaxProfit), citRate, citDue: Math.round(citDue),
    totalTax: Math.round(totalTax), burdenRate
  };
};
SIM._taxRollPeriod = function (prevDay, curDay) {
  const tx = SIM.tax;
  const p0 = SIM._taxYm(prevDay), p1 = SIM._taxYm(curDay);
  if (p0.ym === p1.ym) {
    // 检查征期（每月15日后逾期）
    for (let i = 0; i < tx.pendingReturns.length; i++) {
      const r = tx.pendingReturns[i];
      if (r.status === '待申报' && curDay > r.dueDay) {
        r.status = '逾期';
        SIM.say('财务管理中心', '财务总监', r.period + ' ' + r.title + ' 已过 15 日征期，产生滞纳金风险，请尽快申报', '预警');
      }
    }
    return;
  }
  const dueDay = curDay + (15 - p1.d); // 当月15日对应的游戏日
  // 1) 一般纳税人：月度增值税及附加
  if (tx.taxpayerType === 'general' && tx.accruedMonth.days > 0) {
    const res = SIM.calcTax({ ...tx.accruedMonth, periodType: 'month', carryoverCredit: tx.carryoverCredit });
    tx.carryoverCredit = res.nextCarry;
    tx.pendingReturns.push({
      id: 'VAT-' + p0.ym, kind: 'vat', freq: '月报', title: '增值税及附加',
      period: p0.y + '年' + p0.m + '月', dueDay,
      taxDue: res.vatDue + res.surtaxTotal, vatDue: res.vatDue, surtaxTotal: res.surtaxTotal,
      detail: '销项 ' + res.outputVat.toLocaleString() + ' − 进项 ' + res.inputVat.toLocaleString() + ' + 附加 ' + res.surtaxTotal.toLocaleString(),
      status: '待申报', base: { ...tx.accruedMonth }
    });
    SIM.say('财务管理中心', '财务总监', p0.y + '年' + p0.m + '月增值税及附加账单已生成（¥' + (res.vatDue + res.surtaxTotal).toLocaleString() + '），请在15日前申报', '财务');
  }
  if (tx.taxpayerType === 'general') {
    tx.accruedMonth = { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 };
  }
  // 2) 跨季度（1/4/7/10 月初）：小规模增值税季报 + 全部企业所得税季预缴
  if (p0.q !== p1.q && tx.accruedQuarter.days > 0) {
    if (tx.taxpayerType === 'small') {
      const qVat = SIM.calcTax({ ...tx.accruedQuarter, taxpayerType: 'small', periodType: 'quarter' });
      tx.pendingReturns.push({
        id: 'VAT-' + p0.yq, kind: 'vat', freq: '季报', title: '增值税及附加',
        period: p0.yq, dueDay,
        taxDue: qVat.vatDue + qVat.surtaxTotal, vatDue: qVat.vatDue, surtaxTotal: qVat.surtaxTotal,
        detail: qVat.exempt ? '季度含税 ≤ ¥30 万免征' : ('1% 减按增值税 ' + qVat.vatDue.toLocaleString() + ' + 附加 ' + qVat.surtaxTotal.toLocaleString()),
        status: '待申报', base: { ...tx.accruedQuarter }
      });
    }
    const qCit = SIM.calcTax({ ...tx.accruedQuarter, periodType: 'quarter', carryoverCredit: 0 });
    tx.pendingReturns.push({
      id: 'CIT-' + p0.yq, kind: 'cit', freq: '季报', title: '企业所得税预缴',
      period: p0.yq, dueDay,
      taxDue: qCit.citDue, vatDue: 0, surtaxTotal: 0,
      detail: qCit.preTaxProfit > 0 ? ('应纳税所得额 ¥' + qCit.preTaxProfit.toLocaleString() + ' × ' + Math.round(qCit.citRate * 100) + '%') : '季度亏损，零申报',
      status: '待申报', base: { ...tx.accruedQuarter }
    });
    SIM.say('财务管理中心', '财务总监', p0.yq + ' 季度企业所得税预缴申报表已生成（¥' + qCit.citDue.toLocaleString() + '），请在15日前申报', '财务');
    tx.accruedQuarter = { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 };
    if (tx.taxpayerType === 'small') tx.accruedMonth = { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 };
  }
};
SIM.fileReturn = function (retId) {
  const tx = SIM.tax;
  const idx = retId ? tx.pendingReturns.findIndex(r => r.id === retId) : 0;
  if (idx < 0 || !tx.pendingReturns.length) return { ok: false, reason: '当前没有待申报期次' };
  const r = tx.pendingReturns[idx];
  if (!(typeof r.taxDue === 'number' && isFinite(r.taxDue) && r.taxDue >= 0)) {
    return { ok: false, reason: '这张申报单的应缴金额对不上，先核对原单再缴' };
  }
  const lateDays = SIM.day > r.dueDay ? (SIM.day - r.dueDay) : 0;
  const lateFee = lateDays > 0 ? Math.round(r.taxDue * SIM.TAX_RATES.lateFeeRatePerDay * lateDays) : 0;
  const payAmt = r.taxDue + lateFee;
  const cash = SIM.data.cash();
  if (payAmt > 0 && cash < payAmt) return { ok: false, reason: '可用现金不足以缴纳税款', need: payAmt, cash };
  if (payAmt > 0) {
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      const _spent = GAME.mut.money.spend(payAmt, r.period + ' ' + r.title, { acct: 'tax', bizRef: { type: 'tax', id: r.id }, memo: r.period + ' ' + r.title });
      if (!_spent) return { ok: false, reason: '税款没能缴出去，先核对现金再缴' };
    } else {
      SIM.data.addCash(-payAmt, 'tax', { type: 'tax', id: r.id });
    }
  }
  tx.pendingReturns.splice(idx, 1);
  tx.paidTotal += payAmt;
  tx.history.unshift({ day: SIM.day, period: r.period, freq: r.freq, title: r.title, taxDue: r.taxDue, lateFee, totalPaid: payAmt });
  if (tx.history.length > 24) tx.history.length = 24;
  SIM.say('财务管理中心', '财务总监', '已完成 ' + r.period + '「' + r.title + '（' + r.freq + '）」申报，实缴 ¥' + payAmt.toLocaleString() + (lateFee ? '（含滞纳金 ¥' + lateFee.toLocaleString() + '）' : ''), '财务');
  SIM.log('税务', r.period + ' ' + r.title + ' 申报 ¥' + payAmt.toLocaleString());
  return { ok: true, paid: payAmt, lateFee, item: r };
};


/* ================= 员工五险一金与企业年金体系 =================
 * 法定五险（以广州餐饮服务行业标准为基准，基数上下限 5,500 ~ 28,000）：
 *   养老：企业 15% / 个人 8%
 *   医疗（含生育合并）：企业 6.85% / 个人 2%
 *   失业：企业 0.8% / 个人 0.2%
 *   工伤：企业 0.2% / 个人 0%
 * 自定义项（HR 在人力资源中心配置，财务管理中心统一核算发放）：
 *   住房公积金：5% ~ 12%（双边等比，默认 8%）
 *   企业年金：企业 0% ~ 8%（默认 2%），个人 0% ~ 4%（默认 1%）
 */
SIM.BENEFIT_RATES = {
  baseMin: 5500,
  baseMax: 28000,
  pensionCorp: 0.15, pensionEmp: 0.08,
  medicalCorp: 0.0685, medicalEmp: 0.02,
  unempCorp: 0.008, unempEmp: 0.002,
  injuryCorp: 0.002, injuryEmp: 0,
};
SIM.benefits = {
  fundRate: 0.08,        // 公积金比例（0.05 ~ 0.12）
  annuityCorpRate: 0.02, // 企业年金·企业比例（0 ~ 0.08）
  annuityEmpRate: 0.01,  // 企业年金·个人比例（0 ~ 0.04）
  paidTotal: 0,
  lastDisburseDay: -1,
  history: [],
};
SIM.calcEmpBenefits = function (emp) {
  const B = SIM.BENEFIT_RATES, cfg = SIM.benefits;
  const gross = Math.max(0, Number(emp && emp.salary) || 0);
  const base = _clamp(gross, B.baseMin, B.baseMax);
  const fundR = _clamp(cfg.fundRate != null ? cfg.fundRate : 0.08, 0.05, 0.12);
  const annCorpR = _clamp(cfg.annuityCorpRate != null ? cfg.annuityCorpRate : 0, 0, 0.08);
  const annEmpR = _clamp(cfg.annuityEmpRate != null ? cfg.annuityEmpRate : 0, 0, 0.04);

  const insCorp = Math.round(base * (B.pensionCorp + B.medicalCorp + B.unempCorp + B.injuryCorp));
  const insEmp = Math.round(base * (B.pensionEmp + B.medicalEmp + B.unempEmp + B.injuryEmp));
  const fundCorp = Math.round(base * fundR);
  const fundEmp = Math.round(base * fundR);
  const annCorp = Math.round(base * annCorpR);
  const annEmp = Math.round(base * annEmpR);

  const empDeduct = insEmp + fundEmp + annEmp;
  const netPay = Math.max(0, gross - empDeduct);
  const corpExtra = insCorp + fundCorp + annCorp;
  const totalCost = gross + corpExtra;
  return { gross, base, insCorp, insEmp, fundCorp, fundEmp, annCorp, annEmp, empDeduct, netPay, corpExtra, totalCost };
};
SIM.calcPayrollSummary = function () {
  const emps = SIM.data.emps();
  const s = { count: emps.length, gross: 0, insCorp: 0, insEmp: 0, fundCorp: 0, fundEmp: 0, annCorp: 0, annEmp: 0, empDeduct: 0, netPay: 0, corpExtra: 0, totalCost: 0 };
  for (let i = 0; i < emps.length; i++) {
    const b = SIM.calcEmpBenefits(emps[i]);
    s.gross += b.gross; s.insCorp += b.insCorp; s.insEmp += b.insEmp;
    s.fundCorp += b.fundCorp; s.fundEmp += b.fundEmp;
    s.annCorp += b.annCorp; s.annEmp += b.annEmp;
    s.empDeduct += b.empDeduct; s.netPay += b.netPay;
    s.corpExtra += b.corpExtra; s.totalCost += b.totalCost;
  }
  return s;
};
/* 发薪单据统一（阶段1，堵违反点 4-3/4-4）：到发薪日由日界自动生成一张单据
 * （总部工资+五险一金走 calcPayrollSummary 口径；门店工资走各店累计的岗位/批次
 * 汇总 SIM.payroll.storeAccruedC，不再打包进门店利润公式），经 LEDGER.post 落账扣款。
 * 财务页「核发」按钮 = 同一单据的提前核发（同函数、同月去重）。现金不足生成
 * 欠薪记录 + 财务预警事件，不扣款、员工侧不入账（life.js 只读已发单据实发）。 */
SIM.disbursePayroll = function () {
  /* 月度防重：同一自然月只核发一次。lastDisburseDay 只在成功核发后写。 */
  if (SIM.benefits.lastDisburseDay >= 0 && typeof SIM._taxYm === 'function') {
    const curYm = SIM._taxYm(SIM.day).ym, lastYm = SIM._taxYm(SIM.benefits.lastDisburseDay).ym;
    if (curYm === lastYm) {
      return { ok: false, already: true, reason: '本月薪酬及五险一金已核发（' + curYm + '），请下月再核发' };
    }
  }
  const ym = (typeof SIM._taxYm === 'function') ? SIM._taxYm(SIM.day).ym : ('D' + SIM.day);
  /* 欠薪防重：同月已有已发单据同样视为已核发；同月已有欠薪单据则复用该单——
   * 后续触发（日界自动发薪 / payday 事件 / 财务页手动核发）不得再新建欠薪单、
   * 不得重复记欠薪记录、不得重复发 fin.payroll.arrears 事件。补现金后同月再核发时，
   * 把这张欠薪单原地转为已发（单据号不变），全月仍只有这一张单据。 */
  const paidSlip = SIM.payroll.slips.find(s => s.ym === ym && s.status === '已发');
  if (paidSlip) {
    return { ok: false, already: true, reason: '本月薪酬及五险一金已核发（' + ym + '），请下月再核发', slip: paidSlip };
  }
  const arrearsSlip = SIM.payroll.slips.find(s => s.ym === ym && s.status === '欠薪') || null;
  const arrearsRec = arrearsSlip ? (SIM.payroll.arrears.find(a => a.slipId === arrearsSlip.id) || null) : null;
  /* 性能（v2.0 D3 专项）：同月欠薪单已存在且现金仍不足时直接返回既有结果，不重算
   * 全员薪酬汇总与 188 条分录——旧路径每次调用都先跑 calcPayrollSummary + entries
   * 全量构建，200 个发薪事件连发时实测约 500ms（单次约 1.9ms）。
   * 等价性：现金仍不足以付 stored 总额（arrearsSlip.totalCostC）时，旧路径同样走
   * 欠薪分支返回；返回值与旧路径逐字段一致——need 取欠薪记录 dueC（无记录取单据
   * totalCostC），sum 取单据创建时存的 hq（旧路径 `arrearsSlip.hq || sum` 中 hq 恒
   * 有值），cash 现取（旧路径同点取值，两点之间现金未动）；「暂无在职员工数据」
   * 仍按旧口径用当前人数/门店累计复核。
   * 安全阀：现金已回升到 stored 总额以上，或在职人数少于建单时（薪酬总额可能缩水、
   * 当前应付可能低于 stored 总额），一律不走快路径，回落旧全量计算——补现金后同月
   * 核发（欠薪单原地转已发）仍走旧分支，行为不变。
   * 残余边界（已评估，见 sim-perf.test.js 注释）：仅当建单后发生降薪/下调五险一金比例
   * 且现金恰落在“当前应付 ≤ 现金 < stored 总额”窄带内时，快路径会把本次核发推迟到
   * 现金 ≥ stored 总额时；金额与最终状态不变，只影响核发时点。门店累计只增不减
   * （成功核发才清零，清零时欠薪单已转已发），月度发薪节奏下该窄带几乎不可达。 */
  if (arrearsSlip && SIM.data.cash() * 100 < arrearsSlip.totalCostC
      && SIM.data.emps().length >= ((arrearsSlip.hq && arrearsSlip.hq.count) || 0)) {
    if (!SIM.data.emps().length && !Object.keys(SIM.payroll.storeAccruedC).length) {
      return { ok: false, reason: '暂无在职员工数据' };
    }
    const dueC0 = arrearsRec ? arrearsRec.dueC : arrearsSlip.totalCostC;
    return { ok: false, arrears: true, already: true, reason: '可用现金不足以核发本月薪酬及五险一金', need: dueC0 / 100, cash: SIM.data.cash(), sum: arrearsSlip.hq, slip: arrearsSlip };
  }
  const sum = SIM.calcPayrollSummary();
  if (!sum.count && !Object.keys(SIM.payroll.storeAccruedC).length) return { ok: false, reason: '暂无在职员工数据' };
  const emps = SIM.data.emps();
  const entries = emps.map(e => { const b = SIM.calcEmpBenefits(e); return { id: e.id, name: e.name, gross: b.gross, net: b.netPay, deduct: b.empDeduct }; });
  const storeParts = Object.keys(SIM.payroll.storeAccruedC).map(sid => ({ storeId: isNaN(+sid) ? sid : +sid, amountC: SIM.payroll.storeAccruedC[sid] })).filter(x => x.amountC > 0);
  const storeTotalC = storeParts.reduce((n, x) => n + x.amountC, 0);
  const totalCostC = sum.totalCost * 100 + storeTotalC;
  const slip = {
    id: 'PAY-' + ym, ym: ym, day: SIM.day, status: '待发',
    hq: sum, entries: entries, stores: storeParts,
    netPayC: sum.netPay * 100, totalCostC: totalCostC,
  };
  const cash = SIM.data.cash();
  if (cash * 100 < totalCostC) {
    slip.status = '欠薪';
    SIM.payroll.slips.unshift(slip);
    const arr = { id: 'ARR-' + ym, slipId: slip.id, day: SIM.day, dueC: totalCostC, paidC: 0 };
    SIM.payroll.arrears.unshift(arr);
    SIM._ev('fin.payroll.arrears', null, { slipId: slip.id, dueC: totalCostC });
    SIM.say('财务管理中心', '财务总监', '本月发薪单据 ' + slip.id + ' 金额 ¥' + Math.round(totalCostC / 100).toLocaleString() + '，可用现金 ¥' + Math.round(cash).toLocaleString() + ' 不足，已生成欠薪记录，请先安排资金', '预警');
    SIM.log('发薪', '发薪单据 ' + slip.id + ' 现金不足，已生成欠薪记录 ¥' + Math.round(totalCostC / 100).toLocaleString());
    return { ok: false, arrears: true, reason: '可用现金不足以核发本月薪酬及五险一金', need: totalCostC / 100, cash, sum, slip };
  }
  SIM._post('labor', -totalCostC, { type: 'payroll', id: slip.id }, '发薪单据 ' + slip.id);
  let paidSlipObj;
  if (arrearsSlip) {
    /* 补现金后同月核发：复用既有欠薪单原地转已发，并结清对应欠薪记录，不另生成单据。 */
    arrearsSlip.status = '已发';
    arrearsSlip.day = SIM.day;
    arrearsSlip.hq = sum; arrearsSlip.entries = entries; arrearsSlip.stores = storeParts;
    arrearsSlip.netPayC = slip.netPayC; arrearsSlip.totalCostC = totalCostC;
    if (arrearsRec) { arrearsRec.dueC = totalCostC; arrearsRec.paidC = totalCostC; arrearsRec.paidDay = SIM.day; }
    paidSlipObj = arrearsSlip;
  } else {
    slip.status = '已发';
    SIM.payroll.slips.unshift(slip);
    if (SIM.payroll.slips.length > 24) SIM.payroll.slips.length = 24;
    paidSlipObj = slip;
  }
  SIM.payroll.storeAccruedC = {};
  SIM.payroll.lastSlipDay = SIM.day;
  const bonusSat = (SIM.benefits.fundRate >= 0.1 ? 1 : 0) + (SIM.benefits.annuityCorpRate >= 0.02 ? 1 : 0);
  for (let i = 0; i < emps.length; i++) {
    const e = emps[i];
    /* 员工存款只由 life.js 月循环按本单据实发记一次；此处不直接加 deposit，防双算。 */
    if (bonusSat > 0 && typeof e.satisfaction === 'number') e.satisfaction = Math.min(98, e.satisfaction + bonusSat);
  }
  SIM.benefits.paidTotal += totalCostC / 100;
  SIM.benefits.lastDisburseDay = SIM.day;
  SIM.benefits.history.unshift({ day: SIM.day, ...sum, totalCost: totalCostC / 100, slipId: paidSlipObj.id });
  if (SIM.benefits.history.length > 12) SIM.benefits.history.length = 12;
  SIM._ev('fin.payroll', null, { slipId: paidSlipObj.id, totalCostC: totalCostC, netPayC: paidSlipObj.netPayC });
  SIM.say('财务管理中心', '财务总监', '已核发本月薪酬及五险一金/年金：' + sum.count + ' 人，实发 ' + sum.netPay.toLocaleString() + ' 元，企业总支出 ' + Math.round(totalCostC / 100).toLocaleString() + ' 元（含门店工资）', '财务');
  SIM.log('发薪', '发薪单据 ' + paidSlipObj.id + ' ¥' + Math.round(totalCostC / 100).toLocaleString() + '（总部 ¥' + sum.totalCost.toLocaleString() + ' · 门店 ¥' + Math.round(storeTotalC / 100).toLocaleString() + '）');
  /* 创始人月薪 ¥6 万：随发薪链同日发放，capital 域代扣个税并记 company/薪酬备忘（稿 §3.2 通道二）；内部按月去重，失败不动账，SIM 侧不另记人工成本。 */
  if (typeof capPayFounderSalary === 'function') { try { capPayFounderSalary({}); } catch (e) {} }
  return { ok: true, sum, slip: paidSlipObj };
};


/* 库存按事件扣（阶段1，废除比例扣减）：库存是总部共享池（GAME.state.inventory.items，
 * 10 种食材），扣料按菜品配方（dish 域 DISH_SEED_RECIPES / 在售菜单 recipe）从共享池扣，
 * 事件记 storeId 归属。详细店优先读 dish 域当日归属的真实扣料（st.stockUse，即
 * _dishBookStoreDay 按 recipe×销量 的现成口径，影子库存已在 dish 域同步扣过）；
 * dish 域不在场或无归属时，按在售配方均值 × 结账单数扣。聚合店按批次订单数 × 配方均值扣，
 * 并同步扣 dish 影子库存（聚合店不在 dish 归属范围内）。低库存状态由此重算，
 * deptTick 的采购申请链路读同一池子，口径不变。 */
SIM._avgRecipe = function () {
  if (SIM._avgRecipeCache) return SIM._avgRecipeCache;
  const acc = {}, cnt = {};
  const addRecipe = rec => { (rec || []).forEach(r => { if (r && r.inv && r.qty > 0) { acc[r.inv] = (acc[r.inv] || 0) + r.qty; cnt[r.inv] = (cnt[r.inv] || 0) + 1; } }); };
  let dishes = [];
  try { if (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishState === 'function') { const st = dishState(); dishes = (st.library || []).filter(d => (st.menu || []).indexOf(d.id) >= 0); } } catch (e) {}
  if (dishes.length) dishes.forEach(d => addRecipe(d.recipe));
  else if (typeof DISH_SEED_RECIPES !== 'undefined') Object.keys(DISH_SEED_RECIPES).forEach(k => addRecipe(DISH_SEED_RECIPES[k].recipe));
  else {
    /* dish 域未加载（独立沙箱/bench）：兜底配方与 DISH_SEED_RECIPES 同值同口径，
     * dish 域在场时永远走上面两条现成口径，不用此表。 */
    [{ inv: '五花肉（冷鲜）', qty: 0.25 }, { inv: '青菜（时令）', qty: 0.3 }, { inv: '辣椒（干）', qty: 0.03 }, { inv: '花椒', qty: 0.02 }, { inv: '鸡精/调味包', qty: 1 },
     { inv: '五花肉（冷鲜）', qty: 0.3 }, { inv: '大米（东北）', qty: 0.35 }, { inv: '青菜（时令）', qty: 0.15 }, { inv: '辣椒（干）', qty: 0.02 }, { inv: '食用油（大豆）', qty: 0.05 },
     { inv: '面粉（高筋）', qty: 0.3 }, { inv: '鸡蛋', qty: 1 }, { inv: '青菜（时令）', qty: 0.1 }, { inv: '辣椒（干）', qty: 0.02 }, { inv: '鸡精/调味包', qty: 1 },
     { inv: '辣椒（干）', qty: 0.05 }, { inv: '花椒', qty: 0.03 }, { inv: '食用油（大豆）', qty: 0.1 }, { inv: '青菜（时令）', qty: 0.2 }, { inv: '鸡精/调味包', qty: 1 },
     { inv: '青菜（时令）', qty: 0.4 }, { inv: '鸡蛋', qty: 2 }, { inv: '五花肉（冷鲜）', qty: 0.15 }, { inv: '食用油（大豆）', qty: 0.05 }].forEach(r => { acc[r.inv] = (acc[r.inv] || 0) + r.qty; cnt[r.inv] = (cnt[r.inv] || 0) + 1; });
  }
  const out = {};
  Object.keys(acc).forEach(k => { out[k] = acc[k] / cnt[k]; });
  SIM._avgRecipeCache = out;
  return out;
};
SIM._invEvents = []; // {day, storeId, inv, qty}
SIM._deductInvQty = function (day, storeId, invName, qty, syncShadow, _cache) {
  if (!(qty > 0)) return;
  /* v2.72：_consumeByEvents 批量扣料时传 _cache（库存表 + 按名行缓存），
   * 省每笔 data.inv() 全局检查链与线性 find；直调不传走原路径。行对象
   * 本身仍逐笔现读现写（row[1] 字符串口径不变），只缓存行引用。 */
  const inv = _cache ? _cache.inv : SIM.data.inv();
  let row = _cache ? _cache.rows[invName] : undefined;
  if (!row) {
    row = inv.find(r => r[0] === invName);
    if (_cache && row) _cache.rows[invName] = row;
  }
  if (row) {
    const qm = String(row[1]).match(/[\d,]+(?:\.\d+)?/);
    const dm = String(row[2]).match(/[\d,]+(?:\.\d+)?/);
    if (qm) {
      const unit = String(row[1]).replace(/[\d,]+(?:\.\d+)?/, '');
      const cur = +qm[0].replace(/,/g, '');
      const next = Math.max(0, +(cur - qty).toFixed(1));
      row[1] = (next % 1 ? next.toLocaleString() : Math.round(next).toLocaleString()) + unit;
      const daily = dm ? +dm[0].replace(/,/g, '') : 0;
      if (daily > 0 && typeof row[3] === 'number') {
        row[3] = Math.max(0.1, +(next / daily).toFixed(1));
        if (row[4] !== '补货在途') row[4] = row[3] < 2.0 ? '告急' : row[3] < 4.0 ? '偏低' : '正常';
      }
    }
  }
  if (syncShadow) {
    try {
      if (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishState === 'function') {
        const st = dishState();
        if (st.stock && st.stock[invName]) st.stock[invName].qty = Math.max(0, +((st.stock[invName].qty - qty) * 100).toFixed(0) / 100);
      }
    } catch (e) {}
  }
  SIM._invEvents.push({ day: day, storeId: storeId, inv: invName, qty: +qty.toFixed(2) });
};
SIM._consumeByEvents = function (day, settled) {
  const avg = SIM._avgRecipe();
  let dishUse = null;
  try { if (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishState === 'function') { const su = dishState().stockUse; if (su && Object.keys(su).length) dishUse = su; } } catch (e) {}
  /* v2.72：键表/分摊分母/库存行缓存提到循环外（原每店重复 Object.keys，
   * dishUse 分支每店重复 filter+reduce 算 totPaid，200 店日界 O(n²)）。 */
  const avgKeys = Object.keys(avg);
  const dishKeys = dishUse ? Object.keys(dishUse) : null;
  let totPaid = 1;
  if (dishUse) {
    totPaid = 0;
    for (let i = 0; i < settled.length; i++) if (!settled[i].agg) totPaid += settled[i].traffic || 0;
    totPaid = totPaid || 1;
  }
  const _cache = { inv: SIM.data.inv(), rows: {} };
  for (let i = 0; i < settled.length; i++) {
    const x = settled[i];
    const orders = x.traffic || 0;
    if (!(orders > 0)) continue;
    if (x.agg) {
      for (let k = 0; k < avgKeys.length; k++) SIM._deductInvQty(day, x.storeId, avgKeys[k], orders * avg[avgKeys[k]], true, _cache);
    } else if (dishUse) {
      /* 详细店：dish 归属是全网口径，按该店结账占比分摊当日配方扣料到共享池（影子已扣，不重复） */
      for (let k = 0; k < dishKeys.length; k++) SIM._deductInvQty(day, x.storeId, dishKeys[k], dishUse[dishKeys[k]] * orders / totPaid, false, _cache);
    } else {
      for (let k = 0; k < avgKeys.length; k++) SIM._deductInvQty(day, x.storeId, avgKeys[k], orders * avg[avgKeys[k]], false, _cache);
    }
    SIM._ev('store.inv', x.storeId, { orders: orders, agg: !!x.agg });
  }
  if (SIM._invEvents.length > 8000) SIM._invEvents.splice(0, SIM._invEvents.length - 8000);
};
SIM._consumeInventory = SIM._consumeByEvents; // 旧名保留给外部调用点，语义已换成事件扣料
/* 健康写入收敛口（阶段 3，SPEC §4.1）：优先走 GAME.mut.stores.setHealth（穿越事件
 * 的 choke 点）；store.js 未加载的世界回退直写。 */
function _simSetHealth(store, h) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.setHealth === 'function') {
      if (GAME.mut.stores.setHealth(store.id, h)) return;
    }
  } catch (e) {}
  store.health = h;
}
SIM._evolveStoreQuality = function (stores) {
  for (let i = 0; i < stores.length; i++) {
    const s = stores[i];
    if (s.status && s.status !== '营业中') continue;
    const f = SIM.flows[s.id];
    if (!f) continue;
    const arr = f.todayArrived || 0, lost = f.lost || 0;
    if (arr > 20 && lost > arr * 0.16) {
      _simSetHealth(s, Math.max(40, (s.health || 85) - 1));
      if (typeof s.rating === 'number') s.rating = Math.max(2.5, +(s.rating - 0.1).toFixed(1));
    } else if (arr > 20 && lost === 0 && (s.health || 85) >= 85) {
      _simSetHealth(s, Math.min(100, (s.health || 85) + 1));
      if (typeof s.rating === 'number' && s.rating < 4.9 && (SIM.day + i) % 4 === 0) {
        s.rating = +(s.rating + 0.1).toFixed(1);
      }
    }
    f.lost = 0;
  }
};

SIM._onDayBoundary = function (day) {
  /* 阶段 3：店长节拍 00:00 步（_advance 跨午夜时不调 _onHourBoundary，此处补调，保证每天 24 步） */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3MgrTickAll === 'function') { try { emp3MgrTickAll(0); } catch (e) {} }
  // 1) 结算刚结束的一天（只汇总昨日事件；聚合店先生成昨日批次事件）
  const stores = SIM.data.stores();
  const prevSettle = SIM.lastSettle;
  /* 口碑流失信号交接（阶段1落实 CUSTOMER-SPLICE 预告接法）：flowState.lost 在
   * _evolveStoreQuality 清零前转交 CUST.addImpulse(..., 'queue')，触发线与口碑域
   * CUST_IMPACT_QUEUE_RATE 同口径（流失率 >12%）；口碑域自身日界扫描也会读同一
   * 信号，先查其 pending 里今日同店 queue 冲击去重，避免双算。 */
  for (let i = 0; i < stores.length; i++) {
    const st0 = stores[i], f0 = SIM.flows[st0.id];
    if (!f0 || !(f0.todayArrived > 0) || !((f0.lost || 0) / f0.todayArrived > 0.12)) continue;
    if (!(typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY && typeof CUST.addImpulse === 'function')) continue;
    let dup = false;
    try {
      if (typeof custState === 'function') {
        const pend = custState().pending || [];
        dup = pend.some(p => p.storeId === st0.id && p.kind === 'queue' && p.day === day);
      }
    } catch (e) {}
    if (!dup) { try { CUST.addImpulse(st0.id, null, null, null, 'queue'); } catch (e) {} }
  }
  SIM._aggGenDay(day - 1);
  /* 配送日汇总单据（阶段1）：签收时已逐单动现金，这里只生成日汇总单据进事件日志
   * （bizRef type:'dlv'），不重复动现金；须在 delivDayReset 清零今日统计前取数。 */
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) {
    try {
      const ds = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.delivStats === 'function') ? GAME.sel.delivStats() : null;
      if (ds && (ds.todayDeliv || ds.todayProfit)) {
        const slip = { day: day - 1, orders: ds.todayDeliv || 0, netC: Math.round((ds.todayProfit || 0) * 100), bizRef: { type: 'dlv', id: 'DLV-' + (day - 1) } };
        (SIM.dlvDailySlips = SIM.dlvDailySlips || []).unshift(slip);
        if (SIM.dlvDailySlips.length > 60) SIM.dlvDailySlips.length = 60;
        SIM._ev('dlv.summary', null, slip);
      }
    } catch (e) {}
  }
  SIM._evolveStoreQuality(stores);
  const settled = [];
  for (let i = 0; i < stores.length; i++) {
    const r = SIM.settleDay(stores[i], day - 1);
    if (r) settled.push(r);
  }
  const aggList = SIM.aggStores();
  for (let i = 0; i < aggList.length; i++) {
    const r = SIM.settleDay(aggList[i], day - 1);
    if (r) settled.push(r);
  }
  let totRev = 0, totProfit = 0, totOrders = 0, topStore = null, warnCount = 0;
  for (let i = 0; i < settled.length; i++) {
    const x = settled[i];
    totRev += x.rev; totProfit += x.profit; totOrders += x.traffic;
    if (!topStore || x.rev > topStore.rev) topStore = x;
    if (x.profit < 0) warnCount++;
  }
  SIM.lastSettle = {
    day: day - 1, rev: totRev, profit: totProfit, orders: totOrders, perStore: settled,
    prevRev: prevSettle ? prevSettle.rev : totRev,
    prevProfit: prevSettle ? prevSettle.profit : totProfit,
    topStore: topStore ? topStore.name : '', warnCount
  };
  SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };
  // 1b) 配送今日计数清零（delivery.js 在场时；订单表按天裁剪，复购率保留）
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) { try { delivDayReset(day); } catch (e) {} }
  // 1c) 发薪日自动生成单据并扣款（阶段1：废除 payday 只播报；须在 lifeTick 读单据前）
  // v1.6 沉浸感 #13：发薪日仪式开启时只生成单据、不扣款，入队请董事长签字（immPayrollHold 返回 true 即已拦截）
  if ((day % 30) === 1) { try { if (!(typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immPayrollHold === 'function' && immPayrollHold(day))) SIM.disbursePayroll(); } catch (e) { SIM.log('错误', '发薪单据生成失败：' + (e && e.message)); } }
  // 2) 员工生活与自主行为（lifeTick 自带日去重；没有 life.js 时直接调 lifeDayTick）
  if (typeof lifeTick === 'function') lifeTick();
  else if (typeof lifeDayTick === 'function') lifeDayTick();
  // 3) 总部协同扫描 + 库存按事件扣（详细店配方归属 + 聚合店批次，共享池）
  SIM._consumeByEvents(day - 1, settled);
  /* 阶段 3：总部协同改走事件驱动（SPEC §4；deptTick 保留为薄别名供老测试直调） */
  SIM._deptTickFromEvents(day);
  // 4) 安排次日例行事件：发薪日（每 30 天第 1 天）与已完成计划的巡店回访
  if ((day % 30) === 1) SIM.schedule({ day, min: 9 * 60, kind: 'payday', label: '发薪日' });
  // v1.6 沉浸感 #15：周一 9:00 周例会、周四 9:00 加开（有重大事项时），只做入队
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immWeeklyMeetingDue === 'function' && immWeeklyMeetingDue(day)) SIM.schedule({ day, min: 9 * 60, kind: 'immersion-meeting', label: '周例会' }); } catch (e) {}
  if (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.plans)) {
    const hMap = {};
    for (let i = 0; i < stores.length; i++) hMap[stores[i].name] = stores[i].health || 80;
    for (let i = 0; i < LIFE.plans.length; i++) {
      const p = LIFE.plans[i];
      if (p.status === '已完成' && !p._revisit && (p.kind === 'A' || p.kind === 'B')) {
        p._revisit = true;
        SIM.schedule({ day: day + 3, min: 10 * 60, kind: 'visit', payload: { store: p.store, health: hMap[p.store] != null ? hMap[p.store] : 80 }, label: '巡店回访：' + p.store });
      }
    }
  }
  // 5) 去重标记过期清理（保留 30 天）
  if ((day % 7) === 0) {
    for (const k in SIM.flags) { if (SIM.flags[k] < day - 30) delete SIM.flags[k]; }
  }
  if ((day % 30) === 0) {
    const cut = day - 60;
    for (const k in SIM._weatherCache) { if (+k < cut) delete SIM._weatherCache[k]; }
    for (const k in SIM._dayFactorCache) { if (+k < cut) delete SIM._dayFactorCache[k]; }
    for (const k in SIM._taxYmCache) { if (+k < cut) delete SIM._taxYmCache[k]; }
  }
  // 6) 经营贷 op385 按日计息：余额 × 3.85% / 365，利息从现金扣、余额不变；
  //    每笔按 lastInterestDay 去重，快进多日按跨度一次计，不重复。
  if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.accrueOp385Interest === 'function') GAME.mut.money.accrueOp385Interest();
  if (SIM.tax && settled.length) {
    let dr = 0, df = 0, drn = 0, dl = 0, du = 0;
    for (let i = 0; i < settled.length; i++) {
      const st = settled[i];
      dr += st.rev || 0; df += st.food || 0; drn += st.rent || 0; dl += st.labor || 0;
      du += Math.round((st.rev || 0) * 0.06);
    }
    const am = SIM.tax.accruedMonth, aq = SIM.tax.accruedQuarter;
    am.rev += dr; am.food += df; am.rent += drn; am.labor += dl; am.util += du; am.days += 1;
    aq.rev += dr; aq.food += df; aq.rent += drn; aq.labor += dl; aq.util += du; aq.days += 1;
    SIM._taxRollPeriod(day - 1, day);
  }
  SIM.cashHistory.push({ day: day - 1, rev: totRev, profit: totProfit, cash: Math.round(SIM.data.cash()) });
  if (SIM.cashHistory.length > 120) SIM.cashHistory.shift();
  // v1.6 沉浸感：日界总入口（晨报/请示/找老板/供应商/媒体扫描、过期结算、促销烧钱、声望重算）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immDayBoundary === 'function') immDayBoundary(day); } catch (e) {}
  /* v2.34 遗留收尾：内控整改/调查到期结算挂日界自动推进，不再只靠打开内控页懒结算；
   * 法务合同/诉讼与质安认证/整改/召回同挂日界。三者都按 dueDay 与状态判，
   * 重复调用不重复入账；未动手建过键时 tick 内部只读不建，不挡读档。 */
  try { if (typeof ictrlTick === 'function') ictrlTick(day); } catch (e) {}
  try { if (typeof lawTick === 'function') lawTick(day); } catch (e) {}
  try { if (typeof legalCenterTick === 'function') legalCenterTick(day); } catch (e) {}
  /* v3.20 审计专项/举报/内控与客服工单回访同挂日界（幂等、未动手不建键）。 */
  try { if (typeof auditOpsTick === 'function') auditOpsTick(day); } catch (e) {}
  try { if (typeof rentOpsTick === 'function') rentOpsTick(day); } catch (e) {}
  try { if (typeof insureOpsTick === 'function') insureOpsTick(day); } catch (e) {}
  try { if (typeof groupbuyOpsTick === 'function') groupbuyOpsTick(day); } catch (e) {}
  try { if (typeof expiryOpsTick === 'function') expiryOpsTick(day); } catch (e) {}
  try { if (typeof peakOpsTick === 'function') peakOpsTick(day); } catch (e) {}
  try { if (typeof equipOpsTick === 'function') equipOpsTick(day); } catch (e) {}
  try { if (typeof banquetOpsTick === 'function') banquetOpsTick(day); } catch (e) {}
  try { if (typeof popOpsTick === 'function') popOpsTick(day); } catch (e) {}
  /* v3.27 宏观形势：每月初公布新读数（补齐到期月份、重复调不
   * 重复公布）；第一次到日界落锚，当月系数恒 1。 */
  try { if (typeof macroOpsTick === 'function') macroOpsTick(day); } catch (e) {}
  try { if (typeof bankBsTick === 'function') bankBsTick(day); } catch (e) {}
  try { if (typeof storeOrderTick === 'function') storeOrderTick(day); } catch (e) {}
  try { if (typeof mktLedgerTick === 'function') mktLedgerTick(day); } catch (e) {}
  try { if (typeof popSocialTick === 'function') popSocialTick(day); } catch (e) {}
  try { if (typeof popFlowTick === 'function') popFlowTick(day); } catch (e) {}
  try { if (typeof mktFunnelTick === 'function') mktFunnelTick(day); } catch (e) {}
  try { if (typeof orgRegionTick === 'function') orgRegionTick(day); } catch (e) {}
  try { if (typeof fin3Tick === 'function') fin3Tick(day); } catch (e) {}
  try { if (typeof kitchen331Tick === 'function') kitchen331Tick(day); } catch (e) {}
  /* v3.34/35 六摊日界结算：优惠券到期复盘、盘口逐日成交与到期
   * 撤单退冻结、备料轮次收尾、基金赎回 T+1 到账、编制冻结到期、
   * 街坊活动到期提醒；各自幂等，卡面懒调重复跑不双付。 */
  try { if (typeof couponTick === 'function') couponTick(day); } catch (e) {}
  try { if (typeof orderBookTick === 'function') orderBookTick(day); } catch (e) {}
  try { if (typeof orderInvTick === 'function') orderInvTick(day); } catch (e) {}
  try { if (typeof fundTick === 'function') fundTick(day); } catch (e) {}
  try { if (typeof orgStaffTick === 'function') orgStaffTick(day); } catch (e) {}
  try { if (typeof popNearTick === 'function') popNearTick(day); } catch (e) {}
  try { if (typeof memberDeep336Tick === 'function') memberDeep336Tick(day); } catch (e) {}
  try { if (typeof orderReview336Tick === 'function') orderReview336Tick(day); } catch (e) {}
  /* v3.38 组织盘点到期/信用账户计息强平与监管问询/竞品跟进收尾同挂日界。 */
  try { if (typeof orgPageTick === 'function') orgPageTick(day); } catch (e) {}
  try { if (typeof marginTick === 'function') marginTick(day); } catch (e) {}
  try { if (typeof rivalSent338Tick === 'function') rivalSent338Tick(day); } catch (e) {}
  /* v3.39 组织调整磨合到期/设备大检修与食安自查收尾/创始人意向提醒同挂日界。 */
  try { if (typeof orgDynTick === 'function') orgDynTick(day); } catch (e) {}
  try { if (typeof equipSafe339Tick === 'function') equipSafe339Tick(day); } catch (e) {}
  try { if (typeof founderViewTick === 'function') founderViewTick(day); } catch (e) {}
  /* v3.40 组织闭环决议/整改到期同挂日界。 */
  try { if (typeof orgLoopTick === 'function') orgLoopTick(day); } catch (e) {}
  /* v3.42 配送轮次收尾/路口招呼到期/月度对账到期提醒同挂日界。 */
  try { if (typeof delivery342Tick === 'function') delivery342Tick(day); } catch (e) {}
  try { if (typeof popRoute342Tick === 'function') popRoute342Tick(day); } catch (e) {}
  try { if (typeof finLedger342Tick === 'function') finLedger342Tick(day); } catch (e) {}
  /* v3.43 协调默契/培养计划到期、市场研究结论到期、收银轮次收尾同挂日界。 */
  try { if (typeof orgPeopleTick === 'function') orgPeopleTick(day); } catch (e) {}
  try { if (typeof mktExpect343Tick === 'function') mktExpect343Tick(day); } catch (e) {}
  try { if (typeof storeCheckout343Tick === 'function') storeCheckout343Tick(day); } catch (e) {}
  /* v3.44 便民日/借调替班/品牌轮次到期收尾同挂日界。 */
  try { if (typeof popLife344Tick === 'function') popLife344Tick(day); } catch (e) {}
  try { if (typeof storeCrew344Tick === 'function') storeCrew344Tick(day); } catch (e) {}
  try { if (typeof brand344Tick === 'function') brand344Tick(day); } catch (e) {}
  /* v3.46 汇报节奏档/跨中心晨会到期收尾同挂日界。 */
  try { if (typeof orgReportTick === 'function') orgReportTick(day); } catch (e) {}
  /* v3.48 名下房产：招租签约/每月收租/租约到期/集团物业费/挂牌成交/关联审查了结同挂日界；没建过状态不落键。 */
  try { if (typeof property348Tick === 'function') property348Tick(); } catch (e) {}
  /* v3.54 门店公共事业账单：开通后满三十天自动出账同挂日界；没开通空转不落键。 */
  try { if (typeof utility354Tick === 'function') utility354Tick(day); } catch (e) {}
  try { if (typeof csOpsTick === 'function') csOpsTick(day); } catch (e) {}
  try { if (typeof qaTick === 'function') qaTick(day); } catch (e) {}
  /* v2.36 创始人财富（工资/持续支出/估值/出售成交/关联审查）与企业档案
   * （月快照/跨年汇总）同挂日界；两者按月份键与 dueDay 防重，重复调用
   * 不重复入账。 */
  try { if (typeof personal355Tick === 'function') personal355Tick(day); } catch (e) {}
  try { if (typeof fdrTick === 'function') fdrTick(day); } catch (e) {}
  try { if (typeof histTick === 'function') histTick(day); } catch (e) {}
  /* v2.37 城里的动静：事件抽查/阶段流转/每日影响结算同挂日界，
   * wevTick 自带同日防重与跳天补齐上限，重复调用不重复扣钱。 */
  try { if (typeof wevTick === 'function') wevTick(day); } catch (e) {}
  /* v2.45 运营/人才/财务深化同挂日界（各自按 dueDay 与状态幂等结算，
   * 未开启时只读不建键，重复调用不重复扣钱）。 */
  try { if (typeof opsDeepTick === 'function') opsDeepTick(day); } catch (e) {}
  try { if (typeof talentDeepTick === 'function') talentDeepTick(day); } catch (e) {}
  try { if (typeof finDeepTick === 'function') finDeepTick(day); } catch (e) {}
  try { if (typeof custDeepDayTick === 'function') custDeepDayTick(day); } catch (e) {}
  /* v2.48 战略/组织/质量/遗留四线同挂日界（各自幂等、未动手不建键）。 */
  try { if (typeof strategyV248Tick === 'function') strategyV248Tick(day); } catch (e) {}
  try { if (typeof org248Tick === 'function') org248Tick(day); } catch (e) {}
  try { if (typeof qualityV248Tick === 'function') qualityV248Tick(day); } catch (e) {}
  try { if (typeof legacyV248Tick === 'function') legacyV248Tick(day); } catch (e) {}
  /* v2.49 银行/人力/换新设备三线同挂日界（各自幂等、未动手不建键）。 */
  try { if (typeof bankV249Tick === 'function') bankV249Tick(day); } catch (e) {}
  try { if (typeof hrV249Tick === 'function') hrV249Tick(day); } catch (e) {}
  try { if (typeof digitalV249Tick === 'function') digitalV249Tick(day); } catch (e) {}
  /* v2.50 年度大会/董事会监事会/公司做的好事三线同挂日界（各自幂等、未动手不建键）。 */
  try { if (typeof annualV250Tick === 'function') annualV250Tick(day); } catch (e) {}
  try { if (typeof governanceV250Tick === 'function') governanceV250Tick(day); } catch (e) {}
  try { if (typeof csrV250Tick === 'function') csrV250Tick(day); } catch (e) {}
  /* v2.52 新手引导/难度节奏托管/月度经营分析三线同挂日界（各自幂等、未动手不建键）。 */
  try { if (typeof guideV253Tick === 'function') guideV253Tick(day); } catch (e) {}
  try { if (typeof paceV252Tick === 'function') paceV252Tick(day); } catch (e) {}
  try { if (typeof monthreportV253Tick === 'function') monthreportV253Tick(day); } catch (e) {}
  /* v2.54 区域总部/供应链金融/品牌出海三线同挂日界（各自幂等、未动手不建键）。 */
  try { if (typeof regionV254Tick === 'function') regionV254Tick(day); } catch (e) {}
  try { if (typeof scfinanceV254Tick === 'function') scfinanceV254Tick(day); } catch (e) {}
  /* v3.19 冷链装载账同挂日界（晨间按当日车次结，幂等、零额不落键、大额被门拦下留卡上亲手确认）。 */
  try { if (typeof dlvColdChainTick === 'function') dlvColdChainTick(day); } catch (e) {}
  try { if (typeof overseasV255Tick === 'function') overseasV255Tick(day); } catch (e) {}
  /* v2.55 资本运作/风险管理同挂日界（各自幂等、未动手不建键）。 */
  try { if (typeof capopsV255Tick === 'function') capopsV255Tick(day); } catch (e) {}
  try { if (typeof riskmgmtV255Tick === 'function') riskmgmtV255Tick(day); } catch (e) {}
  /* v2.57 集团财务同挂日界（幂等、未登记不建键）。 */
  try { if (typeof groupfinV257Tick === 'function') groupfinV257Tick(day); } catch (e) {}
  /* v2.59 税务申报同挂日界（幂等、没办过不建键，只提醒逾期与顾问到期）。 */
  try { if (typeof taxfileV259Tick === 'function') taxfileV259Tick(day); } catch (e) {}
  try { if (typeof summitV260Tick === 'function') summitV260Tick(day); } catch (e) {}
  /* v2.82 异动派人盯着改同挂日界（没派过不建键，到期按账本复算只结一次）。 */
  try { if (typeof dbAnomFollowTick === 'function') dbAnomFollowTick(day); } catch (e) {}
  /* 阶段 3：员工日汇总（每店每天 1 条 emp.daySummary 进 Tier A）+ revHist 回填
   * （读 SIM.lastSettle.perStore，settleDay 之后才有新值）+ 过夜疲劳 −40；
   * 只清 day-8 及更早的 dayStats，day-1 留给 custDayTick（已在 setDay 的 time 事件里跑完）。 */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3DayClose === 'function') { try { emp3DayClose(day - 1); } catch (e) {} }
  /* 阶段 2：顾客日汇总（每店每天 1 条 cust.daySummary 进 Tier A），放在日界末尾、
   * daySettle 事件之前：汇总读 dayStats[day-1]，此时当日全部流量已跑完。 */
  if (typeof CUST2_READY !== 'undefined' && CUST2_READY && typeof cust2DayClose === 'function') { try { cust2DayClose(day - 1); } catch (e) {} }
  /* _payEvents 按注释口径裁剪到近 3 天（原注释“保留近 3 天”无裁剪代码，bench 世界
   * +10,339 条/天无界增长）：结算日 day-1 仍在，day-3 及更早的丢弃；一次 splice，
   * 日界只做一次。 */
  if (SIM._payEvents.length) {
    var _peCut = day - 3;
    var _peDrop = 0;
    while (_peDrop < SIM._payEvents.length && SIM._payEvents[_peDrop].day < _peCut) _peDrop++;
    if (_peDrop > 0) SIM._payEvents.splice(0, _peDrop);
  }
  SIM.emit('daySettle', SIM.lastSettle);
};
SIM._onHourBoundary = function (hour) {
  SIM.empTick(hour);
  /* 阶段 3：店长节拍（每小时一步；00:00 步由 _onDayBoundary 补调，_advance 跨午夜时不走本函数） */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3MgrTickAll === 'function') { try { emp3MgrTickAll(hour); } catch (e) {} }
  SIM.lastHour = hour;
  // v1.9 顾客到店 · 午市动态挂接（CUST2-UI-SPLICE.md §3 指定点：午市结束 13:00）：
  // lunchFeedCheck 只读当日 ds.lunchLost，某店午市流失超 5 人才返回文案，返回 []
  // 时不发（阈值 CUST2UI_FEED_LUNCH_LOST，2026-12-10 v2.0 探针由 20 下调至 5：
  // 自然经营午市流失恒为 0，20 在极端挤压下亦不可达，见 cust2-ui.js 注释）；
  // 走本文件已有的 SIM.data.feed 通道（内部调 feedAdd），不另起新通道。
  if (hour === 13) {
    try {
      if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.lunchFeedCheck === 'function') {
        var _lunchItems = CUST2UI.lunchFeedCheck(SIM.day) || [];
        for (var _li = 0; _li < _lunchItems.length; _li++) {
          var _it = _lunchItems[_li];
          if (_it && _it.text) SIM.data.feed('运营管理中心', _it.storeName || '', _it.text, '经营');
        }
      }
    } catch (e) {}
  }
  // v2.0 员工到店 · 总部动态挂接（EMP3-UI-SPLICE.md §3 指定点：18:00）：
  // escalationFeedCheck 只读当日 sim2.emp3.escalations，同一家店同一天只返回一次
  // （模块内 seen 去重，不写游戏状态）；返回 [] 时不发。
  if (hour === 18) {
    try {
      if (typeof EMP3UI !== 'undefined' && EMP3UI && typeof EMP3UI.escalationFeedCheck === 'function') {
        var _escItems = EMP3UI.escalationFeedCheck(SIM.day) || [];
        for (var _ei = 0; _ei < _escItems.length; _ei++) {
          var _it = _escItems[_ei];
          if (_it && _it.text) SIM.data.feed(_it.dept, _it.actor, _it.text, _it.kind);
        }
      }
    } catch (e) {}
  }
  // v1.6 沉浸感 #12/#13：每日 17:00 请款汇总（攒单制）+ 发薪单据未签提醒一次
  if (hour === 17) {
    try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immPayRequest === 'function') immPayRequest(); } catch (e) {}
    try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immPayrollRemind === 'function') immPayrollRemind(); } catch (e) {}
  }
  SIM.emit('hour', { day: SIM.day, hour });
};
SIM._storeHealth = function (name) { const s = SIM.data.stores().find(x => x.name === name); return s ? (s.health || 80) : 80; };

/* ================= 事件调度器（二叉堆） =================
 * 最小堆，按 at 再按 id（同时间先入队先触发）。插入/取出 O(log n)；
 * 旧版每次 schedule 都对整个数组 sort、每次 runDue 都 shift（O(n)），事件一多就拖慢 tick。
 * SIM.queue 仍是普通数组（堆本身），length / some 等用法不变；要按时间取前 n 条用 SIM.peekQueue(n)。 */
SIM._heapLess = function (a, b) { return a.at < b.at || (a.at === b.at && a.id < b.id); };
SIM._heapPush = function (e) {
  const q = SIM.queue;
  q.push(e);
  let i = q.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (!SIM._heapLess(q[i], q[p])) break;
    const t = q[i]; q[i] = q[p]; q[p] = t; i = p;
  }
};
SIM._heapPop = function () {
  const q = SIM.queue, top = q[0], last = q.pop();
  if (q.length) {
    q[0] = last;
    let i = 0;
    for (;;) {
      const l = i * 2 + 1, r = l + 1;
      let s = i;
      if (l < q.length && SIM._heapLess(q[l], q[s])) s = l;
      if (r < q.length && SIM._heapLess(q[r], q[s])) s = r;
      if (s === i) break;
      const t = q[i]; q[i] = q[s]; q[s] = t; i = s;
    }
  }
  return top;
};
SIM.peekQueue = function (n) {
  return SIM.queue.slice().sort((a, b) => a.at - b.at || a.id - b.id).slice(0, n || 8);
};
SIM.schedule = function (ev) {
  const e = { id: ++SIM.seq, day: ev.day !== undefined ? ev.day : SIM.day, min: ev.min !== undefined ? ev.min : SIM.min, kind: ev.kind, payload: ev.payload || {}, label: ev.label || ev.kind };
  /* SIM V2 阶段 0：事件对象补 seq（SIM2 分配，全局序号）与 causeSeq（引发它的
   * 事件 seq，无来源时 0）；ledger.js 未加载时 seq 回退为队列 id、causeSeq 为 0。
   * ev.evSeq 可由 S1 的事件生成方预先指定（SIM._ev 已分配的序号），优先沿用。 */
  e.seq = (typeof ev.evSeq === 'number' && ev.evSeq > 0) ? ev.evSeq
    : ((typeof SIM2 !== 'undefined' && SIM2 && typeof SIM2.nextSeq === 'function') ? SIM2.nextSeq() : e.id);
  e.causeSeq = (typeof ev.causeSeq === 'number') ? ev.causeSeq : 0;
  if (ev.actor !== undefined) e.actor = ev.actor;
  if (ev.storeId !== undefined) e.storeId = ev.storeId;
  e.at = e.day * 1440 + e.min;
  SIM._heapPush(e);
  return e.id;
};
SIM.runDue = function () {
  const now = SIM.nowAbs();
  let fired = 0;
  while (SIM.queue.length && SIM.queue[0].at <= now) {
    const e = SIM._heapPop();
    fired++;
    try { SIM.dispatch(e); } catch (err) { SIM.log('错误', '事件 ' + e.kind + ' 执行失败：' + (err && err.message)); }
    /* SIM V2 阶段 0 落账钩子：dispatch 后统一调 EVLOG.record 写 Tier A
     * （含执行失败/未知类型的事件——它们也真实发生过；落账失败不打断调度）。 */
    if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') { try { EVLOG.record(e); } catch (err) {} }
  }
  return fired;
};
SIM.dispatch = function (e) {
  const h = SIM.handlers[e.kind];
  if (!h) { SIM.log('事件', '未知事件类型 ' + e.kind + '（' + (e.label || '') + '）已跳过'); return; }
  h(e);
};
SIM.handlers = {
  settle(e) {
    const stores = e.payload.storeId ? SIM.data.stores().filter(s => s.id === e.payload.storeId) : SIM.data.stores();
    const done = stores.map(s => SIM.settleDay(s, e.day)).filter(Boolean);
    const rev = done.reduce((n, x) => n + x.rev, 0);
    SIM.log('结算', (e.payload.storeId ? done[0].store + ' ' : '全店 ') + '日结算完成 · 营收 ¥' + rev.toLocaleString());
  },
  payday(e) {
    /* 阶段1：发薪事件只走单据——与日界自动发薪、财务页提前核发是同一函数、同一单据，
     * 同月去重防重复扣款；现金不足时 disbursePayroll 内部生成欠薪记录与预警。 */
    /* v1.6 沉浸感 #13：仪式开启时 9:00 只递单据请签字，不直接扣款（与日界守卫同一口径，二者去重） */
    if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immPayrollHold === 'function') { try { if (immPayrollHold(SIM.day)) { SIM.log('发薪', '发薪单据已递请董事长签字，暂不自动扣款'); return; } } catch (err) {} }
    const r = SIM.disbursePayroll();
    if (r && r.already) SIM.log('发薪', '发薪日：本月单据已核发，不重复扣款');
  },
  'immersion-meeting'(e) {
    /* v1.6 沉浸感 #15：周例会事件只做入队（议程取自队列），不新开调度管线 */
    try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immWeeklyMeeting === 'function') immWeeklyMeeting(); } catch (err) {}
  },
  'training-done'(e) {
    const em = SIM.data.emps().find(x => x.id === e.payload.empId);
    if (!em || !em.trainDue) return;
    em.trainDue = 0;
    const openBonus = (em.persona && em.persona.open >= 78) ? 1 : 0;
    em.ability = Math.min(98, (em.ability || 60) + 2 + openBonus);
    em.satisfaction = Math.min(98, (em.satisfaction || 70) + 3 + (openBonus ? 2 : 0));
    em.state = '工作中';
    if (typeof memAdd === 'function') memAdd(em, '完成专项培训，能力提升', '成长');
    SIM.say('人力资源中心', em.name, '完成「' + (em.trainCourse || '专项技能') + '」培训，能力 +' + (2 + openBonus) + '、满意度 +' + (3 + (openBonus ? 2 : 0)), '成长');
  },
  delivery(e) {
    const pos = SIM.data.pos();
    const po = e.payload.poNo ? pos.find(p => p[0] === e.payload.poNo) : pos.find(p => p[4] === '已发货');
    if (!po) { SIM.log('到货', '供应商到货事件：暂无已发货采购单'); return; }
    po[4] = '已入库';
    const inv = SIM.data.inv();
    const cat = po[2] || '';
    const KW = { '肉类': ['肉', '虾'], '蔬菜': ['菜'], '水产': ['虾', '鱼'], '粮油': ['油', '面', '米'], '冻品': ['冻品', '虾仁'], '调味': ['辣椒', '花椒', '鸡精'] };
    const kws = KW[cat] || [cat];
    const row = inv.find(r => kws.some(k => (r[0] || '').indexOf(k) >= 0));
    if (row) { const m = String(row[1]).match(/[\d,]+/); if (m) row[1] = (+m[0].replace(/,/g, '') + 300).toLocaleString() + String(row[1]).replace(/[\d,]+/, ''); row[3] = +(row[3] || 0) + 3; row[4] = row[3] < 2 ? '告急' : row[3] < 4 ? '偏低' : '正常'; if (typeof dishStockAdd === 'function') { try { dishStockAdd(row[0], 300); } catch (e) {} } }
    // v1.6 沉浸感 #10：到货记一笔供应商准时率（准时率 <85% 时供应商会找上门谈价）
    try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immSupplierRecordDelivery === 'function') immSupplierRecordDelivery(cat, true); } catch (e) {}
    SIM.say('供应链中心', '采购经理', po[1] + ' 的 ' + cat + ' 已到货入库（' + po[0] + '），库存已更新', '经营');
  },
  milestone(e) {
    const p = e.payload;
    SIM.say(p.dept || '拓展建设中心', p.lead || '', '项目「' + p.name + '」里程碑临近（' + fmtDate(p.due) + '到期，进度 ' + p.pr + '%），请确认交付', '经营');
    if (p.pr < 50) SIM.data.addTask({ name: '跟进项目「' + p.name + '」里程碑', dept: p.dept || '拓展建设中心', owner: p.lead || '', due: p.due, pr: p.pr });
  },
  inspection(e) {
    const s = SIM.data.stores().find(x => x.name === e.payload.store);
    if (!s) return;
    _simSetHealth(s, Math.max(40, (s.health || 80) - 2));
    SIM.data.addTask({ name: '飞行检查整改：' + s.name + '（健康 ' + s.health + ' 分）', dept: '质量安全中心', owner: '孙丽', due: SIM.day + 3, pr: 0 });
    SIM.say('质量安全中心', '品控总监', '对 ' + s.name + ' 进行飞行检查，发现 2 项整改点，已下发整改任务', '预警');
  },
  visit(e) {
    const s = SIM.data.stores().find(x => x.name === e.payload.store);
    const now = s ? (s.health || 80) : 80, before = e.payload.health || 80;
    SIM.say('运营管理中心', '区域经理', '巡店回访：' + e.payload.store + ' 健康 ' + before + ' 分 → ' + now + ' 分' + (now >= before ? '，改善有效' : '，仍需跟进'), '经营');
  },
};

/* ================= 门店经营结算（整数分计算） =================
 * 结算全程用整数分算（客单价 3300 分、租金/人工/食材均按分取整），再换算回元展示；
 * 旧版 rev * 0.38、area * 120 / 30 是二进制浮点，长期运行会漂移。
 * 对外字段仍为整数元（与旧版完全一致：food 按元取整，profit 由取整后的分项相减得出）。 */
/* 结算只吃事件（阶段1）：详细店营收 = Σ当日 store.pay 结账事件；聚合店营收 = Σ当日
 * agg.batch 批次事件。零事件就是零营收——旧版 expectedTraffic×¥33 公式兜底支路已删除。
 * 门店人工不进利润公式：按 ¥150/天/人累计进发薪单据（SIM.payroll.storeAccruedC），
 * 由发薪日统一经总账扣款；返回值的 labor/laborC 是当日人工累计额（供税务计提与报表
 * 读数），不参与 profit 计算。现金按科目分笔入总账：rev_store / rent / food。 */
SIM.settleDay = function (store, day) {
  day = day || SIM.day;
  if (SIM.settled[store.id] === day) return null; // 当天已结算，不重复
  SIM.settled[store.id] = day;
  const f = SIM.flowState(store);
  const staff = store.staff || 10, area = store.area || 200;
  const closed = store.status === '停业整顿' || store.status === '装修中';
  const isAgg = !!SIM._aggById[store.id];
  let traffic = 0, revC = 0;
  if (!closed) {
    if (isAgg) {
      SIM._aggGenDay(day);
      const ia = ((SIM._aggDayIndex || {})[day] || {})[store.id]; // 批次事件的日索引，汇总仍只来自批次事件本身
      if (ia) { traffic = ia.n; revC = ia.amtC; }
    } else {
      const a = (SIM._payAgg[day] || {})[store.id];
      if (a) { traffic = a.n; revC = a.amtC; }
    }
  }
  const rentC = Math.round(area * SIM.RENT_PER_SQM / 30 * 100);
  /* v2.49 换新设备省人工：只在发薪累计这一处按省下比例少计，别处不补现金。 */
  var _dgLaborSave = 0;
  try { if (typeof digitalStoreEffect === 'function') _dgLaborSave = Math.min(50, Math.max(0, digitalStoreEffect(store.id).laborSavePct || 0)); } catch (e) {}
  const laborC = Math.round(staff * SIM.LABOR_PER_DAY * 100 * (100 - _dgLaborSave) / 100); // 只累计进发薪单据，不进利润、不在结算扣现金
  SIM.payroll.storeAccruedC[store.id] = (SIM.payroll.storeAccruedC[store.id] || 0) + laborC;
  const _foodBaseC = Math.round(revC * 38 / 100) + Math.round(((typeof DELIV_READY !== 'undefined' && DELIV_READY) ? delivTakeFoodCost(store.id) : 0) * 100) + ((typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishTakeFoodDeltaC === 'function') ? dishTakeFoodDeltaC(store.id) : 0); // 38/100 = FOOD_COST_RATE 的整数比，不用 0.38 浮点；菜品配方差额与配送食材并列并账（契约逐字保留）
  /* v3.27 宏观形势：物价涨幅决定食材进价，只在门店日结算食材
   * 这一处乘（堂食计提、配送食材、菜品配方差额合起来乘一次，
   * 菜单成本率与配送实扣不再各乘一遍，防双计）；封顶
   * 0.92–1.08 已在宏观模块内算好，开局形势平稳恒 1。 */
  let _macFoodF = 1;
  try {
    if (typeof macroFoodCostFactor === 'function') {
      const _mf = macroFoodCostFactor();
      if (typeof _mf === 'number' && isFinite(_mf) && _mf > 0) _macFoodF = _mf;
    }
  } catch (e) {}
  const foodC = _macFoodF === 1 ? _foodBaseC : Math.round(_foodBaseC * _macFoodF);
  const profitC = revC - rentC - foodC;
  const rev = revC / 100, rent = rentC / 100, labor = laborC / 100;
  const food = Math.round(foodC / 100);
  const profit = rev - rent - food;
  /* 总账入账口径（2026-12-10 口径裁决 A3/A4）：revC 是全量汇总口径（含已签收
   * 外卖菜品金额，_payAgg / lastSettle.rev / 报表都按全量）；但外卖菜品金额已
   * 在签收时经 _delivSettle（money.earn，misc 科目）入过一次现金/总账，故
   * rev_store 只发堂食/自提部分 revC − delivC，同一笔菜品收入只进现金一次。
   * 配送费（order.fee）不在 revC 里，只走签收那一笔，不扣。 */
  const delivC = (SIM._delivSettledC && SIM._delivSettledC[day] && SIM._delivSettledC[day][store.id]) || 0;
  const revStoreC = Math.max(0, revC - delivC);
  for (const _dd in (SIM._delivSettledC || {})) { if (+_dd < day - 7) delete SIM._delivSettledC[_dd]; }
  store.todayRev = rev; store.todayProfit = profit; store.todayCust = traffic;
  store.revenue = rev; store.profit = profit; // 门店总览「今日营收」列与单店详情、经营排名读 revenue/profit：结算后即为真实值
  store.revTotal = (store.revTotal || 0) + rev; store.profitTotal = (store.profitTotal || 0) + profit;
  if (typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function') {
    if (revStoreC) SIM._post('rev_store', revStoreC, { type: 'store', id: store.id }, '门店日结营收 ' + store.name + (delivC ? '（已扣签收外卖菜品 ¥' + (delivC / 100).toFixed(2) + '，签收时已入账）' : ''));
    if (rentC) SIM._post('rent', -rentC, { type: 'store', id: store.id }, '门店日租金 ' + store.name);
    if (foodC) SIM._post('food', -foodC, { type: 'store', id: store.id }, '门店日食材 ' + store.name);
  } else if (profit) {
    /* LEDGER 未落地（S0 并行中）：单笔净额走带科目 addCash，金额口径与旧版逐元一致；
     * 外卖菜品部分签收时已入现金，这里同样扣减（与 rev_store 口径一致）。 */
    SIM.data.addCash(profit - delivC / 100, 'rev_store', { type: 'store', id: store.id });
  }
  SIM._ev('fin.daysettle', store.id, { revC: revC, profitC: profitC, orders: traffic });
  if (!isAgg) { f.todayArrived = 0; f.todayPaid = 0; f.todayRev = 0; f.todayDeliv = 0; }
  return { store: store.name, storeId: store.id, agg: isAgg, rev, profit, traffic, rent, labor, food, revC, rentC, laborC, foodC, profitC };
};

/* ================= 门店实时流程 ================= */
/* 每店固定配置缓存：座位/员工变了才重算，步进里不再反复 Math.round/Math.max */
SIM._storeCfg = function (store, f) {
  const seats = store.seats || 40, staff = store.staff || 10;
  if (f._cfgSeats === seats && f._cfgStaff === staff) return f._cfg;
  const chefs = Math.max(1, Math.round(staff * 0.3));
  const riders = Math.max(2, Math.round(staff * 0.2));
  const cfg = { seats, staff, chefs, riders, capCook: chefs * 2, qcap: Math.max(4, Math.round(seats * 0.5)) };
  f._cfgSeats = seats; f._cfgStaff = staff; f._cfg = cfg;
  return cfg;
};
SIM.flowState = function (store) {
  if (!SIM.flows[store.id]) {
    // 所有字段在字面量里一次建好：后续只赋值不新增属性，各门店的 flow 对象共享同一隐藏类，
    // 避免运行时动态加属性导致字典模式（实测这是 5 分钟步进的隐性热点）。
    SIM.flows[store.id] = { acc: 0, accOrder: 0, accCook: 0, accServe: 0, accDeliver: 0, accDelivFrac: 0, accEat: 0, queue: 0, seated: 0, toCook: 0, cooking: 0, ready: 0, delivering: 0, served: 0, paying: 0, paid: 0, lost: 0, arrived: 0, todayArrived: 0, todayPaid: 0, todayRev: 0, todayDeliv: 0, customers: null, _rngDay: -1, _rng: null, _cfgSeats: -1, _cfgStaff: -1, _cfg: null, _expDay: -1, _expHealth: -1, _expSeats: -1, _expTraffic: 0, _jitterDay: -1, _jitter: 1, _staged: false };
  }
  return SIM.flows[store.id];
};
SIM.bind = function () {
  SIM.day = SIM.data.day(); SIM.min = SIM.data.min(); SIM.lastHour = Math.floor(SIM.min / 60);
  const stores = SIM.data.stores();
  const flag = stores.find(s => (s.name || '').indexOf('天河城') >= 0) || stores[0];
  SIM.flagshipId = flag ? flag.id : null;
  stores.forEach(s => SIM.flowState(s));
  return SIM.flagshipId;
};
SIM.reset = function (opts) {
  SIM.queue = []; SIM.logArr = []; SIM.seq = 0;
  SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0, deliv: 0 };
  SIM.lastSettle = null; SIM.flags = {}; SIM.settled = {}; SIM.flows = {}; SIM._weatherCache = {}; SIM._dayFactorCache = {};
  SIM._wxDelivDay = -1; SIM._wxDelivBoost = 1; SIM._dynFlowKey = null;
  SIM._payAgg = {}; SIM._delivSettledC = {}; SIM._payEvents = []; SIM._aggBatches = []; SIM._aggGenDays = {}; SIM._aggDayIndex = {}; SIM._invEvents = [];
  SIM.payroll = { slips: [], arrears: [], storeAccruedC: {}, lastSlipDay: -1 }; SIM.dlvDailySlips = [];
  SIM.flagshipId = null; SIM.speed = 1; SIM.running = true;
  SIM._sliceEnv = null; // v2.71：切片环境不跨重置/读档残留，下一切片重新解析
  SIM._flowAcc = 0; SIM._sig = {}; SIM._perf = { deptScanned: 0, deptSkipped: 0, ticks: 0, totalMs: 0, maxTickMs: 0, lastTickMs: 0, v1FallbackConflict: 0 };
  SIM.day = SIM.data.day(); SIM.min = SIM.data.min(); SIM.lastHour = Math.floor(SIM.min / 60);
  /* 阶段 2：Tier B 单份缓冲——SIM._tierB 即 SIM2.tierB（同一数组），reset 时长度置 0
   * 不重新赋值，保证引用方不丢；顾客运行时缓冲一并清（cust2ResetRuntime）。
   * 阶段 5 整切：读档路径（opts.keepCust2DayStats）不洗当日统计（与员工侧
   * keepEmp3DayStats 同款）；新开局 / 种子重建仍走全清。 */
  if (typeof SIM2 !== 'undefined' && SIM2 && Array.isArray(SIM2.tierB)) { SIM2.tierB.length = 0; SIM._tierB = SIM2.tierB; } else { SIM._tierB = []; }
  if (typeof cust2ResetRuntime === 'function') { try { cust2ResetRuntime(opts && opts.keepCust2DayStats ? { keepDayStats: true } : undefined); } catch (e) {} }
  /* 阶段 3：清 sim2.emp3 进行中计划与升级队列（引用不重新赋值，SPEC §7.2 A）；
   * 读档路径（opts.keepEmp3DayStats）不洗当日统计与营收历史——sim2 已在
   * twinSaveRestorePayload 里恢复，reset 后 _saveRestoreSim 不再重写 emp3
   * 域，洗掉即丢档（v2.0 问题 ①）。新开局仍走全清。 */
  if (typeof emp3ResetRuntime === 'function') { try { emp3ResetRuntime(opts && opts.keepEmp3DayStats ? { keepDayStats: true } : undefined); } catch (e) {} }
};
SIM._flowAll = function (minutes, sliceHour, sliceAbs) {
  if (!(minutes > 0) || !isFinite(minutes)) return; /* v3.29 B 组：无限切片不磨 */
  if (minutes > 1440) minutes = 1440;
  /* v2.71 性能：本切片就绪检查只解析一次（见 _mkSliceEnv），结束恢复旧值。
   * v2.72：环境解析提到入口，门店表/配送就绪/需求生成函数都走环境一份，
   * 不再每切片走 SIM.data.stores() 的 _gs/_hasGame 缺失全局检查链
   * （lean 世界 GAME 未加载时该链在 vm 沙箱里尤其贵）；门店表解析口径
   * 与 SIM.data.stores() 逐支一致（state.list → GAME.stores → BIZ.storesX）。 */
  const _prevEnv = SIM._sliceEnv;
  const _myEnv = SIM._mkSliceEnv();
  SIM._sliceEnv = _myEnv;
  try {
  let stores;
  const _g = _myEnv.game;
  if (_g && typeof _g === 'object' && _g.state && typeof _g.state === 'object' && _g.state.stores && Array.isArray(_g.state.stores.list)) stores = _g.state.stores.list;
  else if (_g && typeof _g === 'object' && Array.isArray(_g.stores)) stores = _g.stores;
  else { try { stores = (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX : []; } catch (e) { stores = []; } }
  const hour = (sliceHour !== undefined) ? sliceHour : Math.floor(SIM.min / 60) % 24;
  const hasDeliv = _myEnv.delivReady;
  if (SIM._wxDelivDay !== SIM.day) {
    SIM._wxDelivDay = SIM.day;
    /* v2.97 C1 外卖分流大盘就是广州当天天气的 takeout 系数
       （暴雨 +45% 与界面明说同数），逐店再乘 wxTakeoutFactor
       的城市偏离；DynCity 不在场回退旧档。 */
    const wf = SIM.weatherFactor(SIM.day);
    let boost = wf < 0.88 ? 1.35 : wf < 0.96 ? 1.15 : 1.0;
    try {
      if (typeof DynCity !== 'undefined' && DynCity &&
          typeof DynCity.wxForecast === 'function' && typeof DynCity.wxOpsFactors === 'function') {
        const t = DynCity.wxOpsFactors(DynCity.wxForecast(SIM.day, { city: '广州' })).takeout;
        if (isFinite(t) && t > 0) boost = t;
      }
    } catch (e) {}
    SIM._wxDelivBoost = boost;
  }
  const delivF = (hasDeliv ? delivDemandFactor() : 1) * SIM._wxDelivBoost;
  if (minutes <= 5) {
    const curveStep = SIM._curvePerMin[hour] * minutes;
    const d3 = minutes / 3, d8 = minutes / 8, d20 = minutes / 20, d35 = minutes / 35;
    /* 阶段 2：先按商圈生成本切片需求（幂等，_custTick 内另有兜底），再逐店推进。 */
    if (_myEnv.cust2DemandFn) {
      try { _myEnv.cust2DemandFn.call(undefined, (sliceAbs !== undefined) ? sliceAbs : undefined, minutes); } catch (e) {}
    }
    for (let i = 0; i < stores.length; i++) SIM._flowStep(stores[i], minutes, hour, hasDeliv, delivF, curveStep, d3, d8, d20, d35);
    return;
  }
  /* 大步长：拆成 5 分钟切片逐片推进（需求/选店按切片走，与 _advance 同口径）；
   * 旧的逐店 flowTick 路径会绕过切片需求生成，故不再用。 */
  let left = minutes, off = 0;
  const baseAbs = (sliceAbs !== undefined) ? sliceAbs : (SIM.day * 1440 + SIM.min);
  while (left > 0) {
    const step = Math.min(5, left);
    const h = Math.floor(((SIM.min + off) % 1440) / 60) % 24;
    SIM._flowAll(step, h, baseAbs + off);
    left -= step; off += step;
  }
  } finally { if (SIM._sliceEnv === _myEnv) SIM._sliceEnv = _prevEnv; }
};
/* 流量按 5 分钟步进：各环节的累积器数学假设步长远小于环节时长（点单 3 / 制作 8 分钟），
   大步长会让厨房等环节的吞吐被步长卡住（每步最多只出 capCook 道菜）。包装层切小步，单步逻辑不变。 */
SIM.flowTick = function (store, minutes) {
  if (!(minutes > 0) || !isFinite(minutes)) return; /* v3.29 B 组：无限步长不磨 */
  if (minutes > 1440) minutes = 1440;
  let left = minutes;
  while (left > 0) { const step = Math.min(5, left); SIM._flowStep(store, step); left -= step; }
};
SIM._flowStep = function (store, minutes, hour, hasDeliv, delivF, curveStep, d3, d8, d20, d35) {
  if (store.status === '停业整顿' || store.status === '装修中') return;
  /* v2.71 性能：flowState 查表内联（未建才走 flowState 建），省每店每切片一次函数调用。 */
  let f = SIM.flows[store.id];
  if (!f) f = SIM.flowState(store);
  const _env = SIM._sliceEnv;
  /* 阶段 2 就绪守卫：详细店只跑逐客到店（_custTick），不再同时跑聚合计数
   * （到店算两遍是第 3 号坑）；未就绪时走旧路（旗舰店逐客、其余店聚合）。
   * 阶段 5 整切：互斥守卫——CUST2 就绪且回退开关同时开时只走 V2 并计数
   * （SIM._perf.v1FallbackConflict），绝不双跑；聚合分支（R1）只在开关开且
   * CUST2 未就绪时可跑，否则开头即进 _custTick。 */
  const _c2ready = _env ? _env.c2ready : (typeof CUST2_READY !== 'undefined' && CUST2_READY);
  const _v1fb = _env ? _env.v1fb : (typeof SIM_V1_FALLBACK !== 'undefined' && SIM_V1_FALLBACK === true);
  if (_c2ready && _v1fb) { SIM._perf.v1FallbackConflict = (SIM._perf.v1FallbackConflict || 0) + 1; }
  if (_c2ready) return SIM._custTick(store, minutes, f, hour);
  if (SIM.flagshipId === store.id) return SIM._flagshipTick(store, minutes, f, hour);
  if (!_v1fb) return SIM._custTick(store, minutes, f, hour); // R1 已退役：开关关时聚合分支不跑
  /* v2.71 性能：_storeCfg 缓存命中内联（座位/员工没变直接用 f._cfg，
   * 与 _storeCfg 命中分支逐位一致），未命中才走原函数重算。 */
  let cfg = f._cfg;
  if (!cfg || f._cfgSeats !== (store.seats || 40) || f._cfgStaff !== (store.staff || 10)) cfg = SIM._storeCfg(store, f);
  const seats = cfg.seats, capCook = cfg.capCook;
  if (hour === undefined) hour = Math.floor(SIM.min / 60) % 24;
  if (f._jitterDay !== SIM.day) { f._jitter = 1 + 0.2 * Math.sin(_simIdNum(store.id) * 2.7 + SIM.day); f._jitterDay = SIM.day; }
  // 到店
  const cStep = curveStep !== undefined ? curveStep : (SIM._curvePerMin[hour] * minutes);
  /* 性能（v2.7 O10，v2.8 P2 收紧）：expectedTraffic 已缓存时直接取值，不调函数。
   * 守卫校验两级缓存键（先系数子缓存 _expF*，再客流缓存 _expDay/_expHealth/
   * _expSeats）；_expComp/_expRep/_expMenuF/_expMenuVer 四项不再比对——它们恒等于
   * _expCompV/_expRepV/_expMenuFV/_expFMenuVer（expectedTraffic 同一次调用内两边
   * 同值设定或早退时已相等；全仓 grep 无其他写点），旧守卫里是死比较。
   * _expDay 保留：setSeed 删 _expDay 作失效触发器（天气重算）。限定 V1 分支：
   * lean 世界无 GAME、未加载 DISH，日内键稳定；全栈世界该分支不走。 */
  let _et;
  const _day10 = SIM.day;
  if (store && typeof store.crisisClosedUntil === 'number' && _day10 <= store.crisisClosedUntil) _et = 0;
  else {
    const _health10 = (typeof store.health === 'number') ? store.health : 80;
    const _seats10 = store.seats || 40;
    const _fver10 = _env ? (_env.verFn ? _env.verFn.call(_env.game) : 0)
      : ((typeof GAME !== 'undefined' && GAME && typeof GAME.version === 'function') ? GAME.version() : 0);
    const _menuVer10 = _env
      ? ((_env.dishReady && _env.game && _env.game.state && _env.game.state.dishes
        && typeof _env.game.state.dishes.menuVer === 'number') ? _env.game.state.dishes.menuVer : 0)
      : ((typeof DISH_READY !== 'undefined' && DISH_READY
        && typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.dishes
        && typeof GAME.state.dishes.menuVer === 'number')
        ? GAME.state.dishes.menuVer : 0);
    if (f._expFDay === _day10 && f._expFVer === _fver10 && f._expFMenuVer === _menuVer10
      && f._expDay === _day10 && f._expHealth === _health10 && f._expSeats === _seats10) {
      _et = f._expTraffic;
    } else {
      _et = SIM.expectedTraffic(store, _day10, f);
    }
  }
  f.acc += _et * cStep * f._jitter;
  let n = Math.floor(f.acc); f.acc -= n;
  f.todayArrived += n; f.arrived += n; SIM.today.customers += n;
  f.queue += n;
  const qcap = cfg.qcap;
  if (f.queue > qcap) { f.lost += f.queue - qcap; f.queue = qcap; }
  /* 性能（v2.8 P1）：空转切片早退——本切片无新到店（n=0）且管道全空（排队/入座/
   * 待做/制作中/待上菜/配送中/已上菜全为 0）时，后续环节数学上恒为无操作：
   * 各累积器只随在店量变化（在店量为 0 时不变）；accDelivFrac 恒 <1 故分流 d=0；
   * paidStep=0 故无结账事件。直接返回，状态逐位不变（实测 68 店世界每夜
   * 0–5 时约 1,600 切片/天命中，约占 V1 调用 8%）。配送在场时不早退
   * （delivFromFlow(store, 0) 的调用须保留）。 */
  /* v2.71 性能：配送在场与否 _flowAll 已按切片算好传入（hasDeliv），
   * 早退与下方分流共用这一份，不再每店重复 typeof DELIV_READY。 */
  const _hasDeliv = hasDeliv !== undefined ? hasDeliv : (typeof DELIV_READY !== 'undefined' && DELIV_READY);
  if (n === 0 && f.queue === 0 && f.seated === 0 && f.toCook === 0 && f.cooking === 0 && f.ready === 0 && f.delivering === 0 && f.served === 0 && !_hasDeliv) return;
  /* v2.72 性能二期：管道状态先读进本地变量算完整步、再一次性写回 f
   * （原每环节对 f 做多次属性读/写，200 店 × 288 切片/天是 lean 世界
   * 第一热点）。算术顺序与原逐字段版逐位一致；凡要调外部函数处
   * （配送分流、价格/设计系数、_emitPay）都先写回，外部看到的 f 状态
   * 与原版同一时刻的值一致。 */
  let _queue = f.queue, _seated = f.seated, _toCook = f.toCook, _cooking = f.cooking,
    _ready = f.ready, _delivering = f.delivering, _served = f.served, _paid = f.paid;
  let _accOrder = f.accOrder, _accCook = f.accCook, _accServe = f.accServe,
    _accDeliver = f.accDeliver, _accEat = f.accEat, _accDelivFrac = f.accDelivFrac;
  // 入座（空位即入座）
  let m = Math.min(_queue, Math.max(0, seats - _seated)); _queue -= m; _seated += m;
  // 下单：入座后平均 3 分钟下单
  _accOrder += _seated * (d3 !== undefined ? d3 : minutes / 3);
  m = Math.min(_seated, Math.floor(_accOrder)); _accOrder -= m; _seated -= m; _toCook += m;
  // 进厨房：厨师并行上限 chefs×2
  m = Math.min(_toCook, Math.max(0, capCook - _cooking)); _toCook -= m; _cooking += m;
  // 出菜：平均 8 分钟做好
  _accCook += _cooking * (d8 !== undefined ? d8 : minutes / 8);
  m = Math.min(_cooking, Math.floor(_accCook)); _accCook -= m; _cooking -= m; _ready += m;
  // 上菜/出餐：70% 堂食上桌，30% 外卖待配送
  _accServe += _ready * minutes;
  m = Math.min(_ready, Math.floor(_accServe)); _accServe -= m; _ready -= m;
  /* 配送分流：个体订单是唯一来源（delivery.js 在场时）。需求率 0.3 × 复购因子
   * （复购降则以后外卖单量跟着降）；delivery.js 未加载（旧测试沙箱）时
   * 走旧聚合计数，不改旧行为。用小数进位累加（accDelivFrac），不直接
   * floor(m*0.3)——每步 m 只有 1–3 单时 floor 恒为 0，聚合门店永远 0 外卖 */
  var _delivF = delivF !== undefined ? delivF : (_hasDeliv ? delivDemandFactor() : 1);
  /* v2.96 本城天气比广州更差时外卖再多一截（城市偏离，全国雨天
   * 加成已在 _wxDelivBoost 里，不重复抬）；同天气恒 1。 */
  try { if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxTakeoutFactor === 'function') _delivF *= DynCity.wxTakeoutFactor(store, SIM.day); } catch (e) {}
  _accDelivFrac = (_accDelivFrac || 0) + m * 0.3 * _delivF; const d = Math.floor(_accDelivFrac); _accDelivFrac -= d;
  if (_hasDeliv) {
    /* 调外部配送前先写回（served 尚未加 m-d，与原版调用时刻一致） */
    f.queue = _queue; f.seated = _seated; f.toCook = _toCook; f.cooking = _cooking;
    f.ready = _ready; f.delivering = _delivering; f.served = _served; f.paid = _paid;
    f.accOrder = _accOrder; f.accCook = _accCook; f.accServe = _accServe;
    f.accDeliver = _accDeliver; f.accEat = _accEat; f.accDelivFrac = _accDelivFrac;
    const _platFn = _env ? _env.platFn
      : ((typeof PLATFORM_READY !== 'undefined' && PLATFORM_READY && typeof platFromFlow === 'function') ? platFromFlow : null);
    if (_platFn) _platFn(store, d);
    else delivFromFlow(store, d);
    /* 外部若改了 f 字段以改后为准（原版逐字段写天然保留外部修改） */
    _queue = f.queue; _seated = f.seated; _toCook = f.toCook; _cooking = f.cooking;
    _ready = f.ready; _delivering = f.delivering; _served = f.served; _paid = f.paid;
    _accOrder = f.accOrder; _accCook = f.accCook; _accServe = f.accServe;
    _accDeliver = f.accDeliver; _accEat = f.accEat; _accDelivFrac = f.accDelivFrac;
    _served += (m - d);
  }
  else { _delivering += d; _served += (m - d); }
  // 配送完成结账：平均 20 分钟（只在 delivery.js 未加载时走聚合计数；
  // 个体订单在场时，配送顾客在出餐时已变成个体订单，这里不再结账、不重复计）
  let paidStep = 0, paidDeliv = 0;
  if (!_hasDeliv) {
    _accDeliver += _delivering * (d20 !== undefined ? d20 : minutes / 20);
    m = Math.min(_delivering, Math.floor(_accDeliver)); _accDeliver -= m; _delivering -= m; _paid += m; paidStep += m; paidDeliv += m;
  }
  // 堂食用餐后结账：平均 35 分钟
  _accEat += _served * (d35 !== undefined ? d35 : minutes / 35);
  m = Math.min(_served, Math.floor(_accEat)); _accEat -= m; _served -= m; _paid += m; paidStep += m;
  f.queue = _queue; f.seated = _seated; f.toCook = _toCook; f.cooking = _cooking;
  f.ready = _ready; f.delivering = _delivering; f.served = _served; f.paid = _paid;
  f.accOrder = _accOrder; f.accCook = _accCook; f.accServe = _accServe;
  f.accDeliver = _accDeliver; f.accEat = _accEat; f.accDelivFrac = _accDelivFrac;
  if (paidStep > 0) {
    const rev = paidStep * SIM.AVG_TICKET
      * (_env ? (_env.priceFn ? _env.priceFn.call(undefined, store) : 1) : ((typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalGetPriceFactor === 'function') ? rivalGetPriceFactor(store) : 1))
      * (_env ? (_env.designFn ? _env.designFn.call(undefined, store) : 1) : _simTicketFactor(store)); // v3.30 结伴套餐客单（含设计那截）
    f.todayPaid += paidStep; f.todayRev += rev; f.todayDeliv = (f.todayDeliv || 0) + paidDeliv;
    const _today = SIM.today;
    _today.orders += paidStep; _today.rev += rev; _today.deliv = (_today.deliv || 0) + paidDeliv; // 利润在日结算时扣成本
    SIM._emitPay(store, paidStep, Math.round(rev * 100)); // 结账点产出 store.pay 事件：日结营收只汇总它
  }
};
/* 逐客明细（与 live3d.js 的顾客状态机同构：排队→入座→点单→制作→出餐/配送→结账→离店）。
 * 阶段 2：_flagshipTick 推广为 _custTick，8 家详细店共用；flagshipId 只保留为展示锚点。
 * - CUST2 就绪时：到店来自 cust2.js 的切片需求（待入店队列），排队/耐心/渠道/评价/
 *   日统计全走 cust2 域；结账按 5 分钟切片汇总一次调 _emitPay（外卖走 delivSignFromFlow）。
 * - CUST2 未就绪时：旧旗舰店回退（旧客流到店 + 逐人结账），行为与旧 _flagshipTick 一致。 */
/* v2.72：占座状态表提到模块级（只读，原每店每切片新建一个对象）。 */
const _SIM_SEAT_STATES = { seated: 1, ordered: 1, cooking: 1, ready: 1, eating: 1 };
SIM._custTick = function (store, minutes, f, hour) {
  /* v2.72：_storeCfg 缓存命中内联（与 _flowStep 同款），未命中走原函数。 */
  let cfg = f._cfg;
  if (!cfg || f._cfgSeats !== (store.seats || 40) || f._cfgStaff !== (store.staff || 10)) cfg = SIM._storeCfg(store, f);
  const seats = cfg.seats, riders = cfg.riders, capCook = cfg.capCook;
  if (!f.customers) f.customers = [];
  if (hour === undefined) hour = Math.floor(SIM.min / 60) % 24;
  const day = SIM.day;
  const _env = SIM._sliceEnv;
  /* v2.72 性能二期：逐客钩子函数在入口解析一次（切片内走环境、切片外走
   * 原 typeof 守卫，捕获口径与各调用点原守卫一致），逐客只查本地变量。 */
  const _noteLostFn = _env ? _env.noteLostFn : ((typeof _cust2NoteLost === 'function') ? _cust2NoteLost : null);
  const _noteArrivedFn = _env ? _env.noteArrivedFn : ((typeof _cust2NoteArrived === 'function') ? _cust2NoteArrived : null);
  const _noteWaitFn = _env ? _env.noteWaitFn : ((typeof _cust2NoteWait === 'function') ? _cust2NoteWait : null);
  const _notePaidFn = _env ? _env.notePaidFn : ((typeof _cust2NotePaid === 'function') ? _cust2NotePaid : null);
  const _noteReviewFn = _env ? _env.noteReviewFn : ((typeof _cust2NoteReview === 'function') ? _cust2NoteReview : null);
  const _reviewStarsFn = _env ? _env.reviewStarsFn : ((typeof _cust2ReviewStarsFor === 'function') ? _cust2ReviewStarsFor : null);
  const _cust2DemandFn = _env ? _env.cust2DemandFn : ((typeof cust2DemandSlice === 'function') ? cust2DemandSlice : null);
  const _takePendingFn = _env ? _env.takePendingFn : ((typeof _cust2TakePending === 'function') ? _cust2TakePending : null);
  const _emp3NoteLostFn = _env ? _env.emp3NoteLostFn : ((typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3NoteLost === 'function') ? emp3NoteLost : null);
  const _emp3AssignFn = _env ? _env.emp3AssignFn : ((typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3AssignCook === 'function') ? emp3AssignCook : null);
  const _emp3CookDoneFn = _env ? _env.emp3CookDoneFn : ((typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3CookDone === 'function') ? emp3CookDone : null);
  const _emp3ServeStartFn = _env ? _env.emp3ServeStartFn : ((typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3ServeStart === 'function') ? emp3ServeStart : null);
  const _emp3ServeDoneFn = _env ? _env.emp3ServeDoneFn : ((typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3ServeDone === 'function') ? emp3ServeDone : null);
  const _emp3PayDoneFn = _env ? _env.emp3PayDoneFn : ((typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3PayDone === 'function') ? emp3PayDone : null);
  const _emp3RestFn = _env ? _env.emp3RestFn : ((typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3RestTick === 'function') ? emp3RestTick : null);
  const _delivReady = _env ? _env.delivReady : (typeof DELIV_READY !== 'undefined' && !!DELIV_READY);
  const _delivSignFn = _env ? _env.delivSignFn : ((typeof delivSignFromFlow === 'function') ? delivSignFromFlow : null);
  const ready = _env ? _env.c2ready : (typeof CUST2_READY !== 'undefined' && CUST2_READY);
  /* 阶段 5 整切：互斥守卫（与 _flowStep 入口同款）——就绪且回退开关同时开时
   * 只走 V2 并计数，不双跑；R2/R3 旧回退只在开关开且未就绪时可跑。 */
  const _v1fb = _env ? _env.v1fb : (typeof SIM_V1_FALLBACK !== 'undefined' && SIM_V1_FALLBACK === true);
  if (ready && _v1fb) { SIM._perf.v1FallbackConflict = (SIM._perf.v1FallbackConflict || 0) + 1; }
  const priceF = _env ? (_env.priceFn ? _env.priceFn.call(undefined, store) : 1)
    : ((typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalGetPriceFactor === 'function') ? rivalGetPriceFactor(store) : 1);
  const ticket = SIM.AVG_TICKET * priceF * (_env ? (_env.designFn ? _env.designFn.call(undefined, store) : 1)
    : _simTicketFactor(store)); // v3.30 结伴套餐客单（含设计那截，外卖单同走 c.ticket）
  const ticketC = Math.round(ticket * 100);
  const qcap = cfg.qcap;
  // 阶段计数增量维护（过站只改两个数字，不全量 filter）；occ 仅堂食在座位态时占座
  const cnt = { queued: 0, seated: 0, ordered: 0, cooking: 0, ready: 0, delivering: 0, eating: 0, takeaway: 0, paying: 0, left: 0, occ: 0 };
  const seatStates = _SIM_SEAT_STATES;
  for (const c of f.customers) { cnt[c.state] = (cnt[c.state] || 0) + 1; if (c.channel === 'dine' && seatStates[c.state]) cnt.occ++; }
  const move = (c, to) => {
    cnt[c.state]--;
    if (c.channel === 'dine' && seatStates[c.state]) cnt.occ--;
    c.state = to; c.t = 0;
    if (c.channel === 'dine' && seatStates[to]) cnt.occ++;
    cnt[to] = (cnt[to] || 0) + 1;
  };
  const lose = (c, reason) => {
    if (_noteLostFn) { try { _noteLostFn.call(undefined, day, store.id, c.seg, reason, hour); } catch (e) {} }
    /* 阶段 3：lostByWait（emp3NoteLost 内只计 queue_full / wait_timeout，SPEC §2.1） */
    if (_emp3NoteLostFn) { try { _emp3NoteLostFn.call(undefined, store.id, reason); } catch (e) {} }
    f.lost++;
    try { SIM._evB('cust.leave', store.id, { seg: c.seg, reason: reason, waitMin: Math.round(c.waitMin * 10) / 10, channel: c.channel }, c.seq || 0); } catch (e) {}
    move(c, 'left');
  };
  // ---- 到店 ----
  if (ready) {
    /* 需求切片兜底：直接调 _flowStep（flowTick 路径）时也先生成本切片需求（幂等）。 */
    if (_cust2DemandFn) { try { _cust2DemandFn.call(undefined); } catch (e) {} }
    let pend = null;
    if (_takePendingFn) { try { pend = _takePendingFn.call(undefined, store.id); } catch (e) {} }
    if (pend && pend.length) {
      for (let i = 0; i < pend.length; i++) {
        const d = pend[i];
        if (d.channel === 'dine' && cnt.queued >= qcap) {
          /* 队满：当场走，不建个体（流失原因 queue_full） */
          f.lost++;
          if (_noteLostFn) { try { _noteLostFn.call(undefined, day, store.id, d.seg, 'queue_full', hour); } catch (e) {} }
          if (_emp3NoteLostFn) { try { _emp3NoteLostFn.call(undefined, store.id, 'queue_full'); } catch (e) {} }
          try { SIM._evB('cust.leave', store.id, { seg: d.seg, reason: 'queue_full', waitMin: 0, channel: 'dine' }, d.causeSeq || 0); } catch (e) {}
          continue;
        }
        const c = SIM._custNew();
        c.id = ++SIM.seq; c.seg = d.seg; c.channel = d.channel; c.delivery = (d.channel === 'deliv');
        c.ticket = ticket; c.storeId = store.id; c.rivalId = null;
        c.patienceMin = d.patienceMin; c.waitMin = 0;
        c.arriveMin = (typeof d.arriveAbs === 'number') ? d.arriveAbs : (day * 1440 + SIM.min);
        c.causeSeq = d.causeSeq || 0; c.cookMin = 8; c.dishId = d.dishId || null;
        c.seq = d.causeSeq || 0;
        if (d.channel === 'dine') {
          c.state = 'queued'; c.t = 0;
          f.customers.push(c); cnt.queued++;
          try { const qev = SIM._evB('cust.queue', store.id, { seg: c.seg, channel: 'dine' }, c.causeSeq); if (qev) c.seq = qev.seq; } catch (e) {}
        } else {
          /* 外卖/自提不占座、不排队，直接点单；自提也不经过用餐 */
          c.state = 'ordered'; c.t = 0;
          f.customers.push(c); cnt.ordered++;
          try { const oev = SIM._evB('cust.order', store.id, { seg: c.seg, channel: c.channel }, c.causeSeq); if (oev) { c.seq = oev.seq; c._orderEv = oev; } } catch (e) {}
          /* 阶段 3：queueWaitMin 起点 = 下单时刻（外卖/自提下单即到店，SPEC §2.3） */
          c._emp3OrderAbs = day * 1440 + SIM.min;
        }
        f.todayArrived++; f.arrived++; SIM.today.customers++;
        if (_noteArrivedFn) { try { _noteArrivedFn.call(undefined, day, store.id, d.seg, hour); } catch (e) {} }
      }
    }
  } else if (_v1fb) {
    /* 旧旗舰店回退（R2，已退役）：旧客流到店（legacy 顾客一律走堂食座位链，channel='dine'，
     * delivery 只决定结算路径，与旧行为一致）。仅回退开关开时可跑。 */
    if (f._rngDay !== SIM.day) { f._rng = _simRng(SIM.seed * 31 + _simIdNum(store.id) * 7919 + SIM.day); f._rngDay = SIM.day; }
    const rng = f._rng;
    const expected = SIM.expectedTraffic(store, SIM.day, f) * SIM._curvePerMin[hour];
    f.acc += expected * minutes;
    let n = Math.floor(f.acc); f.acc -= n;
    for (let i = 0; i < n; i++) {
      if (cnt.queued >= qcap) { f.lost++; continue; }
      const c = SIM._custNew();
      c.id = ++SIM.seq; c.delivery = rng() < 0.3 * ((typeof DELIV_READY !== 'undefined' && DELIV_READY) ? delivDemandFactor() : 1);
      c.channel = 'dine'; c.seg = 'office'; c.ticket = SIM.AVG_TICKET;
      c.storeId = store.id; c.patienceMin = 10; c.waitMin = 0;
      c.arriveMin = day * 1440 + SIM.min; c.causeSeq = 0; c.cookMin = 8; c.dishId = null; c.seq = 0;
      f.customers.push(c);
      cnt.queued++;
      f.todayArrived++; f.arrived++; SIM.today.customers++;
    }
  }
  // ---- 逐客推进：每人在本 tick 内按剩余分钟连续过站（点单 3 / 制作 8 / 上菜 1 / 用餐 35 / 配送 20 / 结账 1 分钟）；
  // 容量关口（空位、厨师并行、骑手）关着时原地等待，不跳站
  let payN = 0, payC = 0, delivN = 0, delivC = 0;
  for (const c of f.customers) {
    if (c.state === 'left') continue;
    let rem = minutes, guard = 0;
    while (rem > 0 && c.state !== 'left' && guard++ < 12) {
      if (c.state === 'queued') {
        if (cnt.occ < seats) {
          move(c, 'seated');
          if (ready && _noteWaitFn) { try { _noteWaitFn.call(undefined, day, store.id, c.waitMin); } catch (e) {} }
          continue;
        }
        c.waitMin += rem; c.t += rem;
        if (ready && c.waitMin > c.patienceMin) { lose(c, 'wait_timeout'); break; }
        rem = 0;
      } else if (c.state === 'seated') {
        const need = 3 - c.t;
        if (rem >= need) {
          rem -= need; move(c, 'ordered');
          if (ready) { try { const oev = SIM._evB('cust.order', store.id, { seg: c.seg, channel: c.channel }, c.seq); if (oev) { c.seq = oev.seq; c._orderEv = oev; } } catch (e) {} }
          /* 阶段 3：queueWaitMin 起点 = 下单时刻（堂食：坐下点单 3 分钟后，SPEC §2.3） */
          c._emp3OrderAbs = day * 1440 + SIM.min;
          continue;
        }
        c.t += rem; rem = 0;
      } else if (c.state === 'ordered') {
        if (cnt.cooking < capCook) {
          /* 阶段 3：派单（EMP3_READY 时调 emp3AssignCook；无厨师可用时留在 ordered，
           * 不凭空进 cooking；未就绪时回退旧行为 cookMin=8，SPEC §2.3） */
          if (_emp3AssignFn) {
            let _as = null;
            try { _as = _emp3AssignFn.call(undefined, store, c); } catch (e) { _as = null; }
            if (!_as) { c.t += rem; rem = 0; }
            else {
              /* 接单信息写进已有 cust.order 事件的 payload（SPEC §2.5，不新增事件种） */
              if (c._orderEv && c._orderEv.payload) {
                c._orderEv.payload.chefId = _as.chefId;
                c._orderEv.payload.cookMin = _as.cookMin;
                c._orderEv.payload.fatigueAtAssign = _as.fatigueAtAssign;
                if (_as.reassigned) c._orderEv.payload.reassigned = true;
              }
              c._orderEv = null;
              move(c, 'cooking'); continue;
            }
          } else { move(c, 'cooking'); continue; }
        }
        c.t += rem; rem = 0;
      } else if (c.state === 'cooking') {
        /* 阶段 3：制作时长取派单时算定的 c._emp3CookMin，未派单（旧存档/未就绪）回退 8 */
        const need = (c._emp3CookMin || 8) - c.t;
        if (rem >= need) {
          rem -= need;
          /* 阶段 3：制作完成：厨师归队 / 疲劳结算 / 慢单信号 / 轮休（emp3CookDone 内） */
          if (_emp3CookDoneFn) { try { _emp3CookDoneFn.call(undefined, store, c); } catch (e) {} }
          move(c, 'ready'); continue;
        }
        c.t += rem; rem = 0;
      } else if (c.state === 'ready') {
        /* 阶段 3：堂食上菜走服务员（serveMin = 1 + fatigue/100）；无空闲服务员时
         * 在 ready 等待（不累 c.t，上菜时长从服务员接手起算）；外卖/自提不走服务员。 */
        let serveMin = 1;
        if (_emp3ServeStartFn && !c.delivery && c.channel !== 'takeaway') {
          if (typeof c._emp3ServeMin !== 'number') {
            try { const _sm = _emp3ServeStartFn.call(undefined, store, c); if (typeof _sm === 'number') c._emp3ServeMin = _sm; } catch (e) {}
          }
          if (typeof c._emp3ServeMin !== 'number') { rem = 0; } // 等服务员：本切片不推进，c.t 不累
          else serveMin = c._emp3ServeMin;
        }
        if (rem > 0) {
          const need = serveMin - c.t;
          if (rem >= need) {
            rem -= need;
            if (_emp3ServeDoneFn && c._emp3ServerId != null) { try { _emp3ServeDoneFn.call(undefined, store, c); } catch (e) {} }
            if (c.delivery) { if (cnt.delivering < riders) { move(c, 'delivering'); continue; } c.t = 1; rem = 0; }
            else if (c.channel === 'takeaway') { move(c, 'takeaway'); continue; }
            else { move(c, 'eating'); continue; }
          }
          c.t += rem; rem = 0;
        }
      } else if (c.state === 'takeaway') {
        const need = 1 - c.t;
        if (rem >= need) { rem -= need; move(c, 'paying'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'delivering') {
        const need = 20 - c.t;
        if (rem >= need) { rem -= need; move(c, 'paying'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'eating') {
        /* v2.32 桌台布局：小桌拼桌一桌坐 29 分钟、大桌分区 42 分钟，
         * 照旧摆桌恒 35 分钟与旧版逐分一致（customers.js custJourneyMealMin，
         * 未加载/未动过的店回退 35）。座位早腾出来，排队的人就早入座。 */
        let mealMin = 35;
        try { if (_env) { if (_env.mealFn) mealMin = _env.mealFn.call(undefined, store) || 35; } else if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custJourneyMealMin === 'function') mealMin = custJourneyMealMin(store) || 35; } catch (e) {}
        const need = mealMin - c.t;
        if (rem >= need) { rem -= need; move(c, 'paying'); continue; }
        c.t += rem; rem = 0;
      } else if (c.state === 'paying') {
        const need = 1 - c.t;
        if (rem >= need) {
          rem -= need;
          move(c, 'left');
          f.paid++;
          /* 阶段 3：收银记账（payMin 恒 1 分钟，不阻塞；疲劳 +0.3，SPEC §2.3） */
          if (_emp3PayDoneFn) { try { _emp3PayDoneFn.call(undefined, store, c); } catch (e) {} }
          if (ready) {
            let paySeq = 0;
            if (c.delivery && _delivReady) {
              /* 外卖（2026-12-10 口径裁决）：现金只走 delivSignFromFlow 单点入账
               * （_delivSettle 内 earn，不另调 _emitPay）；但 cust.pay 包含外卖单，
               * store.pay/_payAgg 汇总堂食 + 外卖签收金额——外卖单计入 cust.pay 事件
               * 与切片 _emitPay 汇总数（切片末一次汇总），一单一记一笔，防双算。 */
              try { _delivSignFn.call(undefined, store, c.ticket); } catch (e) {}
              delivN++; delivC += ticketC;
              try { const pev = SIM._evB('cust.pay', store.id, { seg: c.seg, channel: c.channel, amountC: ticketC }, c.seq); if (pev) { paySeq = pev.seq; c.seq = pev.seq; /* 阶段 3：结账事件扩字段（SPEC §2.5，不新增事件种） */ if (typeof c._emp3FulfilMin === 'number') { pev.payload.fulfilMin = c._emp3FulfilMin; pev.payload.cookMin = c._emp3CookMin; pev.payload.chefId = c._emp3ChefId; } } } catch (e) {}
            } else {
              f.todayPaid++; f.todayRev += c.ticket;
              if (c.delivery) { f.todayDeliv = (f.todayDeliv || 0) + 1; SIM.today.deliv = (SIM.today.deliv || 0) + 1; }
              SIM.today.orders++; SIM.today.rev += c.ticket;
              payN++; payC += ticketC;
              try { const pev = SIM._evB('cust.pay', store.id, { seg: c.seg, channel: c.channel, amountC: ticketC }, c.seq); if (pev) { paySeq = pev.seq; c.seq = pev.seq; /* 阶段 3：结账事件扩字段（SPEC §2.5，不新增事件种） */ if (typeof c._emp3FulfilMin === 'number') { pev.payload.fulfilMin = c._emp3FulfilMin; pev.payload.cookMin = c._emp3CookMin; pev.payload.chefId = c._emp3ChefId; } } } catch (e) {}
            }
            if (_notePaidFn) { try { _notePaidFn.call(undefined, day, store.id, c.seg, ticketC, c.channel); } catch (e) {} }
            /* 每位结账顾客 1 条评价（外卖也有；causeSeq 指向上环结账/点单事件） */
            let stars = 4;
            if (_reviewStarsFn) { try { stars = _reviewStarsFn.call(undefined, c.id, c.waitMin, priceF, c.seg); } catch (e) {} }
            if (_noteReviewFn) { try { _noteReviewFn.call(undefined, day, store.id, stars); } catch (e) {} }
            try { SIM._evB('cust.review', store.id, { seg: c.seg, stars: stars, waitMin: Math.round(c.waitMin * 10) / 10, priceFactor: priceF }, paySeq || c.seq); } catch (e) {}
          } else if (_v1fb) {
            /* R3 已退役的逐客结账分支：与 R2 同一回退的结算一半，只许成对出现；
             * 仅回退开关开时可跑；ready 为真时只走切片末一次 _emitPay。 */
            if (c.delivery && _delivReady) { delivSignFromFlow(store, c.ticket); } // 外卖顾客：变成个体订单再结算（现金与 SIM.today 只在那里动一次）
            else {
              f.todayPaid++; f.todayRev += c.ticket;
              if (c.delivery) { f.todayDeliv = (f.todayDeliv || 0) + 1; SIM.today.deliv = (SIM.today.deliv || 0) + 1; }
              SIM.today.orders++; SIM.today.rev += c.ticket;
              SIM._emitPay(store, 1, Math.round(c.ticket * 100)); // 逐客结账事件（外卖走 delivSignFromFlow 的不进这里，防双算）
            }
          }
          continue;
        }
        c.t += rem; rem = 0;
      } else { rem = 0; }
    }
  }
  /* 切片末结账汇总：一次 _emitPay（逐人调会把 Tier A 打爆；金额与 cust.pay 明细逐分相等，
   * 含外卖签收金额——2026-12-10 口径裁决，P == S）；外卖菜品部分另记
   * _delivSettledC，供 settleDay 发 rev_store 时扣减（现金已在签收时入过一次账，防双算）。 */
  if (ready && (payN + delivN) > 0) {
    SIM._emitPay(store, payN + delivN, payC + delivC);
    if (delivC > 0) {
      const _dd = SIM._delivSettledC[day] || (SIM._delivSettledC[day] = {});
      _dd[store.id] = (_dd[store.id] || 0) + delivC;
    }
  }
  /* 阶段 3：轮休恢复（每切片一次；resting −1.2/分钟，idle 不恢复，SPEC §2.3） */
  if (_emp3RestFn) { try { _emp3RestFn.call(undefined, store, minutes); } catch (e) {} }
  // 离店顾客移出列表（保留最近 20 条用于展示）：只在离店数超限时做一次单遍压缩，
  // 旧版每步都 filter 两次；移出的对象回收进对象池
  if (cnt.left > 20) {
    let skip = cnt.left - 20;
    const out = [];
    for (const c of f.customers) {
      if (c.state === 'left' && skip > 0) { skip--; SIM._custFree(c); continue; }
      out.push(c);
    }
    f.customers = out;
  }
  // 计数器与逐客明细保持一致（flagshipStages 直接读这些字段，不再全量 filter）
  f.queue = cnt.queued;
  f.seated = cnt.seated;
  f.toCook = cnt.ordered;
  f.cooking = cnt.cooking;
  f.ready = cnt.ready;
  f.delivering = cnt.delivering;
  f.served = cnt.eating;
  f.paying = cnt.paying;
  f._staged = true;
};
/* 旧名别名：_flagshipTick 即 _custTick（同函数引用，不跑两套）；flagshipId 只作展示锚点。 */
SIM._flagshipTick = SIM._custTick;
SIM.flagshipStages = function () {
  if (SIM.flagshipId === null) return null;
  const f = SIM.flows[SIM.flagshipId];
  if (!f) return null;
  if (!f._staged || !f.customers) {
    // 未跑过流量：返回零值结构（与旧版 count 全 0 一致）
    return { queued: 0, seated: 0, ordered: 0, cooking: 0, ready: 0, delivering: 0, eating: 0, paying: 0, paid: f.paid || 0, lost: f.lost || 0, arrived: f.arrived || 0, todayRev: f.todayRev || 0, active: 0, customers: [] };
  }
  // O(1)：直接读 _flagshipTick 增量维护的阶段计数，不再对顾客列表做 8 次 filter
  const active = f.queue + f.seated + f.toCook + f.cooking + f.ready + f.delivering + f.served + f.paying;
  return { queued: f.queue, seated: f.seated, ordered: f.toCook, cooking: f.cooking, ready: f.ready, delivering: f.delivering, eating: f.served, paying: f.paying, paid: f.paid, lost: f.lost, arrived: f.arrived, todayRev: f.todayRev, active, customers: f.customers.slice(-12) };
};

/* ================= 员工行为更新 ================= */
SIM.empTick = function (hour) {
  let emps = SIM.data.emps();
  if (!emps.length && typeof seedTalent === 'function') { seedTalent(); emps = SIM.data.emps(); }
  if (!emps.length && typeof enrichEMP === 'function') { enrichEMP(); emps = SIM.data.emps(); }
  const planByOwner = {};
  if (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.plans)) {
    for (let i = 0; i < LIFE.plans.length; i++) {
      const p = LIFE.plans[i];
      if (p.status === '进行中' && p.owner != null && !planByOwner[p.owner]) planByOwner[p.owner] = p;
    }
  }
  emps.forEach(e => {
    if (e.state === '休假中' || e.state === '病假中') return;
    const wl = e.workload || 100;
    if (typeof e.energy === 'number') e.energy = _clamp(e.energy + (100 - wl) * 0.03 - (e.stress > 70 ? 0.3 : 0), 0, 100);
    if (typeof e.stress === 'number') e.stress = _clamp(e.stress + (wl - 100) * 0.015, 0, 100);
    if (typeof e.mood === 'number') e.mood = _clamp(e.mood + (((e.satisfaction || 70) - (e.stress || 50) * 0.4) - e.mood) * 0.02, 0, 100);
    // 状态机：培训 / 休假 / 巡店处理 / 加班 / 工作
    if (e.trainDue && e.trainDue > SIM.day) { e.state = '培训中'; return; }
    if (e.leaveDays > 0) { e.state = '休假中'; return; }
    const plan = planByOwner[e.id];
    if (plan) {
      const step = plan.steps[plan.ix] || '';
      e.state = step.indexOf('巡店') >= 0 ? '巡店中' : '处理问题';
      return;
    }
    if (hour >= 19 && wl > 115 && e.state === '工作中') { e.state = '加班中'; return; }
    if (hour === 8 && e.state === '加班中') { e.state = '工作中'; return; }
    if (e.state === '加班中' && hour < 19) e.state = '工作中';
  });
};

/* ================= 总部协同：事件驱动（阶段 3，SPEC §4） =================
 * 驱动源：当日 store.health.drop 穿越事件（Tier A）+ 日汇总 fin.daySummary
 * （Tier A，日界 1 条）。六条规则的阈值、去重窗口、生成口径一字不动，变的是
 * 驱动方式与留痕：每条规则生成任务/审批/排期时，另发一个 Tier A 追踪事件
 * （hq.task.created / hq.appr.created / hq.inspection.scheduled /
 * hq.milestone.reminded，payload 含规则名与触发信号值）。
 * fin.daySummary 的幂等由 emp3BuildFinDaySummary 内守卫（同日只发一次事件，
 * 但每次调用都返回按当前状态重算的新快照——规则读数与现行扫描一致，别名
 * SIM.deptTick() 重跑时不重发日汇总，也不因快照陈旧漏掉新信号）。 */
SIM._deptTickFromEvents = function (day) {
  day = (typeof day === 'number') ? day : SIM.day;
  var summary = null;
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3BuildFinDaySummary === 'function') {
    try { summary = emp3BuildFinDaySummary(day); } catch (e) { summary = null; }
  }
  /* 当日 store.health.drop 事件（Tier A）：日界运行时，穿越事件的 day 是
   * 结束日（day-1，日内写入）或当日（day，日界内 _evolveStoreQuality /
   * inspection 写入，SIM.day 此时已是新日）；evlog 按时间递增倒扫，
   * 遇到 day < day-1 的事件即停。 */
  var healthDrops = [];
  try {
    var _evlog = (typeof GAME !== 'undefined' && GAME && GAME.state && Array.isArray(GAME.state.evlog)) ? GAME.state.evlog : null;
    if (_evlog) {
      for (var _i = _evlog.length - 1; _i >= 0; _i--) {
        var _e = _evlog[_i];
        if (!_e) continue;
        if (typeof _e.day === 'number' && _e.day < day - 1) break;
        if (_e.kind === 'store.health.drop' && (_e.day === day - 1 || _e.day === day)) healthDrops.unshift(_e);
      }
    }
  } catch (e2) {}
  var ev = { day: day, healthDrops: healthDrops, summary: summary };
  SIM._opsRule(ev); SIM._scmRule(ev); SIM._finRule(ev); SIM._hrRule(ev); SIM._qaRule(ev); SIM._projRule(ev);
  return ev;
};
/* 薄别名：老测试直接调 SIM.deptTick() 的仍过；新调度只走 _deptTickFromEvents。 */
SIM.deptTick = function () {
  return SIM._deptTickFromEvents(SIM.day);
};
SIM._flag = function (key, days) {
  if (SIM.flags[key] !== undefined && SIM.day - SIM.flags[key] < days) return false;
  SIM.flags[key] = SIM.day;
  return true;
};
/* 脏标记：信号没变且去重期内，直接跳过昂贵的子扫描（XTASK/APPR 的 some + 字符串匹配、feed 扫描）；
 * 信号变了或去重过期才走完整判断。触发条件与去重语义与旧版完全一致。 */
SIM._dirty = function (key, signal, days) {
  if (SIM._sig[key] === signal && SIM.flags[key] !== undefined && SIM.day - SIM.flags[key] < days) {
    SIM._perf.deptSkipped++;
    return false;
  }
  SIM._sig[key] = signal;
  SIM._perf.deptScanned++;
  return true;
};
SIM._seenFeed = function (text, days) {
  if (typeof LIFE === 'undefined' || !LIFE || !Array.isArray(LIFE.feed)) return false;
  return LIFE.feed.some(f => (f.text || '').indexOf(text) >= 0 && SIM.day - f.day < days);
};
SIM._SCM_PRICE = [['肉', 30], ['虾', 30], ['冻品', 25], ['菜', 8], ['蛋', 8], ['油', 6], ['面', 6], ['米', 6], ['辣椒', 20], ['花椒', 20], ['鸡精', 20]];
SIM._opsRule = function (ev) {
  /* 阶段 3：信号源 = 当日 store.health.drop（75 线）到达，或日汇总快照 health < 75；
   * ev.summary 缺失（emp3 未加载）时回退现行全量扫描，判断与去重一字不动。 */
  var cands = [];
  if (ev && ev.summary && ev.summary.health) {
    var stores = SIM.data.stores();
    var byId = {};
    for (var i = 0; i < stores.length; i++) { if (stores[i]) byId[stores[i].id] = stores[i]; }
    var seen = {};
    var h = ev.summary.health;
    for (var id in h) {
      var st = byId[id];
      if (!st) continue;
      cands.push({ store: st, health: h[id] });
      seen[id] = true;
    }
    var drops = (ev && ev.healthDrops) || [];
    for (var j = 0; j < drops.length; j++) {
      var d = drops[j];
      if (!d || !d.payload || d.payload.line !== 75) continue;
      if (seen[d.storeId]) continue; // 快照里已低于 75 的店不重复候选
      var st2 = byId[d.storeId];
      if (!st2) continue;
      cands.push({ store: st2, health: d.payload.health }); // 跌破后又回升的店：用穿越时健康值判断
      seen[d.storeId] = true;
    }
  } else {
    var stores0 = SIM.data.stores();
    for (var k = 0; k < stores0.length; k++) cands.push({ store: stores0[k], health: stores0[k].health || 80 });
  }
  for (var n = 0; n < cands.length; n++) {
    var s = cands[n].store;
    var health = (typeof cands[n].health === 'number') ? cands[n].health : (s.health || 80);
    // v1.6 沉浸感 #4：被老板训过的店 7 天内诊断派单线从健康 75 放宽到 80（盯得更紧）
    let _immHealthLine = 75;
    if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immStoreScolded === 'function') { try { if (immStoreScolded(s.id, SIM.day)) _immHealthLine = 80; } catch (e) {} }
    if (health >= _immHealthLine) continue;
    if (!SIM._dirty('ops:' + s.id, health || 0, 7)) continue;
    if (!SIM._flag('ops:' + s.id, 7)) continue;
    const hasTask = (typeof XTASK !== 'undefined' && XTASK) ? XTASK.some(t => t.pr < 100 && (t.name || '').indexOf(s.name) >= 0) : false;
    if (hasTask) continue;
    SIM.data.addTask({ name: '门店经营诊断：' + s.name + '（健康 ' + (health || 0) + ' 分）', dept: '运营管理中心', owner: s.mgr || '赵明轩', due: SIM.day + 3, pr: 0 });
    SIM.say('运营管理中心', '运营总监', s.name + ' 健康 ' + (health || 0) + ' 分，已自动建立经营诊断任务', '经营');
    try { SIM._ev('hq.task.created', s.id, { rule: 'ops', task: '门店经营诊断：' + s.name, health: health }); } catch (e) {}
  }
};
SIM._scmRule = function (ev) {
  const PRICE = SIM._SCM_PRICE, inv = SIM.data.inv();
  var invDays = (ev && ev.summary && ev.summary.invDays) ? ev.summary.invDays : null;
  for (let i = 0; i < inv.length; i++) {
    const row = inv[i];
    const name = row[0] || ('原料' + i);
    const days = invDays ? (+invDays[name] || 0) : (+row[3] || 0);
    if (days >= 5) continue;
    if (!SIM._dirty('scm:' + name, days, 7)) continue;
    if (!SIM._flag('scm:' + name, 7)) continue;
    const hasAppr = (typeof APPR !== 'undefined' && APPR) ? APPR.some(a => a.status === '待审批' && a.type === '采购申请' && (a.title || '').indexOf(name) >= 0) : false;
    if (hasAppr) continue;
    const useM = String(row[2] || '0').match(/[\d,]+/);
    const dailyUse = useM ? +useM[0].replace(/,/g, '') : 0;
    let price = 12;
    for (let j = 0; j < PRICE.length; j++) { if (name.indexOf(PRICE[j][0]) >= 0) { price = PRICE[j][1]; break; } }
    const amount = Math.max(1000, Math.round(dailyUse * 15 * price));
    SIM.data.appr('采购申请', '供应链中心', '赵天宇', amount, '补货采购：' + name + '（可用 ' + days + ' 天）', name + ' 库存可用天数仅 ' + days + ' 天，按 15 天用量补货');
    SIM.log('采购', '供应链中心已为 ' + name + ' 发起采购申请 ¥' + amount.toLocaleString() + '（可用 ' + days + ' 天）');
    try { SIM._ev('hq.appr.created', null, { rule: 'scm', name: name, days: days, amount: amount }); } catch (e) {}
  }
};
SIM._finRule = function (ev) {
  const depts = SIM.data.depts();
  var budgetExec = (ev && ev.summary && ev.summary.budgetExec) ? ev.summary.budgetExec : null;
  for (let i = 0; i < depts.length; i++) {
    const d = depts[i];
    // v1.6 沉浸感 #2：玩家选了「先收一收」的部门，接下来一周不再新发费用申请
    if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immBudgetHoldActive === 'function') { try { if (immBudgetHoldActive(d.id, SIM.day)) continue; } catch (e) {} }
    const held = (typeof BUDGET_HELD !== 'undefined' && BUDGET_HELD) ? (BUDGET_HELD[d.id] || 0) : 0;
    const exec = budgetExec ? (+budgetExec[d.id] || 0) : (d.used || 0) + held / ((d.budget || 1) * 10000) * 100;
    if (exec <= 85) continue;
    if (!SIM._dirty('fin:' + d.id, Math.round(exec), 7)) continue;
    if (!SIM._flag('fin:' + d.id, 7)) continue;
    SIM.data.addTask({ name: '提交费用预测：' + d.name + '（预算执行率 ' + Math.round(exec) + '%）', dept: '财务管理中心', owner: '郑会计', due: SIM.day + 2, pr: 0 });
    SIM.say('财务管理中心', '财务总监', d.name + ' 本月预算执行率 ' + Math.round(exec) + '%，已要求提交费用预测', '财务');
    try { SIM._ev('hq.task.created', null, { rule: 'fin', dept: d.name, exec: Math.round(exec) }); } catch (e) {}
  }
};
SIM._hrRule = function (ev) {
  let emps = SIM.data.emps();
  if ((!emps || !emps.length) && typeof seedTalent === 'function') { seedTalent(); emps = SIM.data.emps(); }
  const depts = SIM.data.depts();
  let picked = 0;
  /* 阶段 3：人选读日汇总快照（已按 potential 高 + perf >= 85 + 非总监过滤，与现行过滤同序）；
   * 无快照时回退现行全量扫描。 */
  var list = null, useSnapshot = !!(ev && ev.summary && Array.isArray(ev.summary.promotable));
  if (useSnapshot) {
    list = ev.summary.promotable.map(function (p) { return { id: p.id, name: p.name, dept: p.dept, perf: p.perf, pos: p.pos || '' }; });
  } else {
    list = emps;
  }
  for (let i = 0; i < list.length && picked < 2; i++) {
    const e = list[i];
    if (!useSnapshot) {
      if (e.potential !== '高' || e.perf < 85 || e.level === '总监') continue; /* RUN-8：提名门槛 88→85（花名册最高分 87，88 从不触发） */
    }
    picked++;
    if (!SIM._dirty('hr:' + e.id, e.perf, 30)) continue;
    if (SIM._seenFeed(e.name + ' 的晋升考察', 5)) continue;
    if (!SIM._flag('hr:' + e.id, 30)) continue;
    const d = depts.find(x => x.id === e.dept);
    SIM.say('人力资源中心', '林小梅', '提交了 ' + e.name + '（' + (d ? d.name : '') + ' · ' + e.pos + '）的晋升考察建议', '人事');
  }
};
SIM._qaRule = function (ev) {
  /* 阶段 3：信号源 = 当日 store.health.drop（70 线）到达，或日汇总快照 health < 70；
   * ev.summary 缺失时回退现行全量扫描，判断与去重一字不动。 */
  var cands = [];
  if (ev && ev.summary && ev.summary.health) {
    var stores = SIM.data.stores();
    var byId = {};
    for (var i = 0; i < stores.length; i++) { if (stores[i]) byId[stores[i].id] = stores[i]; }
    var seen = {};
    var h = ev.summary.health;
    for (var id in h) {
      var st = byId[id];
      if (!st) continue;
      cands.push({ store: st, health: h[id] });
      seen[id] = true;
    }
    var drops = (ev && ev.healthDrops) || [];
    for (var j = 0; j < drops.length; j++) {
      var d = drops[j];
      if (!d || !d.payload || d.payload.line !== 70) continue;
      if (seen[d.storeId]) continue;
      var st2 = byId[d.storeId];
      if (!st2) continue;
      cands.push({ store: st2, health: d.payload.health });
      seen[d.storeId] = true;
    }
  } else {
    var stores0 = SIM.data.stores();
    for (var k = 0; k < stores0.length; k++) cands.push({ store: stores0[k], health: stores0[k].health || 80 });
  }
  for (var n = 0; n < cands.length; n++) {
    var s = cands[n].store;
    var health = (typeof cands[n].health === 'number') ? cands[n].health : (s.health || 80);
    if (health >= 70) continue;
    if (!SIM._dirty('qa:' + s.id, health || 0, 7)) continue;
    if (!SIM._flag('qa:' + s.id, 7)) continue;
    SIM.schedule({ day: SIM.day + 1, min: 9 * 60, kind: 'inspection', payload: { store: s.name }, label: '飞行检查：' + s.name });
    SIM.log('质检', s.name + ' 健康 ' + (health || 0) + ' 分，已安排明日 9:00 飞行检查');
    try { SIM._ev('hq.inspection.scheduled', s.id, { rule: 'qa', store: s.name, health: health }); } catch (e) {}
  }
};
SIM._projRule = function (ev) {
  /* 阶段 3：到期项目读日汇总快照（已按 due − day ∈ [0,2] 未完成过滤）；
   * 无快照时回退现行全量扫描。 */
  let rows = [];
  var useSnapshot = !!(ev && ev.summary && Array.isArray(ev.summary.dueProjects));
  if (useSnapshot) {
    rows = ev.summary.dueProjects.map(function (p) { return { name: p.name, dept: p.dept, lead: p.lead, due: p.due, pr: p.pr || 0 }; });
  } else {
    if (typeof projAll === 'function') { try { rows = projAll(); } catch (e) { rows = []; } }
    else if (typeof XPROJ !== 'undefined' && XPROJ) rows = XPROJ;
  }
  for (let i = 0; i < rows.length; i++) {
    const p = rows[i];
    if (!useSnapshot) {
      if (!p || p.st === '已完成' || typeof p.due !== 'number' || p.due - SIM.day > 2 || p.due - SIM.day < 0) continue;
    }
    if (!SIM._flag('ms:' + p.name, 7)) continue;
    SIM.schedule({ day: p.due, min: 9 * 60, kind: 'milestone', payload: { name: p.name, dept: p.dept, lead: p.lead, due: p.due, pr: p.pr || 0 }, label: '里程碑：' + p.name });
    try { SIM._ev('hq.milestone.reminded', null, { rule: 'proj', name: p.name, due: p.due }); } catch (e) {}
  }
};
/* ---- 引擎接入：绑定门店与时钟，补跑今日开市至今的客流 ---- */
try { SIM.bind(); } catch (e) {}
