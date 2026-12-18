/* ================= 总部界面改进（sandbox/ui404.js）v4.04 =================
 * 集成说明（集成组）：拼版排在 ui403.js 之后（新块
 * start 标记即本文件首行，须同步把 ui403.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管理系
 * 统那行）；同步 twin 仓库 sandbox/ 镜像再拼版。本文件
 * 自执行（文件末尾 ui404Install()），也可显式调
 * ui404Init() / ui404Mount()（同一入口），重复调
 * 不会摆出第二份。
 * 只动摆法与标签，不改一笔经营数值、不落存档键：
 * 一、本版可见改进：跳到本摊有事的最后一张——分组
 *     条现成的那一行里、紧挨「跳到本摊上一张有事的
 *     卡」那枚钮前面多一枚常摆着的钮（不进「更多工
 *     具」折叠行，办急事的钮要一眼看得见），钮上写
 *     清眼下摆着的卡里最后一张带急事标记的卡是哪张
 *     （逾期、待处理、投诉、故障、缺货这类话写在卡
 *     上，或卡里带提醒色标，与「只看有事的卡」同一
 *     把尺），点一下直接滚到那张卡的题头处，不用一
 *     张张往下翻到尾才知道最后哪张在催。已有「跳到
 *     本摊有事的第一张」管开头、「跳到本摊下一张有
 *     事的卡」与「跳到本摊上一张有事的卡」管一张张
 *     往下往回办，本钮补的是尾巴那张，与它们不重
 *     复。当前卡是这一回点开、键盘落进或刚跳到的那
 *     张，与有事的第一张、本摊第一张、本摊最后一
 *     张、回到刚才看的卡、下一张、上一张那几枚钮共
 *     用同一张当前卡：那几枚钮跳到的这边跟着认，这
 *     边跳到的也同步回去，它们钮上的话随即跟着换，
 *     免得几枚钮各记各的、跳来跳去对不上；当前卡只
 *     记在这一回里、不往存档里写。点这枚钮滚到有事
 *     的最后一张，它就成当前卡，钮上照实还写它的
 *     名（它仍是最后一张）；本摊只有一张有事时，它
 *     既是第一张也是最后一张，钮上照实写它的名。当
 *     前卡被换摊、收走或页重摆认不着时，钮上的最后
 *     一张照眼下摆着的卡现算。没分组条的页不摆这
 *     钮。弹层开着时不往页里添钮、不记当前卡、点了
 *     也不滚页，先让开，关了再摆。只滚页，不碰既有
 *     各样、各管各的：全收成题头的卡题头还摆着，带
 *     急事标记照样能跳到题头处，不替全收那钮展开；
 *     「只看有事的卡」、分组那一摊与「只看本摊新
 *     卡」收走的卡一律跳过、不硬摆出来，钮上说的最
 *     后一张就是眼前真摆着的卡里尾一张有事的（只看
 *     本摊新卡时，本版新卡不在那份名单里，照旧收
 *     着、不往它身上跳）；「跳到本摊第一张」「跳到
 *     本摊最后一张」「跳到本摊有事的第一张」「跳到
 *     本摊下一张有事的卡」「跳到本摊上一张有事的
 *     卡」那几枚钮的话与落点不碰，只与它们共用当前
 *     卡；「回到刚才看的卡」的金边与记着的那张不
 *     碰，落点留在本钮上；紧凑宽松两档空当照旧；
 *     「标出本摊新卡」的题头一句与描金不碰。本摊眼
 *     下没哪张有事时钮上直说、点了不动。钮不另占一
 *     行、不算一张卡、分组张数不变，钮至少 44px
 *     高、长卡名在钮上截短、读屏听全名，长话折行不
 *     切半截；滚到时卡头让开粘性条，不压邻卡、不遮
 *     卡里的字。
 * 二、本版新卡归摊登记需求（集成组照此核对）：本
 *     文件按 chain404aBox / chain404bBox /
 *     asset404Box 三张登记归经营门店那摊（不改
 *     ui403 那个共享文件）：先认集成组已经登记好的
 *     那一摊（它知道这张卡讲的是哪摊的事，登记过的
 *     不改口），没登记的按经营门店那摊摆，再往下认
 *     ui403 / ui402 / ui401 / ui400 的旧登记；同口径
 *     加固并置顶，卡自己已经排了先后的不抢。若本版
 *     新卡实际编号不是这三张、或讲的不是经营门店那
 *     摊，集成组须在拼版前先把实际编号登记进分组那
 *     本册子定好归摊，并知会界面组同步改本文件的登
 *     记表与认卡的写法，否则加固与置顶都认不出那张
 *     卡。
 * 界面话只说游戏世界的事。 */
