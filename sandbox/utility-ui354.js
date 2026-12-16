/* ================= 门店公共事业账单卡 · v3.54 B组（sandbox/utility-ui354.js） =================
 * 老板翻到一家店，想知道这个月水电燃气花了多少、缴了没有、
 * 比上个月是涨是跌，这张卡一屏摆明：电、水、燃气、污水、
 * 垃圾五项的消耗与金额、合计、应付状态、与上月对比、节能
 * 提示。纯呈现：不扣钱、不落键、不改任何账，缴付走财务那
 * 边的真账，本卡只把账单读出来给人看。
 *
 * 数据接口（与 A 组约定，A 组照此供数；两种给法任选）：
 *   一、挂全局函数：window.__utility354Bill = function (store) {
 *         return 账单对象或 null; };
 *       本卡每次渲染时按门店现读，读不到/抛错/返回空都按
 *       「账单暂缺」摆，绝不编数。
 *   二、参数直传：utility354CardHTML(store, 账单对象)，
 *       传了参数就以参数为准，不再问全局函数。
 *   账单对象形状（字段缺哪个，哪处就明说暂缺）：
 *   {
 *     year: 2026, month: 12,            // 账期年月（或 periodStartDay/
 *                                       //   periodEndDay 游戏日，二选一）
 *     dueDay: 245,                      // 缴费截止日（游戏日，可缺）
 *     status: 'paid'|'unpaid'|'partial'|'overdue',
 *                                       // 已缴清/待缴付/部分缴付/已逾期，
 *                                       // 也认中文原词；缺省按待缴付摆
 *     paidAmount: 1200,                 // 已缴金额（部分缴付时摆，可缺）
 *     total: 3560,                      // 账单合计（元，可缺；缺了按已到
 *                                       //   逐项相加并明说只算已到的）
 *     prevTotal: 3200,                  // 上月合计（元，可缺；缺了不对比）
 *     items: {                          // 五项，对象或数组都认
 *       electric: { usage: 4200, unit: '度', amount: 3360,
 *                   prevUsage: 3900, prevAmount: 3120 },
 *       water:    { usage: 180, unit: '吨', amount: 810 },
 *       gas:      { usage: 260, unit: '立方米', amount: 988 },
 *       sewage:   { usage: 162, unit: '吨', amount: 291.6 },
 *       garbage:  { usage: 24, unit: '桶', amount: 480 }
 *     },
 *     tips: ['……']                     // 节能提示（可缺；缺了按账单
 *                                       //   实数现推，不编省钱数字）
 *   }
 *   数组写法：items: [{ key:'electric', usage, amount, ... }, ...]。
 *   别名也认：electricity/power→电，sewer→污水，waste/trash→垃圾；
 *   金额认 amount/yuan/cost/fee，消耗认 usage/qty/quantity/used，
 *   上月认 prevAmount/lastAmount、prevUsage/lastUsage。
 *   单位缺省：电「度」、水「吨」、燃气「立方米」、污水「吨」、
 *   垃圾「桶」，A 组给了 unit 就以给的为准。
 *
 * 集成接线（集成组照此接，任选一处或两处）：
 *   - 单店详情/门店页：utility354Mount(el, store) 一行，
 *     或摆 utility354CardHTML(store) 后 utility354Bind(box, store)
 *     绑「刷新这张账单」按钮。
 *   - 财务管理中心/总部总览：utility354ListMount(el) 一行摆
 *     全部详细门店的账单汇总，点某家店在下方展开它的整张卡
 *     （也可传 stores 数组 utility354ListMount(el, stores)）。
 *   本文件排在 store.js 之后拼入即可（要用 fmtDate 时它在场
 *   最好，不在场本文件自带年月日换算）；不需要日界调用、
 *   不需要读档恢复、不用改存档。A 组的 window.__utility354Bill
 *   只要在渲染前挂上即可，先后次序不挑。
 * 文案只写游戏世界里的事，日子一律年月日；应付状态与涨跌都
 * 带字带形、不只靠颜色；每颗按钮高至少 44px。 */
