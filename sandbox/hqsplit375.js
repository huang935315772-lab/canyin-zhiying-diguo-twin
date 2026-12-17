/* ================= 总部分组查看第四步（sandbox/hqsplit375.js）v3.75 =================
 * 前三步：分组条挑一摊看（v3.70）、记住上次看的那摊
 * （v3.71）、摊内小目录点名跳卡（v3.72）。这一摊里卡还是
 * 不少，想找的那张仍要翻。第四步在分组条里再补一行：
 *   · 找卡：打个词（比如「税务」「库存」），这一摊里对不
 *     上的卡先收起来，对得上的摆着；打两个词要两样都对
 *     得上。别的摊里也有对得上的，会在下面一行话里说清
 *     有几张，点「全部」再找就都摆出来。
 *   · 只看有事要办的：一颗按钮，点下去只摆写着待处理、
 *     逾期、欠费、断供这类话的卡，按钮上写清这一摊有几
 *     张这样的卡；再点一下就都回来。
 *   · 都摆回来：找卡或只看有事要办时才露出来，一点就把
 *     收起来的卡全摆回来。
 * 部门名单与总部概览那几张哪一摊都看得见的卡，这里也不
 * 收。只看不改账：收起摆回只是摆法，不动任何一笔钱、不
 * 改任何经营数，也不往存档里记东西；重新打开总部页，找
 * 卡的词与「只看有事要办」都从头开始，不会一进来就少卡。
 * 按钮与输入框不小于 44px、带字带形，这一行自己会换行，
 * 窄了也不挤、不压下面的卡，长话完整换行不溢出。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 hqsplit370.js 与 ui-deep-v372.js
 *     之后（找卡行补在小目录下面），本文件自执行挂载
 *     （文件末尾 hqsplit375Install()，与 v3.72 同法），
 *     集成组也可显式调 hqsplit375Mount()，重复调不会摆
 *     出第二行；分组条还没挂上时什么都不做、不藏任何卡，
 *     巡检会等条挂上再补。未拼入也不影响总部页照常打开。
 *   - 想单独核对可调 hqsplit375HasTodo(一段话)、
 *     hqsplit375Match(卡名, 卡里的话, 找的词)、
 *     hqsplit375Apply(总部页, 词, 只看有事要办) 与
 *     hqsplit375StatusText(结果, 词, 只看有事要办)。
 * 函数名查重：hqsplit375 / _hqsplit375 前缀在 sandbox 内
 * 无重名（2026-12-17 grep 核过）。 */
var _hqsplit375Query = '';
var _hqsplit375TodoOnly = false;
var _hqsplit375Bar = null;
var _hqsplit375Sig = '';
/* 写着这些话的卡，算有事要办。只认要动手的话，不认
 * 「风险」「提醒」这类哪张卡都可能带一句的词，免得点
 * 下去还是摆一摊子。 */
