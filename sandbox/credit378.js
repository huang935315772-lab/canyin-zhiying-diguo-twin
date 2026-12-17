/* ================= 信用怎么传到钱袋子（sandbox/credit378.js）v3.78 =================
 * 跨系统完整链卡：把一笔欠款逾期怎样一步步传到老板的
 * 钱袋子摆成一条链——应付、贷款、税款哪几笔已经逾期
 * →企业信用与纳税信用眼下什么样→银行给的利率与授信
 * 条件、供应商给的账期、房东要的押金→现金能撑多少
 * 天、利息支出拆开看→老板亲手提前结清一笔货款、或给
 * 一条已履行完的公示记录提交信用修复材料→往后回看对
 * 照。链上每一步都摆机会成本与风险：提前付要占现金，
 * 拖着付省现金却可能让下一笔借款更贵、账期更短、押金
 * 更厚。投诉、预警、公示提醒只说明有人盯着这件事，不
 * 等于已经认定违法，有没有问题以核实认定为准。
 *   ① 逾期只读现账：货款应付读中央厨房应付账（未付、
 *      到期日子、逾期罚息），银行贷款读银行贷款账（状
 *      态、分期、到期日子、合同利率），经营贷读欠款台
 *      账（没写到期日子照实说），税款读待申报单与代扣
 *      待缴（两摊分开摆、不加进同一个合计，免得同一笔
 *      算两遍），信用事实读信用账原格（信贷逾期、欠
 *      税、供应商拖欠、公示记录、近三十天银行查询）。
 *      只窥视原格，绝不调会补种子的入口、绝不替别家账
 *      落键；哪本账不在场就明说暂缺，不拿零冒充、不用
 *      估算数充数。
 *   ② 信用与条件只读现账：银行眼里的信用分与等级、失
 *      信梯度、纳税信用等级照原账摆；银行利率读基本户
 *      那家行眼下的经营贷与信用贷报价，信用档位对应的
 *      利率加减与授信系数读银行现行档位表，并算清再掉
 *      一档每借一百万一年多付多少利息、授信系数变成多
 *      少——实际能借多少以银行审批为准，本卡不替银行
 *      批额度。供应商账期读供应商名册（平均几天、几家
 *      现款现货、账期比平日长短折算的价格差照现行规
 *      矩），房东押金读在谈与已签铺子的租约（押几个
 *      月、押金一共压了多少现金）；账不在场明说暂缺，
 *      不编条件。
 *   ③ 钱袋子只读现账：近三十天进出与已记的工资、税
 *      款、房租、水电、利息读流水日汇总，现金能撑多少
 *      天照平均每天净出折算（没记账的日子没算进去，话
 *      说在明处）；未来三十天已摆在桌上的到期要付（货
 *      款、贷款分期与到期本金、待缴税款）对现金够不够
 *      盖；利息拆两面看——近三十天已经记下的利息，和
 *      照眼下贷款余额与合同利率折算的每天利息，银行贷
 *      款与经营贷分开，认不出利率的那截明说暂缺。两面
 *      是同一笔钱的不同看法，不相加。
 *   ④ 亲手干预两件，都先问一句、确认了才真办：
 *      - 提前结清一笔还没到期的货款：走中央厨房原有
 *        的提前付清出口（food 科目一处出钱、早付折扣
 *        照谈下的条款真省、应付整笔销账），本卡不另扣
 *        一遍、不另造好处；已经逾期那笔不从这里付，照
 *        原来的到期扣款与罚息走。同一家供应商隔七天再
 *        提前结清下一笔，免得一口气把现金抽干。
 *      - 提交信用修复材料：只给义务已经履行完、最短公
 *        示期已经满了的公示记录办，走信用那边原有的修
 *        复申请出口，财务法务整理材料的工时从公司现金
 *        一处出（misc 科目）；材料交上去只是进审核，修
 *        不修得掉、信用分与等级变不变照审核与原账走，
 *        本卡不改分、不改等级、不撤公示。同一条记录隔
 *        三十天再提交。两件都留单号凭证，大额另过既有
 *        重大事项核对；没认出对象、条件没到、冷却没
 *        到、现金不够、核对没过，整笔不动——不扣钱、不
 *        落键、不留半张凭证。
 *   ⑤ 回看对照只读现账：近一个月与再往前一个月亲手办
 *      过几回、共出多少现金、早付省下多少；每回办时信
 *      用分、纳税等级、逾期货款多少，眼下多少，摆在一
 *      起对照，只看变化、不把变化都算到这一回头上。
 * 状态挂 GAME.state.cross.credit378（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看链条、选对象都
 * 不落键，第一次真确认办事才落键；旧档没有这一格照常
 * 打开，开局零变化。读档清洗只认白名单字段：记录须种
 * 类对、对象编号与名字样子对、金额照规矩重算对平（提
 * 前结清实付正好是货款减折扣、提前天数正好是到期日
 * 子减办理日子，修复材料工时照规矩）、单号样子对且单
 * 号里的日子与记录日子对得上、日子不在往后，重复单号
 * 只留一笔；先按日子新旧排好再留最近六十笔，公司流水
 * 里对得上凭证的先留（提前结清认 food 科目那笔提前付
 * 货款、修复材料认 misc 科目带单号那笔），原账还在场
 * 却对不上这笔的记录不留，假记录挤不掉真记录；同一家
 * 供应商、同一条记录挨得比冷却还近的后到记录不留；每
 * 个对象上回办理日子与次数一律由留下的记录现算，单独
 * 塞进来的假日子不算数、堵不了真办事。文案只写游戏世
 * 界里的事，日期一律年月日，按钮不小于 44px、带字带
 * 形，深玻璃面板浮在城市之上；行与按钮都能折行、不写
 * 死不换行，窄处也不重叠不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 dish376.js 之后、patrol 区块之
 *     前（各本账与两个办事出口都守卫读取，未拼入也不
 *     报错：读不到明说暂缺，办事会被婉拒、零副作用）。
 *     区块头尾标记见文件首尾两行；加块时同步把前一区
 *     块 dish376 的 end 改成本文件区块头，本文件区块
 *     end 写 patrol 的区块头；
 *   - 挂载：总部总览 hq.js 里 dish376Box 之后加独立容
 *     器 credit378Box，再 credit378Mount(容器) 一行（第
 *     二个参数可给整页重画回调，不给则卡内自重画）；或
 *     credit378CardHTML() 摆卡 + credit378Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 credit378Restore(存档里的
 *     cross.credit378，旧档传 undefined 清残留），与
 *     dish376Restore 同处调用，save.js 照 dish376 那一
 *     行同法加一行 credit378（函数不在场时走
 *     _saveForceSubkey 兜底）。只读看现状调
 *     credit378View()。动作入口：credit378Settle(应付
 *     编号) 先问一句、credit378Settle(应付编号, true)
 *     确认真办；credit378Repair(公示记录编号[, true])
 *     同法；或统一走 credit378Act('settle'|'repair',
 *     { payableId/publicId: 编号 }, confirmed)。
 * 函数名查重：credit378 / _credit378 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _credit378Params = {
  settleCoolDays: 7,      /* 同一家供应商隔这么久再提前结清下一笔 */
  repairCoolDays: 30,     /* 同一条公示记录隔这么久再提交修复材料 */
  windowDays: 30,         /* 近三十天进出与回看近一个月 */
  entryCap: 60,           /* 办理记录留最近这么多笔 */
  repairFeeYuan: 1500,    /* 财务法务整理信用修复材料的工时 */
  dueSoonDays: 7,         /* 一周内到期单列提醒 */
};
var _credit378SelPayId = '';    /* 卡上点选的应付，只存页面变量 */
var _credit378SelPublicId = ''; /* 卡上点选的公示记录，只存页面变量 */
var _credit378Msg = '';
var _credit378Confirm = '';     /* 先问一句时记下办哪件，只记在眼前 */

/* ---------- 小工具 ---------- */
function _credit378Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _credit378Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _credit378Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _credit378Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _credit378Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _credit378Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _credit378Pct(rate) {
  return (Math.round(rate * 10000) / 100).toFixed(2) + '%';
}
function _credit378State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _credit378IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
function _credit378OkId(v) {
  var s = String(v == null ? '' : v);
  return /^[\w-]{1,64}$/.test(s) && s !== '__proto__' &&
    s !== 'constructor' && s !== 'prototype';
}
function _credit378OkName(v) {
  var s = String(v == null ? '' : v).trim();
  return !!s && s.length <= 40 && !/[<>]/.test(s);
}
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编） */
function _credit378ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _credit378Cash() {
  var st = _credit378State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? c : null;
}
function _credit378Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _credit378Msg = msg;
  return r;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _credit378HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.credit378 &&
      typeof GAME.state.cross.credit378 === 'object' &&
      !Array.isArray(GAME.state.cross.credit378));
  } catch (e) { return false; }
}
function _credit378Blank(today) {
  var targets = {};
  try { Object.setPrototypeOf(targets, null); } catch (e) {}
  return { v: 1, seq: 0, engagedDay: today, targets: targets, entries: [] };
}
/* 下一张单号的序号：至多九位，旧记录序号顶到上限时挑
 * 一个眼下没占用的小序号，单号样子始终认得出。 */
function _credit378NextSeq(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    if (e && isFinite(e.seqNo)) used[e.seqNo] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}
/* 冷却认的对象：提前结清认供应商（没记供应商认应付本
 * 身），修复材料认公示记录本身。 */
function _credit378CoolKey(e) {
  return e.kind === 'settle'
    ? 'settle:' + (e.supId || e.targetId)
    : 'repair:' + e.targetId;
}
function _credit378CoolDays(kind) {
  return kind === 'settle'
    ? _credit378Params.settleCoolDays : _credit378Params.repairCoolDays;
}
/* 公司流水里对得上凭证的办理：修复材料认 misc 科目带
 * 单号、挂本卡编号那笔；提前结清认 food 科目、挂供应
 * 商、摘要是提前付货款那句。流水整本扫，不先截断。 */
function _credit378JournalVerified() {
  var hits = [];
  var st = _credit378State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var biz = _credit378IsObj(e.bizRef) ? e.bizRef : null;
    var day = Math.floor(_credit378Num(e.day, 0, 100000, 0));
    var amountYuan = Math.round(
      -_credit378Num(e.amountC, -10000000000000, 0, 0) / 100);
    if (memo.indexOf('信用修复材料') >= 0 && biz &&
        biz.type === 'credit378' && biz.id != null) {
      var m = /XY-(\d{8})-(\d{3,9})(?!\d)/.exec(memo);
      if (m) {
        hits.push({ kind: 'repair', docNo: m[0], day: day,
          amountYuan: amountYuan, bizId: String(biz.id), supName: '' });
      }
    } else if (memo.indexOf('提前付供应商货款') >= 0 && biz &&
        biz.type === 'kitchen') {
      var nameM = /提前付供应商货款 · (.+?)（/.exec(memo);
      hits.push({ kind: 'settle', docNo: '', day: day,
        amountYuan: amountYuan, bizId: String(biz.id == null ? '' : biz.id),
        supName: nameM ? nameM[1] : '' });
    }
  });
  return hits;
}
/* 原账里对得上这笔办理没有：提前结清认应付已付清、付
 * 清日子与实付金额对得上；修复材料认公示记录已进审核
 * 或已修复、或修复申请里有这一条。原账不在场返回
 * null，清洗时不拿它卡记录。 */
function _credit378BookMatch(e) {
  var st = _credit378State();
  if (e.kind === 'settle') {
    var list = st && st.kitchen && st.kitchen.supply
      ? st.kitchen.supply.payables : null;
    if (!Array.isArray(list)) return null;
    var hit = null;
    list.forEach(function (p) {
      if (p && String(p.id) === e.targetId) hit = p;
    });
    if (!hit) return false;
    return hit.state === '已付' &&
      Math.round(_credit378Num(hit.paidDay, 0, 100000, 0)) === e.day &&
      Math.round(_credit378Num(hit.paidAmount, 0, 1e12, -1)) === e.totalYuan &&
      Math.round(_credit378Num(hit.amount, 0, 1e12, -1)) === e.faceYuan;
  }
  var credit = st && _credit378IsObj(st.credit) ? st.credit : null;
  if (!credit || !Array.isArray(credit.public)) return null;
  var rec = null;
  credit.public.forEach(function (p) {
    if (p && String(p.id) === e.targetId) rec = p;
  });
  if (!rec) return false;
  if (rec.status === '修复审核中' || rec.status === '已修复') return true;
  return Array.isArray(credit.repairs) && credit.repairs.some(function (r) {
    return r && String(r.publicId) === e.targetId;
  });
}
/* 坏档清洗：只认白名单字段。合格记录先全筛出来再排新
 * 旧截断，前面堆多少垃圾也挤不掉真记录；重复单号在流
 * 水验真排序之后才去重，同单号优先留流水对得上的那
 * 笔。截断先保每个对象最近一笔，冷却照最近一笔算，不
 * 能让一堆旧记录把上回办理的日子挤掉、冷却提前失效。
 * 只清洗已有状态，不给旧档添格。 */
