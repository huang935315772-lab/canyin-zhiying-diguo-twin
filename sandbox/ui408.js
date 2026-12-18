/* ================= 总部界面改进（sandbox/ui408.js）v4.08 =================
 * 集成说明（集成组）：拼版排在 ui407.js 之后（新块
 * start 标记即本文件首行，须同步把 ui407.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管
 * 理系统那行）；同步 twin 仓库 sandbox/ 镜像再拼
 * 版。本文件自执行（文件末尾 ui408Install()），也
 * 可显式调 ui408Init() / ui408Mount()（同一入口），
 * 重复调不会摆出第二份。只动摆法与标签，不改一笔
 * 经营数值、不落存档键：
 * 一、本版可见改进：把看过标记清掉重看一遍——接着
 *     v4.07 的「只看没看过的」往下做。名单头上那行
 *     切换钮后面多一枚钮：眼下看过几张就写清几张，
 *     点下去，名单里看过的标记全清掉——全部那档里
 *     淡下去的卡名钮亮回来，只看没看过那档里藏起
 *     来的卡名钮全摆回来、「没看过的都看完了」那句
 *     收走，切换钮上的全部与没看过张数随即对齐，
 *     可以从头再挑着办一遍。眼下切的哪一档不清掉，
 *     清完还停在原来那档。还没看过哪张、没有标记
 *     可清时，这枚钮按不动，钮面直说不用清，不留
 *     一枚点了没反应的钮让人猜。标记数的是这一回
 *     从名单点直达看过的全部：哪张卡眼下被分组收
 *     走了、暂时不在名单里，它的标记也算在内、清
 *     的时候一并清掉，摆回来就是没看过的样子，不
 *     会清完还剩一张淡着。清完这枚钮随即按不动，
 *     键盘落点正落在这枚钮上时顺到眼下那档的切换
 *     钮，不把落点丢在按不动的钮上。标记本来就只
 *     记在这一回里，清掉也只是这一回的事，不往存
 *     档里写、不碰卡本身一张：不碰全收题头、「只
 *     看有事的卡」、分组那一摊、「只看本摊新卡」收
 *     走的卡，不碰跳有事第一张 / 最后一张 / 下一
 *     张 / 上一张与回到刚才看的卡的落点和金边，不
 *     换紧凑宽松空当与标出新卡的描金；徽标钮上的
 *     有事张数还是 v4.06 那句、照眼下摆着的卡现
 *     算，这边只同步切换钮与清标记钮上的张数。名
 *     单没点开、或本摊没哪张有事时，这枚钮跟着名
 *     单头那一行一起收着，不另占地方。弹层开着时
 *     不往页里添钮、不清标记，先让开，关了再摆。
 *     钮就地占名单头那一行、折行摆，不浮起来压邻
 *     卡、不遮卡里的字，至少 44px 高，长话折行不
 *     切半截；不算一张卡、分组张数不变。
 *     摆法上这枚钮添进 v4.07 名单头那一行里、排在
 *     两枚切换钮与「都看完了」那句后面，不改
 *     ui407 那个共享文件：看过哪几张认它记着的那
 *     份，清掉就是把那份里的标记逐个抹掉，再请它
 *     把名单与计数重摆一遍对齐；所以拼版时本文件
 *     必须排在 ui407.js 后面，名单头那一行还没摆
 *     好时下一拍再添。分组条重摆、名单头那一行换
 *     了新的，这枚钮跟着补上，只摆一份，标记与切
 *     的档都不丢。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain408aBox / chain408bBox /
 *     asset408Box 三张登记归经营门店那摊（不改
 *     ui407 那个共享文件）：先认集成组已经登记好的
 *     那一摊（它知道这张卡讲的是哪摊的事，登记过的
 *     不改口），没登记的按经营门店那摊摆，再往下认
 *     ui407 / ui406 / ui404 / ui403 / ui402 /
 *     ui401 / ui400 的旧登记；同口径加固并置顶，卡
 *     自己已经排了先后的不抢。若本版新卡实际编号
 *     不是这三张、或讲的不是经营门店那摊，集成组
 *     须在拼版前先把实际编号登记进分组那本册子定
 *     好归摊，并知会界面组同步改本文件的登记表与
 *     认卡的写法，否则加固与置顶都认不出那张卡。
 * 界面话只说游戏世界的事。 */