var _ut354Items = [
  { key: 'electric', label: '电费', unit: '度', aliases: ['electric', 'electricity', 'power'] },
  { key: 'water', label: '水费', unit: '吨', aliases: ['water'] },
  { key: 'gas', label: '燃气费', unit: '立方米', aliases: ['gas'] },
  { key: 'sewage', label: '污水处理费', unit: '吨', aliases: ['sewage', 'sewer'] },
  { key: 'garbage', label: '垃圾清运费', unit: '桶', aliases: ['garbage', 'waste', 'trash'] },
];
var _ut354Sel = null; /* 汇总里点选的门店 id，只存页面变量，不落存档 */

function _ut354Num(v) {
  return (typeof v === 'number' && isFinite(v) && v >= 0) ? v : null;
}
function _ut354Pick(obj, names) {
  if (!obj || typeof obj !== 'object') return null;
  for (var i = 0; i < names.length; i++) {
    var v = _ut354Num(obj[names[i]]);
    if (v != null) return v;
  }
  return null;
}
function _ut354Esc(t) {
  return String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function _ut354Money(v) {
  if (v == null) return '暂缺';
  var r = Math.round(v * 100) / 100;
  var s = (Math.round(r) === r) ? String(Math.round(r)) : r.toFixed(2);
  var parts = s.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return '¥' + parts.join('.');
}
function _ut354Qty(v) {
  if (v == null) return '暂缺';
  var r = Math.round(v * 10) / 10;
  var s = (Math.round(r) === r) ? String(Math.round(r)) : r.toFixed(1);
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function _ut354Date(day) {
  var d = _ut354Num(day);
  if (d == null) return null;
  try { if (typeof fmtDate === 'function') return fmtDate(Math.floor(d)); } catch (e) {}
  /* 第 214 天 = 2026年12月3日，与 store.js 同一锚点 */
  var dt = new Date(2026, 11, 3 + (Math.floor(d) - 214));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ut354BillOf(store, bill) {
  if (bill !== undefined) return (bill && typeof bill === 'object') ? bill : null;
  try {
    var fn = (typeof window !== 'undefined' && window) ? window.__utility354Bill : null;
    if (typeof fn === 'function') {
      var got = fn(store);
      return (got && typeof got === 'object') ? got : null;
    }
  } catch (e) {}
  return null;
}
function _ut354ItemRaw(bill, def) {
  if (!bill || !bill.items) return null;
  var items = bill.items;
  if (Array.isArray(items)) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it && typeof it === 'object' && def.aliases.indexOf(String(it.key || it.type || '')) >= 0) return it;
    }
    return null;
  }
  if (typeof items === 'object') {
    for (var j = 0; j < def.aliases.length; j++) {
      var v = items[def.aliases[j]];
      if (v && typeof v === 'object') return v;
    }
  }
  return null;
}
function _ut354Status(bill, hasAny) {
  var raw = bill ? String(bill.status == null ? '' : bill.status) : '';
  var map = {
    paid: ['●', '已缴清'], '已缴清': ['●', '已缴清'], '已缴': ['●', '已缴清'],
    unpaid: ['○', '待缴付'], '待缴付': ['○', '待缴付'], '待缴': ['○', '待缴付'],
    partial: ['◐', '部分缴付'], '部分缴付': ['◐', '部分缴付'],
    overdue: ['▲', '已逾期'], '已逾期': ['▲', '已逾期'], '逾期': ['▲', '已逾期'],
  };
  if (map[raw]) return { key: raw, shape: map[raw][0], label: map[raw][1] };
  if (!hasAny) return { key: 'missing', shape: '？', label: '应付状态暂缺' };
  return { key: 'unpaid', shape: '○', label: '待缴付' };
}
function _ut354Compare(total, prevTotal) {
  if (total == null || prevTotal == null) {
    return { key: 'missing', shape: '？', delta: null, pct: null,
      txt: '上月账单暂缺，这月没法跟上月比。' };
  }
  var delta = Math.round((total - prevTotal) * 100) / 100;
  var pct = prevTotal > 0 ? Math.round((delta / prevTotal) * 1000) / 10 : null;
  if (delta > 0) return { key: 'up', shape: '▲', delta: delta, pct: pct,
    txt: '▲ 比上月多 ' + _ut354Money(delta) + (pct != null ? '（涨了 ' + pct + '%）' : '') + '。' };
  if (delta < 0) return { key: 'down', shape: '▼', delta: delta, pct: pct,
    txt: '▼ 比上月少 ' + _ut354Money(-delta) + (pct != null ? '（降了 ' + Math.abs(pct) + '%）' : '') + '。' };
  return { key: 'flat', shape: '●', delta: 0, pct: 0, txt: '● 跟上月一样多，一分不差。' };
}
function _ut354Tips(bill, rows, total) {
  if (bill && Array.isArray(bill.tips)) {
    var given = bill.tips.filter(function (t) { return typeof t === 'string' && t.trim(); })
      .slice(0, 3);
    if (given.length) return given;
  }
  var known = rows.filter(function (r) { return r.amount != null; });
  if (!known.length || total == null || total <= 0) return [];
  var tips = [];
  var top = known.slice().sort(function (a, b) { return b.amount - a.amount; })[0];
  var share = Math.round((top.amount / total) * 100);
  if (share >= 40) {
    var where = { electric: '先查空调和冷柜有没有空转、打烊后有没有忘关',
      water: '先查厨房和卫生间有没有漏水、长流水',
      gas: '先查灶台火力有没有白烧、打烊后阀门关没关严',
      sewage: '用水降下来，污水处理费跟着降，先从节水查起',
      garbage: '先看垃圾分类和清运频次对不对得上店里的量' }[top.key];
    tips.push(top.label + '占了本月账单的 ' + share + '%，是大头，' + where + '。');
  }
  var risen = known.filter(function (r) {
    return r.prevAmount != null && r.amount > r.prevAmount;
  }).sort(function (a, b) {
    return (b.amount - b.prevAmount) - (a.amount - a.prevAmount);
  })[0];
  if (risen) {
    tips.push(risen.label + '比上月多 ' + _ut354Money(risen.amount - risen.prevAmount)
      + '，是涨得最明显的一项，值得店长盯一周看看用在哪。');
  }
  if (!tips.length) {
    tips.push('五项花销都算平稳，打烊关灯关阀、冷柜定期除霜除尘，维持住就是省。');
  }
  return tips.slice(0, 3);
}

