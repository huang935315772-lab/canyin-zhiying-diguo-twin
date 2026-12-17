/* ================= 总部界面改进（sandbox/ui396.js）v3.96 =================
 * 集成说明（集成组）：拼版排在 ui395.js 之后（新块
 * start 标记即本文件首行，须同步把 ui395.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui396Install()），也可显式调
 * ui396Init() / ui396Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：只看本摊新卡——分组条现成的那
 *     一行里多一枚钮，钮上写清眼下摆着几张本摊新
 *     卡、点下去换成哪样。只看时旧卡先收起来，眼前
 *     只剩本摊新卡（部门名单与去处条照旧留着，免得
 *     找不着去处）；点回来旧卡原样摆回。这一回只不
 *     只看记着，翻去别的页再回来、卡重新摆一遍，还
 *     按上回那样，不往存档里写；没分组条的页不摆这
 *     钮、也不把这份收法带过去。弹层开着时不往页里
 *     添钮、不换收法，先让开，关了再摆。
 *     收法只在总部长页自己身上记一笔，不逐张碰卡，
 *     与既有五样各管各的、不打架：全收成题头的新卡
 *     照旧只留题头，不替全收那钮展开；「只看有事的
 *     卡」与分组那一摊收走的新卡照旧收着，本钮不把
 *     它们硬摆出来（两样同开时眼前是两边都留下的
 *     卡）；本摊新卡一张都没摆在眼前时不藏旧卡，免
 *     得只剩一条分组条；「回到刚才看的卡」的金边与
 *     落点不碰，刚才那张若是旧卡，金边随卡先收着、
 *     摆回来还在；紧凑宽松两档空当照旧；「标出本
 *     摊新卡」的题头一句与描金不碰，标好的旧卡随收
 *     法先收着、摆回来标记还在。钮摆在分组条现成的
 *     那一行里，不另占一行、不算一张卡、分组张数不
 *     变，钮至少 44px 高、长话折行不切半截；收起的
 *     卡整张收走不留半截，摆着的卡不改高矮、不藏
 *     字、不挪位，零重叠、不切半截。焦点正落在要收
 *     起的旧卡里时先挪回这枚钮，不让人找不着落点。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain396aBox / chain396bBox /
 *     asset396Box 三张登记（不改 ui395 那个共享文
 *     件）：先认集成组已经登记好的那一摊（它知道这
 *     张卡讲的是哪摊的事，登记过的不改口），没登记
 *     的按经营门店那摊摆，再往下认 ui395 / ui394 /
 *     ui393 的旧登记；同口径加固并置顶，卡自己已经
 *     排了先后的不抢。若本版新卡实际编号不是这三
 *     张、或讲的不是经营门店那摊，集成组须在拼版前
 *     先把实际编号登记进分组那本册子定好归摊，并知
 *     会界面组同步改本文件的登记表与认卡的写法，否
 *     则「只看本摊新卡」与加固都认不出那张卡。
 * 界面话只说游戏世界的事。 */