var UI408_CARDS = {
  chain408abox: 'ops', chain408bbox: 'ops', asset408box: 'ops'
};
var UI408_CSS = [
  /* —— 一、名单头那一行里的清标记钮：跟着 v4.07 那
   * 行的钮一起折行摆，虚线边认得出是清标记的，
   * 44px 高；没标记可清时淡一档、按不动 —— */
  '#ui407SeenRow button#ui408ClearBtn{min-width:44px;' +
    'min-height:44px;border-style:dashed}',
  '#ui407SeenRow button#ui408ClearBtn:disabled{opacity:.55;' +
    'cursor:default}',
  '#ui407SeenRow button#ui408ClearBtn:disabled:hover{' +
    'border-color:rgba(216,178,106,.6)}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 408Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain408"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset408"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui407 / ui406 / ui404 / ui403 / ui402
 * / ui401 / ui400 的旧登记。 */
function ui408Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI408_CARDS[nid]) return UI408_CARDS[nid];
  var olds = ['ui407Classify', 'ui406Classify', 'ui404Classify',
    'ui403Classify', 'ui402Classify', 'ui401Classify',
    'ui400Classify'];
  for (var i = 0; i < olds.length; i++) {
    try {
      var fn = null;
      if (olds[i] === 'ui407Classify' &&
          typeof ui407Classify === 'function') fn = ui407Classify;
      if (olds[i] === 'ui406Classify' &&
          typeof ui406Classify === 'function') fn = ui406Classify;
      if (olds[i] === 'ui404Classify' &&
          typeof ui404Classify === 'function') fn = ui404Classify;
      if (olds[i] === 'ui403Classify' &&
          typeof ui403Classify === 'function') fn = ui403Classify;
      if (olds[i] === 'ui402Classify' &&
          typeof ui402Classify === 'function') fn = ui402Classify;
      if (olds[i] === 'ui401Classify' &&
          typeof ui401Classify === 'function') fn = ui401Classify;
      if (olds[i] === 'ui400Classify' &&
          typeof ui400Classify === 'function') fn = ui400Classify;
      if (fn) {
        var g = fn(id, title);
        if (g) return g;
      }
    } catch (e) {}
  }
  return '';
}
function _ui408ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui408All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui408HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
/* 弹层开着没：开着就先让开，不添钮不清标记，免得
 * 底下的页在弹层背后动来动去。空盒子、藏起来的、
 * 没占地方的都不算开着。 */
function _ui408DialogOpen() {
  var found = false;
  _ui408All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui408HasClass(el, 'hidden')) return;
      var hasKids = el.children && el.children.length > 0;
      if (!hasKids &&
          !String(el.textContent || '').trim()) return;
      var h = +el.offsetHeight || 0;
      var w = +el.offsetWidth || 0;
      if (!h && !w) return;
      found = true;
    } catch (e) {}
  });
  return found;
}
/* 眼下有几张看过标记：认 v4.07 记着的那份，数的是
 * 这一回从名单点直达看过的全部——哪张卡眼下被分
 * 组收走了不在名单里，它的标记也算在内，清的时候
 * 一并清掉。 */
function _ui408Marks() {
  try {
    if (typeof _ui407Seen !== 'undefined' && _ui407Seen) {
      return Object.keys(_ui407Seen).length;
    }
  } catch (e) {}
  return 0;
}
function ui408Marks() { return _ui408Marks(); }
/* 清标记钮上的话写清看过几张、清完重看一遍；还没
 * 看过哪张时钮按不动、钮面直说不用清。名单重摆出
 * 的新卡名钮也留个信：从名单点直达多一张看过的，
 * 这枚钮上的张数随即跟上（v4.07 那下记看过留得
 * 早，这边随后对齐）。 */
function _ui408Paint() {
  var list = _ui408ById('ui406BusyList');
  if (list && list.children) {
    Array.prototype.slice.call(list.children).forEach(function (chip) {
      if (chip.addEventListener &&
          !(chip.dataset && chip.dataset.ui408Note)) {
        if (chip.dataset) chip.dataset.ui408Note = '1';
        chip.addEventListener('click', function () {
          _ui408Paint();
        });
      }
    });
  }
  var btn = _ui408ById('ui408ClearBtn');
  if (!btn) return;
  var marks = _ui408Marks();
  btn.textContent = marks > 0
    ? '清掉看过标记，重看一遍 · 本回看过 ' + marks + ' 张（含其他摊）'
    : '还没看过哪张，不用清';
  btn.disabled = marks === 0;
  if (btn.setAttribute) {
    btn.setAttribute('aria-disabled', marks === 0 ? 'true' : 'false');
    if (marks === 0) btn.setAttribute('disabled', '');
    else if (btn.removeAttribute) btn.removeAttribute('disabled');
    btn.setAttribute('aria-label', marks > 0
      ? '把看过标记都清掉，从头再看一遍，本回看过 ' + marks +
        ' 张（含其他摊）'
      : '眼下还没看过哪张，没有标记要清');
    btn.setAttribute('title', marks > 0
      ? '本回看过的标记全清掉（含其他摊），名单从头再挑一遍'
      : '还没看过哪张，不用清');
  }
}
/* 把看过标记全清掉重看一遍：只抹 v4.07 记着的那份
 * 标记（这一回的事，不落存档键），眼下切的哪一档
 * 不动；清完请 v4.07 把名单与切换钮张数重摆对齐
 * ——淡下去的亮回来、藏起来的摆回来、「都看完了」
 * 那句收走。这枚钮随即按不动，落点正落在这枚钮上
 * 时顺到眼下那档的切换钮。弹层开着、或本就没有标
 * 记时不清，返回清掉的张数。 */
