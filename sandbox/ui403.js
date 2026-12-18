/* ================= 总部界面改进（sandbox/ui403.js）v4.03 =================
 * 集成说明（集成组）：拼版排在 ui402.js 之后（新块
 * start 标记即本文件首行，须同步把 ui402.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui403Install()），也可显式调
 * ui403Init() / ui403Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：跳到本摊上一张有事的卡——分组条
 *     现成的那一行里、紧挨「跳到本摊下一张有事的卡」
 *     那枚钮前面多一枚常摆着的钮（不进「更多工具」
 *     折叠行，办急事的钮要一眼看得见），钮上写清上
 *     一张带急事标记的卡是哪张（逾期、待处理、投诉、
 *     故障、缺货这类话写在卡上，或卡里带提醒色标，
 *     与「只看有事的卡」同一把尺）。当前卡是这一回
 *     点开、键盘落进或刚跳到的那张（用下一张那枚钮
 *     跳到的也算，两枚钮认同一张当前卡），只记在这
 *     一回里、不往存档里写；点这枚钮就滚到当前卡之
 *     前上一张有事的卡，钮上的话随即换成再上一张，
 *     连着点一张张往回办，办到头绕回尾一张有事的接
 *     着办。还没点开过哪张卡，就从尾一张有事的带
 *     起。已有下一张那枚钮管一张张往下办，本钮补的
 *     是往回办：跳过头了、想回头再看刚才那张，不用
 *     绕一整圈点回来，与它不重复。本摊只有一张有事
 *     时，绕一圈还回到它，钮上照实写它的名。当前卡
 *     被换摊、收走或页重摆认不着时，从眼下摆着的卡
 *     里尾一张有事的重新带起。没分组条的页不摆这
 *     钮。弹层开着时不往页里添钮、不记当前卡、点了
 *     也不滚页，先让开，关了再摆。只滚页，不碰既有
 *     各样、各管各的：全收成题头的卡题头还摆着，带
 *     急事标记照样能跳到题头处，不替全收那钮展开；
 *     「只看有事的卡」、分组那一摊与「只看本摊新
 *     卡」收走的卡一律跳过、不硬摆出来，钮上说的上
 *     一张就是眼前真摆着的卡里当前卡之前上一张有事
 *     的（只看本摊新卡时，本版新卡不在那份名单里，
 *     照旧收着、不往它身上跳）；「跳到本摊第一张」
 *     「跳到本摊最后一张」「跳到本摊有事的第一张」
 *     「跳到本摊下一张有事的卡」那几枚钮的话与落点
 *     不碰，只与下一张那枚认同一张当前卡，免得两枚
 *     钮各记各的、跳来跳去对不上；「回到刚才看的
 *     卡」的金边与记着的那张不碰，落点留在本钮上，
 *     连着按就能一张张往回办；紧凑宽松两档空当照
 *     旧；「标出本摊新卡」的题头一句与描金不碰。本
 *     摊眼下没哪张有事时钮上直说、点了不动。钮不另
 *     占一行、不算一张卡、分组张数不变，钮至少
 *     44px 高、长卡名在钮上截短、读屏听全名，长话
 *     折行不切半截；滚到时卡头让开粘性条，不压邻
 *     卡、不遮卡里的字。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain403aBox / chain403bBox /
 *     asset403Box 三张登记归经营门店那摊（不改
 *     ui402 那个共享文件）：先认集成组已经登记好的
 *     那一摊（它知道这张卡讲的是哪摊的事，登记过的
 *     不改口），没登记的按经营门店那摊摆，再往下认
 *     ui402 / ui401 / ui400 的旧登记；同口径加固并
 *     置顶，卡自己已经排了先后的不抢。若本版新卡实
 *     际编号不是这三张、或讲的不是经营门店那摊，集
 *     成组须在拼版前先把实际编号登记进分组那本册子
 *     定好归摊，并知会界面组同步改本文件的登记表与
 *     认卡的写法，否则加固与置顶都认不出那张卡。
 * 界面话只说游戏世界的事。 */
