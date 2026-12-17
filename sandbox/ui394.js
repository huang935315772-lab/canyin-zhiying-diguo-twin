/* ================= 总部界面改进（sandbox/ui394.js）v3.94 =================
 * 集成说明（集成组）：拼版排在 ui393.js 之后（新块
 * start 标记即本文件首行，须同步把 ui393.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui394Install()），也可显式调
 * ui394Init() / ui394Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：总部卡片摆得紧凑些 / 宽松些——
 *     分组条现成的那一行里多一枚钮，钮上写清眼下摆
 *     得哪样、点下去换成哪样。摆紧凑些时卡与卡之间
 *     的空当、卡里的留白与行距都收一收，一屏多看几
 *     张；摆宽松些时空当放开，逐张细看不挤。字不缩
 *     小、卡里的钮照旧至少 44px 高，免得为了多看几
 *     张把话挤得看不清、钮点不准。这一回摆哪样记着，
 *     翻去别的页再回来、卡重新摆一遍，还按上回那样
 *     摆，不往存档里写；没分组条的页不摆这钮、也不
 *     把这份空当带过去。弹层开着时不往页里添钮、不
 *     换摆法，先让开，关了再摆。
 *     换摆法只在总部长页自己身上记一笔，不逐张碰卡：
 *     全收成题头的卡照旧只留题头，「只看有事的卡」与
 *     分组那一摊收走的卡照旧收着、不会被摆出来，
 *     「回到刚才看的卡」描的金边与滚回去的落点也照
 *     旧，各管各的、不打架。钮摆在分组条现成的那一
 *     行里，不另占一行、不算一张卡、分组张数不变，
 *     钮至少 44px 高、长话折行不切半截；卡只改空当
 *     不改高矮定数、不藏字，长话照旧折行，零重叠、
 *     不切半截。
 * 二、本版新卡 chain394aBox / chain394bBox /
 *     asset394Box 照 ui393 的样子在本文件里逐张登记
 *     归摊（不改 ui393 那个共享文件）：先认集成组已
 *     经登记好的那一摊，没登记的按经营门店那摊摆，
 *     再往下认 ui393 / ui392 的旧登记；同口径加固并
 *     置顶，卡自己已经排了先后的不抢。
 * 界面话只说游戏世界的事。 */