var UI404_CARDS = {
  chain404abox: 'ops', chain404bbox: 'ops', asset404box: 'ops'
};
var UI404_CSS = [
  /* —— 一、跳到本摊有事的最后一张钮：摆在分组条现成一行里，44px —— */
  '#hqsplit370Bar>div{flex-wrap:wrap;max-width:100%;' +
    'box-sizing:border-box}',
  '#ui404LastBusyBtn{flex:0 1 auto;min-width:44px;' +
    'min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'font-weight:800;font-size:12.5px;line-height:1.3;' +
    'white-space:normal;overflow-wrap:anywhere;text-align:center;' +
    'border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(46,74,84,.92);color:#F3EAD8}',
  '#ui404LastBusyBtn:hover{border-color:rgba(245,200,107,.95)}',
  '#ui404LastBusyBtn:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  '#ui404LastBusyBtn[aria-disabled="true"]{opacity:.72;cursor:default}',
  /* —— 二、本版新卡同口径加固（带 a/b 的编号逐个认，
   * 不靠 404Box 尾巴，免得像前几版那样漏掉） —— */
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) li,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) tr,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) li{height:auto!important;' +
    'min-height:40px;line-height:1.45}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="chain404"][id$="Box"]:not([id$="CardBox"]) code,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) pre,' +
    '#sheetBody [id^="asset404"][id$="Box"]:not([id$="CardBox"]) code{max-width:100%;' +
    'white-space:pre-wrap;overflow-wrap:anywhere}',
  '@media (max-width:640px){' +
    '#ui404LastBusyBtn{padding:8px 11px;font-size:12px}}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

/* 新卡归哪一摊：集成组已经登记好的先认（它知道这
 * 张卡讲的是哪摊的事），没登记的认本文件的登记，
 * 再往下认 ui403 / ui402 / ui401 / ui400 的旧登记。 */
function ui404Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return ''; /* 卡里的内层盒子不是一张卡 */
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI404_CARDS[nid]) return UI404_CARDS[nid];
  try {
    if (typeof ui403Classify === 'function') {
      var g403 = ui403Classify(id, title);
      if (g403) return g403;
    }
  } catch (e) {}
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
 * 键盘落进或刚跳到的那张就是当前卡，与有事的第一
 * 张、下一张、上一张那几枚钮共用同一张：下一张、
 * 上一张那两枚钮跳到的也算当前卡，它那边记的当前
 * 卡变了，这边就跟着认，并同步给另一枚，免得几枚
 * 钮各记各的、跳来跳去对不上；这边跳到的也同步回
 * 它那边，它们钮上的话随即跟着换。有事的第一张那
 * 枚钮自己不记当前卡，它被点时在 _ui404EnsureBtn
 * 留的信里把跳到的那张记成当前卡（见下）。 */
