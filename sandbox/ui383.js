/* ================= 全站半切行清零 v3.83（sandbox/ui383.js） =================
 * 集成说明（集成组）：拼版排在 ui382.js 之后（新块
 * start 标记即本文件首行，须同步把 ui382.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v383Install()），也可显式调
 * ui383Mount()，重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、去底部渐隐：抽屉、底卡、右面板底边那层渐隐会把
 *     贴边的一行淡掉半截，一律撤掉，行要么全露要么
 *     滑下去看，不许半露半藏。
 * 二、滚动区末行看全：每个滚动容器底部留白不少于一行
 *     高，末行再留一口气，滑到底最后一行整行露在
 *     容器里，不被底边切、不被底卡埋。
 * 三、行本身完整：表格行、列表行、卡片行高度随内容走，
 *     行高给足，单元格长话折行，不定死高度切掉第二行。
 * 四、粘性条不盖行：锚点预留沿用粘性条实高，行滑到
 *     条下也整行露出来。
 * 五、本版新卡（383Box）同口径加固并归摊置顶；页尾
 *     一句「行看全」提示摆在内容末尾，纯显示不盖行。
 * 界面话只说游戏世界的事。 */
var V383_CSS = [
  /* —— 一、去底部渐隐：贴边行不再被淡掉半截 —— */
  '#sheetBody,#bottom .bcard,#cityPanel,#rail,#evPanel,' +
    '.wbBody,.kbCol,.imm-dialog{mask-image:none!important;' +
    '-webkit-mask-image:none!important}',
  /* —— 二、滚动容器：底部留白不少于一行高 —— */
  '#sheetBody{scroll-padding-top:var(--v382-sticky-h,156px);' +
    'scroll-padding-bottom:72px;padding-bottom:72px!important;' +
    'overflow-x:hidden;scrollbar-gutter:stable}',
  '#cityPanel,#evPanel,.wbBody,.kbCol{scroll-padding-top:16px;' +
    'scroll-padding-bottom:56px;padding-bottom:56px!important;' +
    'overflow-x:hidden;scrollbar-gutter:stable}',
  '#bottom .bcard{overflow-y:auto!important;overflow-x:hidden;' +
    'max-height:100%;scroll-padding-top:12px;' +
    'scroll-padding-bottom:56px;padding-bottom:56px!important;' +
    'scrollbar-gutter:stable;box-sizing:border-box}',
  '#rail{scroll-padding-top:12px;scroll-padding-bottom:56px;' +
    'padding-bottom:56px!important;scrollbar-gutter:stable}',
  '#crSheet{scroll-padding-top:12px;scroll-padding-bottom:56px;' +
    'padding-bottom:56px!important;scrollbar-gutter:stable}',
  '#hqsplit370Bar.v377Open{scroll-padding-top:8px;' +
    'scroll-padding-bottom:56px;padding-bottom:56px!important}',
  '.modal,.drawer,.popover,[role="dialog"]{scroll-padding-top:16px;' +
    'scroll-padding-bottom:56px;scrollbar-gutter:stable}',
  /* 内层小滚动区（名单、流水一类）同样留足底 */
  '#sheetBody [class*="scroll"],#sheetBody [class*="Scroll"],' +
    '#sheetBody [class*="list"],#sheetBody [class*="List"],' +
    '.cap-table-wrap,.trace321-scroll{scroll-padding-top:12px;' +
    'scroll-padding-bottom:56px;scrollbar-gutter:stable}',
  /* —— 末行留一口气：滑到底整行露，不贴底边 —— */
  '#sheetBody>*:last-child,#cityPanel>*:last-child,' +
    '#evPanel>*:last-child,.wbBody>*:last-child,' +
    '.kbCol>*:last-child,#bottom .bcard>*:last-child,' +
    '#rail>*:last-child,#crSheet>*:last-child{' +
    'margin-bottom:16px!important}',
  '#sheetBody li:last-child,#cityPanel li:last-child,' +
    '#bottom li:last-child,#sheetBody [class*="Row"]:last-child,' +
    '#bottom [class*="Row"]:last-child,' +
    '#cityPanel [class*="Row"]:last-child{' +
    'margin-bottom:12px!important}',
  '#sheetBody tbody tr:last-child td,#bottom tbody tr:last-child td,' +
    '#cityPanel tbody tr:last-child td{padding-bottom:12px}',
  /* —— 三、行完整：高度随内容、行高给足、长话折行 —— */
  '#sheetBody tr,#bottom tr,#cityPanel tr,#evPanel tr,' +
    '#sheetBody li,#bottom li,#cityPanel li,' +
    '#sheetBody [class*="Row"],#bottom [class*="Row"],' +
    '#cityPanel [class*="Row"],#evPanel [class*="Row"]{' +
    'height:auto!important;max-height:none;min-height:40px;' +
    'line-height:1.45;box-sizing:border-box;flex-wrap:wrap}',
  '#sheetBody [class*="Row"]>*,#bottom [class*="Row"]>*,' +
    '#cityPanel [class*="Row"]>*{min-width:0;max-width:100%;' +
    'box-sizing:border-box}',
  '#bottom .todoRow,#bottom .rankRow{min-height:42px;' +
    'line-height:1.45;height:auto!important}',
  '#bottom .todoRow>*,#bottom .rankRow>*{' +
    'white-space:normal!important;overflow:visible!important;' +
    'text-overflow:clip!important;overflow-wrap:anywhere}',
  /* 表格单元格折行：第二行字不被行高切掉 */
  '#sheetBody table,#bottom table,#cityPanel table{max-width:100%;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody td,#sheetBody th,#bottom td,#bottom th,' +
    '#cityPanel td,#cityPanel th{height:auto;min-height:40px;' +
    'line-height:1.45;padding-top:7px;padding-bottom:7px;' +
    'vertical-align:middle;white-space:normal;' +
    'overflow-wrap:anywhere;word-break:break-word;' +
    'box-sizing:border-box}',
  /* —— 四、粘性条不盖行：行滑到条下整行露 —— */
  '#sheetBody>*,#sheetBody tr,#sheetBody li,' +
    '#sheetBody [class*="Row"]{' +
    'scroll-margin-top:var(--v382-sticky-h,156px);' +
    'scroll-margin-bottom:72px}',
  '#cityPanel>*,#bottom .bcard>*,#rail>*{scroll-margin-top:16px;' +
    'scroll-margin-bottom:56px}',
  /* —— 五、页尾「行看全」提示：摆在内容末尾，不盖行 —— */
  '#v383RowHint{display:block;order:999;max-width:100%;' +
    'min-width:0;box-sizing:border-box;margin:18px 0 8px;' +
    'padding:10px 14px;min-height:42px;line-height:1.45;' +
    'text-align:center;font-size:12.5px;font-weight:700;' +
    'color:inherit;border:1px solid rgba(245,200,107,.55);' +
    'background:rgba(240,154,31,.12);border-radius:999px;' +
    'overflow-wrap:anywhere;pointer-events:none;user-select:none}',
  '#v383RowHint[hidden]{display:none!important}',
  /* —— 本版新卡同口径加固 —— */
  '#sheetBody [id$="383Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="383Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="383Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="383Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-bottom:56px;padding-bottom:8px;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="383Box"] td,#sheetBody [id$="383Box"] th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id$="383Box"] tr,#sheetBody [id$="383Box"] li,' +
    '#sheetBody [id$="383Box"] [class*="Row"]{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id$="383Box"]>*:last-child{margin-bottom:12px}',
  '#sheetBody [id$="383Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="383Box"] input,#sheetBody [id$="383Box"] select,' +
    '#sheetBody [id$="383Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="383Box"] img,#sheetBody [id$="383Box"] svg,' +
    '#sheetBody [id$="383Box"] canvas,#sheetBody [id$="383Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="383Box"] pre,#sheetBody [id$="383Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  /* —— 窄宽：底留白仍不少于一行，行高再给足 —— */
  '@media (max-width:960px){' +
    '#sheetBody{scroll-padding-bottom:64px;' +
    'padding-bottom:64px!important}' +
    '#sheetBody tr,#sheetBody li,#sheetBody [class*="Row"]{' +
    'min-height:42px}}',
  '@media (max-width:640px){' +
    '#sheetBody [id$="383Box"] button{flex:1 1 calc(50% - 4px)}' +
    '#v383RowHint{font-size:12px;padding:9px 10px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody,#cityPanel,#bottom .bcard{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v383Classify(id, title) {
  try {
    if (typeof v382Classify === 'function') {
      return v382Classify(id, title);
    }
  } catch (e) {}
  var nid = String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
  if (/^(tax|funds|fin|cash|cost|wealth|bank|credit|price)/.test(nid)) {
    return 'fin';
  }
  if (/^(reg|compliance|gov|law|audit|safe)/.test(nid)) return 'reg';
  if (/^(employee|org|hr|talent|people|staff)/.test(nid)) {
    return 'people';
  }
  if (/^(family|resident|life|social|marry|neighbor)/.test(nid)) {
    return 'life';
  }
  if (/^(supply|inv|equip|utility|marketing|store|kitchen|delivery|dish|order|causal|member|city|map|eng|build|ingredient|rent|cannibal)/.test(nid)) {
    return 'ops';
  }
  return '';
}
/* 容器底部留白：一行高再加一口气，量不到按常行高兜底，
 * 封顶防留出一大片空。纯摆法，不碰数值。 */