function _credit378Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _credit378Day();
  var P = _credit378Params;
  var hits = _credit378JournalVerified();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'settle' && o.kind !== 'repair') return;
      if (!_credit378OkId(o.targetId)) return;
      var targetId = String(o.targetId);
      var targetName = String(o.targetName || '').trim();
      if (!_credit378OkName(targetName)) return;
      var supId = String(o.supId || '');
      if (supId && !_credit378OkId(supId)) return;
      if (o.kind === 'repair' && supId) return;
      var faceYuan = Math.round(_credit378Num(o.faceYuan, 0, 1e12, -1));
      var discountYuan = Math.round(
        _credit378Num(o.discountYuan, 0, 1e12, -1));
      var totalYuan = Math.round(_credit378Num(o.totalYuan, 0, 1e12, -1));
      var refDay = Math.round(_credit378Num(o.refDay, 0, 100000, 0));
      var earlyDays = Math.round(_credit378Num(o.earlyDays, 0, 100000, -1));
      var day = Math.round(_credit378Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today || !(refDay >= 1)) return;
      if (o.kind === 'settle') {
        if (!(faceYuan > 0) || discountYuan < 0 ||
            discountYuan > Math.ceil(faceYuan * 0.03) ||
            totalYuan !== faceYuan - discountYuan || !(totalYuan > 0)) return;
        if (earlyDays !== refDay - day || earlyDays < 1 || earlyDays > 365) return;
      } else {
        if (faceYuan !== 0 || discountYuan !== 0 ||
            totalYuan !== P.repairFeeYuan ||
            earlyDays !== 0 || refDay > day) return;
      }
      var scoreBefore = (o.scoreBefore == null) ? null
        : Math.round(_credit378Num(o.scoreBefore, -1, 100, -1));
      if (scoreBefore != null && scoreBefore < 0) return;
      var taxGradeBefore = String(o.taxGradeBefore || '');
      if (taxGradeBefore &&
          ['A', 'B', 'C', 'D', 'M'].indexOf(taxGradeBefore) < 0) return;
      var overdueBeforeYuan = (o.overdueBeforeYuan == null) ? null
        : Math.round(_credit378Num(o.overdueBeforeYuan, -1, 1e12, -1));
      if (overdueBeforeYuan != null && overdueBeforeYuan < 0) return;
      var docNo = String(o.docNo || '');
      var m = /^XY-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _credit378Ymd(day)) return;
      entries.push({
        id: 'credit378-' + (+m[2]), docNo: docNo, kind: o.kind,
        targetId: targetId, targetName: targetName, supId: supId,
        faceYuan: faceYuan, discountYuan: discountYuan,
        totalYuan: totalYuan, refDay: refDay, earlyDays: earlyDays,
        scoreBefore: scoreBefore, taxGradeBefore: taxGradeBefore,
        overdueBeforeYuan: overdueBeforeYuan,
        day: day, basis: String(o.basis || '').slice(0, 240),
        seqNo: +m[2], verified: false,
      });
    });
  /* 公司流水一笔只认一笔记录：认领次序按记录内容定
   * 死，不靠存档里摆的先后；假记录顶着别的供应商名、
   * 别的记录编号抢不到真记录那笔流水。 */
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    var ja = JSON.stringify(a), jb = JSON.stringify(b);
    return ja < jb ? -1 : ja > jb ? 1 : 0;
  }).forEach(function (e) {
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      var match = h.kind === e.kind && h.day === e.day &&
        h.amountYuan === e.totalYuan &&
        (e.kind === 'repair'
          ? h.docNo === e.docNo && h.bizId === e.targetId
          : h.bizId === e.supId && h.supName === e.targetName);
      if (match) {
        hits.splice(i, 1);
        e.verified = true;
        break;
      }
    }
  });
  /* 原账还在场却对不上这笔、流水又对不上凭证的记录不
   * 留（应付已清掉、公示记录已撤下时认凭证留） */
  entries = entries.filter(function (e) {
    if (e.verified) return true;
    return _credit378BookMatch(e) !== false;
  });
  entries.sort(function (a, b) {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  var latestByKey = Object.create(null);
  entries.forEach(function (e) {
    var key = _credit378CoolKey(e);
    var cur = latestByKey[key];
    if (!cur || e.day > cur.day ||
        (e.day === cur.day && e.seqNo > cur.seqNo)) {
      latestByKey[key] = e;
    }
  });
  /* 每对象最近一笔先保且这部分不受上限截：对象多于上
   * 限时也不能把某家上回办理的日子挤掉、冷却提前失效；
   * 其余记录再照上限补。 */
  var kept = Object.keys(latestByKey).map(function (k) {
    return latestByKey[k];
  });
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap || kept.indexOf(e) >= 0) return;
    var clash = kept.some(function (k) {
      return _credit378CoolKey(k) === _credit378CoolKey(e) &&
        Math.abs(k.day - e.day) < _credit378CoolDays(e.kind);
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var targets = {};
  try { Object.setPrototypeOf(targets, null); } catch (e) {}
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var key = _credit378CoolKey(e);
    var rec = targets[key] ||
      (targets[key] = { key: key, lastDay: 0, count: 0 });
    rec.count++;
    if (e.day > rec.lastDay) rec.lastDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_credit378Num(st.engagedDay, 0, 100000, 0))),
    targets: targets, entries: entries,
  };
}
function _credit378Peek() {
  if (!_credit378HasState()) return null;
  try {
    var clean = _credit378Clean(GAME.state.cross.credit378);
    if (clean) GAME.state.cross.credit378 = clean;
    return clean;
  } catch (e) { return null; }
}
function _credit378Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_credit378HasState()) {
    GAME.state.cross.credit378 = _credit378Blank(_credit378Day());
  }
  return _credit378Peek();
}
/* 读档后以存档为准：传存档里的 credit378，旧档传
 * undefined 删掉残留，不串档。 */
function credit378Restore(saved) {
  if (arguments.length === 0) return _credit378Peek();
  _credit378Msg = ''; _credit378Confirm = '';
  _credit378SelPayId = ''; _credit378SelPublicId = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.credit378 =
      _credit378Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.credit378;
  }
  return _credit378Peek();
}

/* ---------- 读现账（只读，不落键、不替别家账落键） ---------- */
/* 货款应付：读中央厨房应付账原格；还没摆上桌返回 null
 * 明说暂缺。逾期、七天内到期、三十天内到期分开算。 */
function _credit378Payables(today) {
  var st = _credit378State();
  var list = st && st.kitchen && st.kitchen.supply
    ? st.kitchen.supply.payables : null;
  if (!Array.isArray(list)) return null;
  var P = _credit378Params;
  var rows = [];
  list.slice(0, 20000).forEach(function (p) {
    if (!p || typeof p !== 'object' || Array.isArray(p) ||
        p.state === '已付') return;
    var amount = Math.round(_credit378Num(p.amount, 0, 1e12, 0));
    if (!(amount > 0) || !_credit378OkId(p.id)) return;
    var lateFee = Math.max(0, Math.round(_credit378Num(p.lateFee, 0, 1e12, 0)));
    var dueDay = (typeof p.dueDay === 'number' && isFinite(p.dueDay) &&
      p.dueDay >= 1 && p.dueDay <= 100000) ? Math.floor(p.dueDay) : null;
    var supName = String(p.supName || '供应商').trim().slice(0, 40);
    rows.push({
      id: String(p.id),
      supId: _credit378OkId(p.supId) ? String(p.supId) : '',
      supName: supName || '供应商',
      nameOk: _credit378OkName(supName),
      note: String(p.note || '').trim().slice(0, 60),
      amountYuan: amount, lateFeeYuan: lateFee,
      totalYuan: amount + lateFee,
      dueDay: dueDay, dueTxt: dueDay == null ? '' : _credit378Date(dueDay),
      dueInDays: dueDay == null ? null : dueDay - today,
      state: String(p.state || '待付').slice(0, 20),
      createdDay: (typeof p.createdDay === 'number' &&
        isFinite(p.createdDay) && p.createdDay >= 1)
        ? Math.floor(p.createdDay) : null,
      overdue: String(p.state || '') === '逾期' ||
        (dueDay != null && dueDay < today),
    });
  });
  rows.sort(function (a, b) {
    var da = a.dueDay == null ? 999999 : a.dueDay;
    var db = b.dueDay == null ? 999999 : b.dueDay;
    return da !== db ? da - db : b.totalYuan - a.totalYuan;
  });
  var sum = function (f) {
    return rows.filter(f).reduce(function (n, r) { return n + r.totalYuan; }, 0);
  };
  var overdueRows = rows.filter(function (r) { return r.overdue; });
  return {
    count: rows.length, totalYuan: sum(function () { return true; }),
    lateFeeYuan: rows.reduce(function (n, r) { return n + r.lateFeeYuan; }, 0),
    overdueCount: overdueRows.length,
    overdueYuan: sum(function (r) { return r.overdue; }),
    overdueMaxDays: overdueRows.reduce(function (n, r) {
      return r.dueInDays == null ? n : Math.max(n, -r.dueInDays);
    }, 0),
    weekYuan: sum(function (r) {
      return !r.overdue && r.dueInDays != null && r.dueInDays <= P.dueSoonDays;
    }),
    monthYuan: sum(function (r) {
      return r.dueInDays != null && r.dueInDays <= P.windowDays;
    }),
    noDateCount: rows.filter(function (r) { return r.dueDay == null; }).length,
    rows: rows,
    overdueRows: overdueRows.slice(0, 6),
  };
}
function _credit378BankName(bankId) {
  try {
    if (typeof bankById === 'function') {
      var prof = bankById(bankId);
      if (prof && prof.name) return String(prof.name);
    }
  } catch (e) {}
  return '银行';
}
function _credit378LoanLabel(kind) {
  return {
    mortgage: '抵押贷款', synd: '银团贷款', acq: '并购贷款',
    green: '绿色项目贷款', payfin: '供应商付款融资',
    factor: '保理追索款', credit: '信用贷款', business: '经营贷款',
    op: '经营贷款',
  }[kind] || '银行贷款';
}
/* 贷款一处算清：银行贷款逐笔、经营贷合一笔、其余欠款
 * 单独摆。逾期认状态与分期到期日子；每天利息照余额与
 * 合同利率折算，认不出利率的那截单独记，不编。 */
