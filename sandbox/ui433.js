/* ================= 界面深查修复（sandbox/ui433.js）v4.33 =================
 * 自执行 ui433Install()，也可显式调 ui433Init() /
 * ui433Mount()，重复调不会摆出第二份。只修摆法与
 * 名单打不开时的兜底，不改一笔经营数值、不落存档键：
 * 一、功能页右缘裁切：左导航让位后页宽按视口减
 * 一百四十二像素封顶，右缘与关闭钮整枚留在屏内。
 * 二、提醒条不再压功能页：层级退到功能页之下，
 * 摆在左导航右侧、城市面板左侧那段空处。
 * 三、底部动态条不再下溢：条高给足，钮高收进条里。
 * 四、总部提示行不再半行裁切：分组条不再限高内滚，
 * 随页一起滚，提示行与钮行整行露出。
 * 五、门店名单打不开时下半页不再空着：名单那套
 * 表格件提前备好，进页不用等；万一还是没赶上，
 * 先按门店账摆一张能看的名单，点行照样进单店。
 * 界面话只写游戏世界的事。 */
var UI433_CSS = [
  /* 一、功能页：左内边距 118 让开左导航，页宽
   * min(1380px, 100vw - 142px)，118 + 页宽 + 右
   * 内边距 12 还余 12，1280 / 1440 右缘都不出屏 */
  '@media (min-width:961px){' +
    '#sheetWrap{padding:70px 12px 12px 118px!important;' +
    'box-sizing:border-box;place-items:stretch center}' +
    '#sheet{width:min(1380px,calc(100vw - 142px))!important;' +
    'max-width:min(1380px,calc(100vw - 142px))!important;' +
    'height:min(840px,calc(100dvh - 82px))!important;' +
    'max-height:calc(100dvh - 82px)!important;' +
    'margin:0 auto;box-sizing:border-box}' +
    '#sheet .sh .x{flex:0 0 auto}}',
  /* 二、提醒条：退到功能页（650）之下，左导航右侧
   * 起摆，宽度不伸进右侧城市面板 */
  '#toast{top:66px!important;bottom:auto!important;' +
    'left:118px!important;right:auto!important;' +
    'width:min(430px,calc(100vw - 430px))!important;' +
    'max-width:min(430px,calc(100vw - 430px))!important;' +
    'box-sizing:border-box;z-index:640!important;' +
    'transform:translateY(-16px)!important;' +
    'overflow-wrap:anywhere}',
  '#toast.on{transform:translateY(0)!important}',
  '@media (max-width:960px){#toast{left:12px!important;' +
    'width:calc(100vw - 24px)!important;' +
    'max-width:calc(100vw - 24px)!important}}',
  /* 三、动态条：行高 46 给足，钮高 34 收进条内，
   * 内容不再从条底溢出去 */
  '@media (min-width:961px){' +
    '#twin{grid-template-rows:58px minmax(0,1fr) 172px 46px!important}' +
    '#ticker{min-height:0;overflow:hidden;box-sizing:border-box}' +
    '#ticker .tkBtn,#ticker .spd button{height:34px;' +
    'min-height:34px;box-sizing:border-box}}',
  /* 四、总部提示行：分组条取消 168px 限高内滚与粘顶，
   * 随功能页一起滚，提示行、钮行不再半行贴边裁切 */
  '#hqsplit370Bar{max-height:none!important;' +
    'overflow:visible!important;position:static!important}',
  '#hqsplit370Bar.v377Open,' +
    '#hqsplit370Bar:has(#ui406BusyList:not([hidden])){' +
    'max-height:none!important;overflow:visible!important}',
  /* 五、门店名单兜底表：与名单同宽，窄了卡里横滚 */
  '#storeTbl .ui433StoreTbl{width:100%;min-width:760px;' +
    'border-collapse:collapse;font-size:13px}',
  '#storeTbl .ui433StoreWrap{overflow-x:auto;max-width:100%}',
  '#storeTbl .ui433StoreTbl th,#storeTbl .ui433StoreTbl td{' +
    'padding:8px 10px;text-align:left;white-space:nowrap;' +
    'border-bottom:1px solid rgba(255,255,255,.08)}',
  '#storeTbl .ui433StoreTbl tbody tr{cursor:pointer}',
  '@media (prefers-reduced-motion: reduce){' +
    '#toast{transition:none!important}}',
].join('\n');

/* 页宽算式（只算摆法）：左让 118、右留 12，
 * 页宽取 1380 与视口减 142 的小者，右缘不出屏。 */
function ui433SheetWidth(vw) {
  return Math.min(1380, vw - 142);
}
function ui433SheetFits(vw) {
  return 118 + ui433SheetWidth(vw) + 12 <= vw;
}