function v383BottomPad(rowHeight) {
  var h = Math.round(+rowHeight || 0);
  if (h <= 0) return 56;
  var pad = h + 16;
  if (pad < 56) pad = 56;
  if (pad > 128) pad = 128;
  return pad;
}
/* 一行有没有被切：行与可见区相交却没整行露出来，
 * 不管是被底边切、被粘性条盖，都算半切。只判定。 */
function v383HalfCut(input) {
  var o = input || {};
  var top = +o.rowTop || 0;
  var bottom = +o.rowBottom || 0;
  var viewTop = +o.viewTop || 0;
  var viewBottom = +o.viewBottom || 0;
  var sticky = +o.stickyBottom || 0;
  var effTop = Math.max(viewTop, sticky);
  var intersects = bottom > effTop && top < viewBottom;
  var fully = top >= effTop - 0.5 && bottom <= viewBottom + 0.5;
  return {
    intersects: intersects,
    fullyVisible: intersects && fully,
    halfCut: intersects && !fully,
    cutTopPx: Math.max(0, Math.round(effTop - top)),
    cutBottomPx: Math.max(0, Math.round(bottom - viewBottom)),
  };
}
/* 页尾提示说什么：滑没滑到底、这一页装不装得下，
 * 只看滚动位置，纯显示，不改任何经营数。 */
