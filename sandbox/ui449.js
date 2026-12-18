/* ================= 总部界面改进（sandbox/ui449.js）v4.49 =================
 * 随 hq.js 一起走（本块排在 ui448 块之后，自执行
 * ui449Install()，也可显式调 ui449Init() /
 * ui449Mount()，重复调不会摆出第二份）。只动摆法
 * 与标签，不改一笔经营数值、不落存档键。本版把
 * 眼前这页收拾干净：
 *   ① 没选中的那几摊卡收在页后头，卡里的钮却还排
 *      在键盘与读屏的队伍里，一路 Tab 要按过上千枚
 *      看不见的钮。收起的卡整张先歇着，钮退出队伍；
 *      切回那一摊，钮原样回来，原先排第几还排第几。
 *   ② 有事名单头那行筛选钮三十多枚占满首屏，按不
 *      动的又被整枚藏掉，老板看不出为什么不用挑。
 *      现在默认只摆前九枚（正挑着的那枚照摆），其余
 *      收进「更多筛选」后面；点开全摆出来，按不动的
 *      也在，钮面与悬停话里直说为什么不用挑。
 *   ③ 底下几张卡末行常被卡边切去半截、左栏下半截
 *      没个提示、顶栏数据卡高出栏子一两像素被裁。
 *      底卡与左栏下沿添一层渐隐，示意下面还有；滚到
 *      底渐隐自己收起。顶栏数据卡收进栏高以内。
 *   ④ 区域经营分析会议、客人为什么选这家店两张卡
 *      标题写了两遍，内层那遍收起，只留卡头一遍。
 *   ⑤ 按不动的干预钮原先淡得读不清（对比约 3.81），
 *      提亮到读得清，又保留虚线边，一眼看出按不动。
 * 界面话只写游戏世界的事。 */
