/* ================= 总部界面深优（sandbox/ui393.js）v3.93 =================
 * 全面深查修复：前三版新卡（chain390aBox 这类带 a/b 的
 * 编号）没被 [id$="390Box"] 选中，归摊、置顶、加固全
 * 漏掉，分组筛选对新卡无效。这一层逐张登记归摊、补
 * 加固、粘性条封高内滚。纯摆法，不碰经营数值。 */
var UI393_CARDS = {
  chain390abox: 'ops', chain390bbox: 'ops', asset390box: 'ops',
  chain391abox: 'ops', chain391bbox: 'ops', asset391box: 'ops',
  chain392abox: 'ops', chain392bbox: 'people', asset392box: 'ops'
};
var UI393_CSS = [
  '#sheetBody [id^="chain39"][id$="Box"],' +
    '#sheetBody [id^="asset39"][id$="Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere}',
  '#sheetBody [id^="chain39"][id$="Box"] *,' +
    '#sheetBody [id^="asset39"][id$="Box"] *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain39"][id$="Box"] table,' +
    '#sheetBody [id^="asset39"][id$="Box"] table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain39"][id$="Box"] button,' +
    '#sheetBody [id^="asset39"][id$="Box"] button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#hqsplit370Bar{max-height:168px!important;overflow-y:auto!important;' +
    'scrollbar-gutter:stable;scroll-padding-top:8px;' +
    'scroll-padding-bottom:56px}',
  /* 名单展开/目录展开时条放开限高（v4.21 深查）：168px
   * 钉死会把名单行后几行、新三档与名单本体裁在条外，
   * 展开类也长不高。展开态放到 72dvh 内滚，带
   * scroll-padding，键盘落点整钮可见不半藏。 */
  '#hqsplit370Bar.v377Open,' +
    '#hqsplit370Bar:has(#ui406BusyList:not([hidden])){' +
    'max-height:min(72dvh,680px)!important;' +
    'overflow-y:auto!important;overflow-x:hidden!important;' +
    'scroll-padding-top:8px;scroll-padding-bottom:56px;' +
    'scrollbar-gutter:stable}',
  '@media (max-width:960px){#hqsplit370Bar{max-height:188px!important}' +
    '#hqsplit370Bar.v377Open,' +
    '#hqsplit370Bar:has(#ui406BusyList:not([hidden])){' +
    'max-height:min(72dvh,680px)!important}}',
  '@media (max-width:640px){#hqsplit370Bar{max-height:208px!important}' +
    '#hqsplit370Bar.v377Open,' +
    '#hqsplit370Bar:has(#ui406BusyList:not([hidden])){' +
    'max-height:min(72dvh,680px)!important}}'
].join('\n');
function ui393Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (UI393_CARDS[nid]) return UI393_CARDS[nid];
  try {
    if (typeof ui392Classify === 'function') {
      return ui392Classify(id, title);
    }
  } catch (e) {}
  return '';
}
function _ui393All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui393Sync() {
  var moved = 0;
  _ui393All('#sheetBody [id^="chain39"][id$="Box"],' +
    '#sheetBody [id^="asset39"][id$="Box"]').forEach(function (card) {
    try {
      var group = ui393Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        moved += 1;
      }
      if (card.dataset && !card.dataset.ui393Top) {
        card.dataset.ui393Top = '1';
        if (card.style && !card.style.order) card.style.order = '-22';
      }
    } catch (e) {}
  });
  return moved;
}
function ui393Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById('ui393-style');
    var cssOk = el && el.textContent === UI393_CSS;
    _ui393Sync();
    if (cssOk) return false;
    return ui393Install();
  } catch (e) { return false; }
}
var _ui393Watching = false;
function ui393Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById('ui393-style');
    if (old) { old.textContent = UI393_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui393-style';
      el.textContent = UI393_CSS;
      document.head.appendChild(el);
    }
    _ui393Sync();
    if (!_ui393Watching && typeof setInterval === 'function') {
      _ui393Watching = true;
      setInterval(ui393Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
function ui393Mount() { return ui393Install(); }
function ui393Init() { return ui393Install(); }
ui393Install();
/* ================= 总部界面深优结束 v3.93 ================= */
