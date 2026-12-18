/* ================= 总部界面改进（sandbox/ui425.js）v4.25 =================
 * 集成说明（集成组）：拼版排在 ui424.js 之后（新块
 * start 标记即本文件首行，须同步把 ui424.js 块的
 * end 标记改成本行，再加本块、end 指向企业项目管
 * 理系统那行）；同步 twin 仓库 sandbox/ 镜像再拼
 * 版。本文件自执行（文件末尾 ui425Install()），也
 * 可显式调 ui425Init() / ui425Mount()（同一入口），
 * 重复调不会摆出第二份。只动摆法与标签，不改一笔
 * 经营数值、不落存档键。本版是深查修复批：
 * 一、顶栏窄了先收数据卡：1600px 以内现金/营收/
 *     门店三张卡可收缩，副标摆不下省略、停上去
 *     title 写全称；顶栏整条不溢出，配送钮与右
 *     边按钮不被挤走。
 * 二、长页弹层 min-width:0、给右面板留出地方，
 *     不再盖住城市总览。
 * 三、有事名单计数按交集：全部/没看过两枚钮只数
 *     没被别的档收走的那几张；徽标改说「有事共
 *     N 张」；落点救援认全各档收走的记号。
 * 四、三张数据卡键盘可达（回车/空格同点击）；
 *     toast 读屏播报。
 * 五、本版新卡归摊登记：chain425aBox /
 *     chain425bBox / asset425Box 归经营门店那摊，
 *     先认集成组已登记的，再认本文件，再往下认
 *     ui424 起的旧登记；同口径加固并置顶，卡自
 *     己排了先后的不抢。若实际编号或归摊不同，
 *     集成组拼版前先登记并知会界面组同步。
 * 界面话只说游戏世界的事。 */
var UI425_CARDS = {
  chain425abox: 'ops', chain425bbox: 'ops', asset425box: 'ops'
};
var UI425_CSS = [
  /* —— 一、顶栏不溢出；1600 以内数据卡先收缩、副标
   * 省略，配送钮与按钮组不让位 —— */
  '#top{overflow:hidden}',
  '#top .tbtn,#dmCtl{flex:none}',
  '#top .sp{flex:1 1 0;min-width:0}',
  '@media (max-width:1600px){' +
    '#top{gap:8px;padding:0 10px}' +
    '#top .brand{flex:0 1 auto;min-width:0}' +
    '#top .tchip{flex:0 1 auto;min-width:0;overflow:hidden;' +
    'text-overflow:ellipsis}' +
    '#top .tstat{flex:0 1 auto;min-width:0;padding:5px 8px}' +
    '#top #stCashCard{min-width:168px}' +
    '#top #stStoreCard{min-width:98px}' +
    '#top .tstat>div{min-width:0}' +
    '#top .tstat .v{overflow:hidden;text-overflow:ellipsis;' +
    'white-space:nowrap}' +
    '#top .tstat .l{overflow:hidden;text-overflow:ellipsis;' +
    'white-space:nowrap;max-width:100%}' +
    '#immPrestige{display:none!important}}',
  '#top .tstat.clickable:focus-visible{outline:2px solid #F5C86B;' +
    'outline-offset:-2px}',
  /* —— 二、长页弹层不盖右面板：给城市总览留 312px，
   * 弹层在剩下的地方居中、可收缩 —— */
  '#sheet{min-width:0}',
  '#sheetBody{min-width:0}',
  '@media (min-width:961px){' +
    '#sheetWrap{padding-right:312px!important;box-sizing:border-box}' +
    '#sheet{width:min(1120px,100%)!important;' +
    'max-width:100%!important}}',
  /* —— 五、本版新卡同口径加固 —— */
  '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]),' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]){max-width:100%;' +
    'min-width:0;box-sizing:border-box;overflow-x:hidden;' +
    'overflow-wrap:anywhere;' +
    'outline:1px solid rgba(245,200,107,.55);outline-offset:-1px}',
  '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]):empty,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]):empty{' +
    'display:none!important;padding:0!important;' +
    'border:0!important;margin:0!important}',
  '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) *,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) *{min-width:0;' +
    'box-sizing:border-box}',
  '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) table,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) table{display:block;' +
    'max-width:100%;overflow-x:auto;overflow-y:hidden;' +
    'scrollbar-gutter:stable;scroll-padding-bottom:56px;' +
    'padding-bottom:8px;font-variant-numeric:tabular-nums}',
  '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) th,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) td,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) th{' +
    'overflow-wrap:anywhere;line-height:1.45}',
  '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) button,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) button{min-height:44px;' +
    'max-width:100%;white-space:normal;overflow-wrap:anywhere;' +
    'line-height:1.3}',
  '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) textarea,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) input,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) select,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) textarea{' +
    'max-width:100%;min-width:0}',
  '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="chain425"][id$="Box"]:not([id$="CardBox"]) canvas,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) img,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) svg,' +
    '#sheetBody [id^="asset425"][id$="Box"]:not([id$="CardBox"]) canvas{' +
    'max-width:100%;height:auto}',
  '@media (prefers-reduced-motion: reduce){' +
    '#sheetBody{scroll-behavior:auto}}',
].join('\n');