var _hqsplit375TodoWords = [
  '待办', '待处理', '未处理', '待审批', '待复查', '待确认',
  '待缴纳', '待整改', '逾期', '到期未', '欠费', '未缴',
  '断供', '缺货', '催办', '告警', '去处理', '立即处理',
  '去审批', '整改中',
];
var V375HQ_CSS = [
  '#hqsplit375Tools{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px;' +
    'align-items:center;border-top:1px solid rgba(216,178,106,.35);' +
    'padding-top:8px}',
  '#hqsplit375Tools label{flex:0 0 auto;max-width:100%;' +
    'font-size:12.5px;font-weight:800;color:#E8C87E;line-height:1.5}',
  '#hqsplit375Q{flex:1 1 180px;min-width:0;max-width:100%;' +
    'min-height:44px;box-sizing:border-box;padding:8px 12px;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:rgba(20,36,44,.55);color:#F3EAD8;font-size:13px;' +
    'line-height:1.4}',
  '#hqsplit375Q::placeholder{color:rgba(243,234,216,.55)}',
  '#hqsplit375Q:focus-visible{outline:2px solid rgba(245,200,107,.95);' +
    'outline-offset:2px}',
  '.hqsplit375Btn{min-height:44px;min-width:44px;max-width:100%;' +
    'box-sizing:border-box;padding:8px 14px;border-radius:999px;' +
    'cursor:pointer;font-size:12.5px;font-weight:800;line-height:1.35;' +
    'text-align:center;white-space:normal;overflow-wrap:anywhere;' +
    'border:1px solid rgba(216,178,106,.55);' +
    'background:rgba(20,36,44,.55);color:#F3EAD8}',
  '.hqsplit375Btn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  '.hqsplit375Btn:focus-visible{outline:2px solid rgba(245,200,107,.95);' +
    'outline-offset:2px}',
  '#hqsplit375Status{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;font-size:12.5px;line-height:1.6;' +
    'color:#E8C87E;overflow-wrap:anywhere}',
].join('\n');
function hqsplit375HasTodo(text) {
  var t = String(text == null ? '' : text);
  for (var i = 0; i < _hqsplit375TodoWords.length; i++) {
    if (t.indexOf(_hqsplit375TodoWords[i]) >= 0) return true;
  }
  return false;
}
/* 打的词拆开逐个对：卡名或卡里的话里都有，才算对得上；
 * 没打词就是都对得上。 */
function hqsplit375Match(title, text, query) {
  var q = String(query == null ? '' : query).trim().toLowerCase();
  if (!q) return true;
  var hay = (String(title == null ? '' : title) + '\n' +
    String(text == null ? '' : text)).toLowerCase();
  var terms = q.split(/\s+/);
  for (var i = 0; i < terms.length; i++) {
    if (terms[i] && hay.indexOf(terms[i]) < 0) return false;
  }
  return true;
}
function _hqsplit375Children(root) {
  if (!root) return [];
  if (Array.isArray(root)) return root.slice();
  var kids = root.children || root.childNodes;
  if (!kids || typeof kids.length !== 'number') return [];
  var out = [];
  for (var i = 0; i < kids.length; i++) {
    if (kids[i] && (kids[i].nodeType == null || kids[i].nodeType === 1)) {
      out.push(kids[i]);
    }
  }
  return out;
}
function _hqsplit375TitleOf(card) {
  try {
    if (card.querySelector) {
      var h = card.querySelector('h4');
      if (h && h.textContent && String(h.textContent).trim()) {
        return String(h.textContent).trim();
      }
    }
  } catch (e) {}
  if (card.dataset && card.dataset.title) return String(card.dataset.title);
  var txt = String(card.textContent == null ? '' : card.textContent);
  return txt.split('\n')[0].trim().slice(0, 60);
}
function _hqsplit375IsEmpty(card) {
  if (String(card.textContent == null ? '' : card.textContent).trim()) {
    return false;
  }
  if (card.children && card.children.length) return false;
  if (card.innerHTML && String(card.innerHTML).trim()) return false;
  return true;
}
/* 哪一摊都得看得见的卡，找卡时也不收（与分组条同口径） */
function _hqsplit375Protected(card) {
  var id = String(card && card.id == null ? '' : card.id).toLowerCase();
  if (id === 'depttbl' || id === 'v365dir' ||
      id === 'hqsplit370bar') return true;
  try {
    if (card.querySelector &&
        (card.querySelector('#deptTbl') ||
         card.querySelector('#hqDecorBtn'))) return true;
  } catch (e) {}
  return false;
}
/* 按找的词与「只看有事要办」摆卡：只摆弄这一摊正摆着的
 * 卡，别的摊先收着的卡不碰，只数一数里头有几张对得上。
 * 收起前先把卡原先的样子记在分组条认的那个位置上，免得
 * 换一摊时分组条把「收起」误记成卡原先的样子、卡再也
 * 摆不回来。回摆着几张、收起几张、别的摊对得上几张。 */
function hqsplit375Apply(root, query, todoOnly) {
  var q = String(query == null ? '' : query).trim();
  var todo = !!todoOnly;
  var active = !!q || todo;
  var r = { total: 0, shown: 0, filteredOut: 0, tucked: 0,
    tuckedMatch: 0, todoCount: 0, active: active };
  _hqsplit375Children(root).forEach(function (card) {
    if (!card) return;
    var tag = String(card.tagName == null ? '' : card.tagName)
      .toLowerCase();
    if (tag === 'script' || tag === 'style') return;
    if (card.id === 'hqsplit370Bar' || card.id === 'v365Dir' ||
        card.id === 'v372HqDir') return;
    if (_hqsplit375IsEmpty(card)) return;
    r.total += 1;
    if (!card.style) card.style = {};
    var groupTucked = card.style.display === 'none' &&
      !card._hqsplit375Hidden;
    var title = _hqsplit375TitleOf(card);
    var text = String(card.textContent == null ? '' : card.textContent);
    var match = hqsplit375Match(title, text, q);
    var hasTodo = hqsplit375HasTodo(text);
    if (groupTucked) {
      r.tucked += 1;
      if (active && match && (!todo || hasTodo) &&
          !_hqsplit375Protected(card)) r.tuckedMatch += 1;
      return;
    }
    if (_hqsplit375Protected(card)) {
      card._hqsplit375Hidden = false;
      r.shown += 1;
      return;
    }
    if (match && hasTodo) r.todoCount += 1;
    var show = match && (!todo || hasTodo);
    if (card._hqsplit370Display == null) {
      card._hqsplit370Display = card._hqsplit375Hidden
        ? '' : (card.style.display || '');
    }
    if (show) {
      card.style.display = card._hqsplit370Display;
      card._hqsplit375Hidden = false;
      r.shown += 1;
    } else {
      card.style.display = 'none';
      card._hqsplit375Hidden = true;
      r.filteredOut += 1;
    }
  });
  return r;
}
function hqsplit375StatusText(r, query, todoOnly) {
  var q = String(query == null ? '' : query).trim();
  if (!r || !r.active) {
    return '卡多不好找：打个词找卡，或只看有事要办的。';
  }
  var what = q && todoOnly
    ? '对得上「' + q + '」、又有事要办的'
    : q ? '对得上「' + q + '」的' : '有事要办的';
  var txt;
  if (r.filteredOut === 0 && r.shown > 0) {
    txt = '这一摊摆着的卡' + what + '都在眼前，一共 ' +
      r.shown + ' 张。';
  } else if (r.shown === 0) {
    txt = '这一摊里没有' + what + '卡，先收起来的 ' +
      r.filteredOut + ' 张点「都摆回来」就回来。';
  } else {
    txt = '这一摊' + what + '摆着 ' + r.shown + ' 张，另外 ' +
      r.filteredOut + ' 张先收起来找。';
  }
  if (r.tuckedMatch > 0) {
    txt += '别的摊里还有 ' + r.tuckedMatch +
      ' 张对得上，点上面「全部」再找就都摆出来。';
  }
  return txt;
}
function _hqsplit375GroupOf(bar) {
  try {
    if (bar && bar.querySelector) {
      var on = bar.querySelector(
        '[data-hqsplit370-group][aria-pressed="true"]');
      if (on && on.getAttribute) {
        return on.getAttribute('data-hqsplit370-group') || 'all';
      }
    }
  } catch (e) {}
  return 'all';
}
function _hqsplit375Find(tools, id) {
  if (!tools) return null;
  var kids = _hqsplit375Children(tools);
  for (var i = 0; i < kids.length; i++) {
    if (kids[i].id === id) return kids[i];
  }
  return null;
}
/* 找卡行摆进分组条里面（不另占总部页一张卡的位置，卡的
 * 张数口径不受影响）；行已在就只更新按钮上的话与下面一
 * 行说明，不重画输入框，免得正打着字被抽走。 */
function _hqsplit375Sync(force) {
  try {
    if (typeof document === 'undefined' || !document.getElementById ||
        !document.createElement) return false;
    var bar = document.getElementById('hqsplit370Bar');
    if (!bar || !bar.querySelectorAll) return false;
    var btns = bar.querySelectorAll('[data-hqsplit370-group]');
    if (!btns || !btns.length) return false;
    var root = bar.parentNode;
    if (!root || !root.children) return false;
    if (_hqsplit375Bar !== bar) {
      /* 换了一张新的总部页：找卡从头开始，不带上回的词 */
      _hqsplit375Bar = bar;
      _hqsplit375Query = '';
      _hqsplit375TodoOnly = false;
      _hqsplit375Sig = '';
    }
    if (!bar._hqsplit375Armed) {
      bar._hqsplit375Armed = true;
      if (bar.addEventListener) {
        bar.addEventListener('click', function (ev) {
          try {
            var t = ev && ev.target;
            var g = t && t.getAttribute
              ? t.getAttribute('data-hqsplit370-group') : '';
            if (!g) return;
            /* 换了一摊：分组条已把每张卡摆回它该在的样子，
             * 这里清掉上回收卡的记号，再按找的词重新摆 */
            _hqsplit375Children(root).forEach(function (card) {
              if (card) card._hqsplit375Hidden = false;
            });
            _hqsplit375Sig = '';
            _hqsplit375Sync(true);
          } catch (e) {}
        });
      }
    }
    var tools = bar.querySelector
      ? bar.querySelector('#hqsplit375Tools') : null;
    if (!tools) {
      tools = document.createElement('div');
      tools.id = 'hqsplit375Tools';
      var label = document.createElement('label');
      label.textContent = '🔎 找卡';
      if (label.setAttribute) label.setAttribute('for', 'hqsplit375Q');
      tools.appendChild(label);
      var input = document.createElement('input');
      input.id = 'hqsplit375Q';
      input.type = 'search';
      input.value = _hqsplit375Query;
      if (input.setAttribute) {
        input.setAttribute('placeholder', '打个词，比如 税务、库存');
        input.setAttribute('aria-label', '打个词找总部这一页的卡');
      }
      if (input.addEventListener) {
        input.addEventListener('input', function () {
          _hqsplit375Query = String(input.value == null ? '' : input.value);
          _hqsplit375Sig = '';
          _hqsplit375Sync(true);
        });
      }
      tools.appendChild(input);
      var todoBtn = document.createElement('button');
      todoBtn.type = 'button';
      todoBtn.id = 'hqsplit375Todo';
      todoBtn.className = 'hqsplit375Btn';
      if (todoBtn.addEventListener) {
        todoBtn.addEventListener('click', function () {
          _hqsplit375TodoOnly = !_hqsplit375TodoOnly;
          _hqsplit375Sig = '';
          _hqsplit375Sync(true);
        });
      }
      tools.appendChild(todoBtn);
      var clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.id = 'hqsplit375Clear';
      clearBtn.className = 'hqsplit375Btn';
      clearBtn.textContent = '↩ 都摆回来';
      if (clearBtn.addEventListener) {
        clearBtn.addEventListener('click', function () {
          _hqsplit375Query = '';
          _hqsplit375TodoOnly = false;
          var q = _hqsplit375Find(tools, 'hqsplit375Q');
          if (q) q.value = '';
          _hqsplit375Sig = '';
          _hqsplit375Sync(true);
        });
      }
      tools.appendChild(clearBtn);
      var status = document.createElement('div');
      status.id = 'hqsplit375Status';
      if (status.setAttribute) {
        status.setAttribute('aria-live', 'polite');
      }
      tools.appendChild(status);
      if (bar.appendChild) bar.appendChild(tools);
      else return false;
      force = true;
    }
    var sig = _hqsplit375GroupOf(bar) + '|' + _hqsplit375Query +
      '|' + (_hqsplit375TodoOnly ? '1' : '0') + '|' +
      _hqsplit375Children(root).map(function (c) {
        return c && c.id ? c.id : '';
      }).join(',');
    if (!force && sig === _hqsplit375Sig) return true;
    _hqsplit375Sig = sig;
    var r = hqsplit375Apply(root, _hqsplit375Query, _hqsplit375TodoOnly);
    var todoBtn2 = _hqsplit375Find(tools, 'hqsplit375Todo');
    if (todoBtn2) {
      todoBtn2.textContent = (_hqsplit375TodoOnly ? '✓ ' : '⚑ ') +
        '只看有事要办的 · ' + r.todoCount + ' 张' +
        (_hqsplit375TodoOnly ? ' · 正在看' : '');
      if (todoBtn2.setAttribute) {
        todoBtn2.setAttribute('aria-pressed',
          _hqsplit375TodoOnly ? 'true' : 'false');
      }
    }
    var clearBtn2 = _hqsplit375Find(tools, 'hqsplit375Clear');
    if (clearBtn2) {
      if (!clearBtn2.style) clearBtn2.style = {};
      clearBtn2.style.display = r.active ? '' : 'none';
    }
    var status2 = _hqsplit375Find(tools, 'hqsplit375Status');
    if (status2) {
      status2.textContent = hqsplit375StatusText(
        r, _hqsplit375Query, _hqsplit375TodoOnly);
    }
    return true;
  } catch (e) { return false; }
}
function hqsplit375Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById &&
      document.getElementById('hqsplit375-style');
    var cssOk = el && el.textContent === V375HQ_CSS;
    _hqsplit375Sync(false);
    if (cssOk) return false;
    return hqsplit375Install();
  } catch (e) { return false; }
}
var _hqsplit375Watching = false;
function hqsplit375Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById &&
      document.getElementById('hqsplit375-style');
    if (old) { old.textContent = V375HQ_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'hqsplit375-style';
      el.textContent = V375HQ_CSS;
      document.head.appendChild(el);
    }
    _hqsplit375Sync(false);
    if (!_hqsplit375Watching && typeof setInterval === 'function') {
      _hqsplit375Watching = true;
      setInterval(hqsplit375Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function hqsplit375Mount() { return hqsplit375Install(); }
hqsplit375Install();
/* ================= 总部分组查看第四步结束 v3.75 ================= */