var UI403_CARDS = {
  chain403abox: 'ops', chain403bbox: 'ops', asset403box: 'ops'
};
var UI403_CSS = [
  /* —— 一、跳到本摊上一张有事的卡钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui403PrevBusyBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui403PrevBusyBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui403PrevBusyBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui403PrevBusyBtn[aria-disabled="true"]{opacity:.72;cursor:default}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 403Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain403"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset403"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#ui403PrevBusyBtn{padding:8px 11px;font-size:12px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui402 / ui401 / ui400 的旧登记。 */
function ui403Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI403_CARDS[nid]) return UI403_CARDS[nid];
  try {
    if (typeof ui402Classify === 'function') {
      var g402 = ui402Classify(id, title);
      if (g402) return g402;
    }
  } catch (e) {}
  try {
    if (typeof ui401Classify === 'function') {
      var g401 = ui401Classify(id, title);
      if (g401) return g401;
    }
  } catch (e) {}
  try {
    if (typeof ui400Classify === 'function') {
      return ui400Classify(id, title);
    }
  } catch (e) {}
  return '';
}
/* 当前卡是哪张，这一回记着，不往存档里写。点开、
 * 键盘落进或刚跳到的那张就是当前卡；空着就是还没
 * 点开过哪张，上一张从尾一张有事的带起。下一张那
 * 枚钮跳到的也算当前卡：它那边记的当前卡变了，这
 * 边就跟着认，免得两枚钮各记各的、跳来跳去对不
 * 上；这边跳到的也同步回它那边，它钮上的下一张随
 * 即跟着换。 */
var _ui403Current = null;
var _ui403Seen402 = null;
function _ui403Adopt402() {
  try {
    if (typeof ui402Current !== 'function') return;
    var c = ui402Current();
    var sig = c ? String(c.id || '') + '|' +
      String(c.title || '') : '';
    if (sig === _ui403Seen402) return;
    _ui403Seen402 = sig;
    if (c && (c.id || c.title)) {
      _ui403Current = { id: String(c.id || ''),
        title: String(c.title || '') };
    }
  } catch (e) {}
}
function ui403Current() {
  _ui403Adopt402();
  return _ui403Current
    ? { id: _ui403Current.id, title: _ui403Current.title } : null;
}
function _ui403All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui403ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui403HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
/* 弹层开着没：开着就先让开，不添钮不记卡不滚页，
 * 免得底下的页在弹层背后动来动去。空盒子、藏起来
 * 的、没占地方的都不算开着。 */
function _ui403DialogOpen() {
  var found = false;
  _ui403All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui403HasClass(el, 'hidden')) return;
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
function _ui403TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 这一层摆没摆在眼前：藏起来的、只看有事收走的都
 * 不算（全收成题头的题头还摆着，算摆在眼前）。 */
function _ui403NodeHidden(node) {
  var st = node.style || {};
  return !!(node.hidden || st.display === 'none' ||
    st.visibility === 'hidden' ||
    _ui403HasClass(node, 'hidden') ||
    _ui403HasClass(node, 'v390Quiet') ||
    (node.getAttribute &&
      node.getAttribute('aria-hidden') === 'true'));
}
/* 「只看本摊新卡」开着时眼前只剩它名单里的卡，其余
 * 整张收走：那份名单照 ui396 的摆法认，本版新卡不
 * 在名单里，照旧收着，不往它身上跳。 */
function _ui403OnlyNewKeeps(body, el) {
  if (!_ui403HasClass(body, 'ui396OnlyNew')) return true;
  var id = String(el.id || '');
  if (id === 'v365Dir' || id === 'deptTbl' ||
      id === 'chain396aBox' || id === 'chain396bBox' ||
      id === 'asset396Box') return true;
  try {
    return !!(el.querySelector &&
      (el.querySelector('#deptTbl') ||
       el.querySelector('#hqDecorBtn')));
  } catch (e) { return false; }
}
/* 眼下摆在眼前的卡逐张认一遍：只认总部长页直属、
 * 有题头的卡，分组条、去处条与页尾那句提示不算卡；
 * 被只看有事、分组那一摊或只看本摊新卡收走的跳过。 */