var UI394_CARDS = {
  chain394abox: 'ops', chain394bbox: 'ops', asset394box: 'ops'
};
var UI394_CSS = [
  /* —— 一、紧凑 / 宽松钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui394DensityBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui394DensityBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui394DensityBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui394DensityBtn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 394Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain394"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset394"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  /* —— 三、两档空当：只改卡间空当、卡里留白与行距。
   * 不写 display / visibility，不定高、不藏字，全收、
   * 只看有事、分组收卡与回到刚才看的卡各管各的；
   * 分组条与去处条不跟着变，字不缩小，钮不矮过 44px。
   * 摆在加固之后，紧凑那档的行距才压得过新卡的行距。 */
  '#sheetBody.ui394Compact>*:not(#hqsplit370Bar):not(#v365Dir){' +
    'margin-bottom:8px!important;max-width:100%;min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody.ui394Loose>*:not(#hqsplit370Bar):not(#v365Dir){' +
    'margin-bottom:18px!important;max-width:100%;min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody.ui394Compact .miniCard{padding:10px 12px!important;' +
    'max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-wrap:anywhere}',
  '#sheetBody.ui394Loose .miniCard{padding:18px 20px!important;' +
    'max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-wrap:anywhere}',
  '#sheetBody.ui394Compact h4{margin-top:2px;margin-bottom:6px;' +
    'line-height:1.35;overflow-wrap:anywhere}',
  '#sheetBody.ui394Loose h4{margin-top:4px;margin-bottom:12px;' +
    'line-height:1.5;overflow-wrap:anywhere}',
  '#sheetBody.ui394Compact p,#sheetBody.ui394Compact li{' +
    'margin-top:3px;margin-bottom:3px;line-height:1.4;' +
    'overflow-wrap:anywhere}',
  '#sheetBody.ui394Loose p,#sheetBody.ui394Loose li{' +
    'margin-top:7px;margin-bottom:7px;line-height:1.65;' +
    'overflow-wrap:anywhere}',
  '#sheetBody.ui394Compact td,#sheetBody.ui394Compact th{' +
    'padding-top:4px;padding-bottom:4px;line-height:1.35;' +
    'overflow-wrap:anywhere}',
  '#sheetBody.ui394Loose td,#sheetBody.ui394Loose th{' +
    'padding-top:9px;padding-bottom:9px;line-height:1.6;' +
    'overflow-wrap:anywhere}',
  '#sheetBody.ui394Compact button,#sheetBody.ui394Loose button{' +
    'min-height:44px;max-width:100%;white-space:normal;' +
    'overflow-wrap:anywhere;line-height:1.3}',
  '@media (max-width:640px){' +
    '#ui394DensityBtn{padding:8px 11px;font-size:12px}' +
    '#sheetBody.ui394Compact .miniCard{padding:9px 10px!important}' +
    '#sheetBody.ui394Loose .miniCard{padding:14px 14px!important}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui393 / ui392 的旧登记。 */
function ui394Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI394_CARDS[nid]) return UI394_CARDS[nid];
  try {
    if (typeof ui393Classify === 'function') {
      var g393 = ui393Classify(id, title);
      if (g393) return g393;
    }
  } catch (e) {}
  try {
    if (typeof ui392Classify === 'function') {
      return ui392Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 这一回摆紧凑还是宽松，记着，不往存档里写。 */
var _ui394Density = 'loose';
function ui394Density() { return _ui394Density; }
function _ui394All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui394ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui394HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui394SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不换摆法，免得底
 * 下的页在弹层背后动来动去。空盒子、藏起来的、没占
 * 地方的都不算开着。 */
function _ui394DialogOpen() {
  var found = false;
  _ui394All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui394HasClass(el, 'hidden')) return;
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
/* 按这一回记的摆法摆总部长页：只在长页自己身上记
 * 一笔，不逐张碰卡——全收的题头、只看有事与分组收
 * 走的卡、回到刚才看的卡的金边，一概不碰。没分组
 * 条的页不是总部长页，把这份空当撤掉，不带过去。 */
function _ui394Apply() {
  var body = _ui394ById('sheetBody');
  if (!body) return false;
  var onHq = !!_ui394ById('hqsplit370Bar');
  _ui394SetClass(body, 'ui394Compact',
    onHq && _ui394Density === 'compact');
  _ui394SetClass(body, 'ui394Loose',
    onHq && _ui394Density !== 'compact');
  return onHq;
}
/* 钮上的话写清眼下摆得哪样、点下去换成哪样。 */
function _ui394PaintBtn(btn) {
  if (!btn) return;
  var compact = _ui394Density === 'compact';
  btn.textContent = compact
    ? '卡片摆得紧凑些 · 点这里摆宽松些'
    : '卡片摆得宽松些 · 点这里摆紧凑些';
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed', compact ? 'true' : 'false');
    btn.setAttribute('aria-label', compact
      ? '总部卡片眼下摆得紧凑些，点这里摆宽松些，逐张细看不挤'
      : '总部卡片眼下摆得宽松些，点这里摆紧凑些，一屏多看几张');
    btn.setAttribute('title', compact
      ? '把卡之间的空当放开，逐张细看'
      : '把卡之间的空当收一收，一屏多看几张');
  }
}
/* 点一下这钮换一档，也可直接点名摆哪档；只换空当，
 * 不动任何一笔账。弹层开着时不摆弄底下的页，记的
 * 那一档也不换。 */
function ui394SetDensity(mode) {
  if (_ui394DialogOpen()) return _ui394Density;
  _ui394Density = (mode === 'compact') ? 'compact' : 'loose';
  _ui394Apply();
  var btn = _ui394ById('ui394DensityBtn');
  if (btn) _ui394PaintBtn(btn);
  return _ui394Density;
}
function ui394ToggleDensity(force) {
  if (force === 'compact' || force === 'loose') {
    return ui394SetDensity(force);
  }
  return ui394SetDensity(
    _ui394Density === 'compact' ? 'loose' : 'compact');
}
/* 这钮摆进分组条现成的那一行：只摆一份，不另占一
 * 行、不算一张卡。没分组条的页不摆。分组钮与全收、
 * 只看有事、回到刚才看的卡那几枚钮点过后那一行可
 * 能重摆，顺手在分组条上留个信：谁点了都等一拍把
 * 这枚钮与这一档空当对齐（重摆也不会摆出第二份）。 */
function _ui394EnsureBtn() {
  try {
    var bar = _ui394ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui394Listen)) {
      if (bar.dataset) bar.dataset.ui394Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui394Sync(); }, 0);
        }
      });
    }
    var old = _ui394ById('ui394DensityBtn');
    if (old) { _ui394PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ui394DensityBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        ui394ToggleDensity();
      });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _ui394PaintBtn(btn);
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
function _ui394NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI394_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI394_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui394ById('sheetBody');
  var bar = _ui394ById('hqsplit370Bar');
  var anchor = bar;
  /* 更晚一摊的新卡已经摆在条后时让它在前，不抢它的位 */
  while (anchor && anchor.nextSibling &&
      /^(chain395|chain396|asset395|asset396)[ab]?Box$/.test(String(anchor.nextSibling.id || ''))) {
    anchor = anchor.nextSibling;
  }
  _ui394All('#sheetBody [id^="chain394"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset394"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui394Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui394Top) {
        if (card.style && card.style.order) {
          card.dataset.ui394Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui394Top = '1';
          if (card.style) card.style.order = '-26';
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
function _ui394Sync() {
  if (_ui394DialogOpen()) return 0;
  _ui394NewCards();
  _ui394Apply();
  _ui394EnsureBtn();
  var btn = _ui394ById('ui394DensityBtn');
  if (btn) _ui394PaintBtn(btn);
  return 1;
}
function ui394Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui394ById('ui394-style');
    var cssOk = el && el.textContent === UI394_CSS;
    _ui394Sync();
    if (cssOk) return false;
    return ui394Install();
  } catch (e) { return false; }
}
var _ui394Watching = false;
function ui394Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui394ById('ui394-style');
    if (old) { old.textContent = UI394_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui394-style';
      el.textContent = UI394_CSS;
      document.head.appendChild(el);
    }
    _ui394Sync();
    if (!_ui394Watching && typeof setInterval === 'function') {
      _ui394Watching = true;
      setInterval(ui394Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui394Mount() { return ui394Install(); }
function ui394Init() { return ui394Install(); }
ui394Install();
/* ================= 总部界面改进结束 v3.94 ================= */
