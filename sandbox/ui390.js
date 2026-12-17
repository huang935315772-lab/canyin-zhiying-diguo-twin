/* ================= 总部界面改进（sandbox/ui390.js）v3.90 =================
 * 集成说明（集成组）：拼版排在 ui389.js 之后（新块
 * start 标记即本文件首行，须同步把 ui389.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 v390Install()），也可显式调
 * ui390Init() / ui390Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：总部卡片「只看有事的卡」开关——
 *     分组条现成的那一行里多一枚钮，钮上写清眼下几张
 *     卡有事；点开就只摆有事的卡（逾期、待处理、投诉、
 *     故障、缺货这类话写在卡上的），没事的先收起来，
 *     再点一下全都摆回来，随时可关。眼下哪张都没事时
 *     不藏卡，钮上直说，免得对着空页发愣。部门名单与
 *     去处条哪一摊都看得见，这开关也收不走它们。只收
 *     卡面，不动卡里的账、不改分组那一摊的摆法：分组
 *     收起的卡照旧收着，关掉这开关也只放回自己收的。
 *     开关这一回记着，翻去别的页再回来、卡重新摆一
 *     遍，还按上回那样摆（不往存档里写）。弹层开着时
 *     不往页里添钮、不收卡，先让开，关了再摆。钮摆在
 *     分组条现成的那一行里，不另占一行、不算一张卡、
 *     分组张数不变，钮至少 44px 高、长话折行不切半截。
 * 二、本版新卡（390Box）同口径加固并归摊置顶。
 * 界面话只说游戏世界的事。 */