function _ui433ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui433Esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _ui433Money(v) {
  try {
    if (typeof fmt === 'function') return fmt(v || 0);
  } catch (e) {}
  return '¥' + Number(v || 0).toLocaleString('en-US');
}
/* 门店名单兜底行：只读门店账现摆，不编数；
 * 账上没有的格子明说暂缺。 */
function ui433StoreRowsHTML(list) {
  var rows = (Array.isArray(list) ? list : []).map(function (s) {
    s = s || {};
    var cells = [
      s.name || '暂缺',
      s.mgr || '暂缺',
      ((s.city || '暂缺') + ' · ' + (s.zone || '暂缺')),
      _ui433Money(s.revenue),
      _ui433Money(s.profit),
      (s.area != null ? s.area + '㎡' : '暂缺'),
      s.status || '营业中',
      (s.rating != null ? s.rating : '暂缺'),
      (s.health != null ? s.health + ' 分' : '暂缺'),
      s.cert || '暂缺',
    ];
    return '<tr data-ui433-store-id="' +
      _ui433Esc(s.id == null ? '' : s.id) + '">' +
      cells.map(function (c) {
        return '<td>' + _ui433Esc(c) + '</td>';
      }).join('') + '</tr>';
  }).join('');
  return '<div class="ui433StoreWrap">' +
    '<table class="ui433StoreTbl"><thead><tr>' +
    ['门店', '店长', '城市 · 商圈', '今日营收', '净利润',
      '面积', '状态', '评分', '健康度', '证照']
      .map(function (t) { return '<th>' + t + '</th>'; }).join('') +
    '</tr></thead><tbody>' + rows + '</tbody></table></div>';
}
/* 名单没打开（占位话还在）且门店账在手边时，
 * 换上兜底名单；已经摆好的名单不动。 */
function ui433RescueStoreList(el, list) {
  if (!el || !Array.isArray(list) || !list.length) return false;
  var txt = String(el.textContent || '');
  if (txt.indexOf('暂时打不开') < 0) return false;
  if (el.dataset && el.dataset.ui433Rescued) return false;
  el.innerHTML = ui433StoreRowsHTML(list);
  if (el.dataset) el.dataset.ui433Rescued = '1';
  if (el.addEventListener && !(el.dataset && el.dataset.ui433Click)) {
    if (el.dataset) el.dataset.ui433Click = '1';
    el.addEventListener('click', function (e) {
      try {
        var tr = e && e.target && e.target.closest
          ? e.target.closest('[data-ui433-store-id]') : null;
        if (!tr) return;
        var id = tr.getAttribute('data-ui433-store-id');
        var store = list.filter(function (s) {
          return String(s && s.id) === String(id);
        })[0];
        var body = _ui433ById('sheetBody');
        if (store && body && typeof storeDetail === 'function') {
          storeDetail(body, store);
        }
      } catch (err) {}
    });
  }
  return true;
}
function _ui433StoreList() {
  try {
    if (typeof BIZ !== 'undefined' && BIZ &&
        Array.isArray(BIZ.storesX)) return BIZ.storesX;
  } catch (e) {}
  return null;
}
/* 名单那套表格件提前备好：进门店页时不用现等
 * 下载，免得等太久被判打不开、下半页空着。
 * 只备一份，已在场就不重复下。 */
function _ui433PreloadTableKit() {
  try {
    if (typeof document === 'undefined' || !document.head ||
        !document.createElement) return false;
    if (typeof Tabulator !== 'undefined') return false;
    if (_ui433ById('ui433-tabulator-preload')) return false;
    var css = document.createElement('link');
    css.id = 'ui433-tabulator-css';
    css.rel = 'stylesheet';
    css.href = 'vendor/tabulator.min.css';
    document.head.appendChild(css);
    var js = document.createElement('script');
    js.id = 'ui433-tabulator-preload';
    js.src = 'vendor/tabulator.min.js';
    document.head.appendChild(js);
    return true;
  } catch (e) { return false; }
}
function _ui433Sync() {
  _ui433PreloadTableKit();
  var el = _ui433ById('storeTbl');
  if (el) ui433RescueStoreList(el, _ui433StoreList());
  return 1;
}
function ui433Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui433ById('ui433-style');
    var cssOk = el && el.textContent === UI433_CSS;
    _ui433Sync();
    if (cssOk) return false;
    return ui433Install();
  } catch (e) { return false; }
}
var _ui433Watching = false;
function ui433Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui433ById('ui433-style');
    if (old) { old.textContent = UI433_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui433-style';
      el.textContent = UI433_CSS;
      document.head.appendChild(el);
    }
    _ui433Sync();
    if (!_ui433Watching && typeof setInterval === 'function') {
      _ui433Watching = true;
      setInterval(ui433Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui433Mount() { return ui433Install(); }
function ui433Init() { return ui433Install(); }
ui433Install();
/* ================= 界面深查修复结束 v4.33 ================= */