function _credit378Loans(today) {
  var st = _credit378State();
  var P = _credit378Params;
  var bankList = st && _credit378IsObj(st.bank) ? st.bank.bankLoans : null;
  var bankKnown = Array.isArray(bankList);
  var rows = [];
  var bankTotal = 0, dueMonth = 0, bankDaily = 0, bankRateMissing = 0;
  var overdueCount = 0, overdueBalance = 0, overdueInstYuan = 0;
  if (bankKnown) {
    bankList.slice(0, 20000).forEach(function (ln) {
      if (!_credit378IsObj(ln) || !ln.id) return;
      if (ln.status !== 'active' && ln.status !== 'overdue') return;
      var balance = Math.round(_credit378Num(ln.balance, 0, 1e12, 0));
      if (!(balance > 0)) return;
      bankTotal += balance;
      var dueDay = (typeof ln.dueDay === 'number' && isFinite(ln.dueDay) &&
        ln.dueDay >= 1 && ln.dueDay <= 100000) ? Math.floor(ln.dueDay) : null;
      var rate = (typeof ln.rate === 'number' && isFinite(ln.rate) &&
        ln.rate > 0 && ln.rate <= 1) ? ln.rate : null;
      if (rate == null) bankRateMissing += balance;
      else bankDaily += balance * rate / 365;
      var instMonth = 0, hasSchedule = false, instOverdue = 0;
      if (Array.isArray(ln.schedule)) {
        ln.schedule.slice(0, 1000).forEach(function (inst) {
          if (!_credit378IsObj(inst) ||
              (inst.status !== '待付' && inst.status !== '逾期')) return;
          var amt = Math.round(_credit378Num(inst.amt, 0, 1e12, 0));
          var idue = (typeof inst.dueDay === 'number' && isFinite(inst.dueDay))
            ? Math.floor(inst.dueDay) : null;
          if (!(amt > 0) || idue == null) return;
          hasSchedule = true;
          if (idue <= today + P.windowDays) instMonth += amt;
          if (inst.status === '逾期' || idue < today) instOverdue += amt;
        });
      }
      var rowDueMonth = hasSchedule ? instMonth
        : (dueDay != null && dueDay <= today + P.windowDays ? balance : 0);
      dueMonth += rowDueMonth;
      var overdue = ln.status === 'overdue' ||
        (dueDay != null && dueDay < today) || instOverdue > 0;
      if (overdue) {
        overdueCount++;
        overdueBalance += balance;
        overdueInstYuan += instOverdue;
      }
      rows.push({
        loanId: String(ln.id), source: 'bank',
        label: _credit378BankName(ln.bankId) +
          _credit378LoanLabel(String(ln.kind || '')),
        balanceYuan: balance,
        ratePct: rate == null ? null : Math.round(rate * 10000) / 100,
        dueDay: dueDay, dueTxt: dueDay == null ? '' : _credit378Date(dueDay),
        overdue: overdue, overdueInstYuan: instOverdue,
        dueMonthYuan: rowDueMonth,
      });
    });
  }
  var opList = st && st.money ? st.money.loans : null;
  var opKnown = Array.isArray(opList);
  var opTotal = 0, opCount = 0, opDaily = 0, opRateMissing = 0;
  if (opKnown) {
    opList.slice(0, 20000).forEach(function (ln) {
      if (!_credit378IsObj(ln) || ln.kind !== 'op385') return;
      var balance = Math.round(_credit378Num(ln.balance, 0, 1e12, 0));
      if (!(balance > 0)) return;
      opTotal += balance; opCount++;
      if (typeof ln.rate === 'number' && isFinite(ln.rate) &&
          ln.rate > 0 && ln.rate <= 1) {
        opDaily += balance * ln.rate / 365;
      } else opRateMissing += balance;
    });
  }
  var loanTotal = st && st.money && typeof st.money.loan === 'number' &&
    isFinite(st.money.loan) ? Math.round(st.money.loan) : null;
  var otherYuan = (loanTotal == null || !bankKnown || !opKnown)
    ? null : loanTotal - bankTotal - opTotal;
  return {
    rows: rows, bankKnown: bankKnown, opKnown: opKnown,
    bankTotalYuan: bankKnown ? bankTotal : null,
    opTotalYuan: opKnown ? opTotal : null, opCount: opCount,
    loanTotalYuan: loanTotal,
    otherYuan: otherYuan != null && otherYuan > 0 ? otherYuan : 0,
    otherMismatch: otherYuan != null && otherYuan < 0,
    overdueCount: overdueCount, overdueBalanceYuan: overdueBalance,
    overdueInstYuan: overdueInstYuan,
    dueMonthYuan: dueMonth,
    bankDailyInterestYuan: bankKnown ? Math.round(bankDaily) : null,
    opDailyInterestYuan: opKnown ? Math.round(opDaily) : null,
    rateMissingYuan: bankRateMissing + opRateMissing +
      (otherYuan != null && otherYuan > 0 ? otherYuan : 0),
  };
}
/* 税款：待申报单读财务现账，代扣待缴读资本账，两摊分
 * 开摆、不相加。哪摊不在场明说暂缺。 */
function _credit378Tax(today) {
  var tx = null;
  try {
    tx = (typeof SIM !== 'undefined' && SIM && _credit378IsObj(SIM.tax))
      ? SIM.tax : null;
  } catch (e) { tx = null; }
  var pendingKnown = !!(tx && Array.isArray(tx.pendingReturns));
  var rows = [];
  if (pendingKnown) {
    var seen = Object.create(null);
    tx.pendingReturns.slice(0, 200).forEach(function (r) {
      if (!_credit378IsObj(r) || !_credit378OkId(r.id) ||
          seen[String(r.id)]) return;
      if (typeof r.taxDue !== 'number' || !isFinite(r.taxDue)) return;
      seen[String(r.id)] = true;
      var dueDay = (typeof r.dueDay === 'number' && isFinite(r.dueDay))
        ? Math.round(r.dueDay) : null;
      rows.push({
        id: String(r.id),
        title: String(r.title || '税款申报').trim().slice(0, 24),
        period: String(r.period || '').trim().slice(0, 24),
        taxDueYuan: Math.max(0, Math.round(r.taxDue)),
        dueDay: dueDay, dueTxt: dueDay == null ? '' : _credit378Date(dueDay),
        overdue: String(r.status || '') === '逾期' ||
          (dueDay != null && dueDay < today),
      });
    });
    rows.sort(function (a, b) {
      var da = a.dueDay == null ? 999999 : a.dueDay;
      var db = b.dueDay == null ? 999999 : b.dueDay;
      return da !== db ? da - db : b.taxDueYuan - a.taxDueYuan;
    });
  }
  var st = _credit378State();
  var cap = st && _credit378IsObj(st.capital) ? st.capital : null;
  var withholdingYuan = cap && typeof cap.taxPayableC === 'number' &&
    isFinite(cap.taxPayableC)
    ? Math.max(0, Math.round(cap.taxPayableC / 100)) : null;
  var sum = function (f) {
    return rows.filter(f).reduce(function (n, r) { return n + r.taxDueYuan; }, 0);
  };
  return {
    pendingKnown: pendingKnown, rows: rows.slice(0, 6),
    pendingCount: rows.length,
    pendingYuan: pendingKnown ? sum(function () { return true; }) : null,
    overdueCount: rows.filter(function (r) { return r.overdue; }).length,
    overdueYuan: pendingKnown ? sum(function (r) { return r.overdue; }) : null,
    monthYuan: pendingKnown ? sum(function (r) {
      return r.dueDay != null && r.dueDay <= today + _credit378Params.windowDays;
    }) : null,
    withholdingYuan: withholdingYuan,
  };
}
/* 信用账原格窥视：失信梯度、纳税等级、事实流水计数、
 * 公示记录、银行查询。绝不调信用那边的入口，免得看卡
 * 顺手给它落种子。 */
function _credit378CreditBook(today) {
  var st = _credit378State();
  var credit = st && _credit378IsObj(st.credit) ? st.credit : null;
  if (!credit) return null;
  var tierNames = ['正常', '关注', '不良', '严重失信'];
  var tier = (typeof credit.tier === 'number' && isFinite(credit.tier))
    ? Math.max(0, Math.min(3, Math.round(credit.tier))) : null;
  var tg = _credit378IsObj(credit.taxGrade) ? credit.taxGrade : null;
  var grade = tg && ['A', 'B', 'C', 'D', 'M'].indexOf(String(tg.grade || '')) >= 0
    ? String(tg.grade) : null;
  var counts = {
    loanOverdue: 0, loanRoll: 0, taxOverdue: 0, taxArrears: 0,
    taxPenalty: 0, supplierLate: 0,
  };
  var arrearsOpen = Object.create(null);
  var ledgerKnown = Array.isArray(credit.ledger);
  if (ledgerKnown) {
    credit.ledger.slice(0, 5000).forEach(function (e) {
      if (!_credit378IsObj(e)) return;
      var day = Math.round(_credit378Num(e.day, 0, 100000, 0));
      var recent = day >= 1 && day <= today && today - day <= 365;
      if (e.cat === '信贷' && e.kind === '逾期' && recent) counts.loanOverdue++;
      if (e.cat === '信贷' && e.kind === '利息滚本' && recent) counts.loanRoll++;
      if (e.cat === '纳税' &&
          (e.kind === '逾期申报' || e.kind === '逾期缴纳') && recent) {
        counts.taxOverdue++;
      }
      if (e.cat === '纳税' && e.kind === '税务处罚' && recent) {
        counts.taxPenalty++;
      }
      if (e.cat === '供应商' && e.kind === '拖欠' && recent) {
        counts.supplierLate++;
      }
      if (e.cat === '纳税' && e.kind === '欠税发生') {
        arrearsOpen[String(e.ref || '')] =
          Math.max(0, Math.round(_credit378Num(e.amount, 0, 1e12, 0)));
        if (recent) counts.taxArrears++;
      }
      if (e.cat === '纳税' && e.kind === '欠税缴清') {
        delete arrearsOpen[String(e.ref || '')];
      }
    });
  }
  var arrearsRefs = Object.keys(arrearsOpen);
  var publicRows = [];
  var publicKnown = Array.isArray(credit.public);
  if (publicKnown) {
    credit.public.slice(0, 500).forEach(function (p) {
      if (!_credit378IsObj(p) || !_credit378OkId(p.id)) return;
      var title = String(p.title || p.kind || '公示记录').trim().slice(0, 40);
      var publicUntil = (typeof p.publicUntil === 'number' &&
        isFinite(p.publicUntil)) ? Math.floor(p.publicUntil) : null;
      var inReview = Array.isArray(credit.repairs) &&
        credit.repairs.some(function (r) {
          return r && String(r.publicId) === String(p.id) &&
            r.status === '审核中';
        });
      publicRows.push({
        id: String(p.id), kind: String(p.kind || '').slice(0, 20),
        title: title || '公示记录', nameOk: _credit378OkName(title),
        status: String(p.status || '').slice(0, 20),
        fulfilled: p.status === '已履行' || !!p.fulfilled,
        publicUntil: publicUntil,
        publicUntilTxt: publicUntil == null ? '' : _credit378Date(publicUntil),
        inReview: inReview,
        eligible: (p.status === '已履行' || !!p.fulfilled) &&
          publicUntil != null && today >= publicUntil && !inReview &&
          p.status !== '修复审核中' && p.status !== '已修复',
      });
    });
  }
  var hard30 = null;
  if (Array.isArray(credit.inquiries)) {
    hard30 = credit.inquiries.filter(function (q) {
      return _credit378IsObj(q) && q.hard &&
        typeof q.day === 'number' && q.day <= today &&
        today - q.day <= 30;
    }).length;
  }
  return {
    tier: tier, tierLabel: tier == null ? '' : tierNames[tier],
    taxGrade: grade,
    taxGradeSinceTxt: tg && typeof tg.sinceDay === 'number' &&
      tg.sinceDay >= 1 && tg.sinceDay <= today
      ? _credit378Date(Math.round(tg.sinceDay)) : '',
    nextEvalTxt: tg && typeof tg.nextEvalDay === 'number' && tg.nextEvalDay >= 1
      ? _credit378Date(Math.round(tg.nextEvalDay)) : '',
    ledgerKnown: ledgerKnown, counts: counts,
    arrearsOpenCount: ledgerKnown ? arrearsRefs.length : null,
    arrearsOpenYuan: ledgerKnown ? arrearsRefs.reduce(function (n, k) {
      return n + arrearsOpen[k];
    }, 0) : null,
    publicKnown: publicKnown, publicRows: publicRows,
    publicActiveCount: publicRows.filter(function (p) {
      return p.status === '修复审核中' ||
        (p.status === '公示中' &&
         (p.publicUntil == null || p.publicUntil > today));
    }).length,
    hardInquiries30: hard30,
  };
}
/* 银行眼里的信用与眼下报价：分数等级、基本户报价、档
 * 位表对应的利率加减与授信系数、再掉一档的代价。只窥
 * 视原格与现行档位表，不调会重算落键的入口。 */