function ui408ClearSeen() {
  if (_ui408DialogOpen()) return 0;
  var marks = _ui408Marks();
  if (!marks) { _ui408Paint(); return 0; }
  var btn = _ui408ById('ui408ClearBtn');
  var rescue = false;
  if (btn) {
    var ae = null;
    try { ae = document.activeElement; } catch (e) {}
    if (ae === btn || btn.focused) rescue = true;
  }
  try {
    Object.keys(_ui407Seen).forEach(function (k) {
      delete _ui407Seen[k];
    });
  } catch (e) { return 0; }
  try {
    if (typeof _ui407Paint === 'function') _ui407Paint();
  } catch (e) {}
  _ui408Paint();
  if (rescue && btn) {
    btn.focused = false;
    var mode = 'all';
    try {
      if (typeof ui407Mode === 'function') mode = ui407Mode();
    } catch (e) {}
    var target = _ui408ById(mode === 'unseen'
      ? 'ui407UnseenBtn' : 'ui407AllBtn') ||
      _ui408ById('ui407AllBtn') || _ui408ById('ui407UnseenBtn');
    if (target && target.focus) {
      try { target.focus({ preventScroll: true }); }
      catch (e) {
        try { target.focus(); } catch (e2) {}
      }
    }
  }
  return marks;
}
/* 清标记钮添进 v4.07 名单头那一行里、排在切换钮与
 * 「都看完了」那句后面：只摆一份，不另算一张卡。
 * 名单头那一行还没摆好（v4.07 还没摆）时下一拍再
 * 添。徽标钮、名单、分组条与长页上谁点了都等一拍
 * 把这枚钮与张数对齐（名单开没开、看过张数变没变
 * 都跟得上，分组条重摆换了新的一行也补上）。 */
function _ui408EnsureBtn() {
  try {
    ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
      'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
      var el = _ui408ById(id);
      if (el && el.addEventListener &&
          !(el.dataset && el.dataset.ui408Listen)) {
        if (el.dataset) el.dataset.ui408Listen = '1';
        el.addEventListener('click', function () {
          if (typeof setTimeout === 'function') {
            setTimeout(function () { _ui408Sync(); }, 0);
          }
        });
      }
    });
    var row = _ui408ById('ui407SeenRow');
    if (!row || !row.appendChild) return false;
    var btn = _ui408ById('ui408ClearBtn');
    if (!btn) {
      if (typeof document === 'undefined' ||
          !document.createElement) return false;
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ui408ClearBtn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          ui408ClearSeen();
        });
      }
    }
    if (btn.parentNode !== row) {
      if (btn.parentNode && btn.parentNode.removeChild) {
        btn.parentNode.removeChild(btn);
      }
      row.appendChild(btn);
    }
    _ui408Paint();
    return true;
  } catch (e) { return false; }
}
/* 本版新卡归摊登记 + 置顶，只摆一次：登记先行——卡
 * 还没摆上页也先把本摊三张记进分组那本册子（已经
 * 登记过的不改口），分组条首访数张数时就认得，不等
 * 巡检补登记；登记是这一拍补上的，就把分组条按钮上
 * 的张数原地对齐。置顶真挪位到分组条后（长页不是
 * 一排摆的，光写先后序挪不动卡），卡自己已经排了
 * 先后的不抢；没分组条或卡不在长页直属时不记号，
 * 下一拍再挪。卡里的内层盒子（编号以 CardBox 结
 * 尾）不是一张卡，不登记、不挪位、不描金边。 */
function _ui408NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI408_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI408_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui408ById('sheetBody');
  var bar = _ui408ById('hqsplit370Bar');
  var anchor = bar;
  _ui408All('#sheetBody [id^="chain408"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset408"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui408Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui408Top) {
        if (card.style && card.style.order) {
          card.dataset.ui408Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui408Top = '1';
          if (card.style) card.style.order = '-38';
          body.insertBefore(card, anchor.nextSibling || null);
          anchor = card;
          moved += 1;
        }
      }
    } catch (e) {}
  });
  if (registered > 0 && body) {
    try {
      if (typeof hqsplit370RefreshCounts === 'function') {
        hqsplit370RefreshCounts(body);
      }
    } catch (e) {}
  }
  return moved;
}
function _ui408Sync() {
  if (_ui408DialogOpen()) return 0;
  _ui408NewCards();
  _ui408EnsureBtn();
  _ui408Paint();
  return 1;
}
function ui408Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui408ById('ui408-style');
    var cssOk = el && el.textContent === UI408_CSS;
    _ui408Sync();
    if (cssOk) return false;
    return ui408Install();
  } catch (e) { return false; }
}
var _ui408Watching = false;
function ui408Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui408ById('ui408-style');
    if (old) { old.textContent = UI408_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui408-style';
      el.textContent = UI408_CSS;
      document.head.appendChild(el);
    }
    _ui408Sync();
    if (!_ui408Watching && typeof setInterval === 'function') {
      _ui408Watching = true;
      setInterval(ui408Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui408Mount() { return ui408Install(); }
function ui408Init() { return ui408Install(); }
ui408Install();
/* ================= 总部界面改进结束 v4.08 ================= */