function _ui403ShownCards() {
  var body = _ui403ById('sheetBody');
  if (!body || !body.children) return [];
  return Array.prototype.slice.call(body.children)
    .filter(function (el) {
      if (!el || el.id === 'hqsplit370Bar' ||
          el.id === 'v365Dir' || el.id === 'v383RowHint') {
        return false;
      }
      if (_ui403NodeHidden(el)) return false;
      if (!_ui403OnlyNewKeeps(body, el)) return false;
      return !!_ui403TitleOf(el);
    })
    .map(function (el) {
      return { card: el, id: String(el.id || ''),
        title: _ui403TitleOf(el) };
    });
}
/* 这张卡带没带急事标记：与「只看有事的卡」同一把
 * 尺——那把尺在场就借它认，免得两枚钮说的有事不是
 * 一回事；不在场时照同一口径自己认：卡面上写着逾
 * 期、待处理、投诉、故障、缺货这类要人去办去看的
 * 话，或卡里带提醒色标。「暂无逾期」「没有投诉」
 * 「待办 0 件」这类话是没事，先摘掉再认，免得把安
 * 稳的卡当急事跳过去；品牌名里的「无」不算否定，
 * 先护住。只认不改，卡面一个字不动。 */
var _ui403BusyWords = ['逾期', '已到期', '将到期', '临近到期',
  '快到期', '即将到期', '要到期', '临期', '到期未', '欠费', '欠款', '未缴', '未申报',
  '待申报', '待处理', '待办', '待审批', '待确认', '待整改',
  '整改', '投诉', '异常', '故障', '停业', '处罚', '罚款',
  '预警', '缺货', '断供', '库存不足', '人手不足', '资金不足',
  '积压', '急需', '马上办', '去处理', '马上处理', '立即处理',
  '赶紧', '⚠', '❗', '🔴'];
function _ui403BusyText(text) {
  var t = String(text == null ? '' : text)
    .replace(/行无疆/g, '行·疆');
  t = t.replace(/(暂无|没有|没发现|未见|未有|不曾|无)[^，。；、\n]{0,8}?(逾期|投诉|异常|故障|欠费|欠款|积压|缺货|断供|整改|处罚|罚款|预警|待办|待处理|待审批|风险|停业|不足)/g, '');
  t = t.replace(/(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)\s*[：:]?\s*0(?!\d)/g, '');
  t = t.replace(/0\s*(件|项|条|个|家)?\s*(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)/g, '');
  t = t.replace(/(尚未|未)(逾期|到期|投诉|异常|故障|欠费|积压|缺货|断供|停业)/g, '');
  t = t.replace(/已(整改|处理|办结|缴清|申报|补齐|清零|解决)/g, '');
  t = t.replace(/(整改|投诉|故障|异常|逾期|欠费|积压|缺货|待办|待处理)(已)?(完成|办结|处理完|解决|清零|消除|归零)/g, '');
  t = t.replace(/风险(低|不高|可控)/g, '');
  for (var i = 0; i < _ui403BusyWords.length; i++) {
    if (t.indexOf(_ui403BusyWords[i]) >= 0) return true;
  }
  return false;
}
function _ui403BusyMark(el) {
  if (!el) return false;
  var cls = String(el.className || '');
  if (/(^|\s)[\w-]*(warn|danger|alert|urgent|overdue|todo)[\w-]*(\s|$)/i
      .test(cls)) return true;
  var kids = el.children || [];
  for (var i = 0; i < kids.length; i++) {
    if (_ui403BusyMark(kids[i])) return true;
  }
  return false;
}
function _ui403CardBusy(card) {
  if (!card) return false;
  try {
    if (typeof v390CardBusy === 'function') {
      return !!v390CardBusy(card);
    }
  } catch (e) {}
  try {
    return _ui403BusyText(card.textContent) ||
      _ui403BusyMark(card);
  } catch (e) { return false; }
}
/* 当前卡眼下摆在第几张：先按卡的记号认，页重摆换
 * 了新卡就按卡名认；认不着（换了摊、被收走、还没
 * 点开过）就从尾带起。 */
function _ui403CurrentIdx(cards) {
  if (!_ui403Current) return -1;
  var i;
  if (_ui403Current.id) {
    for (i = 0; i < cards.length; i++) {
      if (cards[i].id === _ui403Current.id) return i;
    }
  }
  if (_ui403Current.title) {
    for (i = 0; i < cards.length; i++) {
      if (cards[i].title === _ui403Current.title) return i;
    }
  }
  return -1;
}
/* 当前卡之前上一张带急事标记的卡，办到头绕回尾一
 * 张接着办；还没点开过哪张、或当前卡认不着时从尾
 * 一张带起；本摊只有一张有事时绕一圈还回到它。被
 * 收走的卡在 _ui403ShownCards 那一步已经跳过，不
 * 往它身上跳；一张有事的都没有就直说没有。 */
