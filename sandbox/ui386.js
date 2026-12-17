/* ================= 长卡收起与遮挡加固 v3.86（sandbox/ui386.js） =================
 * 集成说明（集成组）：拼版排在 ui385.js 之后（新块
 * start 标记即本文件首行，须同步把 ui385.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v386Install()），也可显式调
 * ui386Mount()，重复调不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：总部长页里特别长的卡（摆出来有
 *     一大截高）题头下多一枚「收起这张」钮，点一下只
 *     留题头与「展开这张」钮，下面的卡立刻顶上来，不
 *     用一路翻过它；收起哪几张这一回记着，翻去别的
 *     页再回来、卡重新摆一遍，也还是收起的样子，点
 *     「展开这张」随时放回来。短卡不加钮，不添乱；
 *     钮在卡里面占自己一行，至少 44px 高，不压题头、
 *     不盖卡里的字，窄屏也不横溢。
 * 二、弹层与提示条四边钳制：宽不超屏边留白，长话
 *     折行，钮至少 44px，不被屏边切掉半截。
 * 三、本版新卡（386Box）同口径加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var V386_CSS = [
  /* —— 一、长卡收起钮：占自己一行，不压题头不盖字 —— */
  '#sheetBody .v386FoldRow{display:flex;justify-content:flex-end;' +
    'align-items:center;gap:8px;box-sizing:border-box;' +
    'max-width:100%;min-width:0;margin:6px 0 2px}',
  '#sheetBody .v386FoldBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:13px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#sheetBody .v386FoldBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#sheetBody .v386FoldBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:2px}',
  '#sheetBody .v386Folded>.v386FoldRow{margin-bottom:6px}',
  '#sheetBody .v386Folded .v386FoldBtn{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* 收起时只留题头与展开钮，其余整段收走、不留半截 */
  '#sheetBody .v386Folded>*:not(.v386Keep):not(.v386FoldRow)' +
    '{display:none!important}',
  /* —— 二、弹层与提示条钳制：不超屏、不切半截 —— */
  '#sheet,.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"],#toast{max-width:calc(100vw - 24px)!important;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '.modal,.drawer,.popover,.imm-dialog,#crSheet,[role="dialog"]' +
    '{max-height:calc(100dvh - 24px)!important;overflow:auto;' +
    'overscroll-behavior:contain;scrollbar-gutter:stable;' +
    'scroll-padding-top:16px;scroll-padding-bottom:56px}',
  '#toast{max-height:calc(100dvh - 24px);overflow-y:auto;' +
    'overscroll-behavior:contain;scrollbar-gutter:stable}',
  '#toast button,.modal button,.drawer button,.popover button,' +
    '.imm-dialog button,[role="dialog"] button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3;box-sizing:border-box}',
  '#toast *,.modal>*,.drawer>*,.popover>*,.imm-dialog>*,#crSheet>*,' +
    '[role="dialog"]>*{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-wrap:anywhere}',
  '#sheetBody>*{max-width:100%;min-width:0;box-sizing:border-box}',
  /* —— 三、本版新卡同口径加固 —— */
  '#sheetBody [id$="386Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="386Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="386Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="386Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-bottom:56px;padding-bottom:8px;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="386Box"] td,#sheetBody [id$="386Box"] th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id$="386Box"] tr,#sheetBody [id$="386Box"] li,' +
    '#sheetBody [id$="386Box"] [class*="Row"]{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id$="386Box"]>*:last-child{margin-bottom:12px}',
  '#sheetBody [id$="386Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="386Box"] input,#sheetBody [id$="386Box"] select,' +
    '#sheetBody [id$="386Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="386Box"] img,#sheetBody [id$="386Box"] svg,' +
    '#sheetBody [id$="386Box"] canvas,#sheetBody [id$="386Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="386Box"] pre,#sheetBody [id$="386Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#sheetBody .v386FoldBtn{flex:1 1 auto;padding:8px 11px;' +
    'font-size:12.5px}' +
    '#sheetBody [id$="386Box"] button{flex:1 1 calc(50% - 4px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v386Classify(id, title) {
  try {
    if (typeof v385Classify === 'function') {
      return v385Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 哪张卡给收起钮：总部页直摆的卡、认得出是哪张、
 * 摆出来够长、题头之外还有正文可收，才给；短卡、
 * 没名字的卡、整卡就一团的卡都不加，免得添乱。
 * 只判定，不改任何经营数。 */
function v386FoldEligible(input) {
  var o = input || {};
  var id = String(o.id == null ? '' : o.id);
  if (!/Box$/.test(id)) return false;
  if (o.empty) return false;
  if (!(+o.childCount >= 2)) return false;
  if (!o.hasTitle) return false;
  return (+o.height || 0) >= 520;
}
/* 收起记在这一回里：点一下记下、再点放回来，
 * 不往存档里写。回这张现在收没收、共收了几张。 */
var _v386Folded = {};
function v386ToggleFold(id) {
  var key = String(id == null ? '' : id);
  if (!key) return { folded: false, count: v386FoldCount() };
  if (_v386Folded[key]) delete _v386Folded[key];
  else _v386Folded[key] = true;
  return { folded: !!_v386Folded[key], count: v386FoldCount() };
}
function v386FoldCount() {
  var n = 0;
  for (var k in _v386Folded) {
    if (Object.prototype.hasOwnProperty.call(_v386Folded, k)) n += 1;
  }
  return n;
}
function v386ExpandAll() {
  _v386Folded = {};
  _v386SyncFolds();
  return 0;
}
function _v386All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v386ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _v386Kids(el) {
  var out = [];
  try {
    var kids = el && (el.children || el.childNodes);
    if (kids && typeof kids.length === 'number') {
      for (var i = 0; i < kids.length; i++) {
        if (kids[i] && (kids[i].nodeType == null ||
            kids[i].nodeType === 1)) out.push(kids[i]);
      }
    }
  } catch (e) {}
  return out;
}
function _v386HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _v386SetClass(el, name, on) {
  try {
    if (el.classList && el.classList.toggle) {
      el.classList.toggle(name, !!on);
      return;
    }
  } catch (e) {}
  var parts = String(el.className || '').split(/\s+/)
    .filter(function (p) { return p && p !== name; });
  if (on) parts.push(name);
  el.className = parts.join(' ');
}
/* 题头是哪一截：直接摆着的标题，或装着标题的那一截。 */
function _v386HeaderOf(card) {
  var kids = _v386Kids(card);
  for (var i = 0; i < kids.length; i++) {
    var tag = String(kids[i].tagName || '').toLowerCase();
    if (tag === 'h4' || tag === 'h3') return kids[i];
    try {
      if (kids[i].querySelector && kids[i].querySelector('h4')) {
        return kids[i];
      }
    } catch (e) {}
  }
  return null;
}
function _v386TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 钮上的话跟着收没收走，读屏也听得清是哪张卡。 */
function _v386PaintBtn(card, btn, foldId) {
  var folded = !!_v386Folded[foldId || card.id];
  var title = _v386TitleOf(card);
  btn.textContent = folded ? '▸ 展开这张' : '▾ 收起这张';
  if (btn.setAttribute) {
    btn.setAttribute('aria-expanded', folded ? 'false' : 'true');
    btn.setAttribute('aria-label',
      (folded ? '展开' : '收起') + (title ? '「' + title + '」' : '这张卡'));
    btn.setAttribute('title',
      folded ? '把这张卡放回来' : '先收起这张，下面的卡顶上来');
  }
  _v386SetClass(card, 'v386Folded', folded);
}
/* 给一张长卡摆收起钮：只摆一份，摆在题头下面自己
 * 一行；卡重新摆过就按记着的样子收好或展开。 */
function _v386EnsureFold(card, foldId) {
  try {
    if (!card || !(foldId || card.id)) return false;
    foldId = foldId || card.id;
    var row = null;
    _v386Kids(card).forEach(function (k) {
      if (_v386HasClass(k, 'v386FoldRow')) row = k;
    });
    if (row) {
      var btn0 = row.querySelector &&
        row.querySelector('.v386FoldBtn');
      if (btn0) _v386PaintBtn(card, btn0, foldId);
      return true;
    }
    var kids = _v386Kids(card);
    var eligible = v386FoldEligible({
      id: foldId,
      height: +card.offsetHeight || 0,
      childCount: kids.length,
      hasTitle: !!_v386TitleOf(card),
      empty: !String(card.textContent || '').trim(),
    });
    if (!eligible) return false;
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var header = _v386HeaderOf(card);
    if (header) _v386SetClass(header, 'v386Keep', true);
    row = document.createElement('div');
    row.className = 'v386FoldRow';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'v386FoldBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        v386ToggleFold(foldId);
        _v386PaintBtn(card, btn, foldId);
      });
    }
    row.appendChild(btn);
    var ref = header ? header.nextSibling : card.firstChild;
    if (card.insertBefore) card.insertBefore(row, ref || null);
    else if (card.appendChild) card.appendChild(row);
    else return false;
    _v386PaintBtn(card, btn, foldId);
    return true;
  } catch (e) { return false; }
}
/* 总部页直摆的卡逐张看一遍，长卡补钮、已收的对齐。 */
function _v386SyncFolds() {
  var body = _v386ById('sheetBody');
  if (!body) return 0;
  if (!_v386ById('hqsplit370Bar')) return 0;
  var n = 0;
  _v386Kids(body).forEach(function (card) {
    /* 卡多半是外层盒子包着一张 miniCard：收起钮要摆进
     * 里层卡的题头下，照外层数孩子只有一截、永远够不
     * 着长卡门槛，钮就一直挂不上。 */
    var target = card;
    var kids = _v386Kids(card);
    if (kids.length === 1 && _v386Kids(kids[0]).length >= 2 &&
        _v386TitleOf(kids[0])) {
      target = kids[0];
    }
    if (_v386EnsureFold(target, card.id)) n += 1;
  });
  return n;
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v386NewCards() {
  var body = _v386ById('sheetBody');
  var bar = _v386ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v386All('#sheetBody [id$="386Box"]').forEach(function (card) {
    try {
      var group = v386Classify(card.id, _v386TitleOf(card));
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v386Top) {
        card.dataset.v386Top = '1';
        if (card.style) card.style.order = '-19';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function v386Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v386ById('v386-style');
    var cssOk = el && el.textContent === V386_CSS;
    _v386NewCards();
    _v386SyncFolds();
    if (cssOk) return false;
    return v386Install();
  } catch (e) { return false; }
}
var _v386Watching = false;
function v386Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v386ById('v386-style');
    if (old) { old.textContent = V386_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v386-style';
      el.textContent = V386_CSS;
      document.head.appendChild(el);
    }
    _v386NewCards();
    _v386SyncFolds();
    if (!_v386Watching && typeof setInterval === 'function') {
      _v386Watching = true;
      setInterval(v386Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui386Mount() { return v386Install(); }
v386Install();
/* ================= 长卡收起与遮挡加固结束 v3.86 ================= */