/* 一家店的账单读数：纯读纯算，不落键不动账。
 * store 门店对象（认 name/city/zone/id）；bill 可传账单对象，
 * 不传就现读 window.__utility354Bill(store)，传 null 明说暂缺。 */
function utility354BillView(store, bill) {
  var b = _ut354BillOf(store, bill);
  var rows = _ut354Items.map(function (def) {
    var raw = _ut354ItemRaw(b, def);
    return {
      key: def.key, label: def.label,
      unit: (raw && typeof raw.unit === 'string' && raw.unit.trim()) ? raw.unit.trim() : def.unit,
      usage: _ut354Pick(raw, ['usage', 'qty', 'quantity', 'used']),
      amount: _ut354Pick(raw, ['amount', 'yuan', 'cost', 'fee']),
      prevUsage: _ut354Pick(raw, ['prevUsage', 'lastUsage']),
      prevAmount: _ut354Pick(raw, ['prevAmount', 'lastAmount']),
    };
  });
  var known = rows.filter(function (r) { return r.amount != null; });
  var missing = rows.filter(function (r) { return r.amount == null; })
    .map(function (r) { return r.label; });
  var sumKnown = known.length
    ? Math.round(known.reduce(function (s, r) { return s + r.amount; }, 0) * 100) / 100 : null;
  var givenTotal = b ? _ut354Pick(b, ['total', 'totalAmount']) : null;
  var total = givenTotal != null ? givenTotal : sumKnown;
  var totalNote = '';
  if (total == null) totalNote = '账单还没到，合计暂缺，不编数。';
  else if (givenTotal != null && sumKnown != null && Math.abs(givenTotal - sumKnown) > 0.5) {
    totalNote = '逐项相加是 ' + _ut354Money(sumKnown) + '，跟账单合计差 '
      + _ut354Money(Math.abs(givenTotal - sumKnown)) + '，以账单合计为准，财务对账时留意。';
  } else if (givenTotal == null && missing.length) {
    totalNote = '合计只算已到的 ' + known.length + ' 项，' + missing.join('、') + '暂缺没算进来。';
  } else if (missing.length) {
    totalNote = missing.join('、') + '暂缺，账单合计照账单上写的摆。';
  } else {
    totalNote = '五项齐全，逐项相加对得上。';
  }
  var prevTotal = b ? _ut354Pick(b, ['prevTotal', 'lastTotal']) : null;
  if (prevTotal == null && rows.every(function (r) { return r.prevAmount != null; })) {
    prevTotal = Math.round(rows.reduce(function (s, r) { return s + r.prevAmount; }, 0) * 100) / 100;
  }
  var periodTxt = '本月';
  if (b && _ut354Num(b.year) != null && _ut354Num(b.month) != null) {
    periodTxt = Math.floor(b.year) + '年' + Math.floor(b.month) + '月';
  } else if (b && _ut354Date(b.periodStartDay) && _ut354Date(b.periodEndDay)) {
    periodTxt = _ut354Date(b.periodStartDay) + '到' + _ut354Date(b.periodEndDay);
  } else if (b) {
    periodTxt = '本月（账期暂缺）';
  }
  var status = _ut354Status(b, total != null);
  var paidAmount = b ? _ut354Pick(b, ['paidAmount', 'paid']) : null;
  var dueTxt = b ? _ut354Date(b.dueDay) : null;
  var statusTxt = status.shape + ' ' + status.label;
  if (status.label === '部分缴付' && paidAmount != null && total != null) {
    statusTxt += '：已缴 ' + _ut354Money(paidAmount) + '，还差 ' + _ut354Money(Math.max(0, total - paidAmount));
  } else if (status.label === '待缴付' && total != null) {
    statusTxt += ' ' + _ut354Money(total);
  } else if (status.label === '已逾期' && total != null) {
    statusTxt += '，欠着 ' + _ut354Money(total) + ' 没缴';
  }
  if (dueTxt && status.label !== '已缴清') statusTxt += '，缴费截止 ' + dueTxt;
  if (dueTxt && status.label === '已缴清') statusTxt += '（原定截止 ' + dueTxt + '）';
  statusTxt += '。';
  return {
    storeName: (store && store.name) ? String(store.name) : '这家店',
    storePlace: store ? [store.city, store.zone].filter(Boolean).join(' · ') : '',
    hasBill: !!b, complete: missing.length === 0 && total != null,
    periodTxt: periodTxt, rows: rows, missing: missing,
    total: total, totalNote: totalNote, prevTotal: prevTotal,
    status: status, statusTxt: statusTxt, dueTxt: dueTxt,
    compare: _ut354Compare(total, prevTotal),
    tips: _ut354Tips(b, rows, total),
  };
}