function _ui403PrevBusy() {
  _ui403Adopt402();
  var cards = _ui403ShownCards();
  var cur = _ui403CurrentIdx(cards);
  var n = cards.length;
  var start = cur >= 0 ? cur : n;
  for (var step = 1; step <= n; step++) {
    var it = cards[((start - step) % n + n) % n];
    if (it && _ui403CardBusy(it.card)) {
      return { card: it.card, id: it.id, title: it.title,
        current: cur >= 0 ? cards[cur] : null };
    }
  }
  return null;
}
function _ui403Short(title) {
  var t = String(title || '');
  return t.length > 18 ? t.slice(0, 18) + '…' : t;
}
/* 钮上的话写清上一张有事的是哪张，长卡名截短、读
 * 屏听全名；没哪张有事时直说。 */
function _ui403PaintBtn(btn) {
  if (!btn) return;
  var hit = _ui403PrevBusy();
  btn.textContent = hit
    ? '跳到本摊上一张有事的卡 · 《' + _ui403Short(hit.title) + '》'
    : '本摊眼下没哪张有事';
  if (btn.setAttribute) {
    btn.setAttribute('aria-disabled', hit ? 'false' : 'true');
    btn.disabled = !hit;
    if (hit) {
      if (btn.removeAttribute) btn.removeAttribute('disabled');
    } else if (btn.setAttribute) {
      btn.setAttribute('disabled', '');
    }
    btn.setAttribute('aria-label', hit
      ? '跳到本摊上一张有事的卡《' + hit.title + '》' +
        (hit.current
          ? '，在你正看的《' + hit.current.title +
            '》之前，办到头绕回尾一张'
          : '，眼下摆着的卡里尾一张有事的')
      : '本摊眼下没哪张有事，不用跳');
    btn.setAttribute('title', hit
      ? '一张张往回办有事的卡，办到头绕回尾一张'
      : '本摊眼下没哪张有事');
  }
}
/* 记下当前卡：只记卡名与记号，不动卡里的账，本钮
 * 上的上一张随即跟着换；下一张那枚钮那边记的当前
 * 卡也同步成这张，它钮上的话跟着换，两枚钮认同一
 * 张当前卡。 */
function _ui403Remember(card) {
  if (!card) return false;
  var title = _ui403TitleOf(card);
  if (!title) return false;
  _ui403Current = { id: String(card.id || ''), title: title };
  _ui403Seen402 = _ui403Current.id + '|' + _ui403Current.title;
  try {
    if (typeof _ui402Current !== 'undefined') {
      _ui402Current = { id: _ui403Current.id,
        title: _ui403Current.title };
      var nextBtn = _ui403ById('ui402NextBusyBtn');
      if (nextBtn && typeof _ui402PaintBtn === 'function') {
        _ui402PaintBtn(nextBtn);
      }
    }
  } catch (e) {}
  var btn = _ui403ById('ui403PrevBusyBtn');
  if (btn) _ui403PaintBtn(btn);
  return true;
}
/* 点了、键盘落进了哪张卡：顺着落点往上认到总部长
 * 页直属的那张，那就是当前卡。分组条与去处条上的
 * 点不算看卡（点本钮与下一张那枚钮都不改当前卡，
 * 跳到了才改），弹层开着时不记。 */
function _ui403NoteEvent(ev) {
  try {
    if (_ui403DialogOpen()) return;
    var body = _ui403ById('sheetBody');
    var node = ev && ev.target;
    if (!body || !node) return;
    while (node && node.parentNode !== body) node = node.parentNode;
    if (!node || node.id === 'hqsplit370Bar' ||
        node.id === 'v365Dir' || node.id === 'v383RowHint') return;
    _ui403Remember(node);
  } catch (e) {}
}
/* 点一下这钮：滚到当前卡之前上一张带急事标记的卡
 * 题头处，到了它就成当前卡，钮上换成再上一张。只
 * 滚页——不展开全收的卡、不摆回被收走的卡、不碰跳
 * 第一张跳最后一张跳有事第一张跳下一张与回到刚才
 * 看的卡的金边与落点（只同步当前卡给下一张那枚
 * 钮）、不换空当与标记。弹层开着时不摆弄底下的
 * 页；没哪张有事时不动。 */