var UI449_CSS = [
  /* ② 筛选行折叠：按不动的钮不再整枚藏掉（盖过
   * ui448 那条藏钮规则，靠本样式排在它后面），
   * 只由折叠类收起；折叠类特异度压过上一条。 */
  '#ui407SeenRow button[aria-disabled="true"]:not([aria-pressed="true"]){display:inline-flex!important}',
  '#ui407SeenRow button.ui449Folded:not(#ui449MoreBtn){display:none!important}',
  '#ui407SeenRow button#ui449MoreBtn{min-width:44px;min-height:44px;' +
    'border-style:dotted;font-weight:700}',
  /* ⑤ 按不动的钮提亮：干预钮内联 opacity .55 把字
   * 压到对比约 3.81，提到 .86 并换亮字，虚线边与
   * 默认光标留着，看得出按不动、也读得清原因。 */
  '#sheetBody button:disabled,#sheetBody button[aria-disabled="true"],' +
    '#ui407SeenRow button[aria-disabled="true"]{' +
    'opacity:.86!important;color:#FFF6DE!important;' +
    'border-style:dashed!important;cursor:default!important;' +
    'box-shadow:none!important}',
  /* 键盘落点看得见：金色描边，不贴钮边。 */
  '#sheetBody button:focus-visible,#ui407SeenRow button:focus-visible{' +
    'outline:2px solid #F5C86B;outline-offset:2px}',
  /* ③ 顶栏数据卡收进 58px 栏高：卡高封顶 52px、
   * 上下留白收紧、两行字行高收拢，不再被裁一两像素。 */
  '#top{align-items:center!important}',
  '#top .tstat{box-sizing:border-box;max-height:52px;' +
    'align-self:center;padding:3px 9px!important}',
  '#top .tstat .v{line-height:1.15!important}',
  '#top .tstat .l{line-height:1.1!important}',
  '#top .tchip{box-sizing:border-box;max-height:44px;align-self:center}',
  '#top .brand{box-sizing:border-box;max-height:54px;align-self:center}',
  /* ③ 底卡末行整行露 + 下沿渐隐提示下面还有；
   * 滚到底渐隐收起（类由巡检按滚动位置摘挂）。 */
  '#bottom .bcard{padding-bottom:18px!important;' +
    'scroll-padding-bottom:20px!important}',
  '#bottom .bcard>*:last-child{margin-bottom:12px!important}',
  '#bottom .bcard.ui449FadeHint,#rail.ui449FadeHint{' +
    '-webkit-mask-image:linear-gradient(to bottom,' +
    '#000 calc(100% - 22px),rgba(0,0,0,.25) 100%);' +
    'mask-image:linear-gradient(to bottom,' +
    '#000 calc(100% - 22px),rgba(0,0,0,.25) 100%)}',
  /* 左栏自己滚，下沿同样渐隐；细滚动条不抢眼。 */
  '#rail{scrollbar-width:thin;scroll-padding-bottom:24px}',
  /* ④ 卡内重复标题收起，只留卡头那一遍。 */
  '.ui449DupTitle{display:none!important}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

function _ui449ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui449All(root, sel) {
  try {
    var scope = root || (typeof document !== 'undefined' ? document : null);
    if (!scope || !scope.querySelectorAll) return [];
    return Array.prototype.slice.call(scope.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui449HasClass(el, name) {
  try {
    if (el.classList && el.classList.contains) {
      return el.classList.contains(name);
    }
  } catch (e) {}
  return (' ' + String(el.className || '') + ' ')
    .indexOf(' ' + name + ' ') >= 0;
}
function _ui449SetClass(el, name, on) {
  if (_ui449HasClass(el, name) === !!on) return;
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
function _ui449Text(el) {
  return String((el && el.textContent) || '')
    .replace(/\s+/g, ' ').trim();
}

/* ---------- ① 收起的卡：钮退出键盘与读屏队伍 ----------
 * 总部页的卡是 sheetBody 的直属孩子（与分摊那套同一
 * 口径）；卡被收起（display:none 或藏起类）时整张
 * inert，卡里能按的逐个 tabIndex=-1 并记下原位；
 * 摆回来时逐个还原。只在卡的藏显或钮数变了时才
 * 动手，巡检本身只读几个标记，不反复翻上千枚钮。 */
var _UI449_FOCUSABLE = 'button,a,input,select,textarea,[tabindex]';
function _ui449CardHidden(card) {
  if (!card) return false;
  if (card.hidden) return true;
  if (card.style && card.style.display === 'none') return true;
  var cls = ' ' + String(card.className || '') + ' ';
  return / (hidden|hqsplit380Hide|ui449Hidden) /.test(cls);
}
function _ui449SetInert(card, on) {
  var count = 0;
  try { card.inert = !!on; } catch (e) {}
  if (card.setAttribute && on) card.setAttribute('inert', '');
  if (card.removeAttribute && !on) card.removeAttribute('inert');
  _ui449All(card, _UI449_FOCUSABLE).forEach(function (el) {
    count += 1;
    if (!el.dataset) el.dataset = {};
    if (on) {
      if (el.dataset.ui449Tab == null) {
        el.dataset.ui449Tab = (el.getAttribute &&
          el.getAttribute('tabindex') != null)
          ? String(el.getAttribute('tabindex')) : '';
      }
      if (el.tabIndex !== -1) el.tabIndex = -1;
      if (el.setAttribute &&
          el.getAttribute('tabindex') !== '-1') {
        el.setAttribute('tabindex', '-1');
      }
    } else if (el.dataset.ui449Tab != null) {
      var orig = el.dataset.ui449Tab;
      delete el.dataset.ui449Tab;
      if (orig === '') {
        if (el.removeAttribute) el.removeAttribute('tabindex');
        try { el.tabIndex = 0; } catch (e) {}
      } else {
        el.tabIndex = +orig;
        if (el.setAttribute) el.setAttribute('tabindex', orig);
      }
    }
  });
  return count;
}
function ui449SyncGhost() {
  var body = _ui449ById('sheetBody');
  var out = { cards: 0, hiddenCards: 0, inertButtons: 0, touched: 0 };
  if (!body || !body.children) return out;
  Array.prototype.slice.call(body.children).forEach(function (card) {
    if (!card || !card.tagName) return;
    var tag = String(card.tagName).toLowerCase();
    if (tag === 'script' || tag === 'style') return;
    out.cards += 1;
    var hidden = _ui449CardHidden(card);
    if (hidden) out.hiddenCards += 1;
    if (!card.dataset) card.dataset = {};
    var was = card.dataset.ui449Inert;
    var want = hidden ? '1' : '0';
    /* 钮数也对一对：卡收着时里面重摆了新钮，
     * 新钮同样得退出队伍。数钮只读不写。 */
    var n = hidden
      ? _ui449All(card, _UI449_FOCUSABLE).length : 0;
    if (hidden) out.inertButtons += n;
    if (was === want &&
        (!hidden || +card.dataset.ui449InertN === n)) return;
    card.dataset.ui449Inert = want;
    card.dataset.ui449InertN = String(n);
    _ui449SetInert(card, hidden);
    out.touched += 1;
  });
  return out;
}

/* ---------- ② 筛选行折叠：前九枚 + 更多筛选 ----------
 * 名单头那行钮按摆着的先后数，前九枚照摆，正挑着
 * 的那枚哪怕排在后面也照摆，其余收进「更多筛选」
 * 后面；点开全摆出来，再点收回。按不动的钮在折叠
 * 区里照样摆着，悬停话补上原因（读屏话已有）。 */
var _UI449_FOLD_KEEP = 9;
var _ui449MoreOpen = false;
function ui449MoreOpen() { return _ui449MoreOpen; }
function _ui449FilterBtns(row) {
  if (!row || !row.children) return [];
  return Array.prototype.slice.call(row.children).filter(function (el) {
    return el && String(el.tagName || '').toLowerCase() === 'button' &&
      el.id !== 'ui449MoreBtn';
  });
}
function ui449FoldFilters() {
  var row = _ui449ById('ui407SeenRow');
  var out = { total: 0, folded: 0, open: _ui449MoreOpen };
  if (!row) return out;
  var btns = _ui449FilterBtns(row);
  out.total = btns.length;
  btns.forEach(function (btn, i) {
    var pressed = btn.getAttribute &&
      btn.getAttribute('aria-pressed') === 'true';
    var fold = !_ui449MoreOpen && i >= _UI449_FOLD_KEEP && !pressed;
    _ui449SetClass(btn, 'ui449Folded', fold);
    if (fold) out.folded += 1;
    /* 按不动的钮把原因写进悬停话，鼠标停上去也读得到 */
    if (btn.getAttribute &&
        btn.getAttribute('aria-disabled') === 'true' &&
        !btn.getAttribute('title') &&
        btn.getAttribute('aria-label')) {
      btn.setAttribute('title', btn.getAttribute('aria-label'));
    }
  });
  var more = _ui449ById('ui449MoreBtn');
  if (btns.length <= _UI449_FOLD_KEEP) {
    if (more && more.parentNode && more.parentNode.removeChild) {
      more.parentNode.removeChild(more);
    }
    _ui449MoreOpen = false;
    out.open = false;
    return out;
  }
  if (!more) {
    if (typeof document === 'undefined' ||
        !document.createElement) return out;
    more = document.createElement('button');
    more.type = 'button';
    more.id = 'ui449MoreBtn';
    if (more.addEventListener) {
      more.addEventListener('click', function () {
        ui449ToggleMore();
      });
    }
  }
  if (more.parentNode !== row) {
    if (more.parentNode && more.parentNode.removeChild) {
      more.parentNode.removeChild(more);
    }
    row.appendChild(more);
  } else if (row.children &&
      row.children[row.children.length - 1] !== more) {
    /* 别的钮重摆后排到它后面时挪回行尾，折叠时
     * 它就紧跟在露着的九枚后面，不被挤到中间。 */
    row.removeChild(more);
    row.appendChild(more);
  }
  var label = _ui449MoreOpen
    ? '收起筛选'
    : '更多筛选（还有 ' + out.folded + ' 枚）';
  if (more.textContent !== label) more.textContent = label;
  if (more.setAttribute) {
    more.setAttribute('aria-expanded',
      _ui449MoreOpen ? 'true' : 'false');
    more.setAttribute('aria-controls', 'ui407SeenRow');
    more.setAttribute('aria-label', _ui449MoreOpen
      ? '把后面的筛选钮收起来，只摆前九枚'
      : '把收着的 ' + out.folded +
        ' 枚筛选钮都摆出来，按不动的也摆着，钮上写清为什么不用挑');
    more.setAttribute('title', _ui449MoreOpen
      ? '只摆前九枚筛选钮'
      : '后面的筛选钮都摆出来看看');
  }
  return out;
}
function ui449ToggleMore() {
  _ui449MoreOpen = !_ui449MoreOpen;
  ui449FoldFilters();
  return _ui449MoreOpen;
}

/* ---------- ④ 卡内重复标题只留一遍 ----------
 * 会议卡与选店卡卡头已有标题，卡里又写一遍同名
 * 的，内层那遍收起；标题对不上就不动，免得误藏
 * 真内容。卡里重摆后巡检再对一遍。 */
var _UI449_DUP_BOXES = ['meeting447Box', 'choice448Box'];
function ui449DedupeTitles() {
  var hidden = 0;
  _UI449_DUP_BOXES.forEach(function (id) {
    var box = _ui449ById(id);
    if (!box) return;
    var heads = _ui449All(box, 'h4');
    if (!heads.length) return;
    var title = _ui449Text(heads[0]);
    if (!title) return;
    _ui449All(box, 'h3,h4,h5,div,span,p').forEach(function (el) {
      if (el === heads[0]) return;
      var leaf = !el.children || el.children.length === 0;
      var dup = leaf && _ui449Text(el) === title;
      if (dup) {
        _ui449SetClass(el, 'ui449DupTitle', true);
        if (el.setAttribute) el.setAttribute('aria-hidden', 'true');
        hidden += 1;
      } else if (_ui449HasClass(el, 'ui449DupTitle')) {
        _ui449SetClass(el, 'ui449DupTitle', false);
        if (el.removeAttribute) el.removeAttribute('aria-hidden');
      }
    });
  });
  return hidden;
}

/* ---------- ③ 底卡与左栏下沿渐隐提示 ----------
 * 能往下滚、又没滚到底时下沿渐隐，示意下面还有；
 * 滚到底或内容一屏摆得下，渐隐收起，不遮末行。 */
function _ui449FadeOne(el) {
  if (!el) return false;
  var sh = +el.scrollHeight || 0;
  var ch = +el.clientHeight || 0;
  var st = +el.scrollTop || 0;
  var hint = sh > ch + 4 && st + ch < sh - 4;
  _ui449SetClass(el, 'ui449FadeHint', hint);
  if (el.addEventListener &&
      !(el.dataset && el.dataset.ui449Scroll)) {
    if (!el.dataset) el.dataset = {};
    el.dataset.ui449Scroll = '1';
    el.addEventListener('scroll', function () {
      _ui449FadeOne(el);
    }, { passive: true });
  }
  return hint;
}
function ui449FadeHints() {
  var n = 0;
  if (_ui449FadeOne(_ui449ById('rail'))) n += 1;
  _ui449All(_ui449ById('bottom'), '.bcard').forEach(function (el) {
    if (_ui449FadeOne(el)) n += 1;
  });
  return n;
}

/* ---------- 巡检与安装（守卫幂等） ----------
 * 页里有动静（切摊、名单重摆、卡里重画）就等一拍
 * 对齐，合并成一次；没动静时慢巡检兜底。对齐只写
 * 变了的那几处，写完不再触发下一轮。 */
function ui449Sync() {
  try {
    ui449SyncGhost();
    ui449FoldFilters();
    ui449DedupeTitles();
    ui449FadeHints();
    return 1;
  } catch (e) { return 0; }
}
var _ui449Timer = null;
function _ui449Soon() {
  if (_ui449Timer != null) return;
  if (typeof setTimeout !== 'function') { ui449Sync(); return; }
  _ui449Timer = setTimeout(function () {
    _ui449Timer = null;
    ui449Sync();
  }, 150);
}
function ui449Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui449ById('ui449-style');
    var cssOk = el && el.textContent === UI449_CSS;
    ui449Sync();
    if (cssOk) return false;
    return ui449Install();
  } catch (e) { return false; }
}
var _ui449Watching = false;
function ui449Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui449ById('ui449-style');
    if (old) { old.textContent = UI449_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui449-style';
      el.textContent = UI449_CSS;
      document.head.appendChild(el);
    }
    ui449Sync();
    if (!_ui449Watching) {
      _ui449Watching = true;
      if (typeof MutationObserver === 'function' &&
          document.documentElement) {
        try {
          var mo = new MutationObserver(_ui449Soon);
          mo.observe(document.documentElement, {
            childList: true, subtree: true,
            attributes: true, attributeFilter: ['style', 'class'],
          });
        } catch (e) {}
      }
      if (typeof setInterval === 'function') {
        setInterval(ui449Guard, 2000);
      }
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui449Mount() { return ui449Install(); }
function ui449Init() { return ui449Install(); }
ui449Install();
/* ================= 总部界面改进结束 v4.49 ================= */