function _ut354RowHTML(r) {
  var usageTxt = r.usage != null ? _ut354Qty(r.usage) + ' ' + r.unit : '消耗暂缺';
  var prevTxt = '';
  if (r.amount != null && r.prevAmount != null) {
    var d = Math.round((r.amount - r.prevAmount) * 100) / 100;
    prevTxt = d > 0 ? '▲ 上月 ' + _ut354Money(r.prevAmount) + '，多 ' + _ut354Money(d)
      : d < 0 ? '▼ 上月 ' + _ut354Money(r.prevAmount) + '，少 ' + _ut354Money(-d)
      : '● 上月也是 ' + _ut354Money(r.prevAmount);
  } else if (r.amount != null) {
    prevTxt = '上月这一项暂缺';
  }
  return '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;'
    + 'padding:7px 2px;border-bottom:1px solid var(--line,rgba(128,128,128,.22))">'
    + '<span style="flex:1 1 110px;font-size:13px;font-weight:800">' + _ut354Esc(r.label) + '</span>'
    + '<span style="flex:1 1 110px;font-size:12.5px;font-weight:700">' + _ut354Esc(usageTxt) + '</span>'
    + '<span style="flex:0 1 auto;font-size:14px;font-weight:800;white-space:nowrap">'
    + _ut354Esc(_ut354Money(r.amount)) + '</span>'
    + (prevTxt ? '<span style="flex:1 1 100%;font-size:11.5px;color:var(--mut);font-weight:700">'
      + _ut354Esc(prevTxt) + '</span>' : '')
    + '</div>';
}