var V390_CSS = [
  /* —— 一、只看有事的卡钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#v390BusyBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#v390BusyBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#v390BusyBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#v390BusyBtn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  /* —— 没事的卡整张收起：不留半截、不压邻卡 —— */
  '#sheetBody>.v390Quiet{display:none!important}',
  /* —— 二、本版新卡同口径加固 —— */
  '#sheetBody [id$="390Box"]{max-width:100%;min-width:0;' +
    'box-sizing:border-box;overflow-x:hidden;overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id$="390Box"]:empty{display:none!important;' +
    'padding:0!important;border:0!important;margin:0!important}',
  '#sheetBody [id$="390Box"] *{min-width:0;box-sizing:border-box}',
  '#sheetBody [id$="390Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable;' +
    'scroll-padding-bottom:56px;padding-bottom:8px;' +
    'font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="390Box"] td,#sheetBody [id$="390Box"] th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id$="390Box"] tr,#sheetBody [id$="390Box"] li,' +
    '#sheetBody [id$="390Box"] [class*="Row"]{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id$="390Box"]>*:last-child{margin-bottom:12px}',
  '#sheetBody [id$="390Box"] button{min-height:44px;max-width:100%;' +
    'white-space:normal;overflow-wrap:anywhere;line-height:1.3}',
  '#sheetBody [id$="390Box"] input,#sheetBody [id$="390Box"] select,' +
    '#sheetBody [id$="390Box"] textarea{max-width:100%;min-width:0}',
  '#sheetBody [id$="390Box"] img,#sheetBody [id$="390Box"] svg,' +
    '#sheetBody [id$="390Box"] canvas,#sheetBody [id$="390Box"] video{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id$="390Box"] pre,#sheetBody [id$="390Box"] code{' +
    'max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#v390BusyBtn{padding:8px 11px;font-size:12px}' +
    '#sheetBody [id$="390Box"] button{flex:1 1 calc(50% - 4px)}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：与上一版同一摊口径。 */
function v390Classify(id, title) {
  try {
    if (typeof v389Classify === 'function') {
      return v389Classify(id, title);
    }
  } catch (e) {}
  try {
    if (typeof v388Classify === 'function') {
      return v388Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 开关开没开，这一回记着，不往存档里写。 */
var _v390Only = false;
function v390OnlyBusy() { return _v390Only; }
function _v390All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _v390ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _v390HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _v390SetClass(el, name, on) {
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
/* 弹层开着没：开着就先让开，不添钮不收卡，免得底下
 * 的页在弹层背后动来动去。空盒子、藏起来的、没占
 * 地方的都不算开着。 */
function _v390DialogOpen() {
  var found = false;
  _v390All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_v390HasClass(el, 'hidden')) return;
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
/* 这张卡算不算有事：卡面上写着要人去办、去看的事
 * 才算。「暂无逾期」「没有投诉」「待办 0 件」这类
 * 话是没事，先摘掉再认，免得把安稳的卡当有事的留
 * 下、把真有事的反而收走。品牌名里的「无」不算
 * 否定，先护住。卡里带提醒色标的也算有事。 */
var _v390BusyWords = ['逾期', '已到期', '将到期', '临近到期',
  '快到期', '即将到期', '要到期', '临期', '到期未', '欠费', '欠款', '未缴', '未申报',
  '待申报', '待处理', '待办', '待审批', '待确认', '待整改',
  '整改', '投诉', '异常', '故障', '停业', '处罚', '罚款',
  '预警', '缺货', '断供', '库存不足', '人手不足', '资金不足',
  '积压', '急需', '马上办', '去处理', '马上处理', '立即处理',
  '赶紧', '⚠', '❗', '🔴'];
function _v390BusyText(text) {
  var t = String(text == null ? '' : text)
    .replace(/行无疆/g, '行·疆');
  t = t.replace(/(暂无|没有|没发现|未见|未有|不曾|无)[^，。；、\n]{0,8}?(逾期|投诉|异常|故障|欠费|欠款|积压|缺货|断供|整改|处罚|罚款|预警|待办|待处理|待审批|风险|停业|不足)/g, '');
  t = t.replace(/(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)\s*[：:]?\s*0(?!\d)/g, '');
  t = t.replace(/0\s*(件|项|条|个|家)?\s*(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)/g, '');
  t = t.replace(/(尚未|未)(逾期|到期|投诉|异常|故障|欠费|积压|缺货|断供|停业)/g, '');
  t = t.replace(/已(整改|处理|办结|缴清|申报|补齐|清零|解决)/g, '');
  t = t.replace(/(整改|投诉|故障|异常|逾期|欠费|积压|缺货|待办|待处理)(已)?(完成|办结|处理完|解决|清零|消除|归零)/g, '');
  t = t.replace(/风险(低|不高|可控)/g, '');
  for (var i = 0; i < _v390BusyWords.length; i++) {
    if (t.indexOf(_v390BusyWords[i]) >= 0) return true;
  }
  return false;
}
function _v390BusyMark(el) {
  if (!el) return false;
  var cls = String(el.className || '');
  if (/(^|\s)[\w-]*(warn|danger|alert|urgent|overdue|todo)[\w-]*(\s|$)/i
      .test(cls)) return true;
  var kids = el.children || [];
  for (var i = 0; i < kids.length; i++) {
    if (_v390BusyMark(kids[i])) return true;
  }
  return false;
}
function v390CardBusy(card) {
  if (!card) return false;
  try {
    if (_v390BusyText(card.textContent)) return true;
    return _v390BusyMark(card);
  } catch (e) { return false; }
}
/* 哪一摊都得看得见的卡，这开关也收不走：部门名单
 * 与装修入口、去处条、分组条自己。 */
function _v390Protected(card) {
  if (!card) return true;
  var id = String(card.id || '').toLowerCase();
  if (id === 'hqsplit370bar' || id === 'v365dir' ||
      id === 'depttbl') return true;
  try {
    if (card.querySelector &&
        (card.querySelector('#deptTbl') ||
         card.querySelector('#hqDecorBtn'))) return true;
  } catch (e) {}
  return false;
}
/* 总部长页直属的卡：空着的跳过；分组那一摊收起的
 * 卡标出来，这开关不去动它，免得两边摆法打架。 */
function _v390Cards() {
  var body = _v390ById('sheetBody');
  if (!body || !body.children) return [];
  return Array.prototype.slice.call(body.children)
    .filter(function (el) {
      if (!el || el.id === 'hqsplit370Bar' || el.id === 'v365Dir') {
        return false;
      }
      try {
        var hasKids = el.children && el.children.length > 0;
        if (!hasKids && !String(el.textContent || '').trim()) {
          return false;
        }
      } catch (e) { return false; }
      return true;
    })
    .map(function (el) {
      var st = el.style || {};
      var groupHid = !!el.hidden || st.display === 'none' ||
        st.visibility === 'hidden' || _v390HasClass(el, 'hidden') ||
        (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true' &&
          !(el.dataset && el.dataset.v390Hid));
      return { card: el, groupHid: groupHid,
        keep: _v390Protected(el), busy: v390CardBusy(el) };
    });
}
function _v390Counts() {
  var busy = 0, quiet = 0;
  _v390Cards().forEach(function (it) {
    if (it.groupHid) return;
    /* 部门名单这类收不走的卡有事也算数，免得钮上
     * 说没事、名单上却写着要办的事；没事的它不算
     * 可收的张数。 */
    if (it.busy) busy += 1;
    else if (!it.keep) quiet += 1;
  });
  return { busy: busy, quiet: quiet };
}
/* 收一张没事的卡：整张收起，读屏也跳过；原先的
 * 样子记在卡自己身上，放回来时原样恢复。焦点正
 * 落在这张卡里就先挪回开关钮，不让人找不着落点。 */
function _v390HideCard(card) {
  if (card.dataset && !card.dataset.v390Hid) {
    card.dataset.v390Hid = '1';
    card.dataset.v390AriaWas = (card.getAttribute &&
      card.getAttribute('aria-hidden')) || '';
  }
  _v390SetClass(card, 'v390Quiet', true);
  if (card.setAttribute) card.setAttribute('aria-hidden', 'true');
  try {
    var act = (typeof document !== 'undefined')
      ? document.activeElement : null;
    var node = act;
    while (node && node !== card) node = node.parentNode;
    if (act && node === card) {
      var btn = _v390ById('v390BusyBtn');
      if (btn && btn.focus) btn.focus();
      else if (act.blur) act.blur();
    }
  } catch (e) {}
}
function _v390ShowCard(card) {
  _v390SetClass(card, 'v390Quiet', false);
  if (card.dataset && card.dataset.v390Hid) {
    var was = card.dataset.v390AriaWas || '';
    delete card.dataset.v390Hid;
    delete card.dataset.v390AriaWas;
    if (was) {
      if (card.setAttribute) card.setAttribute('aria-hidden', was);
    } else if (card.removeAttribute) {
      card.removeAttribute('aria-hidden');
    } else if (card.setAttribute) {
      card.setAttribute('aria-hidden', 'false');
    }
  }
}
/* 按开关摆卡：开着且真有事的卡在眼前，就只摆有事
 * 的（部门名单照旧）；一张有事的都没有就不藏卡。
 * 关着就把自己收的卡全放回来，分组收的仍归分组。 */
function _v390Apply() {
  var counts = _v390Counts();
  var filtering = _v390Only && counts.busy > 0;
  _v390Cards().forEach(function (it) {
    /* 分组那一摊正收着的卡一概不碰：它身上就算还
     * 留着这开关收卡的记号，也等分组放它出来那一
     * 拍（分组钮点过会再摆一遍）再按开关摆，免得
     * 把分组藏卡时留的话一并抹掉、两边打架。 */
    if (it.groupHid) return;
    if (filtering && !it.keep && !it.busy) {
      _v390HideCard(it.card);
    } else {
      _v390ShowCard(it.card);
    }
  });
  return counts;
}
/* 钮上的话跟着眼下的事走，读屏也听得清几张有事。 */
function _v390PaintBtn(btn, counts) {
  if (!btn) return;
  var c = counts || _v390Counts();
  if (!_v390Only) {
    btn.textContent = c.busy > 0
      ? '只看有事的卡 · ' + c.busy + ' 张有事'
      : '只看有事的卡';
  } else if (c.busy > 0) {
    btn.textContent = '正只看有事的卡 · ' + c.busy +
      ' 张 · 点这里全摆回';
  } else {
    btn.textContent = '眼下都没事，卡都摆着 · 点这里关';
  }
  if (btn.setAttribute) {
    btn.setAttribute('aria-pressed', _v390Only ? 'true' : 'false');
    btn.setAttribute('aria-label', !_v390Only
      ? ('只看有事的卡' + (c.busy > 0
          ? '，眼下 ' + c.busy + ' 张卡有事' : '，眼下哪张都没事'))
      : (c.busy > 0
          ? '正只看有事的卡，点这里把卡全摆回来'
          : '眼下哪张卡都没事，卡都摆着，点这里关掉'));
    btn.setAttribute('title', !_v390Only
      ? '没事的卡先收起来，只留要办要看的'
      : '把收起来的卡全摆回来');
  }
}
/* 点一下开关：只收放卡面，不动任何一笔账。弹层开
 * 着时不摆弄底下的页。 */
function v390ToggleOnlyBusy(force) {
  if (_v390DialogOpen()) return _v390Only;
  _v390Only = (typeof force === 'boolean') ? force : !_v390Only;
  var counts = _v390Apply();
  var btn = _v390ById('v390BusyBtn');
  if (btn) _v390PaintBtn(btn, counts);
  return _v390Only;
}
/* 开关钮摆进分组条现成的那一行：只摆一份，不另占
 * 一行、不算一张卡。没分组条的页不摆。分组钮点过
 * 后那一行会重摆，顺手在分组条上留个信：谁点了都
 * 等一拍再按开关重摆，免得收好的卡又冒出来。 */
function _v390EnsureBtn() {
  try {
    var bar = _v390ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener && !(bar.dataset && bar.dataset.v390Listen)) {
      if (bar.dataset) bar.dataset.v390Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _v390Sync(); }, 0);
        }
      });
    }
    var old = _v390ById('v390BusyBtn');
    if (old) { _v390PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'v390BusyBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        v390ToggleOnlyBusy();
      });
    }
    if (!inner.appendChild) return false;
    inner.appendChild(btn);
    _v390PaintBtn(btn);
    return true;
  } catch (e) { return false; }
}
function _v390TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 本版新卡归组 + 置顶，只摆一次。 */
function _v390NewCards() {
  var body = _v390ById('sheetBody');
  var bar = _v390ById('hqsplit370Bar');
  if (!body || !bar) return 0;
  var moved = 0;
  _v390All('#sheetBody [id$="390Box"]').forEach(function (card) {
    try {
      var group = v390Classify(card.id, _v390TitleOf(card));
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known) {
        var nid = String(card.id).toLowerCase().replace(/box$/, '');
        if (!_hqsplit370Known[nid]) _hqsplit370Known[nid] = group;
      }
      if (card.dataset && !card.dataset.v390Top) {
        card.dataset.v390Top = '1';
        if (card.style) card.style.order = '-23';
        if (body.insertBefore && card.parentNode === body) {
          body.insertBefore(card, bar.nextSibling || null);
          moved += 1;
        }
      }
    } catch (e) {}
  });
  return moved;
}
function _v390Sync() {
  if (_v390DialogOpen()) return 0;
  _v390NewCards();
  _v390EnsureBtn();
  var counts = _v390Apply();
  var btn = _v390ById('v390BusyBtn');
  if (btn) _v390PaintBtn(btn, counts);
  return 1;
}
function v390Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _v390ById('v390-style');
    var cssOk = el && el.textContent === V390_CSS;
    _v390Sync();
    if (cssOk) return false;
    return v390Install();
  } catch (e) { return false; }
}
var _v390Watching = false;
function v390Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _v390ById('v390-style');
    if (old) { old.textContent = V390_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v390-style';
      el.textContent = V390_CSS;
      document.head.appendChild(el);
    }
    _v390Sync();
    if (!_v390Watching && typeof setInterval === 'function') {
      _v390Watching = true;
      setInterval(v390Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui390Mount() { return v390Install(); }
function ui390Init() { return v390Install(); }
v390Install();
/* ================= 总部界面改进结束 v3.90 ================= */