function ui403GoPrevBusy() {
  if (_ui403DialogOpen()) return false;
  var hit = _ui403PrevBusy();
  var btn = _ui403ById('ui403PrevBusyBtn');
  if (!hit) {
    if (btn) _ui403PaintBtn(btn);
    return false;
  }
  var done = false;
  try {
    var calm = false;
    try {
      calm = typeof matchMedia === 'function' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}
    if (hit.card.scrollIntoView) {
      try {
        hit.card.scrollIntoView({ block: 'start',
          behavior: calm ? 'auto' : 'smooth' });
      } catch (e) { hit.card.scrollIntoView(); }
      done = true;
    } else {
      var body = _ui403ById('sheetBody');
      if (body && typeof hit.card.offsetTop === 'number') {
        body.scrollTop = Math.max(0, hit.card.offsetTop);
        done = true;
      }
    }
  } catch (e) {}
  if (done) _ui403Remember(hit.card);
  if (btn) _ui403PaintBtn(btn);
  return done;
}
/* 这钮摆进分组条现成的那一行常摆着：只摆一份，不
 * 另占一行、不算一张卡，排在「下一张有事的卡」那
 * 枚钮前面（没有它时排在「更多工具」前面），折叠
 * 行展开收起都不挪它的位。没分组条的页不摆。记当
 * 前卡的信留在总部长页上，页换了新的一张就重新
 * 留；分组钮与全收、只看有事、只看本摊新卡、跳第
 * 一张、跳最后一张、跳有事第一张、跳下一张、回到
 * 刚才看的卡、紧凑宽松、标出新卡那几枚钮点过后眼
 * 下摆着的卡可能变、那一行也可能重摆，顺手在分组
 * 条上留个信：谁点了都等一拍把这枚钮与上一张的话
 * 对齐（下一张那枚钮跳到的卡也在这时跟着认，重摆
 * 也不会摆出第二份）。 */
function _ui403EnsureBtn() {
  try {
    var body = _ui403ById('sheetBody');
    if (body && body.addEventListener &&
        !(body.dataset && body.dataset.ui403Note)) {
      if (body.dataset) body.dataset.ui403Note = '1';
      body.addEventListener('click', _ui403NoteEvent);
      body.addEventListener('focusin', _ui403NoteEvent);
    }
    var bar = _ui403ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui403Listen)) {
      if (bar.dataset) bar.dataset.ui403Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui403Sync(); }, 0);
        }
      });
    }
    var old = _ui403ById('ui403PrevBusyBtn');
    if (old) { _ui403PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ui403PrevBusyBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        ui403GoPrevBusy();
      });
    }
    var anchor = _ui403ById('ui402NextBusyBtn') ||
      _ui403ById('ui401ToolsBtn') ||
      _ui403ById('ui401ToolRow');
    if (anchor && anchor.parentNode === inner &&
        inner.insertBefore) {
      inner.insertBefore(btn, anchor);
    } else if (inner.appendChild) {
      inner.appendChild(btn);
    } else {
      return false;
    }
    _ui403PaintBtn(btn);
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
function _ui403NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI403_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI403_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui403ById('sheetBody');
  var bar = _ui403ById('hqsplit370Bar');
  var anchor = bar;
  _ui403All('#sheetBody [id^="chain403"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset403"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui403Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui403Top) {
        if (card.style && card.style.order) {
          card.dataset.ui403Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui403Top = '1';
          if (card.style) card.style.order = '-33';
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
function _ui403Sync() {
  if (_ui403DialogOpen()) return 0;
  _ui403NewCards();
  _ui403EnsureBtn();
  var btn = _ui403ById('ui403PrevBusyBtn');
  if (btn) _ui403PaintBtn(btn);
  return 1;
}
function ui403Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui403ById('ui403-style');
    var cssOk = el && el.textContent === UI403_CSS;
    _ui403Sync();
    if (cssOk) return false;
    return ui403Install();
  } catch (e) { return false; }
}
var _ui403Watching = false;
function ui403Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui403ById('ui403-style');
    if (old) { old.textContent = UI403_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui403-style';
      el.textContent = UI403_CSS;
      document.head.appendChild(el);
    }
    _ui403Sync();
    if (!_ui403Watching && typeof setInterval === 'function') {
      _ui403Watching = true;
      setInterval(ui403Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui403Mount() { return ui403Install(); }
function ui403Init() { return ui403Install(); }
ui403Install();
/* ================= 总部界面改进结束 v4.03 ================= */