function _credit378BankBook() {
  var st = _credit378State();
  var bank = st && _credit378IsObj(st.bank) ? st.bank : null;
  if (!bank) return null;
  var credit = _credit378IsObj(bank.credit) ? bank.credit : null;
  var score = credit && typeof credit.score === 'number' &&
    isFinite(credit.score)
    ? Math.max(0, Math.min(100, Math.round(credit.score))) : null;
  var grade = credit && credit.grade
    ? String(credit.grade).slice(0, 4) : '';
  var factors = credit && _credit378IsObj(credit.factors)
    ? credit.factors : null;
  var mainBankId = typeof bank.mainBankId === 'string' ? bank.mainBankId : '';
  var quote = null;
  if (bank.market && _credit378IsObj(bank.market.quotes) && mainBankId) {
    quote = _credit378IsObj(bank.market.quotes[mainBankId])
      ? bank.market.quotes[mainBankId] : null;
  }
  var rateOf = function (v) {
    return (typeof v === 'number' && isFinite(v) && v > 0 && v <= 1)
      ? v : null;
  };
  var loanOpRate = quote ? rateOf(quote.loanOp) : null;
  var loanCreditRate = quote ? rateOf(quote.loanCredit) : null;
  var lprY1 = bank.lpr && typeof bank.lpr.y1 === 'number' &&
    isFinite(bank.lpr.y1) && bank.lpr.y1 > 0 ? bank.lpr.y1 : null;
  var capYuan = null;
  try {
    if (typeof bankById === 'function' && mainBankId) {
      var prof = bankById(mainBankId);
      if (prof && typeof prof.cap === 'number' && prof.cap > 0) {
        capYuan = Math.round(prof.cap);
      }
    }
  } catch (e) {}
  var tierNow = null, tierWorse = null;
  try {
    if (score != null && typeof BANK_PARAMS !== 'undefined' &&
        BANK_PARAMS && Array.isArray(BANK_PARAMS.creditTiers)) {
      var tiers = BANK_PARAMS.creditTiers.filter(function (t) {
        return _credit378IsObj(t) && typeof t.min === 'number' &&
          typeof t.adjBp === 'number' && typeof t.coeff === 'number';
      });
      tiers.forEach(function (t, i) {
        if (!tierNow && score >= t.min) {
          tierNow = { label: String(t.label || ''), min: t.min,
            adjBp: Math.round(t.adjBp), coeff: t.coeff };
          var w = tiers[i + 1];
          if (w) {
            tierWorse = { label: String(w.label || ''), min: w.min,
              adjBp: Math.round(w.adjBp), coeff: w.coeff };
          }
        }
      });
    }
  } catch (e) {}
  return {
    score: score, grade: grade,
    factors: factors ? {
      repay: _credit378ReadNum(factors.repay, 100),
      tax: _credit378ReadNum(factors.tax, 100),
      flow: _credit378ReadNum(factors.flow, 100),
      scale: _credit378ReadNum(factors.scale, 100),
    } : null,
    mainBankId: mainBankId,
    mainBankName: mainBankId ? _credit378BankName(mainBankId) : '',
    loanOpRatePct: loanOpRate == null ? null
      : Math.round(loanOpRate * 10000) / 100,
    loanCreditRatePct: loanCreditRate == null ? null
      : Math.round(loanCreditRate * 10000) / 100,
    lprY1Pct: lprY1 == null ? null : Math.round(lprY1 * 10000) / 100,
    spreadBp: loanOpRate != null && lprY1 != null
      ? Math.round((loanOpRate - lprY1) * 10000) : null,
    capYuan: capYuan, tierNow: tierNow, tierWorse: tierWorse,
    /* 每借一百万、一年利息里信用档位占多少；再掉一档
     * 多付多少，照档位表折算，不替银行批额度。 */
    adjPerMillionYuan: tierNow
      ? Math.round(1000000 * tierNow.adjBp / 10000) : null,
    worseExtraPerMillionYuan: tierNow && tierWorse
      ? Math.round(1000000 * (tierWorse.adjBp - tierNow.adjBp) / 10000)
      : null,
  };
}
/* 供应商账期：名册原格窥视。平均账期、现款现货几家、
 * 谈下早付折扣几家；账期比平日长短折算的价格差照中央
 * 厨房现行规矩读，规矩不在场只摆天数不折算。 */
function _credit378SupplierBook() {
  var st = _credit378State();
  var list = st && st.kitchen && Array.isArray(st.kitchen.suppliers)
    ? st.kitchen.suppliers : null;
  if (!list || !list.length) return null;
  var rows = [];
  list.slice(0, 200).forEach(function (s) {
    if (!_credit378IsObj(s) || typeof s.termsDays !== 'number' ||
        !isFinite(s.termsDays)) return;
    rows.push({
      id: _credit378OkId(s.id) ? String(s.id) : '',
      name: String(s.name || '供应商').trim().slice(0, 40),
      termsDays: Math.max(0, Math.min(365, Math.round(s.termsDays))),
      earlyPay: !!(_credit378IsObj(s.earlyPay) && s.earlyPay.rate > 0),
    });
  });
  if (!rows.length) return null;
  var avg = rows.reduce(function (n, r) { return n + r.termsDays; }, 0) /
    rows.length;
  var baseDays = null, pricePerDay = null;
  try {
    if (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
        KITCHEN_PARAMS.supply) {
      if (typeof KITCHEN_PARAMS.supply.baseTermsDays === 'number') {
        baseDays = KITCHEN_PARAMS.supply.baseTermsDays;
      }
      if (typeof KITCHEN_PARAMS.supply.termsPricePerDay === 'number') {
        pricePerDay = KITCHEN_PARAMS.supply.termsPricePerDay;
      }
    }
  } catch (e) {}
  return {
    count: rows.length, rows: rows,
    avgTermsDays: Math.round(avg * 10) / 10,
    minTermsDays: Math.min.apply(null, rows.map(function (r) {
      return r.termsDays;
    })),
    maxTermsDays: Math.max.apply(null, rows.map(function (r) {
      return r.termsDays;
    })),
    cashCount: rows.filter(function (r) { return r.termsDays === 0; }).length,
    earlyPayCount: rows.filter(function (r) { return r.earlyPay; }).length,
    baseTermsDays: baseDays,
    priceDiffPct: baseDays != null && pricePerDay != null
      ? Math.round((avg - baseDays) * pricePerDay * 10000) / 100 : null,
  };
}
/* 房东押金：已签铺子押几个月、押金压了多少现金，在谈
 * 铺子对方开的押金条件。只窥视拓展台账原格。 */
function _credit378LandlordBook() {
  var st = _credit378State();
  var prep = st && st.cross && _credit378IsObj(st.cross)
    ? st.cross.expPrep : null;
  if (!_credit378IsObj(prep) || !Array.isArray(prep.projects)) return null;
  var signed = [], preview = [];
  prep.projects.slice(0, 200).forEach(function (p) {
    if (!_credit378IsObj(p) || p.stage === '已放弃') return;
    var rent = _credit378ReadNum(p.rentMonthly, 10000000);
    if (_credit378IsObj(p.lease) &&
        typeof p.lease.depositMonths === 'number' &&
        isFinite(p.lease.depositMonths)) {
      signed.push({
        depositMonths: Math.max(0, Math.min(12,
          Math.round(p.lease.depositMonths))),
        rentMonthlyYuan: rent == null ? null : Math.round(rent),
        depositPaidYuan: _credit378ReadNum(p.depositPaid, 1e12) == null
          ? null : Math.round(p.depositPaid),
      });
    } else if (_credit378IsObj(p.leasePreview) &&
        typeof p.leasePreview.depositMonths === 'number' &&
        isFinite(p.leasePreview.depositMonths)) {
      preview.push({
        depositMonths: Math.max(0, Math.min(12,
          Math.round(p.leasePreview.depositMonths))),
        rentMonthlyYuan: rent == null ? null : Math.round(rent),
      });
    }
  });
  var avgOf = function (rows) {
    return rows.length
      ? Math.round(rows.reduce(function (n, r) {
          return n + r.depositMonths;
        }, 0) / rows.length * 10) / 10
      : null;
  };
  var paidKnown = signed.filter(function (r) {
    return r.depositPaidYuan != null;
  });
  return {
    signedCount: signed.length, previewCount: preview.length,
    signedAvgMonths: avgOf(signed), previewAvgMonths: avgOf(preview),
    depositPaidYuan: paidKnown.length
      ? paidKnown.reduce(function (n, r) { return n + r.depositPaidYuan; }, 0)
      : null,
    /* 在谈铺子若多押一个月，要多压多少现金，照月租折算 */
    previewExtraMonthYuan: preview.reduce(function (n, r) {
      return n + (r.rentMonthlyYuan || 0);
    }, 0) || null,
  };
}
/* 近三十天已记进出：读流水日汇总；账还没摆上桌返回
 * null 明说暂缺，本卡不替它落种子。 */
function _credit378Flow(today) {
  var st = _credit378State();
  var jd = st && st.money ? st.money.journalDaily : null;
  if (!_credit378IsObj(jd)) return null;
  var P = _credit378Params;
  var inC = 0, outC = 0, recordedDays = 0;
  var rigidC = { labor: 0, tax: 0, rent: 0, util: 0, interest: 0 };
  Object.keys(jd).slice(0, 20000).forEach(function (k) {
    var day = +k;
    if (!isFinite(day) || day <= today - P.windowDays || day > today) return;
    var rec = jd[k];
    if (!_credit378IsObj(rec)) return;
    recordedDays++;
    inC += Math.round(_credit378Num(rec.inC, 0, 1e14, 0));
    outC += Math.round(_credit378Num(rec.outC, 0, 1e14, 0));
    var ba = _credit378IsObj(rec.byAcct) ? rec.byAcct : {};
    Object.keys(rigidC).forEach(function (acct) {
      var v = ba[acct];
      if (typeof v === 'number' && isFinite(v)) {
        rigidC[acct] += Math.max(0, Math.round(-v));
      } else if (_credit378IsObj(v)) {
        rigidC[acct] += Math.round(_credit378Num(v.outC, 0, 1e14, 0));
      }
    });
  });
  var rigid = {};
  Object.keys(rigidC).forEach(function (acct) {
    rigid[acct] = Math.round(rigidC[acct] / 100);
  });
  return {
    recordedDays: recordedDays,
    inYuan: Math.round(inC / 100), outYuan: Math.round(outC / 100),
    netYuan: Math.round((inC - outC) / 100), rigid: rigid,
  };
}

/* ---------- 亲手干预的账：能不能办、为什么不能 ---------- */
/* 提前结清报价照中央厨房现行规矩只读折算：谈下早付折
 * 扣、且在下单起窗口内付的才打折，折扣封顶照现行规
 * 矩。只窥视应付与供应商原格，绝不调会补种子的报价入
 * 口，免得看卡顺手给中央厨房落键；真付时走原有出口，
 * 实付与折扣照出口回话落记录。 */
function _credit378SettleQuote(row, today) {
  if (!row || typeof kitchenPayPayableEarly !== 'function') return null;
  var st = _credit378State();
  var sup = null;
  if (st && st.kitchen && Array.isArray(st.kitchen.suppliers) && row.supId) {
    st.kitchen.suppliers.forEach(function (s) {
      if (_credit378IsObj(s) && String(s.id) === row.supId) sup = s;
    });
  }
  var terms = sup && _credit378IsObj(sup.earlyPay) &&
    typeof sup.earlyPay.rate === 'number' && sup.earlyPay.rate > 0
    ? sup.earlyPay : null;
  var rateCap = 0.025, baseTermsDays = 38, windowDef = 10;
  var partnerBonus = [0, 7, 14];
  try {
    if (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
        KITCHEN_PARAMS.supply) {
      if (KITCHEN_PARAMS.supply.earlyPay &&
          typeof KITCHEN_PARAMS.supply.earlyPay.rateCap === 'number') {
        rateCap = KITCHEN_PARAMS.supply.earlyPay.rateCap;
      }
      if (KITCHEN_PARAMS.supply.earlyPay &&
          typeof KITCHEN_PARAMS.supply.earlyPay.windowDays === 'number' &&
          KITCHEN_PARAMS.supply.earlyPay.windowDays > 0) {
        windowDef = KITCHEN_PARAMS.supply.earlyPay.windowDays;
      }
      if (typeof KITCHEN_PARAMS.supply.baseTermsDays === 'number') {
        baseTermsDays = KITCHEN_PARAMS.supply.baseTermsDays;
      }
      if (KITCHEN_PARAMS.supply.partner &&
          Array.isArray(KITCHEN_PARAMS.supply.partner.termsBonus)) {
        partnerBonus = KITCHEN_PARAMS.supply.partner.termsBonus;
      }
    }
  } catch (e) {}
  /* 报价口径与原出口一致：没记下单日的老应付，照这家
   * 眼下的实际账期倒推——等级账期加合作加天，现款现
   * 货不加；窗口天数也照现行规矩，不自己另定一份。 */
  var effTerms = null;
  if (sup) {
    effTerms = sup.termsDays === 0 ? 0
      : Math.max(1, (typeof sup.termsDays === 'number' &&
          isFinite(sup.termsDays) ? sup.termsDays : 0) +
          (partnerBonus[sup.partnerLevel || 0] || 0));
  }
  var createdDay = row.createdDay != null ? row.createdDay
    : (row.dueDay != null
      ? row.dueDay - (sup ? Math.max(1, effTerms) : baseTermsDays)
      : null);
  var windowDays = terms && typeof terms.windowDays === 'number' &&
    terms.windowDays > 0 ? terms.windowDays : windowDef;
  var inWindow = !!terms && createdDay != null &&
    today - createdDay <= windowDays &&
    row.dueDay != null && today < row.dueDay;
  var rate = inWindow ? Math.min(terms.rate, rateCap) : 0;
  var discount = Math.round(row.amountYuan * rate);
  return {
    payAmountYuan: row.amountYuan - discount, discountYuan: discount,
    amountYuan: row.amountYuan,
    canPay: row.state === '待付' && row.dueDay != null && today < row.dueDay,
  };
}
/* 中央厨房原出口（或银行入口）先给这家提前付过，也算
 * 同一回：冷却两边共用，换个入口不能再提前结清一笔。
 * 只窥应付原格里已付且确实提前付的那几笔。 */