function v383ScrollHint(input) {
  var o = input || {};
  var sh = +o.scrollHeight || 0;
  var ch = +o.clientHeight || 0;
  var st = +o.scrollTop || 0;
  var scrollable = sh > ch + 2;
  var remaining = Math.max(0, Math.round(sh - ch - st));
  var atBottom = !scrollable || remaining <= 2;
  return {
    scrollable: scrollable,
    atBottom: atBottom,
    remaining: remaining,
    label: !scrollable
      ? '✓ 这一页的行都看全了'
      : (atBottom
        ? '✓ 已经看到最后一行，都看全了'
        : '↓ 往下还有，滑到底最后一行也看全'),
  };
}
function _v383All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v383ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
/* 页尾「行看全」提示：摆在内容最末尾、随内容一起滑，
 * 不浮在行上、不盖任何一行；空页不摆。纯显示。 */
function _v383Hint() {
  var body = _v383ById('sheetBody');
  if (!body || !body.appendChild) return null;
  var hint = _v383ById('v383RowHint');
  try {
    if (!hint) {
      hint = document.createElement('div');
      hint.id = 'v383RowHint';
      if (hint.setAttribute) {
        hint.setAttribute('role', 'status');
        hint.setAttribute('aria-live', 'polite');
      }
    }
    if (hint.parentNode !== body || body.lastChild !== hint) {
      body.appendChild(hint);
    }
    var kids = body.children ? body.children.length : 2;
    hint.hidden = kids <= 1;
    var st = v383ScrollHint({
      scrollHeight: body.scrollHeight,
      clientHeight: body.clientHeight,
      scrollTop: body.scrollTop,
    });
    if (hint.textContent !== st.label) hint.textContent = st.label;
    if (hint.dataset) {
      hint.dataset.v383State = !st.scrollable
        ? 'fits' : (st.atBottom ? 'bottom' : 'more');
    }
    if (body.addEventListener && body.dataset &&
        !body.dataset.v383HintBound) {
      body.dataset.v383HintBound = '1';
      body.addEventListener('scroll', _v383Hint, { passive: true });
    }
  } catch (e) {}
  return hint;
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v383NewCards() {
  var body = _v383ById('sheetBody');
  var bar = _v383ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v383All('#sheetBody [id$="383Box"]').forEach(function (card) {
    try {
      var title = '';
      if (card.querySelector) {
        var h = card.querySelector('h4');
        if (h && h.textContent) title = String(h.textContent).trim();
      }
      var group = v383Classify(card.id, title);
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v383Top) {
        card.dataset.v383Top = '1';
        if (card.style) card.style.order = '-16';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function v383Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v383ById('v383-style');
    var cssOk = el && el.textContent === V383_CSS;
    _v383NewCards();
    _v383Hint();
    if (cssOk) return false;
    return v383Install();
  } catch (e) { return false; }
}
var _v383Watching = false;
function v383Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v383ById('v383-style');
    if (old) { old.textContent = V383_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v383-style';
      el.textContent = V383_CSS;
      document.head.appendChild(el);
    }
    _v383NewCards();
    _v383Hint();
    if (!_v383Watching && typeof setInterval === 'function') {
      _v383Watching = true;
      setInterval(v383Guard, 1500);
      try {
        if (typeof addEventListener === 'function') {
          addEventListener('resize', _v383Hint);
        }
      } catch (e) {}
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui383Mount() { return v383Install(); }
v383Install();
/* ================= 全站半切行清零结束 v3.83 ================= */