var _ui404Current = null;
var _ui404Seen403 = null;
var _ui404Seen402 = null;
function _ui404Sig(c) {
  return c ? String(c.id || '') + '|' +
    String(c.title || '') : '';
}
function _ui404AdoptShared() {
  var c403 = null, c402 = null;
  try {
    if (typeof ui403Current === 'function') c403 = ui403Current();
  } catch (e) {}
  try {
    if (typeof ui402Current === 'function') c402 = ui402Current();
  } catch (e) {}
  var sig403 = _ui404Sig(c403), sig402 = _ui404Sig(c402);
  var changed403 = sig403 !== _ui404Seen403 && !!c403 &&
    !!(c403.id || c403.title);
  var changed402 = sig402 !== _ui404Seen402 && !!c402 &&
    !!(c402.id || c402.title);
  _ui404Seen403 = sig403;
  _ui404Seen402 = sig402;
  /* 上一张跳到时会把下一张那边一并同步，两边一起
   * 变、说的是同一张；下一张跳到时只变它那边。只
   * 变哪边就认哪边，两边都变认上一张那边的。 */
  var c = changed403 ? c403 : (changed402 ? c402 : null);
  if (!c) return;
  _ui404Current = { id: String(c.id || ''),
    title: String(c.title || '') };
  _ui404SyncShared();
}
/* 把当前卡同步给上一张、下一张那两枚钮：它们记的
 * 当前卡换成这张，钮上的话跟着换。同步前先把两边
 * 的记号对齐，免得下一拍又把自己同步回去的当成新
 * 变化来回认。 */