function _credit378KitchenEarlyDay(supId, today) {
  var last = 0;
  if (!supId) return last;
  try {
    var st = _credit378State();
    var payables = st && st.kitchen && st.kitchen.supply &&
      Array.isArray(st.kitchen.supply.payables)
      ? st.kitchen.supply.payables : [];
    payables.forEach(function (x) {
      if (!_credit378IsObj(x) || String(x.supId) !== String(supId)) return;
      if (x.state !== '已付') return;
      var paidDay = Math.round(+x.paidDay || 0);
      if (!(paidDay >= 1) || paidDay > today) return;
      var early = (+x.earlyDays > 0) ||
        (typeof x.dueDay === 'number' && paidDay < x.dueDay);
      if (early && paidDay > last) last = paidDay;
    });
    var ledger = st && st.kitchen && Array.isArray(st.kitchen.ledger)
      ? st.kitchen.ledger : [];
    ledger.forEach(function (x) {
      if (!_credit378IsObj(x) || x.kind !== '提前付货款') return;
      if (String(x.supplierId) !== String(supId)) return;
      var day = Math.round(+x.day || 0);
      if (day >= 1 && day <= today && day > last) last = day;
    });
  } catch (e) {}
  return last;
}
function _credit378CoolRec(st, key) {
  var rec = st && st.targets ? st.targets[key] : null;
  return rec && rec.lastDay
    ? { lastDay: rec.lastDay, count: rec.count } : null;
}
function _credit378SettleStep(row, today, cash, st) {
  var quote = row ? _credit378SettleQuote(row, today) : null;
  var key = row ? 'settle:' + (row.supId || row.id) : '';
  var rec = _credit378CoolRec(st, key);
  var kitchenDay = row ? _credit378KitchenEarlyDay(row.supId, today) : 0;
  if (kitchenDay && (!rec || kitchenDay > rec.lastDay)) {
    rec = { lastDay: kitchenDay, count: rec ? rec.count : 0 };
  }
  var coolDays = _credit378Params.settleCoolDays;
  try {
    if (typeof KITCHEN_PARAMS !== 'undefined' && KITCHEN_PARAMS &&
        KITCHEN_PARAMS.supply && KITCHEN_PARAMS.supply.earlyPay &&
        typeof KITCHEN_PARAMS.supply.earlyPay.coolDays === 'number' &&
        KITCHEN_PARAMS.supply.earlyPay.coolDays > 0) {
      coolDays = KITCHEN_PARAMS.supply.earlyPay.coolDays;
    }
  } catch (e) {}
  var nextDay = rec ? rec.lastDay + coolDays : 0;
  var why = '';
  if (!row) why = '没认出这笔货款，先从还没到期的应付里选一笔';
  else if (!row.nameOk) {
    why = '这家供应商的名字暂缺，先把应付账记细了再付';
  } else if (row.overdue) {
    why = '这笔已经逾期，照原来的到期扣款与罚息走，不从提前结清这里付；先把逾期清掉的路走通';
  } else if (row.dueDay == null) {
    why = '这笔认不出到期日子，先把应付账记细了再付，免得闭着眼睛提前';
  } else if (!quote || !quote.canPay ||
      quote.amountYuan !== row.amountYuan) {
    why = '提前付清的门还没开，或这笔的报价对不上，先不付';
  } else if (row.dueDay - today > 365 ||
      quote.discountYuan > Math.ceil(row.amountYuan * 0.03)) {
    /* 入口预检与清洗同规则：提前一年多、折扣大得离谱
     * 的账，付了记录也留不下、冷却设不上，先把应付账
     * 核对清楚再付，免得钱出了还能连点。 */
    why = '这笔货款的到期日子离眼下太远，像是记错了，先把应付账核对清楚再付';
  } else if (nextDay > today) {
    why = '上回' + _credit378Date(rec.lastDay) + '刚给这家提前结清过，' +
      _credit378Date(nextDay) + '之后再结清下一笔，现金先留着周转';
  } else if (cash == null) why = '公司现金的账还没对上，先不付';
  else if (cash < quote.payAmountYuan) {
    why = '提前结清这笔要出 ' + _credit378Money(quote.payAmountYuan) +
      '，公司现金只有 ' + _credit378Money(cash) + '，还差 ' +
      _credit378Money(quote.payAmountYuan - cash);
  }
  return {
    payableId: row ? row.id : '',
    faceYuan: row ? row.amountYuan : 0,
    discountYuan: quote ? quote.discountYuan : 0,
    totalYuan: quote ? quote.payAmountYuan : 0,
    earlyDays: row && row.dueDay != null ? row.dueDay - today : 0,
    lastDay: rec ? rec.lastDay : 0,
    lastTxt: rec ? _credit378Date(rec.lastDay) : '',
    nextDay: nextDay,
    nextTxt: nextDay > today ? _credit378Date(nextDay) : '',
    canSettle: !why, why: why || '现在就可以提前结清',
  };
}
function _credit378RepairStep(row, today, cash, st) {
  var P = _credit378Params;
  var rec = row ? _credit378CoolRec(st, 'repair:' + row.id) : null;
  var nextDay = rec ? rec.lastDay + P.repairCoolDays : 0;
  var why = '';
  if (!row) why = '没认出这条公示记录，先从公示记录里选一条';
  else if (!row.nameOk) why = '这条记录的名字暂缺，先把账记细了再提交';
  else if (row.status === '已修复') why = '这条已经修复完了，不用再提交材料';
  else if (row.inReview || row.status === '修复审核中') {
    why = '这条的修复材料已经在审核中，等审核结果出来再说';
  } else if (!row.fulfilled) {
    why = '这条的义务还没履行完，先把该办的办完、该缴的缴清，再谈修复';
  } else if (row.publicUntil == null) {
    why = '这条认不出公示到哪天，先把账记细了再提交';
  } else if (today < row.publicUntil) {
    why = '最短公示期还没满，' + row.publicUntilTxt +
      '之后才能提交修复材料，急也急不来';
  } else if (typeof creditApplyRepair !== 'function') {
    why = '提交修复材料的门还没开，先不办';
  } else if (nextDay > today) {
    why = '上回' + _credit378Date(rec.lastDay) + '刚提交过材料，' +
      _credit378Date(nextDay) + '之后再提交';
  } else if (cash == null) why = '公司现金的账还没对上，先不办';
  else if (cash < P.repairFeeYuan) {
    why = '整理修复材料要花 ' + _credit378Money(P.repairFeeYuan) +
      '，公司现金只有 ' + _credit378Money(cash) + '，还差 ' +
      _credit378Money(P.repairFeeYuan - cash);
  }
  return {
    publicId: row ? row.id : '', totalYuan: P.repairFeeYuan,
    lastDay: rec ? rec.lastDay : 0,
    lastTxt: rec ? _credit378Date(rec.lastDay) : '',
    nextDay: nextDay,
    nextTxt: nextDay > today ? _credit378Date(nextDay) : '',
    canRepair: !why, why: why || '现在就可以提交修复材料',
  };
}