function ui425Classify(id, title) {
  var nid = String(id == null ? '' : id).trim().toLowerCase();
  if (/cardbox$/.test(nid)) return '';
  var bare = nid.replace(/box$/, '');
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known && _hqsplit370Known[bare]) {
      return _hqsplit370Known[bare];
    }
  } catch (e) {}
  if (UI425_CARDS[nid]) return UI425_CARDS[nid];
  try {
    if (typeof ui424Classify === 'function') {
      return ui424Classify(id, title) || '';
    }
  } catch (e) {}
  return '';
}
function _ui425ById(id) {
  try {
    return (typeof document !== 'undefined' && document.getElementById)
      ? document.getElementById(id) : null;
  } catch (e) { return null; }
}
function _ui425All(sel) {
  try {
    if (typeof document === 'undefined' || !document.querySelectorAll) {
      return [];
    }
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  } catch (e) { return []; }
}
function _ui425DialogOpen() {
  var found = false;
  _ui425All('.modal,.drawer,.popover,.imm-dialog,#crSheet,' +
    '[role="dialog"]').forEach(function (el) {
    if (found || !el) return;
    try {
      if (el.hidden) return;
      if (el.getAttribute &&
          el.getAttribute('aria-hidden') === 'true') return;
      var st = el.style || {};
      if (st.display === 'none' || st.visibility === 'hidden') return;
      if ((' ' + String(el.className || '') + ' ')
          .indexOf(' hidden ') >= 0) return;
      var hasKids = el.children && el.children.length > 0;
      if (!hasKids && !String(el.textContent || '').trim()) return;
      if (!(+el.offsetHeight || 0) && !(+el.offsetWidth || 0)) return;
      found = true;
    } catch (e) {}
  });
  return found;
}
/* —— 一+四、顶栏数据卡：键盘可达，副标省略时
 * title 写全称（原 title 留着、后面缀副标全称；
 * 副标变了下一拍跟上） —— */
function _ui425TopCards() {
  ['stCashCard', 'stRevCard', 'stStoreCard'].forEach(function (id) {
    var card = _ui425ById(id);
    if (!card || !card.setAttribute) return;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    var sub = card.querySelector ? card.querySelector('.l') : null;
    var subText = sub ? String(sub.textContent || '').trim() : '';
    if (sub && subText) sub.setAttribute('title', subText);
    if (!card.dataset) card.dataset = {};
    if (!card.dataset.ui425BaseTitle) {
      card.dataset.ui425BaseTitle =
        String(card.getAttribute('title') || '');
    }
    var base = card.dataset.ui425BaseTitle;
    var full = subText && base.indexOf(subText) < 0
      ? (base ? base + ' · ' + subText : subText) : base;
    if (full) card.setAttribute('title', full);
    if (card.addEventListener && !card.dataset.ui425Keys) {
      card.dataset.ui425Keys = '1';
      card.addEventListener('keydown', function (ev) {
        var k = ev && ev.key;
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
          if (ev.preventDefault) ev.preventDefault();
          if (card.click) card.click();
        }
      });
    }
  });
  var toast = _ui425ById('toast');
  if (toast && toast.setAttribute) {
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.setAttribute('aria-atomic', 'true');
  }
}
/* —— 三、名单交集计数 + 徽标 + 落点救援。各档收走
 * 的记号认全：ui410/412/414/415/416/418/419/420/
 * 422/423/424/425/426Hidden。全部数交集（切回全部眼前
 * 就是这么多），没看过数没看过∩交集。 —— */