function _ui404SyncShared() {
  if (!_ui404Current) return;
  var sig = _ui404Sig(_ui404Current);
  _ui404Seen403 = sig;
  _ui404Seen402 = sig;
  try {
    if (typeof _ui403Current !== 'undefined') {
      _ui403Current = { id: _ui404Current.id,
        title: _ui404Current.title };
      var prevBtn = _ui404ById('ui403PrevBusyBtn');
      if (prevBtn && typeof _ui403PaintBtn === 'function') {
        _ui403PaintBtn(prevBtn);
      }
    }
  } catch (e) {}
  try {
    if (typeof _ui402Current !== 'undefined') {
      _ui402Current = { id: _ui404Current.id,
        title: _ui404Current.title };
      var nextBtn = _ui404ById('ui402NextBusyBtn');
      if (nextBtn && typeof _ui402PaintBtn === 'function') {
        _ui402PaintBtn(nextBtn);
      }
    }
  } catch (e) {}
}
function ui404Current() {
  _ui404AdoptShared();
  return _ui404Current
    ? { id: _ui404Current.id, title: _ui404Current.title } : null;
}
function _ui404All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui404ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui404HasClass(el, name) {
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
function _ui404DialogOpen() {
  var found = false;
  _ui404All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if (_ui404HasClass(el, 'hidden')) return;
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
function _ui404TitleOf(card) {
  try {
    var h = card.querySelector && card.querySelector('h4');
    if (h && h.textContent) return String(h.textContent).trim();
  } catch (e) {}
  return '';
}
/* 这一层摆没摆在眼前：藏起来的、只看有事收走的都
 * 不算（全收成题头的题头还摆着，算摆在眼前）。 */
function _ui404NodeHidden(node) {
  var st = node.style || {};
  return !!(node.hidden || st.display === 'none' ||
    st.visibility === 'hidden' ||
    _ui404HasClass(node, 'hidden') ||
    _ui404HasClass(node, 'v390Quiet') ||
    (node.getAttribute &&
      node.getAttribute('aria-hidden') === 'true'));
}
/* 「只看本摊新卡」开着时眼前只剩它名单里的卡，其余
 * 整张收走：那份名单照 ui396 的摆法认，本版新卡不
 * 在名单里，照旧收着，不往它身上跳。 */
function _ui404OnlyNewKeeps(body, el) {
  if (!_ui404HasClass(body, 'ui396OnlyNew')) return true;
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
function _ui404ShownCards() {
  var body = _ui404ById('sheetBody');
  if (!body || !body.children) return [];
  return Array.prototype.slice.call(body.children)
    .filter(function (el) {
      if (!el || el.id === 'hqsplit370Bar' ||
          el.id === 'v365Dir' || el.id === 'v383RowHint') {
        return false;
      }
      if (_ui404NodeHidden(el)) return false;
      if (!_ui404OnlyNewKeeps(body, el)) return false;
      return !!_ui404TitleOf(el);
    })
    .map(function (el) {
      return { card: el, id: String(el.id || ''),
        title: _ui404TitleOf(el) };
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
var _ui404BusyWords = ['逾期', '已到期', '将到期', '临近到期',
  '快到期', '即将到期', '要到期', '临期', '到期未', '欠费', '欠款', '未缴', '未申报',
  '待申报', '待处理', '待办', '待审批', '待确认', '待整改',
  '整改', '投诉', '异常', '故障', '停业', '处罚', '罚款',
  '预警', '缺货', '断供', '库存不足', '人手不足', '资金不足',
  '积压', '急需', '马上办', '去处理', '马上处理', '立即处理',
  '赶紧', '⚠', '❗', '🔴'];
function _ui404BusyText(text) {
  var t = String(text == null ? '' : text)
    .replace(/行无疆/g, '行·疆');
  t = t.replace(/(暂无|没有|没发现|未见|未有|不曾|无)[^，。；、\n]{0,8}?(逾期|投诉|异常|故障|欠费|欠款|积压|缺货|断供|整改|处罚|罚款|预警|待办|待处理|待审批|风险|停业|不足)/g, '');
  t = t.replace(/(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)\s*[：:]?\s*0(?!\d)/g, '');
  t = t.replace(/0\s*(件|项|条|个|家)?\s*(待办|待处理|待审批|逾期|投诉|异常|预警|整改|故障|缺货|积压)/g, '');
  t = t.replace(/(尚未|未)(逾期|到期|投诉|异常|故障|欠费|积压|缺货|断供|停业)/g, '');
  t = t.replace(/已(整改|处理|办结|缴清|申报|补齐|清零|解决)/g, '');
  t = t.replace(/(整改|投诉|故障|异常|逾期|欠费|积压|缺货|待办|待处理)(已)?(完成|办结|处理完|解决|清零|消除|归零)/g, '');
  t = t.replace(/风险(低|不高|可控)/g, '');
  for (var i = 0; i < _ui404BusyWords.length; i++) {
    if (t.indexOf(_ui404BusyWords[i]) >= 0) return true;
  }
  return false;
}
function _ui404BusyMark(el) {
  if (!el) return false;
  var cls = String(el.className || '');
  if (/(^|\s)[\w-]*(warn|danger|alert|urgent|overdue|todo)[\w-]*(\s|$)/i
      .test(cls)) return true;
  var kids = el.children || [];
  for (var i = 0; i < kids.length; i++) {
    if (_ui404BusyMark(kids[i])) return true;
  }
  return false;
}
function _ui404CardBusy(card) {
  if (!card) return false;
  try {
    if (typeof v390CardBusy === 'function') {
      return !!v390CardBusy(card);
    }
  } catch (e) {}
  try {
    return _ui404BusyText(card.textContent) ||
      _ui404BusyMark(card);
  } catch (e) { return false; }
}
/* 当前卡眼下摆在第几张：先按卡的记号认，页重摆换
 * 了新卡就按卡名认；认不着（换了摊、被收走、还没
 * 点开过）就当眼下没正看哪张。 */
function _ui404CurrentIdx(cards) {
  if (!_ui404Current) return -1;
  var i;
  if (_ui404Current.id) {
    for (i = 0; i < cards.length; i++) {
      if (cards[i].id === _ui404Current.id) return i;
    }
  }
  if (_ui404Current.title) {
    for (i = 0; i < cards.length; i++) {
      if (cards[i].title === _ui404Current.title) return i;
    }
  }
  return -1;
}
/* 眼下摆着的卡里最后一张带急事标记的卡，照眼下
 * 摆着的现算，与当前卡在哪张无关；本摊只有一张有
 * 事时它既是第一张也是最后一张。被收走的卡在
 * _ui404ShownCards 那一步已经跳过，不往它身上
 * 跳；一张有事的都没有就直说没有。顺带认一下当前
 * 卡眼下摆没摆着，读屏那句话好说清。 */
function _ui404LastBusy() {
  _ui404AdoptShared();
  var cards = _ui404ShownCards();
  var cur = _ui404CurrentIdx(cards);
  for (var i = cards.length - 1; i >= 0; i--) {
    if (_ui404CardBusy(cards[i].card)) {
      return { card: cards[i].card, id: cards[i].id,
        title: cards[i].title,
        current: cur >= 0 ? cards[cur] : null,
        isCurrent: cur === i };
    }
  }
  return null;
}
/* 眼下摆着的卡里第一张带急事标记的卡：只为有事的
 * 第一张那枚钮被点时，把它跳到的那张记成共用的当
 * 前卡，本钮自己的落点不靠它。 */
function _ui404FirstBusy() {
  var cards = _ui404ShownCards();
  for (var i = 0; i < cards.length; i++) {
    if (_ui404CardBusy(cards[i].card)) return cards[i];
  }
  return null;
}
function _ui404Short(title) {
  var t = String(title || '');
  return t.length > 18 ? t.slice(0, 18) + '…' : t;
}
/* 钮上的话写清有事的最后一张是哪张，长卡名截短、
 * 读屏听全名；没哪张有事时直说。 */
function _ui404PaintBtn(btn) {
  if (!btn) return;
  var hit = _ui404LastBusy();
  btn.textContent = hit
    ? '跳到本摊有事的最后一张 · 《' + _ui404Short(hit.title) + '》'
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
      ? '跳到本摊有事的最后一张《' + hit.title + '》' +
        (hit.isCurrent
          ? '，你正看的就是这张'
          : '，眼下摆着的卡里尾一张有事的')
      : '本摊眼下没哪张有事，不用跳');
    btn.setAttribute('title', hit
      ? '一下到本摊尾一张有事的卡'
      : '本摊眼下没哪张有事');
  }
}
/* 记下当前卡：只记卡名与记号，不动卡里的账；上一
 * 张、下一张那两枚钮那边记的当前卡也同步成这张，
 * 它们钮上的话跟着换，几枚钮认同一张当前卡。 */
function _ui404Remember(card) {
  if (!card) return false;
  var title = _ui404TitleOf(card);
  if (!title) return false;
  _ui404Current = { id: String(card.id || ''), title: title };
  _ui404SyncShared();
  var btn = _ui404ById('ui404LastBusyBtn');
  if (btn) _ui404PaintBtn(btn);
  return true;
}
/* 点了、键盘落进了哪张卡：顺着落点往上认到总部长
 * 页直属的那张，那就是当前卡。分组条与去处条上的
 * 点不算看卡（点本钮与第一张、下一张、上一张那几
 * 枚钮都不直接改当前卡，跳到了才改），弹层开着时
 * 不记。 */
function _ui404NoteEvent(ev) {
  try {
    if (_ui404DialogOpen()) return;
    var body = _ui404ById('sheetBody');
    var node = ev && ev.target;
    if (!body || !node) return;
    while (node && node.parentNode !== body) node = node.parentNode;
    if (!node || node.id === 'hqsplit370Bar' ||
        node.id === 'v365Dir' || node.id === 'v383RowHint') return;
    _ui404Remember(node);
  } catch (e) {}
}
/* 点一下这钮：滚到眼下摆着的卡里最后一张带急事标
 * 记的卡题头处，到了它就成当前卡，钮上照实还写它
 * 的名。只滚页——不展开全收的卡、不摆回被收走的
 * 卡、不碰跳第一张跳最后一张跳有事第一张跳下一张
 * 跳上一张与回到刚才看的卡的金边与落点（只与它们
 * 共用当前卡）、不换空当与标记。弹层开着时不摆弄
 * 底下的页；没哪张有事时不动。 */
function ui404GoLastBusy() {
  if (_ui404DialogOpen()) return false;
  var hit = _ui404LastBusy();
  var btn = _ui404ById('ui404LastBusyBtn');
  if (!hit) {
    if (btn) _ui404PaintBtn(btn);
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
      var body = _ui404ById('sheetBody');
      if (body && typeof hit.card.offsetTop === 'number') {
        body.scrollTop = Math.max(0, hit.card.offsetTop);
        done = true;
      }
    }
  } catch (e) {}
  if (done) _ui404Remember(hit.card);
  if (btn) _ui404PaintBtn(btn);
  return done;
}
/* 有事的第一张、本摊第一张、本摊最后一张与回到
 * 刚才看的卡那几枚钮自己不记共用的当前卡：它们被
 * 点、跳到了哪张，这边顺手记成共用的当前卡并同步
 * 给下一张、上一张，免得从它们跳过去后那两枚钮还
 * 从旧卡算起。只记卡，不碰它们的话与落点；弹层开
 * 着时不记；没哪张可跳时不记。分组条那一行重摆、
 * 钮换了新的一枚时重新留信。 */
function _ui404NoteFirstBtns() {
  var busyBtn = _ui404ById('ui400BusyBtn');
  if (busyBtn && busyBtn.addEventListener &&
      !(busyBtn.dataset && busyBtn.dataset.ui404FirstNote)) {
    if (busyBtn.dataset) busyBtn.dataset.ui404FirstNote = '1';
    busyBtn.addEventListener('click', function () {
      if (_ui404DialogOpen()) return;
      var hit = _ui404FirstBusy();
      if (hit) _ui404Remember(hit.card);
    });
  }
  var firstBtn = _ui404ById('ui399FirstBtn');
  if (firstBtn && firstBtn.addEventListener &&
      !(firstBtn.dataset && firstBtn.dataset.ui404FirstNote)) {
    if (firstBtn.dataset) firstBtn.dataset.ui404FirstNote = '1';
    firstBtn.addEventListener('click', function () {
      if (_ui404DialogOpen()) return;
      var cards = _ui404ShownCards();
      if (cards.length) _ui404Remember(cards[0].card);
    });
  }
  var lastBtn = _ui404ById('ui398LastBtn');
  if (lastBtn && lastBtn.addEventListener &&
      !(lastBtn.dataset && lastBtn.dataset.ui404FirstNote)) {
    if (lastBtn.dataset) lastBtn.dataset.ui404FirstNote = '1';
    lastBtn.addEventListener('click', function () {
      if (_ui404DialogOpen()) return;
      var hit = null;
      try {
        if (typeof _ui398LastShown === 'function') {
          hit = _ui398LastShown();
        }
      } catch (e) {}
      if (!hit) {
        var cards = _ui404ShownCards();
        if (cards.length) hit = cards[cards.length - 1];
      }
      if (hit && hit.card) _ui404Remember(hit.card);
    });
  }
  var backBtn = _ui404ById('ui392BackBtn');
  if (backBtn && backBtn.addEventListener &&
      !(backBtn.dataset && backBtn.dataset.ui404FirstNote)) {
    if (backBtn.dataset) backBtn.dataset.ui404FirstNote = '1';
    backBtn.addEventListener('click', function () {
      if (_ui404DialogOpen()) return;
      var hit = null;
      try {
        if (typeof _ui392FindLast === 'function') {
          hit = _ui392FindLast();
        }
      } catch (e) {}
      if (hit && !hit.away && hit.card) {
        _ui404Remember(hit.card);
        return;
      }
      if (hit) return; /* 刚才看的卡眼下没摆出来，那钮没跳，不记 */
      var last = null;
      try {
        if (typeof _ui392Last !== 'undefined') last = _ui392Last;
      } catch (e) {}
      if (!last || (!last.id && !last.title)) return;
      var cards = _ui404ShownCards();
      var i;
      for (i = 0; i < cards.length; i++) {
        if (last.id && cards[i].id === String(last.id)) {
          _ui404Remember(cards[i].card);
          return;
        }
      }
      for (i = 0; i < cards.length; i++) {
        if (last.title && cards[i].title === String(last.title)) {
          _ui404Remember(cards[i].card);
          return;
        }
      }
    });
  }
}
/* 这钮摆进分组条现成的那一行常摆着：只摆一份，不
 * 另占一行、不算一张卡，排在「上一张有事的卡」那
 * 枚钮前面（没有它时排在「下一张有事的卡」前面，
 * 再没有排在「更多工具」前面），折叠行展开收起都
 * 不挪它的位。没分组条的页不摆。记当前卡的信留在
 * 总部长页上，页换了新的一张就重新留；分组钮与全
 * 收、只看有事、只看本摊新卡、跳第一张、跳最后一
 * 张、跳有事第一张、跳下一张、跳上一张、回到刚才
 * 看的卡、紧凑宽松、标出新卡那几枚钮点过后眼下摆
 * 着的卡可能变、那一行也可能重摆，顺手在分组条上
 * 留个信：谁点了都等一拍把这枚钮与最后一张的话对
 * 齐（下一张、上一张那两枚钮跳到的卡也在这时跟着
 * 认，重摆也不会摆出第二份）。 */
function _ui404EnsureBtn() {
  try {
    var body = _ui404ById('sheetBody');
    if (body && body.addEventListener &&
        !(body.dataset && body.dataset.ui404Note)) {
      if (body.dataset) body.dataset.ui404Note = '1';
      body.addEventListener('click', _ui404NoteEvent);
      body.addEventListener('focusin', _ui404NoteEvent);
    }
    var bar = _ui404ById('hqsplit370Bar');
    if (!bar) return false;
    if (bar.addEventListener &&
        !(bar.dataset && bar.dataset.ui404Listen)) {
      if (bar.dataset) bar.dataset.ui404Listen = '1';
      bar.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui404Sync(); }, 0);
        }
      });
    }
    _ui404NoteFirstBtns();
    var old = _ui404ById('ui404LastBusyBtn');
    if (old) { _ui404PaintBtn(old); return true; }
    if (typeof document === 'undefined' || !document.createElement) {
      return false;
    }
    var inner = (bar.children && bar.children[0]) || bar;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'ui404LastBusyBtn';
    if (btn.addEventListener) {
      btn.addEventListener('click', function () {
        ui404GoLastBusy();
      });
    }
    var anchor = _ui404ById('ui403PrevBusyBtn') ||
      _ui404ById('ui402NextBusyBtn') ||
      _ui404ById('ui401ToolsBtn') ||
      _ui404ById('ui401ToolRow');
    if (anchor && anchor.parentNode === inner &&
        inner.insertBefore) {
      inner.insertBefore(btn, anchor);
    } else if (inner.appendChild) {
      inner.appendChild(btn);
    } else {
      return false;
    }
    _ui404PaintBtn(btn);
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
function _ui404NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI404_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI404_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui404ById('sheetBody');
  var bar = _ui404ById('hqsplit370Bar');
  var anchor = bar;
  _ui404All('#sheetBody [id^="chain404"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset404"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui404Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui404Top) {
        if (card.style && card.style.order) {
          card.dataset.ui404Top = '1'; /* 卡自己排了先后，不抢 */
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui404Top = '1';
          if (card.style) card.style.order = '-34';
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
function _ui404Sync() {
  if (_ui404DialogOpen()) return 0;
  _ui404NewCards();
  _ui404EnsureBtn();
  var btn = _ui404ById('ui404LastBusyBtn');
  if (btn) _ui404PaintBtn(btn);
  return 1;
}
function ui404Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui404ById('ui404-style');
    var cssOk = el && el.textContent === UI404_CSS;
    _ui404Sync();
    if (cssOk) return false;
    return ui404Install();
  } catch (e) { return false; }
}
var _ui404Watching = false;
function ui404Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui404ById('ui404-style');
    if (old) { old.textContent = UI404_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui404-style';
      el.textContent = UI404_CSS;
      document.head.appendChild(el);
    }
    _ui404Sync();
    if (!_ui404Watching && typeof setInterval === 'function') {
      _ui404Watching = true;
      setInterval(ui404Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui404Mount() { return ui404Install(); }
function ui404Init() { return ui404Install(); }
ui404Install();
/* ================= 总部界面改进结束 v4.04 ================= */