var UI396_CARDS = {
  chain396abox: 'ops', chain396bbox: 'ops', asset396box: 'ops'
};
var UI396_CSS = [
  /* —— 一、只看本摊新卡钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui396OnlyNewBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui396OnlyNewBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui396OnlyNewBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui396OnlyNewBtn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 396Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain396"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset396"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  /* —— 三、只看本摊新卡：旧卡整张收起，本摊新卡、分组
   * 条、去处条与部门名单照旧摆着。不给新卡写 display，
   * 只看有事与分组收走的新卡不会被硬摆出来；不写描边
   * 与空当，标出新卡、回到刚才看的卡、紧凑宽松与全收
   * 题头各管各的。收起只靠长页身上这一笔，点回来撤掉
   * 就原样摆回，不逐张改卡。 */
  '#sheetBody.ui396OnlyNew>*:not(#hqsplit370Bar)' +
    ':not(#v365Dir):not(#deptTbl)' +
    ':not(#chain396aBox):not(#chain396bBox)' +
    ':not(#asset396Box)' +
    ':not(:has(#deptTbl)):not(:has(#hqDecorBtn)){' +
    'display:none!important}',
  '@media (max-width:640px){' +
    '#ui396OnlyNewBtn{padding:8px 11px;font-size:12px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui395 / ui394 / ui393 的旧登记。 */
function ui396Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI396_CARDS[nid]) return UI396_CARDS[nid];
  try {
    if (typeof ui395Classify === 'function') {
      var g395 = ui395Classify(id, title);
      if (g395) return g395;
    }
  } catch (e) {}
  try {
    if (typeof ui394Classify === 'function') {
      var g394 = ui394Classify(id, title);
      if (g394) return g394;
    }
  } catch (e) {}
  try {
    if (typeof ui393Classify === 'function') {
      return ui393Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 这一回只不只看本摊新卡，记着，不往存档里写。 */
var _ui396Only = false;
function ui396OnlyNew() { return _ui396Only; }
function _ui396All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui396ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui396HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui396SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不换收法，免得底
 * 下的页在弹层背后动来动去。空盒子、藏起来的、没占
 * 地方的都不算开着。 */
function _ui396DialogOpen() {
  var found = false;
  _ui396All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui396HasClass(el, 'hidden')) return;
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
/* 这一层摆没摆在眼前：藏起来的、只看有事收走的都
 * 不算。 */
function _ui396NodeHidden(node) {
  var st = node.style || {};
  return !!(node.hidden || st.display === 'none' ||
    st.visibility === 'hidden' ||
    _ui396HasClass(node, 'hidden') ||
    _ui396HasClass(node, 'v390Quiet') ||
    (node.getAttribute &&
      node.getAttribute('aria-hidden') === 'true'));
}
/* 本摊新卡眼下摆在眼前的几张：只认外层那张卡，卡里
 * 的内层盒子（编号以 CardBox 结尾）不另算一张，免
 * 得张数翻倍；空盒子不算；只看有事与分组那一摊收
 * 走的不算——收走的是外层卡，顺着往上查祖先藏没
 * 藏，免得外层收走了还数着内层、只看时剩空页（全
 * 收成题头的题头还摆着，算摆在眼前）。一张都没有
 * 就不藏旧卡，免得剩空页。 */
function _ui396NewShown() {
  var n = 0;
  _ui396All('#sheetBody [id^="chain396"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset396"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var hasKids = card.children && card.children.length > 0;
      if (!hasKids &&
          !String(card.textContent || '').trim()) return;
      var node = card;
      while (node && node.id !== 'sheetBody') {
        if (_ui396NodeHidden(node)) return;
        node = node.parentNode;
      }
      n += 1;
    } catch (e) {}
  });
  return n;
}
/* 按这一回记的收法摆总部长页：只在长页自己身上记
 * 一笔，不逐张碰卡——全收的题头、只看有事与分组收
 * 走的卡、回到刚才看的卡的金边、标出新卡的标记与
 * 紧凑宽松的空当，一概不碰。没分组条的页不是总部
 * 长页，把收法撤掉，不带过去；本摊新卡一张都没摆
 * 在眼前时也不藏旧卡。回眼下摆着的新卡张数。 */
function _ui396Apply() {
  var body = _ui396ById('sheetBody');
  if (!body) return 0;
  var shown = _ui396NewShown();
  var onHq = !!_ui396ById('hqsplit370Bar');
  _ui396SetClass(body, 'ui396OnlyNew',
    onHq && _ui396Only && shown > 0);
  return shown;
}
/* 钮上的话写清眼下摆着几张、点下去换成哪样。 */
function _ui396PaintBtn(btn, shown) {
  if (!btn) return;
  var n = (typeof shown === 'number') ? shown : _ui396NewShown();
  if (!_ui396Only) {
    btn.textContent = n > 0
      ? '只看本摊新卡 · 眼下摆着 ' + n + ' 张'
      : '只看本摊新卡 · 本摊新卡还没摆上';
  } else if (n > 0) {
    btn.textContent = '正只看本摊新卡 · ' + n +
      ' 张 · 点这里全摆回';
  } else {
    btn.textContent = '本摊新卡眼下没摆在眼前，卡都摆着 · 点这里关';
  }
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed', _ui396Only ? 'true' : 'false');
    btn.setAttribute('aria-label', !_ui396Only
      ? ('只看本摊新卡' + (n > 0
          ? '，眼下摆着 ' + n + ' 张，旧卡先收起来，部门名单照旧留着'
          : '，本摊新卡还没摆上'))
      : (n > 0
          ? '正只看本摊新卡，点这里把旧卡全摆回来'
          : '本摊新卡眼下没摆在眼前，卡都摆着，点这里关掉'));
    btn.setAttribute('title', !_ui396Only
      ? '旧卡先收起来，只留本摊新卡细看'
      : '把收起来的旧卡全摆回来');
  }
}
/* 焦点正落在要收起的旧卡里就先挪回这枚钮：顺着往上
 * 找到长页直属的那张卡，本摊新卡、分组条、去处条与
 * 部门名单那张都不收，焦点不用动。 */