var _UI425_HIDDEN_RE =
  /ui4(10|12|14|15|16|18|19|20|22|23|24|25|26)Hidden/;
function _ui425Chips() {
  var list = _ui425ById('ui406BusyList');
  if (!list || !list.children) return [];
  return Array.prototype.slice.call(list.children);
}
function _ui425OtherHidden(chip) {
  return _UI425_HIDDEN_RE.test(String(chip.className || ''));
}
function _ui425Seen(chip) {
  try {
    if (typeof _ui407Seen === 'undefined' || !_ui407Seen) return false;
    var d = chip.dataset || {};
    var k = d.ui406CardId ? 'id:' + d.ui406CardId
      : (d.ui406CardTitle ? 'title:' + d.ui406CardTitle : '');
    return !!(k && _ui407Seen[k]);
  } catch (e) { return false; }
}
function ui425Counts() {
  var chips = _ui425Chips();
  var inter = chips.filter(function (c) {
    return !_ui425OtherHidden(c);
  });
  return { total: chips.length, inter: inter.length,
    unseenInter: inter.filter(function (c) {
      return !_ui425Seen(c);
    }).length };
}
function _ui425BusyPaint() {
  var counts = ui425Counts();
  var badge = _ui425ById('ui406BusyBadgeBtn');
  if (badge) {
    badge.textContent = String(badge.textContent || '')
      .replace(/眼前有事 (\d+) 张/, '有事共 $1 张');
    if (badge.setAttribute && badge.getAttribute) {
      var label = String(badge.getAttribute('aria-label') || '');
      if (label) {
        badge.setAttribute('aria-label',
          label.replace(/眼前有事 (\d+) 张/, '有事共 $1 张'));
      }
    }
  }
  var allBtn = _ui425ById('ui407AllBtn');
  if (allBtn && counts.total > 0) {
    allBtn.textContent = '全部 ' + counts.inter + ' 张';
    if (allBtn.setAttribute) {
      var modeAll = true;
      try {
        modeAll = typeof ui407Mode !== 'function' ||
          ui407Mode() === 'all';
      } catch (e) {}
      allBtn.setAttribute('aria-label',
        '眼前名单里全部有事的卡都摆出来，共 ' + counts.inter + ' 张' +
        (modeAll ? '，眼下看的就是这一档' : ''));
    }
  }
  var unseenBtn = _ui425ById('ui407UnseenBtn');
  if (unseenBtn && counts.total > 0) {
    unseenBtn.textContent =
      '只看没看过的 ' + counts.unseenInter + ' 张';
    if (unseenBtn.setAttribute) {
      var modeUnseen = false;
      try {
        modeUnseen = typeof ui407Mode === 'function' &&
          ui407Mode() === 'unseen';
      } catch (e) {}
      unseenBtn.setAttribute('aria-label',
        '眼前名单里只看还没从名单点开看过的有事卡，共 ' +
        counts.unseenInter + ' 张' +
        (modeUnseen ? '，眼下看的就是这一档' : ''));
    }
  }
  /* 没看过的都在别的档里收着时直说，不留空名单 */
  var empty = _ui425ById('ui407SeenEmpty');
  if (empty && counts.total > 0) {
    var unseenMode = false;
    try {
      unseenMode = typeof ui407Mode === 'function' &&
        ui407Mode() === 'unseen';
    } catch (e) {}
    if (unseenMode && counts.unseenInter === 0 &&
        _ui425Chips().some(function (c) { return !_ui425Seen(c); })) {
      empty.hidden = false;
      empty.textContent =
        '没看过的都收在别的档里了 · 关掉别的档还能看';
      if (empty.setAttribute) {
        empty.setAttribute('aria-hidden', 'false');
      }
    }
  }
  /* 落点救援：正落在被收走的卡名钮上，顺到后面还
   * 摆着的第一张，没有就落回切换钮 */
  var chips = _ui425Chips();
  var ae = null;
  try { ae = document.activeElement; } catch (e) {}
  var idx = ae ? chips.indexOf(ae) : -1;
  if (idx >= 0 && (_ui425OtherHidden(ae) ||
      (ae.style && ae.style.display === 'none'))) {
    var target = null;
    for (var i = idx + 1; i < chips.length; i++) {
      if (!_ui425OtherHidden(chips[i]) &&
          (!chips[i].style || chips[i].style.display !== 'none')) {
        target = chips[i];
        break;
      }
    }
    target = target || unseenBtn || allBtn || badge;
    if (target && target.focus) {
      try { target.focus({ preventScroll: true }); }
      catch (e) {
        try { target.focus(); } catch (e2) {}
      }
    }
  }
}
/* —— 五、新卡归摊登记 + 置顶（同 ui424 口径） —— */
function _ui425NewCards() {
  var moved = 0, registered = 0;
  try {
    if (typeof _hqsplit370Known !== 'undefined' &&
        _hqsplit370Known) {
      Object.keys(UI425_CARDS).forEach(function (nid) {
        var bare = nid.replace(/box$/, '');
        if (!_hqsplit370Known[bare]) {
          _hqsplit370Known[bare] = UI425_CARDS[nid];
          registered += 1;
        }
      });
    }
  } catch (e) {}
  var body = _ui425ById('sheetBody');
  var bar = _ui425ById('hqsplit370Bar');
  var anchor = bar;
  _ui425All('#sheetBody [id^="chain425"][id$="Box"]' +
    ':not([id$="CardBox"]),' +
    '#sheetBody [id^="asset425"][id$="Box"]' +
    ':not([id$="CardBox"])').forEach(function (card) {
    try {
      if (/CardBox$/.test(String(card.id || ''))) return;
      var group = ui425Classify(card.id, '');
      var nid = String(card.id || '').trim().toLowerCase()
        .replace(/box$/, '');
      if (group && typeof _hqsplit370Known !== 'undefined' &&
          _hqsplit370Known && !_hqsplit370Known[nid]) {
        _hqsplit370Known[nid] = group;
        registered += 1;
      }
      if (card.dataset && !card.dataset.ui425Top) {
        if (card.style && card.style.order) {
          card.dataset.ui425Top = '1';
        } else if (body && bar && body.insertBefore &&
            card.parentNode === body) {
          card.dataset.ui425Top = '1';
          if (card.style) card.style.order = '-54';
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
function _ui425Sync() {
  if (_ui425DialogOpen()) return 0;
  _ui425TopCards();
  _ui425NewCards();
  /* 名单头/分组条/长页谁点了都等一拍对齐计数徽标 */
  ['sheetBody', 'hqsplit370Bar', 'ui406BusyBadgeBtn',
    'ui406BusyList', 'ui407SeenRow'].forEach(function (id) {
    var el = _ui425ById(id);
    if (el && el.addEventListener &&
        !(el.dataset && el.dataset.ui425Listen)) {
      if (el.dataset) el.dataset.ui425Listen = '1';
      el.addEventListener('click', function () {
        if (typeof setTimeout === 'function') {
          setTimeout(function () { _ui425BusyPaint(); }, 0);
        } else _ui425BusyPaint();
      });
    }
  });
  _ui425BusyPaint();
  return 1;
}
function ui425Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = _ui425ById('ui425-style');
    var cssOk = el && el.textContent === UI425_CSS;
    _ui425Sync();
    if (cssOk) return false;
    return ui425Install();
  } catch (e) { return false; }
}
var _ui425Watching = false;
function ui425Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = _ui425ById('ui425-style');
    if (old) { old.textContent = UI425_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'ui425-style';
      el.textContent = UI425_CSS;
      document.head.appendChild(el);
    }
    _ui425Sync();
    if (!_ui425Watching && typeof setInterval === 'function') {
      _ui425Watching = true;
      setInterval(ui425Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
function ui425Mount() { return ui425Install(); }
function ui425Init() { return ui425Install(); }
ui425Install();
/* ================= 总部界面改进结束 v4.25 ================= */
