/* ================= 配送界面 · 今日订单 / 骑手 / 费用结算 =================
 * 只读 GAME.state.delivery 与 GAME.sel.delivery*，不自己算钱；
 * 文案只写游戏世界里的事（发生了什么、谁做的、有什么影响）。
 * 拼入 twin.html（见 sandbox/splice-delivery.py），不在 node:vm 测试沙箱里加载。
 */
function delivStoreName(id) {
  var s = null;
  try { s = GAME.sel.storeById(id); } catch (e) { s = null; }
  if (s) return s.name;
  try {
    var l = GAME.state.stores.list || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].name;
  } catch (e) {}
  return '门店';
}
function delivStateCn(state) {
  return (typeof DELIV_STATE_LABEL !== 'undefined' && DELIV_STATE_LABEL[state]) ? DELIV_STATE_LABEL[state] : state;
}
function delivRiderName(id) {
  var d = null;
  try { d = GAME.state.delivery; } catch (e) {}
  if (!d || !d.riders) return '—';
  for (var i = 0; i < d.riders.length; i++) if (d.riders[i].id === id) return d.riders[i].name;
  return '—';
}
function delivProviderName(id) {
  var d = null;
  try { d = GAME.state.delivery; } catch (e) {}
  if (d && d.providers) for (var i = 0; i < d.providers.length; i++) if (d.providers[i].id === id) return d.providers[i].name;
  return id === 'self' ? '自营骑手' : (id || '—');
}
function secDelivery(B, tab) {
  setTabs(['今日订单', '骑手', '费用结算'], tab);
  $('#sheetSub').textContent = '外卖与自提 · 今日单量与费用';
  var d = null;
  try { d = (typeof delivState === 'function') ? delivState() : GAME.state.delivery; } catch (e) { d = GAME.state.delivery; }
  if (!d) { B.innerHTML = '<div class="miniCard glass"><h4>今天还没有配送单</h4><div class="cpNote">外卖单会在门店出餐后自动进来，也可以在下面下一单试试。</div></div>'; return; }
  var st = d.stats || { todayDeliv: 0, todayOnTime: 0, todayTimeout: 0, todayAnomaly: 0, todayProfit: 0, repurchase: (typeof DELIV_REPURCHASE_BASE === 'number' ? DELIV_REPURCHASE_BASE : 41) };
  var rate = st.todayDeliv ? Math.round(st.todayOnTime / st.todayDeliv * 100) : 100;
  if (tab === '骑手') {
    var rows = (d.riders || []).map(function (r) {
      var busy = (r.load || 0) > 0 && typeof delivUrgeRider === 'function';
      return '<tr><td>' + r.name + '</td><td>' + delivProviderName(r.provider) + '</td><td>' + (r.storeId ? delivStoreName(r.storeId) : '全市') + '</td><td>' + (r.status === 'idle' ? '待命' : r.status === 'toStore' ? '去门店取餐' : r.status === 'toCustomer' ? '送往顾客' : '忙碌') + '</td><td class="r">' + (r.load || 0) + ' 单</td><td class="r">' + (r.rating || 0).toFixed(1) + ' 分</td><td class="r">' + (r.trips || 0) + ' 趟</td><td class="r">' + (r.trips ? Math.round((r.onTime || 0) / r.trips * 100) + '%' : '—') + '</td><td class="r">' + (busy ? '<button class="actBtn" data-rider-urge="' + r.id + '">催一下 ¥3</button>' : '') + '</td></tr>';
    }).join('');
    B.innerHTML = '<div class="miniCard glass"><h4>骑手 · ' + (d.riders || []).length + ' 人</h4><div class="cpNote">自营骑手只跑本店，忙不过来时加派顺丰同城、达达、闪送。手头有单的骑手可以催一下，激励 ¥3，催他手头最急的那单。</div><span class="cnt" id="dvRiderMsg"></span><table class="pl"><tr><th>骑手</th><th>归属</th><th>门店</th><th>状态</th><th class="r">手头</th><th class="r">评分</th><th class="r">行程</th><th class="r">准时</th><th class="r"></th></tr>' + (rows || '<tr><td colspan="9">暂无骑手</td></tr>') + '</table></div>';
    if (B.querySelectorAll) B.querySelectorAll('[data-rider-urge]').forEach(function (b) {
      b.addEventListener('click', function () {
        var r = (typeof delivUrgeRider === 'function') ? delivUrgeRider(b.dataset.riderUrge) : null;
        var m = B.querySelector ? B.querySelector('#dvRiderMsg') : null;
        if (m) m.textContent = r ? r.msg : '催单失败，请再试一次。';
      });
    });
    return;
  }
  if (tab === '费用结算') {
    var led = (d.ledger || []).slice(-30).reverse();
    var tot = (typeof delivLedgerSum === 'function') ? delivLedgerSum(d.ledger || []) : { amount: 0, fee: 0, providerFee: 0, subsidy: 0, compensation: 0, profit: 0, income: 0, costs: 0 };
    var lrows = led.map(function (l) {
      return '<tr><td>' + l.id + '</td><td>' + delivStoreName(l.storeId) + '</td><td class="r">¥' + (l.amount || 0) + '</td><td class="r">¥' + (l.fee || 0) + '</td><td class="r">¥' + (l.providerFee || 0) + '</td><td class="r">¥' + (l.subsidy || 0) + '</td><td class="r">¥' + (l.compensation || 0) + '</td><td class="r">' + (l.profit >= 0 ? '+' : '') + '¥' + (l.profit || 0) + '</td><td>' + (l.rating ? l.rating + ' 分' : '—') + '</td><td>' + ((typeof DELIV_ANOMALY_LABEL !== 'undefined' && l.anomaly && DELIV_ANOMALY_LABEL[l.anomaly]) ? DELIV_ANOMALY_LABEL[l.anomaly] : (l.anomaly || '—')) + '</td></tr>';
    }).join('');
    B.innerHTML = '<div class="kpiRow">' + [['菜品收入', '¥' + tot.amount.toLocaleString(), '只计已签收的单；取消的单没收到钱'], ['顾客配送费', '¥' + tot.fee.toLocaleString(), '先扣第三方费用与补贴'], ['第三方费用', '¥' + tot.providerFee.toLocaleString(), '顺丰同城 · 达达 · 闪送'], ['企业补贴', '¥' + tot.subsidy.toLocaleString(), '高峰与雨天给骑手的激励'], ['异常赔偿', '¥' + tot.compensation.toLocaleString(), '超时与损坏的赔付'], ['配送毛利', (tot.profit >= 0 ? '+' : '') + '¥' + tot.profit.toLocaleString(), '扣完费用与赔偿后剩下']].map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>' +
      '<div class="miniCard glass"><h4>每单一笔账 · 最近 30 单</h4><div class="cpNote">配送费不是全算利润：第三方费用、补贴与赔偿先扣掉，剩下的才是毛利。菜品食材成本在每天打烊结算时一次扣。</div><table class="pl"><tr><th>单号</th><th>门店</th><th class="r">菜品</th><th class="r">配送费</th><th class="r">第三方费</th><th class="r">补贴</th><th class="r">赔偿</th><th class="r">毛利</th><th>评分</th><th>异常</th></tr>' + (lrows || '<tr><td colspan="10">今天还没有结清的配送单</td></tr>') + '</table></div>';
    return;
  }
  /* 今日订单 */
  var actives = (d.orders || []).filter(function (o) { return ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0; });
  var done = (d.orders || []).filter(function (o) { return o.state === 'signed' || o.state === 'cancelled' || o.state === 'lost'; }).slice(-12).reverse();
  var orows = actives.map(function (o) {
    return '<tr><td>' + o.id + '</td><td>' + delivStoreName(o.storeId) + '</td><td>' + (o.type === 'pickup' ? '自提' : '外卖') + '</td><td class="r">¥' + o.amount + '</td><td class="r">¥' + o.fee + '</td><td>' + delivStateCn(o.state) + '</td><td>' + delivRiderName(o.riderId) + '</td><td class="r">' + o.etaMin + ' 分钟</td><td>' + ((typeof DELIV_ANOMALY_LABEL !== 'undefined' && o.anomaly && DELIV_ANOMALY_LABEL[o.anomaly.type]) ? DELIV_ANOMALY_LABEL[o.anomaly.type] : '—') + '</td></tr>';
  }).join('');
  var drows = done.map(function (o) {
    return '<tr><td>' + o.id + '</td><td>' + delivStoreName(o.storeId) + '</td><td>' + (o.type === 'pickup' ? '自提' : '外卖') + '</td><td class="r">¥' + o.amount + '</td><td class="r">¥' + o.fee + '</td><td>' + delivStateCn(o.state) + '</td><td>' + (o.rating ? o.rating + ' 分' : '—') + '</td><td class="r">' + (o.cost.profit >= 0 ? '+' : '') + '¥' + o.cost.profit + '</td><td>' + ((typeof DELIV_ANOMALY_LABEL !== 'undefined' && o.anomaly && DELIV_ANOMALY_LABEL[o.anomaly.type]) ? DELIV_ANOMALY_LABEL[o.anomaly.type] : '—') + '</td></tr>';
  }).join('');
  B.innerHTML = ((typeof dlvDeskHTML === 'function') ? dlvDeskHTML() : '') +
    '<div class="kpiRow">' + [['今日配送', st.todayDeliv + ' 单', '已签收的外卖单'], ['准时率', rate + '%', st.todayTimeout + ' 单超时'], ['异常', st.todayAnomaly + ' 单', '取消 · 损坏 · 丢失都在内'], ['今日配送毛利', (st.todayProfit >= 0 ? '+' : '') + '¥' + st.todayProfit.toLocaleString(), '扣完费用与赔偿后剩下'], ['复购率', (st.repurchase || (typeof DELIV_REPURCHASE_BASE === 'number' ? DELIV_REPURCHASE_BASE : 41)) + '%', '差评多了会往下掉'], ['在途', actives.length + ' 单', '正在做与正在送的单']].map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>' +
    '<div class="toolRow"><button class="actBtn" id="dvNew">来一单外卖</button><button class="actBtn" id="dvNewPick">来一单自提</button><span class="cnt" id="dvMsg"></span></div>' +
    '<div class="miniCard glass"><h4>在途订单 · ' + actives.length + ' 单</h4><table class="pl"><tr><th>单号</th><th>门店</th><th>类型</th><th class="r">菜品</th><th class="r">配送费</th><th>状态</th><th>骑手</th><th class="r">预计送达</th><th>异常</th></tr>' + (orows || '<tr><td colspan="9">现在没有在途的单</td></tr>') + '</table></div>' +
    '<div class="miniCard glass"><h4>最近完结 · ' + done.length + ' 单</h4><table class="pl"><tr><th>单号</th><th>门店</th><th>类型</th><th class="r">菜品</th><th class="r">配送费</th><th>状态</th><th>评分</th><th class="r">毛利</th><th>异常</th></tr>' + (drows || '<tr><td colspan="9">今天还没有完结的单</td></tr>') + '</table></div>';
  var mk = function (type) {
    return function () {
      var stores = [];
      try { stores = GAME.state.stores.list || []; } catch (e) {}
      /* v2.4 来一单默认取当前城市的店（切到深圳/成都后不再默认下广州的单）；
       * 本城无店时回退广州店、再回退任意一家，不空手而回。 */
      var cur = '广州';
      try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.currentCity === 'function') cur = GAME.sel.currentCity() || '广州'; } catch (e) {}
      var s = stores.find(function (x) { return x.city === cur; }) || stores.find(function (x) { return x.city === '广州'; }) || stores[0];
      if (!s) return;
      var o = GAME.mut.delivery.placeOrder({ storeId: s.id, type: type });
      var m = $('#dvMsg');
      if (m) m.textContent = o ? '✔ 已下单 ' + o.id + '（' + s.name + '），骑手正在赶来。' : '下单失败，请稍后再试。';
      renderSection('delivery', '今日订单');
    };
  };
  if (typeof dlvDeskBind === 'function' && B.querySelector) {
    var desk = B.querySelector('#dlvDesk');
    if (desk) dlvDeskBind(desk, function () { if (typeof renderSection === 'function') renderSection('delivery', '今日订单'); });
  }
  var b1 = $('#dvNew'); if (b1) b1.addEventListener('click', mk('delivery'));
  var b2 = $('#dvNewPick'); if (b2) b2.addEventListener('click', mk('pickup'));
}