/* 单店整张卡的 HTML。纯呈现，按钮只有「刷新这张账单」，
 * 点了也只是重读一遍账单，不扣钱。 */
function utility354BillCardHTML(store, bill) {
  var v = utility354BillView(store, bill);
  var html = '<div style="padding:12px;border-radius:12px;'
    + 'border:1px solid var(--line,rgba(128,128,128,.3))">'
    + '<div style="font-size:16px;font-weight:800">'
    + _ut354Esc(v.storeName) + ' · 公共事业账单</div>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
    + _ut354Esc((v.storePlace ? v.storePlace + ' · ' : '') + v.periodTxt
      + '的电、水、燃气、污水、垃圾五项账单：用了多少、花了多少、缴了没有，一屏摆明。')
    + '</div>';
  if (!v.hasBill) {
    html += '<div style="margin-top:10px;font-size:13px;font-weight:800;line-height:1.8">'
      + '？ 本月账单暂缺</div>'
      + '<div style="font-size:12px;font-weight:700;line-height:1.8">'
      + '抄表和账单还没到这家店，电费、水费、燃气费、污水处理费、垃圾清运费'
      + '五项都先空着，合计与应付状态也暂缺——账单到了再摆，不编数。</div>';
  } else {
    html += '<div style="margin-top:6px">' + v.rows.map(_ut354RowHTML).join('') + '</div>'
      + '<div style="display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;padding:9px 2px 2px">'
      + '<span style="flex:1 1 110px;font-size:13.5px;font-weight:800">本月合计</span>'
      + '<span style="font-size:16px;font-weight:800;white-space:nowrap">'
      + _ut354Esc(_ut354Money(v.total)) + '</span></div>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + _ut354Esc(v.totalNote) + '</div>'
      + '<div style="margin-top:10px;font-size:13px;font-weight:800;line-height:1.8">'
      + _ut354Esc(v.statusTxt) + '</div>'
      + '<div style="font-size:12.5px;font-weight:700;line-height:1.8">'
      + _ut354Esc('与上月比：' + v.compare.txt) + '</div>'
      + '<div style="margin-top:10px"><div style="font-size:13.5px;font-weight:800">节能提示</div>'
      + (v.tips.length
        ? v.tips.map(function (t) {
            return '<div style="font-size:12px;font-weight:700;line-height:1.8">· '
              + _ut354Esc(t) + '</div>';
          }).join('')
        : '<div style="font-size:12px;font-weight:700;line-height:1.8">'
          + '账单项还没到齐，哪项费电费水看不准，先不瞎提醒。</div>')
      + '</div>';
  }
  html += '<button class="actBtn" data-utility354-refresh="1" '
    + 'style="min-height:44px;padding:10px 16px;margin-top:10px;border-radius:10px;'
    + 'border:1px solid var(--line,#888);font-weight:800">刷新这张账单</button>'
    + '</div>';
  return html;
}

/* 绑卡内按钮：刷新只重画。root 是装卡的容器，rerender 缺省
 * 就地重画同一家店。 */
function utility354BillBind(root, store, bill, rerender) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  var btns = root.querySelectorAll('[data-utility354-refresh]');
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function () {
      if (typeof rerender === 'function') { rerender(); return; }
      root.innerHTML = utility354BillCardHTML(store, bill);
      utility354BillBind(root, store, bill, rerender);
    });
  }
}
function utility354BillMount(el, store, bill) {
  if (!el) return;
  el.innerHTML = utility354BillCardHTML(store, bill);
  utility354BillBind(el, store, bill);
}

/* 全部详细门店汇总：每家一行合计与状态，点开看整张卡。
 * stores 不传就读 GAME.state.stores.list，读不到明说暂缺。 */