function _ui396RescueFocus() {
  try {
    var act = (typeof document !== 'undefined')
      ? document.activeElement : null;
    var body = _ui396ById('sheetBody');
    if (!act || !body) return;
    var node = act;
    while (node && node.parentNode && node.parentNode !== body) {
      node = node.parentNode;
    }
    if (!node || node.parentNode !== body) return;
    var id = String(node.id || '');
    if (id === 'hqsplit370Bar' || id === 'v365Dir' ||
        id === 'deptTbl' ||
        /^(chain396[ab]|asset396)Box$/.test(id)) return;
    if (node.querySelector &&
        (node.querySelector('#deptTbl') ||
         node.querySelector('#hqDecorBtn'))) return;
    var btn = _ui396ById('ui396OnlyNewBtn');
    if (btn && btn.focus) btn.focus();
    else if (act.blur) act.blur();
  } catch (e) {}
}
/* 点一下这钮只看或全摆回，也可直接点名只不只看；只
 * 换收法，不动任何一笔账。弹层开着时不摆弄底下的
 * 页，记的收法也不换。 */
function ui396SetOnlyNew(on) {
  if (_ui396DialogOpen()) return _ui396Only;
  _ui396Only = on === true;
  var shown = _ui396Apply();
  if (_ui396Only && shown > 0) _ui396RescueFocus();
  var btn = _ui396ById('ui396OnlyNewBtn');
  if (btn) _ui396PaintBtn(btn, shown);
  return _ui396Only;
}
function ui396ToggleOnlyNew(force) {
  if (force === true || force === false) {
    return ui396SetOnlyNew(force);
  }
  return ui396SetOnlyNew(!_ui396Only);
}
/* 这钮摆进分组条现成的那一行：只摆一份，不另占一
 * 行、不算一张卡。没分组条的页不摆。分组钮与全收、
 * 只看有事、回到刚才看的卡、紧凑宽松、标出新卡那
 * 几枚钮点过后那一行可能重摆、卡的收放也可能变，
 * 顺手在分组条上留个信：谁点了都等一拍把这枚钮、
 * 张数与收法对齐（重摆也不会摆出第二份）。 */
function _ui396EnsureBtn() {
  try {
    var bar = _ui396ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui396Listen)) {
      if (bar.dataset) bar.dataset.ui396Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui396Sync(); }, 0);
        }
      });
    }
    var old = _ui396ById('ui396OnlyNewBtn');
    if (old) { _ui396PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ui396OnlyNewBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        ui396ToggleOnlyNew();
      });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _ui396PaintBtn(btn);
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
function _ui396NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI396_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI396_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui396ById('sheetBody');
  var bar = _ui396ById('hqsplit370Bar');
  var anchor = bar;
  _ui396All('#sheetBody [id^="chain396"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset396"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui396Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui396Top) {
        if (card.style && card.style.order) {
          card.dataset.ui396Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui396Top = '1';
          if (card.style) card.style.order = '-28';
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
function _ui396Sync() {
  if (_ui396DialogOpen()) return 0;
  _ui396NewCards();
  var shown = _ui396Apply();
  _ui396EnsureBtn();
  var btn = _ui396ById('ui396OnlyNewBtn');
  if (btn) _ui396PaintBtn(btn, shown);
  return 1;
}
function ui396Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui396ById('ui396-style');
    var cssOk = el && el.textContent === UI396_CSS;
    _ui396Sync();
    if (cssOk) return false;
    return ui396Install();
  } catch (e) { return false; }
}
var _ui396Watching = false;
function ui396Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui396ById('ui396-style');
    if (old) { old.textContent = UI396_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui396-style';
      el.textContent = UI396_CSS;
      document.head.appendChild(el);
    }
    _ui396Sync();
    if (!_ui396Watching && typeof setInterval === 'function') {
      _ui396Watching = true;
      setInterval(ui396Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui396Mount() { return ui396Install(); }
function ui396Init() { return ui396Install(); }
ui396Install();
/* ================= 总部界面改进结束 v3.96 ================= */