/* ---------- 回看对照 ---------- */
function _credit378EntryView(e, now) {
  var head = e.kind === 'settle'
    ? _credit378Date(e.day) + '提前结清了欠「' + e.targetName +
      '」的货款（单号 ' + e.docNo + '），货款 ' +
      _credit378Money(e.faceYuan) +
      (e.discountYuan > 0
        ? '、早付折扣省 ' + _credit378Money(e.discountYuan) : '') +
      '，实付 ' + _credit378Money(e.totalYuan) + '，比到期早 ' +
      e.earlyDays + ' 天'
    : _credit378Date(e.day) + '给「' + e.targetName +
      '」提交了信用修复材料（单号 ' + e.docNo + '），整理材料花了 ' +
      _credit378Money(e.totalYuan);
  var before = [];
  if (e.scoreBefore != null) before.push('信用分 ' + e.scoreBefore);
  if (e.taxGradeBefore) before.push('纳税信用 ' + e.taxGradeBefore + ' 级');
  if (e.overdueBeforeYuan != null) {
    before.push('逾期货款 ' + _credit378Money(e.overdueBeforeYuan));
  }
  var text = head + (before.length ? '；办时' + before.join('、') : '');
  var nowParts = [];
  if (now.score != null) nowParts.push('信用分 ' + now.score);
  if (now.taxGrade) nowParts.push('纳税信用 ' + now.taxGrade + ' 级');
  if (now.overdueYuan != null) {
    nowParts.push('逾期货款 ' + _credit378Money(now.overdueYuan));
  }
  text += nowParts.length
    ? '，眼下' + nowParts.join('、') +
      '。变化只对照，不都算到这一回头上。'
    : '；眼下的账暂缺，变化先对照不了。';
  return {
    docNo: e.docNo, kind: e.kind, targetId: e.targetId,
    targetName: e.targetName, faceYuan: e.faceYuan,
    discountYuan: e.discountYuan, totalYuan: e.totalYuan,
    earlyDays: e.earlyDays, day: e.day, dateTxt: _credit378Date(e.day),
    scoreBefore: e.scoreBefore, taxGradeBefore: e.taxGradeBefore,
    overdueBeforeYuan: e.overdueBeforeYuan, text: text,
  };
}
function _credit378Review(st, now, today) {
  var P = _credit378Params;
  var history = st ? st.entries.map(function (e) {
    return _credit378EntryView(e, now);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = history.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      totalYuan: rows.reduce(function (n, e) { return n + e.totalYuan; }, 0),
      discountYuan: rows.reduce(function (n, e) {
        return n + e.discountYuan;
      }, 0),
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var text = recent.count
    ? '近一个月亲手办过' + recent.count + '回，共出现金 ' +
      _credit378Money(recent.totalYuan) +
      (recent.discountYuan > 0
        ? '，早付折扣一共省 ' + _credit378Money(recent.discountYuan) : '') +
      '；再往前一个月办过' + earlier.count + '回，共出现金 ' +
      _credit378Money(earlier.totalYuan) +
      '。每回办时信用什么样、眼下什么样都在下面对照。'
    : '近一个月还没亲手提前结清货款、也没提交过修复材料' +
      (earlier.count
        ? '；再往前一个月办过' + earlier.count + '回，共出现金 ' +
          _credit378Money(earlier.totalYuan) + '。'
        : '；链上哪一环最紧，就先动哪一环。');
  return { recent: recent, earlier: earlier, text: text, history: history };
}

/* ---------- 只读现状：整条链摆清 ---------- */
function credit378View() {
  var P = _credit378Params;
  var today = _credit378Day();
  var cash = _credit378Cash();
  var st = _credit378Peek();
  var pay = _credit378Payables(today);
  var loans = _credit378Loans(today);
  var tax = _credit378Tax(today);
  var credit = _credit378CreditBook(today);
  var bank = _credit378BankBook();
  var supplier = _credit378SupplierBook();
  var landlord = _credit378LandlordBook();
  var flow = _credit378Flow(today);
  var missing = [];
  if (cash == null) missing.push('公司现金的账还没对上，钱袋子里还有多少先看不了。');
  if (!pay) missing.push('货款应付的账暂缺，欠供应商多少、哪几笔逾期先看不了，不拿零冒充。');
  else if (pay.noDateCount > 0) {
    missing.push('有' + pay.noDateCount +
      '笔货款应付认不出到期日子，没算进到期压力里。');
  }
  if (!loans.bankKnown) missing.push('银行贷款的账暂缺，欠银行多少、哪几笔逾期先看不了。');
  if (!loans.opKnown) missing.push('经营贷的账暂缺，先看不了。');
  if (loans.otherMismatch) {
    missing.push('欠款总额比上面认得出的几笔还少，账还没对齐，其余欠款先不摆。');
  }
  if (!tax.pendingKnown) missing.push('待申报税款的账暂缺，哪张单逾期先看不了，不编应缴。');
  if (tax.withholdingYuan == null) missing.push('代扣待缴的账暂缺，先看不了。');
  if (!credit) missing.push('企业信用的账暂缺，失信梯度与纳税等级先看不了，不替它评级。');
  if (!bank || bank.score == null) {
    missing.push('银行眼里的信用分暂缺，利率与授信条件先看不了。');
  } else if (bank.loanOpRatePct == null) {
    missing.push('基本户那家行眼下的贷款报价暂缺，利率先看不了。');
  }
  if (!supplier) missing.push('供应商名册的账暂缺，眼下给多少天账期先看不了。');
  if (!landlord) missing.push('在谈与已签铺子的租约账暂缺，房东押金条件先看不了。');
  if (!flow) missing.push('近三十天进出的账暂缺，现金能撑多少天先算不了，不编日子。');
  else if (!flow.recordedDays) {
    missing.push('近三十天没记到进出，现金能撑多少天先算不了。');
  }

  /* 现金能撑多少天：有账的日子平均每天净出多少 */
  var runway = { days: null, burnPerDayYuan: null, text: '' };
  if (cash == null) {
    runway.text = '公司现金还没对上，能撑多少天先算不了。';
  } else if (cash <= 0) {
    runway.days = 0;
    if (flow && flow.recordedDays && flow.netYuan < 0) {
      runway.burnPerDayYuan =
        Math.max(1, Math.round(-flow.netYuan / flow.recordedDays));
    }
    runway.text = '账上现金已经' +
      (cash < 0 ? '是' + _credit378Money(cash) : '见底') +
      '，眼下就撑不到，得先把现金补回来再谈信用。';
  } else if (!flow || !flow.recordedDays) {
    runway.text = '近三十天进出暂缺，能撑多少天先算不了；等流水记上几天，这里照实算。';
  } else if (flow.netYuan >= 0) {
    runway.text = '近三十天有账的' + flow.recordedDays + '天里进了' +
      _credit378Money(flow.inYuan) + '、出了' +
      _credit378Money(flow.outYuan) + '，进比出多' +
      _credit378Money(flow.netYuan) +
      '；照最近这个进出，现金不靠存量硬撑。没记账的日子没算进去。';
  } else {
    var burn = Math.max(1, Math.round(-flow.netYuan / flow.recordedDays));
    runway.burnPerDayYuan = burn;
    runway.days = Math.max(0, Math.floor(cash / burn));
    runway.text = '近三十天有账的' + flow.recordedDays + '天里进了' +
      _credit378Money(flow.inYuan) + '、出了' +
      _credit378Money(flow.outYuan) + '，平均每天净出' +
      _credit378Money(burn) + '；账上现金' + _credit378Money(cash) +
      '照这个进出大约能撑' + runway.days +
      '天。没记账的日子没算进去，往后进出变了，天数跟着变。';
  }
  /* 未来三十天已摆在桌上的到期要付对现金 */
  var dueParts = [];
  var dueKnown = 0;
  if (pay) {
    dueKnown += pay.monthYuan;
    dueParts.push('货款应付' + _credit378Money(pay.monthYuan));
  }
  dueKnown += loans.dueMonthYuan;
  dueParts.push('贷款分期与到期本金' + _credit378Money(loans.dueMonthYuan));
  if (tax.monthYuan != null) {
    dueKnown += tax.monthYuan;
    dueParts.push('待缴税款' + _credit378Money(tax.monthYuan));
  }
  var dueText = '未来三十天已摆在桌上的到期要付' +
    _credit378Money(dueKnown) + '（' + dueParts.join('、') + '）' +
    (cash == null ? '，公司现金还没对上，盖不盖得住先看不了。'
      : dueKnown <= cash
        ? '，账上现金' + _credit378Money(cash) + '盖得住，还剩' +
          _credit378Money(cash - dueKnown) + '。'
        : '，账上现金' + _credit378Money(cash) + '还差' +
          _credit378Money(dueKnown - cash) + '，得提前筹钱。') +
    '工资、房租这些还没摆上桌的没算进去' +
    (!pay || !tax.pendingKnown ? '，暂缺的那几笔也没算进去' : '') + '。';
  /* 利息拆解：已记的与照余额利率折算的，两面不相加 */
  var dailyKnown = (loans.bankDailyInterestYuan || 0) +
    (loans.opDailyInterestYuan || 0);
  var interest = {
    recorded30Yuan: flow ? flow.rigid.interest : null,
    bankDailyYuan: loans.bankDailyInterestYuan,
    opDailyYuan: loans.opDailyInterestYuan,
    dailyYuan: loans.bankKnown || loans.opKnown ? dailyKnown : null,
    monthApproxYuan: loans.bankKnown || loans.opKnown
      ? dailyKnown * 30 : null,
    rateMissingYuan: loans.rateMissingYuan,
    lateFeeYuan: pay ? pay.lateFeeYuan : null,
  };
  interest.text = '利息分两面看：近三十天已经记下的利息' +
    (interest.recorded30Yuan == null ? '暂缺'
      : _credit378Money(interest.recorded30Yuan)) +
    '；照眼下贷款余额与合同利率折算，每天利息约' +
    (interest.dailyYuan == null ? '暂缺'
      : _credit378Money(interest.dailyYuan) + '（银行贷款约' +
        _credit378Money(interest.bankDailyYuan || 0) + '、经营贷约' +
        _credit378Money(interest.opDailyYuan || 0) + '），一个月约' +
        _credit378Money(interest.monthApproxYuan)) +
    (interest.rateMissingYuan > 0
      ? '；另有' + _credit378Money(interest.rateMissingYuan) +
        '欠款认不出利率，这截利息暂缺、没算进去'
      : '') +
    (interest.lateFeeYuan > 0
      ? '；逾期货款另挂着罚息' + _credit378Money(interest.lateFeeYuan)
      : '') +
    '。两面是同一笔钱的不同看法，不相加。';

  /* 亲手干预的候选：还没到期的应付、公示记录 */
  var settleCandidates = pay ? pay.rows.filter(function (r) {
    return !r.overdue && r.dueDay != null;
  }).slice(0, 6).map(function (r) {
    return { row: r, step: _credit378SettleStep(r, today, cash, st) };
  }) : [];
  var selPay = null;
  settleCandidates.forEach(function (c) {
    if (!selPay && c.row.id === _credit378SelPayId) selPay = c;
  });
  if (!selPay) selPay = settleCandidates[0] || null;
  var repairCandidates = credit ? credit.publicRows.slice(0, 6).map(
    function (r) {
      return { row: r, step: _credit378RepairStep(r, today, cash, st) };
    }) : [];
  var selPublic = null;
  repairCandidates.forEach(function (c) {
    if (!selPublic && c.row.id === _credit378SelPublicId) selPublic = c;
  });
  if (!selPublic) {
    selPublic = repairCandidates.filter(function (c) {
      return c.step.canRepair;
    })[0] || repairCandidates[0] || null;
  }
  var now = {
    score: bank ? bank.score : null,
    taxGrade: credit ? credit.taxGrade : null,
    overdueYuan: pay ? pay.overdueYuan : null,
  };
  var review = _credit378Review(st, now, today);

  /* 整条链五环，逐环摆事实、机会成本与风险 */
  var chain = [];
  var overdueBits = [];
  if (pay) {
    overdueBits.push('逾期货款' + pay.overdueCount + '笔共' +
      _credit378Money(pay.overdueYuan) +
      (pay.overdueMaxDays > 0 ? '，最久拖了' + pay.overdueMaxDays + '天' : '') +
      (pay.lateFeeYuan > 0 ? '，罚息挂着' + _credit378Money(pay.lateFeeYuan) : ''));
  }
  if (loans.bankKnown) {
    overdueBits.push('逾期银行贷款' + loans.overdueCount + '笔，余额' +
      _credit378Money(loans.overdueBalanceYuan) +
      (loans.overdueInstYuan > 0
        ? '，其中到期没还的分期' + _credit378Money(loans.overdueInstYuan) : ''));
  }
  if (tax.pendingKnown) {
    overdueBits.push('逾期税款单' + tax.overdueCount + '张共' +
      _credit378Money(tax.overdueYuan));
  }
  if (credit && credit.arrearsOpenCount != null) {
    overdueBits.push('信用账上挂着欠税' + credit.arrearsOpenCount + '笔共' +
      _credit378Money(credit.arrearsOpenYuan) +
      '（与待申报单分开看，不重复算）');
  }
  chain.push({
    title: '① 欠款逾期',
    text: (overdueBits.length ? overdueBits.join('；') + '。'
      : '应付、贷款、税款的账都暂缺，逾期先看不了，不编记录。') +
      '拖着不付省下的是眼下的现金，欠下的是罚息和一笔笔记录；' +
      '投诉、预警、公示提醒只说明有人盯着这件事，不等于已经认定违法。',
  });
  chain.push({
    title: '② 企业信用与纳税信用',
    text: (bank && bank.score != null
      ? '银行眼里的信用分' + bank.score +
        (bank.grade ? '（' + bank.grade + '级）' : '') +
        (bank.factors && bank.factors.repay != null
          ? '，还款记录这一项' + Math.round(bank.factors.repay) + '分' : '') +
        (bank.factors && bank.factors.tax != null
          ? '、纳税记录这一项' + Math.round(bank.factors.tax) + '分' : '') + '；'
      : '银行眼里的信用分暂缺；') +
      (credit && credit.tierLabel
        ? '失信梯度眼下是「' + credit.tierLabel + '」；' : '') +
      (credit && credit.taxGrade
        ? '纳税信用' + credit.taxGrade + '级' +
          (credit.nextEvalTxt ? '，下回评定在' + credit.nextEvalTxt : '') + '。'
        : '纳税信用等级暂缺。') +
      (credit && credit.hardInquiries30 != null
        ? '近三十天银行查过' + credit.hardInquiries30 +
          '回信用，查得太勤，银行也会多留个心眼。' : '') +
      '逾期记录先伤这里，再传到下面三家的条件。',
  });
  chain.push({
    title: '③ 银行、供应商、房东给的条件',
    text: (bank && bank.loanOpRatePct != null
      ? bank.mainBankName + '眼下经营贷报价年利率' +
        bank.loanOpRatePct.toFixed(2) + '%' +
        (bank.spreadBp != null
          ? '（比一年期基准利率高' + bank.spreadBp + '个基点）' : '') +
        (bank.tierNow
          ? '，眼下信用档位利率' +
            (bank.tierNow.adjBp > 0 ? '加' + bank.tierNow.adjBp + '个基点'
              : bank.tierNow.adjBp < 0
                ? '减' + (-bank.tierNow.adjBp) + '个基点' : '不加不减') +
            '、授信系数' + bank.tierNow.coeff : '') +
        (bank.capYuan
          ? '，这家行综合授信上限' + _credit378Money(bank.capYuan) : '') +
        '，实际能借多少以银行审批为准' +
        (bank.tierWorse && bank.worseExtraPerMillionYuan > 0
          ? '；信用再掉一档到' + bank.tierWorse.label +
            '，每借一百万一年多付利息约' +
            _credit378Money(bank.worseExtraPerMillionYuan) +
            '，授信系数变成' + bank.tierWorse.coeff : '') + '。'
      : '银行利率与授信条件暂缺。') +
      (supplier
        ? '供应商眼下平均给' + supplier.avgTermsDays + '天账期（' +
          supplier.count + '家，最短' + supplier.minTermsDays + '天、最长' +
          supplier.maxTermsDays + '天' +
          (supplier.cashCount
            ? '，' + supplier.cashCount + '家现款现货' : '') + '）' +
          (supplier.priceDiffPct != null
            ? '，账期比平日' + supplier.baseTermsDays + '天' +
              (supplier.priceDiffPct > 0
                ? '长，货价里约含' + supplier.priceDiffPct + '%的账期价'
                : supplier.priceDiffPct < 0
                  ? '短，货价约便宜' + (-supplier.priceDiffPct) + '%'
                  : '一样长，货价没含账期价')
            : '') +
          '；账期就是供应商替你垫的钱，拖欠多了账期会缩、甚至变现款。'
        : '供应商账期暂缺。') +
      (landlord && (landlord.signedCount || landlord.previewCount)
        ? '房东这边已签' + landlord.signedCount + '个铺子平均押' +
          landlord.signedAvgMonths + '个月' +
          (landlord.depositPaidYuan != null
            ? '，押金一共压了' + _credit378Money(landlord.depositPaidYuan) +
              '现金' : '') +
          (landlord.previewCount
            ? '；在谈' + landlord.previewCount + '个铺子对方开押' +
              landlord.previewAvgMonths + '个月' +
              (landlord.previewExtraMonthYuan
                ? '，若多押一个月要多压' +
                  _credit378Money(landlord.previewExtraMonthYuan) + '现金'
                : '')
            : '') +
          '；付款记录干净，谈新铺子时押金与免租都好开口。'
        : '房东押金条件暂缺。'),
  });
  chain.push({
    title: '④ 现金周转与利息',
    text: runway.text + dueText + interest.text +
      (supplier
        ? '供应商平均' + supplier.avgTermsDays +
          '天账期，等于进货的钱晚这么多天才出账；账期缩十天，' +
          '现金就要提前十天备好。' : ''),
  });
  chain.push({
    title: '⑤ 亲手干预与回看',
    text: (selPay
      ? '眼下能提前结清的是欠「' + selPay.row.supName + '」的' +
        _credit378Money(selPay.row.amountYuan) + '货款（' +
        selPay.row.dueTxt + '到期，实付' +
        _credit378Money(selPay.step.totalYuan) +
        (selPay.step.discountYuan > 0
          ? '，早付省' + _credit378Money(selPay.step.discountYuan) : '') +
        '）；提前付占的是现金，换的是不逾期、供应商那边的信任。'
      : '眼下没有能提前结清的货款（要么都逾期了，要么应付账暂缺）。') +
      (selPublic && selPublic.step.canRepair
        ? '「' + selPublic.row.title +
          '」义务已履行、公示期已满，可以提交修复材料（整理材料' +
          _credit378Money(P.repairFeeYuan) +
          '）；材料进审核不等于已经修复，修不修得掉照审核走。'
        : '眼下没有能提交修复材料的公示记录。') +
      review.text,
  });
  var text = '信用怎么传到钱袋子：' + chain[0].text + chain[1].text +
    (cash == null ? '' : '公司现金眼下' + _credit378Money(cash) + '。');
  return {
    known: cash != null || !!pay || !!credit || !!(bank && bank.score != null),
    day: today, dateTxt: _credit378Date(today), cashYuan: cash,
    payables: pay, loans: loans, tax: tax, credit: credit, bank: bank,
    supplier: supplier, landlord: landlord, flow: flow,
    runway: runway, dueMonth: { knownYuan: dueKnown, text: dueText },
    interest: interest, chain: chain,
    settleCandidates: settleCandidates, selPayable: selPay,
    repairCandidates: repairCandidates, selPublic: selPublic,
    history: review.history, review: review,
    missing: missing, text: text,
  };
}

/* ---------- 大额核对（与其它部门同一道门） ---------- */
function _credit378Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try {
    gate = governanceMajorExecuteGate('invest', fee, opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, reason: 'gate', cost: fee,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' +
      _credit378Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _credit378GateRollback(opts) {
  try {
    if (typeof governanceMajorGateRollback === 'function') {
      governanceMajorGateRollback(opts);
    }
  } catch (e) {}
}
function _credit378GateCommit(opts) {
  try {
    if (typeof governanceMajorGateCommit === 'function') {
      governanceMajorGateCommit(opts);
    }
  } catch (e) {}
}
/* 修复材料工时只从公司现金一处出，misc 科目。付不出去
 * 整笔不动。提前结清不走这里，走中央厨房原有出口。 */
function _credit378PayCompany(total, why, publicId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(total, why,
        { acct: 'misc', bizRef: { type: 'credit378', id: publicId },
          memo: why }));
  } catch (e) { return false; }
}
function _credit378Before(view) {
  return {
    scoreBefore: view.bank ? view.bank.score : null,
    taxGradeBefore: view.credit && view.credit.taxGrade
      ? view.credit.taxGrade : '',
    overdueBeforeYuan: view.payables ? view.payables.overdueYuan : null,
  };
}
function _credit378Record(st, entry) {
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), entry.seqNo);
  st.entries.unshift(entry);
  _credit378Peek(); /* 照白名单再收一遍，次数与日子现算 */
}