function _ut354Stores(stores) {
  if (Array.isArray(stores)) return stores;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores
      && Array.isArray(GAME.state.stores.list)) return GAME.state.stores.list;
  } catch (e) {}
  return null;
}
function utility354ListHTML(stores) {
  var list = _ut354Stores(stores);
  var head = '<div style="padding:12px;border-radius:12px;'
    + 'border:1px solid var(--line,rgba(128,128,128,.3))">'
    + '<div style="font-size:16px;font-weight:800">各店公共事业账单</div>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
    + '每家店本月电、水、燃气、污水、垃圾五项的合计与应付状态，点一家看它的整张账单；'
    + '账单没到的店明说暂缺，不编数。</div>';
  if (!list || !list.length) {
    return head + '<div style="margin-top:10px;font-size:12.5px;font-weight:700;line-height:1.8">'
      + '？ 门店名单暂缺，眼下没有可摆的账单。</div></div>';
  }
  var views = list.map(function (s) { return { store: s, v: utility354BillView(s) }; });
  var knownTotal = views.filter(function (x) { return x.v.total != null; });
  var sum = knownTotal.length
    ? Math.round(knownTotal.reduce(function (s, x) { return s + x.v.total; }, 0) * 100) / 100 : null;
  var html = head
    + '<div style="margin-top:8px;font-size:13px;font-weight:800;line-height:1.8">'
    + _ut354Esc(sum != null
      ? '已到账单的 ' + knownTotal.length + ' 家店本月合计 ' + _ut354Money(sum)
        + (knownTotal.length < views.length
          ? '，还有 ' + (views.length - knownTotal.length) + ' 家账单暂缺没算进来。' : '。')
      : '各店账单都暂缺，合计先空着。')
    + '</div><div style="margin-top:6px">';
  html += views.map(function (x, i) {
    var id = (x.store && x.store.id != null) ? String(x.store.id) : String(i);
    var picked = _ut354Sel != null && String(_ut354Sel) === id;
    return '<button class="actBtn" data-utility354-store="' + _ut354Esc(id) + '" '
      + 'style="display:block;width:100%;text-align:left;min-height:44px;'
      + 'padding:10px 12px;margin:6px 0;border-radius:10px;font-weight:800;'
      + 'border:1px solid var(--line,rgba(128,128,128,.35))">'
      + _ut354Esc(x.v.storeName + (picked ? '（已选）' : '') + ' · '
        + _ut354Money(x.v.total) + ' · ' + x.v.status.shape + ' ' + x.v.status.label)
      + '</button>';
  }).join('') + '</div>';
  var sel = views.filter(function (x, i) {
    var id = (x.store && x.store.id != null) ? String(x.store.id) : String(i);
    return _ut354Sel != null && String(_ut354Sel) === id;
  })[0];
  if (sel) html += '<div style="margin-top:10px">' + utility354BillCardHTML(sel.store) + '</div>';
  return html + '</div>';
}
function utility354ListMount(el, stores) {
  if (!el) return;
  var draw = function () {
    el.innerHTML = utility354ListHTML(stores);
    if (typeof el.querySelectorAll !== 'function') return;
    var btns = el.querySelectorAll('[data-utility354-store]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var id = this.getAttribute ? this.getAttribute('data-utility354-store') : null;
        _ut354Sel = (String(_ut354Sel) === String(id)) ? null : id;
        draw();
      });
    }
    utility354BillBind(el, null, undefined, draw);
  };
  draw();
}

/* 集成时 A 组财务卡与本卡同名入口由 A 组尾部的分流函数
 * 统一接管；本文件单独摆时补上同名入口，传门店对象即
 * 单店账单卡。 */
try {
  if (typeof utility354CardHTML !== 'function') {
    globalThis.utility354CardHTML = function (store, bill) {
      return utility354BillCardHTML(store, bill);
    };
  }
  if (typeof utility354Bind !== 'function') {
    globalThis.utility354Bind = function (root, store, bill, rerender) {
      return utility354BillBind(root, store, bill, rerender);
    };
  }
  if (typeof utility354Mount !== 'function') {
    globalThis.utility354Mount = function (el, store, bill) {
      return utility354BillMount(el, store, bill);
    };
  }
} catch (e) {}