/* ---------- 亲手动作一：提前结清一笔货款（两步确认） ---------- */
function credit378Settle(payableId, confirmed, opts) {
  opts = _credit378IsObj(opts) ? opts : {};
  if (payableId == null || !String(payableId)) {
    return _credit378Reject('payable',
      '没认出提前结清哪笔货款，先从还没到期的应付里选一笔再办，钱一分没动。');
  }
  var today = _credit378Day();
  var view = credit378View();
  var row = view.payables ? view.payables.rows.filter(function (r) {
    return r.id === String(payableId);
  })[0] : null;
  if (!row) {
    return _credit378Reject('payable',
      '应付账上没认出这笔货款（可能已经付清，或应付账暂缺），先选一笔还没付的再办，钱一分没动。');
  }
  var step = _credit378SettleStep(row, today, view.cashYuan,
    _credit378Peek());
  if (!step.canSettle) {
    return _credit378Reject('settle',
      '欠「' + row.supName + '」这笔先提前结清不了：' + step.why +
      '，钱一分没动。',
      { payableId: row.id, totalYuan: step.totalYuan });
  }
  var runwayNote = view.runway.burnPerDayYuan
    ? '照最近平均每天净出' + _credit378Money(view.runway.burnPerDayYuan) +
      '算，这笔现金约占' +
      Math.max(1, Math.round(step.totalYuan / view.runway.burnPerDayYuan)) +
      '天的周转；'
    : '';
  if (confirmed !== true) {
    _credit378Confirm = 'settle:' + row.id;
    _credit378SelPayId = row.id;
    return _credit378Reject('confirm',
      '真要提前结清欠「' + row.supName + '」的货款吗？货款 ' +
      _credit378Money(row.amountYuan) + '，' + row.dueTxt + '到期（还有' +
      step.earlyDays + '天），眼下实付 ' + _credit378Money(step.totalYuan) +
      (step.discountYuan > 0
        ? '，早付折扣省 ' + _credit378Money(step.discountYuan) : '') +
      '，钱从公司现金出、应付整笔销账。' + runwayNote +
      '提前付换的是不逾期、供应商那边的信任；拖到到期付省眼下现金，' +
      '拖过到期就添罚息与拖欠记录。想好了再确认，什么都还没变。',
      { needConfirm: true, payableId: row.id, supName: row.supName,
        totalYuan: step.totalYuan, discountYuan: step.discountYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _credit378Gate(step.totalYuan, gateOpts, '提前结清这笔货款');
  if (gate) { _credit378Msg = gate.msg; return gate; }
  var hadKey = _credit378HasState();
  var st = _credit378Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.credit378; } catch (e) {}
    }
  };
  if (!st) {
    _credit378GateRollback(gateOpts);
    return _credit378Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍这笔应付与现金，对不上整笔不动 */
  var fresh = credit378View();
  var freshRow = fresh.payables ? fresh.payables.rows.filter(function (r) {
    return r.id === row.id;
  })[0] : null;
  var freshStep = freshRow
    ? _credit378SettleStep(freshRow, today, fresh.cashYuan, st) : null;
  if (!freshRow || !freshStep.canSettle ||
      freshRow.amountYuan !== row.amountYuan ||
      freshRow.dueDay !== row.dueDay ||
      freshStep.totalYuan !== step.totalYuan ||
      freshStep.discountYuan !== step.discountYuan) {
    undoKey();
    _credit378GateRollback(gateOpts);
    return _credit378Reject('settle',
      '欠「' + row.supName + '」这笔眼下的账和刚才对不上，先不付，钱一分没动。',
      { payableId: row.id });
  }
  row = freshRow;
  step = freshStep;
  var before = _credit378Before(fresh);
  var res = null;
  try { res = kitchenPayPayableEarly(row.id); } catch (e) { res = null; }
  if (!res || res.ok !== true) {
    undoKey();
    _credit378GateRollback(gateOpts);
    return _credit378Reject('settle',
      '欠「' + row.supName + '」这笔没能付出去，钱一分没动，稍后再试。' +
      (res && res.reason ? '（' + String(res.reason).slice(0, 80) + '）' : ''),
      { payableId: row.id });
  }
  /* 钱已经真付出去：照实付与折扣落记录设冷却，绝不报
   * 钱没动让人连点重复付。 */
  _credit378GateCommit(gateOpts);
  var paid = Math.round(_credit378Num(res.paid, 0, 1e12, step.totalYuan));
  var discount = Math.round(
    _credit378Num(res.discount, 0, 1e12, step.discountYuan));
  var face = paid + discount;
  st = _credit378Peek() || st;
  var seq = _credit378NextSeq(st);
  var docNo = 'XY-' + _credit378Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var basis = '欠「' + row.supName + '」货款 ' + _credit378Money(face) +
    '，' + row.dueTxt + '到期；亲手提前' + step.earlyDays +
    '天结清，实付 ' + _credit378Money(paid) +
    (discount > 0 ? '，早付折扣省 ' + _credit378Money(discount) : '') +
    '，钱从公司现金出、应付整笔销账，不另造好处。';
  _credit378Record(st, {
    id: 'credit378-' + seq, docNo: docNo, kind: 'settle',
    targetId: row.id, targetName: row.supName, supId: row.supId,
    faceYuan: face, discountYuan: discount, totalYuan: paid,
    refDay: row.dueDay, earlyDays: step.earlyDays,
    scoreBefore: before.scoreBefore,
    taxGradeBefore: before.taxGradeBefore,
    overdueBeforeYuan: before.overdueBeforeYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _credit378Confirm = '';
  _credit378SelPayId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('供应链中心', '采购经理',
        '亲手提前结清了欠「' + row.supName + '」的货款，实付 ' +
        _credit378Money(paid) + '（单号 ' + docNo + '），比到期早 ' +
        step.earlyDays + ' 天。', '经营');
    }
  } catch (e) {}
  _credit378Msg = '✓ ' + _credit378Date(today) + '，提前结清了欠「' +
    row.supName + '」的货款（单号 ' + docNo + '），实付 ' +
    _credit378Money(paid) +
    (discount > 0 ? '，早付折扣省 ' + _credit378Money(discount) : '') +
    '，比到期早 ' + step.earlyDays +
    ' 天；同一家供应商隔七天再提前结清下一笔。';
  return {
    ok: true, docNo: docNo, payableId: row.id, supName: row.supName,
    faceYuan: face, discountYuan: discount, totalYuan: paid,
    earlyDays: step.earlyDays, dateTxt: _credit378Date(today),
    basis: basis, msg: _credit378Msg,
  };
}

/* ---------- 亲手动作二：提交信用修复材料（两步确认） ---------- */
function credit378Repair(publicId, confirmed, opts) {
  var P = _credit378Params;
  opts = _credit378IsObj(opts) ? opts : {};
  if (publicId == null || !String(publicId)) {
    return _credit378Reject('public',
      '没认出给哪条公示记录提交修复材料，先选一条再办，钱一分没动。');
  }
  var today = _credit378Day();
  var view = credit378View();
  var row = view.credit ? view.credit.publicRows.filter(function (r) {
    return r.id === String(publicId);
  })[0] : null;
  if (!row) {
    return _credit378Reject('public',
      '信用账上没认出这条公示记录（可能已经撤下，或信用账暂缺），先选一条再办，钱一分没动。');
  }
  var step = _credit378RepairStep(row, today, view.cashYuan,
    _credit378Peek());
  if (!step.canRepair) {
    return _credit378Reject('repair',
      '「' + row.title + '」先提交不了修复材料：' + step.why +
      '，钱一分没动。',
      { publicId: row.id, totalYuan: step.totalYuan });
  }
  if (confirmed !== true) {
    _credit378Confirm = 'repair:' + row.id;
    _credit378SelPublicId = row.id;
    return _credit378Reject('confirm',
      '真要给「' + row.title + '」提交信用修复材料吗？这条的义务已经' +
      '履行完、最短公示期已于' + row.publicUntilTxt + '满了。财务法务' +
      '整理材料（履行凭证、整改记录、近几个月付款与申报记录）工时 ' +
      _credit378Money(P.repairFeeYuan) +
      '，钱从公司现金出。材料交上去只是进审核，修不修得掉、信用分与' +
      '等级变不变照审核与原账走；不提交，这条就继续挂着，银行、供应' +
      '商、房东谈条件时都看得见。想好了再确认，什么都还没变。',
      { needConfirm: true, publicId: row.id, title: row.title,
        totalYuan: P.repairFeeYuan });
  }
  var gateOpts = {
    confirm: true, founderConfirmed: opts.founderConfirmed === true,
  };
  var gate = _credit378Gate(P.repairFeeYuan, gateOpts, '提交信用修复材料');
  if (gate) { _credit378Msg = gate.msg; return gate; }
  var hadKey = _credit378HasState();
  var st = _credit378Ensure();
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.credit378; } catch (e) {}
    }
  };
  if (!st) {
    _credit378GateRollback(gateOpts);
    return _credit378Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  /* 动手前再对一遍这条记录与现金，对不上整笔不动 */
  var fresh = credit378View();
  var freshRow = fresh.credit ? fresh.credit.publicRows.filter(function (r) {
    return r.id === row.id;
  })[0] : null;
  var freshStep = freshRow
    ? _credit378RepairStep(freshRow, today, fresh.cashYuan, st) : null;
  if (!freshRow || !freshStep.canRepair ||
      freshRow.publicUntil !== row.publicUntil) {
    undoKey();
    _credit378GateRollback(gateOpts);
    return _credit378Reject('repair',
      '「' + row.title + '」眼下的账和刚才对不上，先不提交，钱一分没动。',
      { publicId: row.id });
  }
  row = freshRow;
  var before = _credit378Before(fresh);
  /* 先走信用那边原有的修复申请出口，再付整理材料工
   * 时；工时付不出去就把申请原样退回，整笔零副作用。 */
  var creditState0 = _credit378State().credit;
  var rec0 = null;
  creditState0.public.forEach(function (p) {
    if (p && String(p.id) === row.id) rec0 = p;
  });
  var snapStatus = rec0 ? rec0.status : null;
  var snapRepairsLen = Array.isArray(creditState0.repairs)
    ? creditState0.repairs.length : 0;
  var snapSeq = creditState0.seq;
  var applied = null;
  try { applied = creditApplyRepair(row.id); } catch (e) { applied = null; }
  if (!applied) {
    undoKey();
    _credit378GateRollback(gateOpts);
    return _credit378Reject('repair',
      '「' + row.title + '」的修复申请没被受理，材料先不提交，钱一分没动。',
      { publicId: row.id });
  }
  st = _credit378Peek() || st;
  var seq = _credit378NextSeq(st);
  var docNo = 'XY-' + _credit378Ymd(today) + '-' +
    String(seq).padStart(3, '0');
  var why = '信用修复材料 「' + row.title + '」（单号 ' + docNo + '）';
  if (!_credit378PayCompany(P.repairFeeYuan, why, row.id)) {
    if (rec0) rec0.status = snapStatus;
    if (Array.isArray(creditState0.repairs)) {
      creditState0.repairs.length = snapRepairsLen;
    }
    creditState0.seq = snapSeq;
    undoKey();
    _credit378GateRollback(gateOpts);
    return _credit378Reject('settle',
      '整理材料的工时没能付出去，修复申请已退回，钱一分没动，稍后再试。',
      { publicId: row.id });
  }
  _credit378GateCommit(gateOpts);
  var basis = '「' + row.title + '」义务已履行、最短公示期已于' +
    row.publicUntilTxt + '满；亲手提交信用修复材料，整理材料工时 ' +
    _credit378Money(P.repairFeeYuan) +
    '从公司现金出，材料进审核，修不修得掉照审核走，不改信用分与等级。';
  _credit378Record(st, {
    id: 'credit378-' + seq, docNo: docNo, kind: 'repair',
    targetId: row.id, targetName: row.title, supId: '',
    faceYuan: 0, discountYuan: 0, totalYuan: P.repairFeeYuan,
    refDay: row.publicUntil, earlyDays: 0,
    scoreBefore: before.scoreBefore,
    taxGradeBefore: before.taxGradeBefore,
    overdueBeforeYuan: before.overdueBeforeYuan,
    day: today, basis: basis, seqNo: seq, verified: true,
  });
  _credit378Confirm = '';
  _credit378SelPublicId = row.id;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('财务中心', '财务经理',
        '亲手给「' + row.title + '」提交了信用修复材料（单号 ' + docNo +
        '），整理材料花了 ' + _credit378Money(P.repairFeeYuan) +
        '，等审核结果。', '经营');
    }
  } catch (e) {}
  _credit378Msg = '✓ ' + _credit378Date(today) + '，给「' + row.title +
    '」提交了信用修复材料（单号 ' + docNo + '），整理材料花了 ' +
    _credit378Money(P.repairFeeYuan) +
    '；材料已进审核，修不修得掉照审核走。';
  return {
    ok: true, docNo: docNo, publicId: row.id, title: row.title,
    totalYuan: P.repairFeeYuan, dateTxt: _credit378Date(today),
    basis: basis, msg: _credit378Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function credit378Act(act, arg, confirmed) {
  var a = _credit378IsObj(arg) ? arg : {};
  if (act === 'settle') {
    return credit378Settle(a.payableId, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  if (act === 'repair') {
    return credit378Repair(a.publicId, confirmed === true,
      { founderConfirmed: confirmed === true });
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，链条慢慢看。' };
}

/* ---------- 卡片：信用怎么传到钱袋子（只看不落键） ---------- */
function _credit378BtnStyle(disabled, active) {
  return 'box-sizing:border-box;max-width:100%;min-height:44px;' +
    'padding:8px 14px;margin:4px 6px 4px 0;white-space:normal;' +
    'overflow-wrap:anywhere;text-align:center;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:' + (active
      ? 'linear-gradient(165deg,rgba(96,74,34,.95),rgba(74,56,26,.95))'
      : 'linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92))') +
    ';color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _credit378HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _credit378SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _credit378Row(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _credit378Esc(label) +
    (note ? ' <span style="' + _credit378SubStyle() + '">' +
      _credit378Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _credit378Esc(amountTxt) + '</span></div>';
}
function credit378CardHTML() {
  var view = credit378View();
  var html = '<div class="credit378-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _credit378SubStyle() + '">' +
    '财务把一条链摆开：欠款逾期先伤信用，信用再决定银行利率与授信、' +
    '供应商账期、房东押金，最后都落到现金能撑多少天、利息多少；' +
    '哪一环最紧，老板就亲手先动哪一环。' +
    '</div>';
  if (_credit378Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _credit378Esc(_credit378Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _credit378Esc(view.text) + '</div>';
  /* 整条链五环 */
  view.chain.forEach(function (stage) {
    html += '<div style="' + _credit378HeadStyle() + '">' +
      _credit378Esc(stage.title) + '</div>';
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      _credit378Esc(stage.text) + '</div>';
  });
  /* 逾期明细 */
  if (view.payables && view.payables.overdueRows.length) {
    html += '<div style="' + _credit378HeadStyle() + '">▲ 逾期货款</div>';
    view.payables.overdueRows.forEach(function (r) {
      html += _credit378Row('▲ 欠「' + r.supName + '」',
        _credit378Money(r.totalYuan),
        (r.dueTxt ? r.dueTxt + '到期' : '到期日子暂缺') +
          (r.lateFeeYuan > 0
            ? '，含罚息' + _credit378Money(r.lateFeeYuan) : ''));
    });
  }
  if (view.tax.rows.length) {
    html += '<div style="' + _credit378HeadStyle() + '">◆ 待缴税款</div>';
    view.tax.rows.forEach(function (r) {
      html += _credit378Row((r.overdue ? '▲ ' : '◆ ') + r.title +
        (r.period ? '（' + r.period + '）' : ''),
        _credit378Money(r.taxDueYuan),
        r.dueTxt ? r.dueTxt + '到期' : '到期日子暂缺');
    });
  }
  view.missing.forEach(function (m) {
    html += '<div style="' + _credit378SubStyle() + ';padding:2px 0">' +
      _credit378Esc(m) + '</div>';
  });
  /* 亲手干预一：提前结清 */
  html += '<div style="' + _credit378HeadStyle() +
    '">¥ 亲手提前结清一笔货款</div>';
  if (!view.settleCandidates.length) {
    html += '<div style="' + _credit378SubStyle() + ';padding:2px 0">' +
      '眼下没有还没到期的货款能提前结清；已经逾期的照原来的到期扣款与罚息走。</div>';
  }
  view.settleCandidates.forEach(function (c) {
    var r = c.row, s = c.step;
    var active = view.selPayable && r.id === view.selPayable.row.id;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _credit378Row('◆ 欠「' + r.supName + '」',
      '实付 ' + _credit378Money(s.totalYuan),
      '货款' + _credit378Money(r.amountYuan) + '，' + r.dueTxt +
        '到期，还有' + s.earlyDays + '天' +
        (s.discountYuan > 0
          ? '，早付省' + _credit378Money(s.discountYuan) : ''));
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (_credit378Confirm === 'settle:' + r.id) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要提前结清欠「' +
        _credit378Esc(r.supName) + '」的货款吗？实付 ' +
        _credit378Money(s.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-credit378-act="yespay:' +
        encodeURIComponent(r.id) + '" style="' +
        _credit378BtnStyle(false, true) + '">¥ 就这样结清</button>';
      html += '<button type="button" data-credit378-act="no" style="' +
        _credit378BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-credit378-act="selpay:' +
        encodeURIComponent(r.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _credit378BtnStyle(false, active) + '">' +
        (active ? '● 正在看这笔' : '◆ 看这笔') + ' · 「' +
        _credit378Esc(r.supName) + '」</button>';
      html += '<button type="button" data-credit378-act="askpay:' +
        encodeURIComponent(r.id) + '"' +
        (s.canSettle ? '' : ' disabled') + ' style="' +
        _credit378BtnStyle(!s.canSettle, false) +
        '">¥ 提前结清 · ' + _credit378Money(s.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _credit378SubStyle() + ';padding:2px 0">' +
      _credit378Esc(s.why) + '。</div>';
    html += '</div>';
  });
  /* 亲手干预二：提交修复材料 */
  html += '<div style="' + _credit378HeadStyle() +
    '">✦ 亲手提交信用修复材料</div>';
  if (!view.repairCandidates.length) {
    html += '<div style="' + _credit378SubStyle() + ';padding:2px 0">' +
      '眼下没有公示记录挂着，不用提交修复材料；投诉与预警不等于违法，' +
      '有没有问题以核实认定为准。</div>';
  }
  view.repairCandidates.forEach(function (c) {
    var r = c.row, s = c.step;
    var active = view.selPublic && r.id === view.selPublic.row.id;
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _credit378Row('✦ 「' + r.title + '」',
      r.status || '公示中',
      (r.fulfilled ? '义务已履行' : '义务还没履行完') +
        (r.publicUntilTxt ? '，公示到' + r.publicUntilTxt : ''));
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    if (_credit378Confirm === 'repair:' + r.id) {
      html += '<span style="flex:1 1 220px;min-width:0;margin:4px 0;' +
        'overflow-wrap:anywhere">真要给「' + _credit378Esc(r.title) +
        '」提交信用修复材料吗？整理材料 ' +
        _credit378Money(s.totalYuan) + '，钱从公司现金出。</span>';
      html += '<button type="button" data-credit378-act="yesrep:' +
        encodeURIComponent(r.id) + '" style="' +
        _credit378BtnStyle(false, true) + '">✦ 就这样提交</button>';
      html += '<button type="button" data-credit378-act="no" style="' +
        _credit378BtnStyle(false, false) + '">✦ 再想想</button>';
    } else {
      html += '<button type="button" data-credit378-act="selrep:' +
        encodeURIComponent(r.id) + '" aria-pressed="' +
        (active ? 'true' : 'false') + '" style="' +
        _credit378BtnStyle(false, active) + '">' +
        (active ? '● 正在看这条' : '◆ 看这条') + ' · 「' +
        _credit378Esc(r.title) + '」</button>';
      html += '<button type="button" data-credit378-act="askrep:' +
        encodeURIComponent(r.id) + '"' +
        (s.canRepair ? '' : ' disabled') + ' style="' +
        _credit378BtnStyle(!s.canRepair, false) +
        '">✦ 提交修复材料 · ' + _credit378Money(s.totalYuan) + '</button>';
    }
    html += '</div>';
    html += '<div style="' + _credit378SubStyle() + ';padding:2px 0">' +
      _credit378Esc(s.why) + '。</div>';
    html += '</div>';
  });
  /* 回看对照 */
  html += '<div style="' + _credit378HeadStyle() + '">☰ 回看近一个月</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _credit378Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _credit378SubStyle() + ';padding:2px 0">' +
      _credit378Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function credit378Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _credit378Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) {
      root.innerHTML = credit378CardHTML();
      credit378Bind(root);
    }
  };
  root.querySelectorAll('[data-credit378-act]').forEach(function (b) {
    if (b._credit378Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._credit378Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-credit378-act') || '');
      var r = null;
      var parts = act.split(':');
      var id = '';
      try { id = decodeURIComponent(parts.slice(1).join(':')); }
      catch (e) { id = parts.slice(1).join(':'); }
      if (parts[0] === 'selpay') {
        _credit378SelPayId = id;
        _credit378Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'selrep') {
        _credit378SelPublicId = id;
        _credit378Confirm = '';
        done('');
        return;
      } else if (parts[0] === 'askpay') {
        r = credit378Settle(id);
        if (!r || !r.needConfirm) _credit378Confirm = '';
      } else if (parts[0] === 'yespay') {
        r = credit378Settle(id, true, { founderConfirmed: true });
        _credit378Confirm = '';
      } else if (parts[0] === 'askrep') {
        r = credit378Repair(id);
        if (!r || !r.needConfirm) _credit378Confirm = '';
      } else if (parts[0] === 'yesrep') {
        r = credit378Repair(id, true, { founderConfirmed: true });
        _credit378Confirm = '';
      } else if (act === 'no') {
        _credit378Confirm = '';
        done('先不动，现金还留在公司账上，欠款照原来的日子走。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 总部总览挂载：整张卡摆到眼前，办完事重画。 */
function credit378Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) {
    return false;
  }
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>信用怎么传到钱袋子</h4><div id="credit378CardBox"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#credit378CardBox') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = credit378CardHTML();
    credit378Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 信用怎么传到钱袋子结束 v3.78 ================= */
