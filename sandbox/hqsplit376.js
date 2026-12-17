/* ================= 总部分组查看第五步（sandbox/hqsplit376.js）v3.76 =================
 * 前四步：分组条挑一摊看（v3.70）、记住上次看的那摊
 * （v3.71）、摊内小目录点名跳卡（v3.72）、打词找卡与
 * 只看有事要办的（v3.75）。找得到之后，常看的那几张
 * 还得每次翻。第五步在找卡行下面再补一行：
 *   · 最近看过：在总部页里点开哪张卡，这里就记下卡名，
 *     最多留六张，最新看的排最前；点卡名就跳回那张卡
 *     跟前。卡在别的摊里收着时不硬摆出来，会说清先点
 *     上面「全部」再点它。
 *   · 常用置顶：卡名旁有「置顶」，点下去这张卡带金边、
 *     排到这一摊最前（最多八张）；再点「取消置顶」就
 *     回原样。置顶的卡名始终排在这一行最前。
 *   · 清空最近：只清最近看过的记号，置顶的不动。
 * 只看不改账：记的只是卡名与先后，只放在这一页打开着
 * 的这段时间里，不往存档里记东西，刷新页面就从头开始；
 * 置顶只换摆法与金边，不动任何一笔钱、不改经营数，也
 * 不碰找卡收起与分组收起的卡。按钮不小于 44px、带字带
 * 形，这一行自己会换行，长卡名完整换行不溢出、不压卡。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 hqsplit375.js 之后（这一行补在
 *     找卡行下面），本文件自执行挂载（文件末尾
 *     hqsplit376Install()，与 v3.75 同法），集成组也可
 *     显式调 hqsplit376Mount()，重复调不会摆出第二行；
 *     分组条还没挂上时什么都不做、不动任何卡，巡检会
 *     等条挂上再补。未拼入也不影响总部页照常打开。
 *   - 想单独核对可调 hqsplit376Touch(最近列表, 卡号,
 *     卡名)、hqsplit376TogglePin(置顶列表, 卡号)、
 *     hqsplit376DisplayItems(最近, 置顶, 在场卡名表)、
 *     hqsplit376ApplyPins(总部页, 置顶列表) 与
 *     hqsplit376StatusText(摆出的卡名, 置顶数)。
 * 函数名查重：hqsplit376 / _hqsplit376 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过）。 */
var _hqsplit376Recent = [];
var _hqsplit376Pins = [];
var _hqsplit376Bar = null;
var _hqsplit376Sig = '';
var _hqsplit376Hint = '';
var _hqsplit376RecentMax = 6;
var _hqsplit376PinMax = 8;
var V376HQ_CSS = [
  '#hqsplit376Row{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px;' +
    'align-items:center;border-top:1px dashed rgba(216,178,106,.35);' +
    'padding-top:8px}',
  '#hqsplit376Row .hqsplit376Lab{flex:0 0 auto;max-width:100%;' +
    'font-size:12.5px;font-weight:800;color:#E8C87E;line-height:1.5}',
  '.hqsplit376Item{display:inline-flex;flex-wrap:wrap;gap:4px;' +
    'max-width:100%;min-width:0;box-sizing:border-box}',
  '.hqsplit376Chip,.hqsplit376PinBtn,.hqsplit376ClearBtn{' +
    'min-height:44px;min-width:44px;max-width:100%;' +
    'box-sizing:border-box;padding:8px 12px;border-radius:999px;' +
    'cursor:pointer;font-size:12.5px;font-weight:800;line-height:1.35;' +
    'text-align:center;white-space:normal;overflow-wrap:anywhere;' +
    'border:1px solid rgba(216,178,106,.55);' +
    'background:rgba(20,36,44,.55);color:#F3EAD8}',
  '.hqsplit376Chip[data-pinned="1"]{' +
    'border-color:rgba(245,200,107,.95);color:#F5C86B}',
  '.hqsplit376PinBtn[aria-pressed="true"]{' +
    'border-color:rgba(245,200,107,.95);' +
    'background:linear-gradient(165deg,#F5C86B,#D9A441);color:#17352B}',
  '.hqsplit376Chip:focus-visible,.hqsplit376PinBtn:focus-visible,' +
    '.hqsplit376ClearBtn:focus-visible{' +
    'outline:2px solid rgba(245,200,107,.95);outline-offset:2px}',
  '#hqsplit376Status{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;font-size:12.5px;line-height:1.6;' +
    'color:#E8C87E;overflow-wrap:anywhere}',
  '.hqsplit376Pinned{outline:2px solid rgba(245,200,107,.9);' +
    'outline-offset:-2px}',
  '.hqsplit376Flash{box-shadow:inset 0 0 0 3px rgba(245,200,107,.95)}',
  '@media (prefers-reduced-motion: reduce){' +
    '.hqsplit376Flash{box-shadow:inset 0 0 0 3px rgba(245,200,107,.95)}}',
].join('\n');
/* 最近看过：新看的排最前，同一张不重复记，最多留几张
 * 说清；没卡号就不记。回新列表，不改传进来的那份。 */
function hqsplit376Touch(list, id, title, max) {
  var out = [];
  var cap = max == null ? _hqsplit376RecentMax : Math.max(0, max);
  var key = String(id == null ? '' : id);
  if (key) {
    out.push({ id: key,
      title: String(title == null || title === '' ? key : title) });
  }
  (Array.isArray(list) ? list : []).forEach(function (it) {
    if (!it || !it.id || String(it.id) === key) return;
    out.push({ id: String(it.id),
      title: String(it.title == null || it.title === '' ? it.id : it.title) });
  });
  return out.slice(0, cap);
}
/* 置顶开关：已置顶就取消，没置顶就排到最前；满了不硬
 * 挤掉别人的，只回一句满了。 */
function hqsplit376TogglePin(pins, id, max) {
  var cap = max == null ? _hqsplit376PinMax : Math.max(0, max);
  var key = String(id == null ? '' : id);
  var cur = (Array.isArray(pins) ? pins : []).map(String);
  if (!key) return { pins: cur, pinned: false, full: false };
  if (cur.indexOf(key) >= 0) {
    return { pins: cur.filter(function (p) { return p !== key; }),
      pinned: false, full: false };
  }
  if (cur.length >= cap) return { pins: cur, pinned: false, full: true };
  return { pins: [key].concat(cur), pinned: true, full: false };
}
/* 这一行摆哪些卡名：置顶的在前，其余按最近看的先后；
 * 给了在场卡名表就只摆这一页上真有的卡，卡名以在场
 * 的为准（卡改了名也跟得上）。 */
function hqsplit376DisplayItems(recent, pins, titles) {
  var pinList = (Array.isArray(pins) ? pins : []).map(String);
  var seen = {};
  var out = [];
  var titleOf = function (id, fallback) {
    if (titles && titles[id] != null) return String(titles[id]);
    return String(fallback == null || fallback === '' ? id : fallback);
  };
  var present = function (id) {
    return !titles || titles[id] != null;
  };
  pinList.forEach(function (id) {
    if (seen[id] || !present(id)) return;
    seen[id] = true;
    var known = null;
    (Array.isArray(recent) ? recent : []).forEach(function (it) {
      if (it && String(it.id) === id) known = it.title;
    });
    out.push({ id: id, title: titleOf(id, known), pinned: true });
  });
  (Array.isArray(recent) ? recent : []).forEach(function (it) {
    if (!it || !it.id) return;
    var id = String(it.id);
    if (seen[id] || !present(id)) return;
    seen[id] = true;
    out.push({ id: id, title: titleOf(id, it.title), pinned: false });
  });
  return out;
}
function hqsplit376StatusText(items, pinCount, hint) {
  if (hint) return String(hint);
  var n = Array.isArray(items) ? items.length : 0;
  if (!n) {
    return '点开哪张卡，这里就记下卡名方便回头找；' +
      '常看的点「置顶」，就排到这一摊最前。';
  }
  var txt = '这一行摆着 ' + n + ' 张常看与最近看过的卡，' +
    '点卡名就跳过去。';
  if (pinCount > 0) txt += '其中置顶 ' + pinCount + ' 张，带金边排最前。';
  return txt;
}
function _hqsplit376Children(root) {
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
function _hqsplit376TitleOf(card) {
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
function _hqsplit376IsCard(card) {
  if (!card || !card.id) return false;
  if (card.id === 'hqsplit370Bar' || card.id === 'v365Dir' ||
      card.id === 'v372HqDir') return false;
  var tag = String(card.tagName == null ? '' : card.tagName).toLowerCase();
  if (tag === 'script' || tag === 'style') return false;
  if (!String(card.textContent == null ? '' : card.textContent).trim() &&
      !(card.children && card.children.length) &&
      !(card.innerHTML && String(card.innerHTML).trim())) return false;
  return true;
}
function _hqsplit376HasClass(el, cls) {
  return (' ' + String(el.className || '') + ' ').indexOf(' ' + cls + ' ') >= 0;
}
function _hqsplit376SetClass(el, cls, on) {
  var parts = String(el.className || '').split(/\s+/).filter(Boolean);
  var has = parts.indexOf(cls) >= 0;
  if (on && !has) parts.push(cls);
  if (!on && has) parts = parts.filter(function (p) { return p !== cls; });
  el.className = parts.join(' ');
}
/* 置顶摆法：带金边、排到最前（这一页是横排竖排都认
 * 这个先后）；取消置顶就把金边与先后都还回去。收起的
 * 卡不碰它的收起样子，只记金边，摆回来时还在。 */
function hqsplit376ApplyPins(root, pins) {
  var pinList = (Array.isArray(pins) ? pins : []).map(String);
  var present = 0;
  _hqsplit376Children(root).forEach(function (card) {
    if (!_hqsplit376IsCard(card)) return;
    if (!card.style) card.style = {};
    var idx = pinList.indexOf(String(card.id));
    if (idx >= 0) {
      present += 1;
      _hqsplit376SetClass(card, 'hqsplit376Pinned', true);
      card.style.order = String(-20 + idx);
      if (card.setAttribute) card.setAttribute('data-hqsplit376-pin', '1');
    } else if (_hqsplit376HasClass(card, 'hqsplit376Pinned')) {
      _hqsplit376SetClass(card, 'hqsplit376Pinned', false);
      card.style.order = '';
      if (card.setAttribute) card.setAttribute('data-hqsplit376-pin', '0');
    }
  });
  return present;
}
function hqsplit376Note(id, title) {
  if (!id) return _hqsplit376Recent.slice();
  _hqsplit376Recent = hqsplit376Touch(_hqsplit376Recent, id, title);
  _hqsplit376Hint = '';
  _hqsplit376Sig = '';
  _hqsplit376Sync(true);
  return _hqsplit376Recent.slice();
}
function hqsplit376ClearRecent() {
  _hqsplit376Recent = [];
  _hqsplit376Hint = '';
  _hqsplit376Sig = '';
  _hqsplit376Sync(true);
  return [];
}
function _hqsplit376FindCard(root, id) {
  var kids = _hqsplit376Children(root);
  for (var i = 0; i < kids.length; i++) {
    if (kids[i] && kids[i].id === id) return kids[i];
  }
  return null;
}
/* 点卡名跳过去：卡正摆着就滚到它跟前并闪一下金边；
 * 卡在别的摊或找卡时收着，就说清怎么办，不硬摆出来
 * 免得跟分组与找卡打架。 */
function hqsplit376Jump(root, id, title) {
  var card = _hqsplit376FindCard(root, id);
  if (!card) {
    _hqsplit376Hint = '这张卡不在这一页上了，换一摊再找找。';
    _hqsplit376Sig = '';
    _hqsplit376Sync(true);
    return false;
  }
  if (card.style && card.style.display === 'none') {
    _hqsplit376Hint = '「' + (title || id) + '」在别的摊里收着，' +
      '先点上面「全部」，或点找卡行的「都摆回来」，再点它。';
    _hqsplit376Sig = '';
    _hqsplit376Sync(true);
    return false;
  }
  _hqsplit376Recent = hqsplit376Touch(
    _hqsplit376Recent, id, title || _hqsplit376TitleOf(card));
  _hqsplit376Hint = '';
  try {
    if (card.scrollIntoView) {
      card.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  } catch (e) {
    try { if (card.scrollIntoView) card.scrollIntoView(); } catch (e2) {}
  }
  _hqsplit376SetClass(card, 'hqsplit376Flash', true);
  if (typeof setTimeout === 'function') {
    setTimeout(function () {
      _hqsplit376SetClass(card, 'hqsplit376Flash', false);
    }, 1600);
  }
  _hqsplit376Sig = '';
  _hqsplit376Sync(true);
  return true;
}
function _hqsplit376TogglePinUi(root, id, title) {
  var r = hqsplit376TogglePin(_hqsplit376Pins, id);
  _hqsplit376Pins = r.pins;
  if (r.full) {
    _hqsplit376Hint = '置顶满了（最多 ' + _hqsplit376PinMax +
      ' 张），先取消一张再置顶「' + (title || id) + '」。';
  } else {
    _hqsplit376Hint = '';
    if (r.pinned) {
      _hqsplit376Recent = hqsplit376Touch(_hqsplit376Recent, id, title);
    }
  }
  _hqsplit376Sig = '';
  _hqsplit376Sync(true);
  return r;
}
/* 这一行摆进分组条里面找卡行下面（不另占总部页一张卡
 * 的位置，卡的张数说法不受影响）；卡名没变就不重摆，
 * 免得正点着被抽走。 */
function _hqsplit376Sync(force) {
  try {
    if (typeof document === 'undefined' || !document.getElementById ||
        !document.createElement) return false;
    var bar = document.getElementById('hqsplit370Bar');
    if (!bar || !bar.querySelectorAll) return false;
    var btns = bar.querySelectorAll('[data-hqsplit370-group]');
    if (!btns || !btns.length) return false;
    var root = bar.parentNode;
    if (!root || !root.children) return false;
    if (_hqsplit376Bar !== bar) {
      /* 换了一张新的总部页：常看与最近是这一页打开着时
       * 的记号，接着用；摆法按新页的卡重新对一遍 */
      _hqsplit376Bar = bar;
      _hqsplit376Sig = '';
      _hqsplit376Hint = '';
    }
    if (!root._hqsplit376Armed) {
      root._hqsplit376Armed = true;
      if (root.addEventListener) {
        root.addEventListener('click', function (ev) {
          try {
            var node = ev && ev.target;
            while (node && node.parentNode && node.parentNode !== root) {
              node = node.parentNode;
            }
            if (node && node.parentNode === root &&
                _hqsplit376IsCard(node)) {
              hqsplit376Note(node.id, _hqsplit376TitleOf(node));
            }
          } catch (e) {}
        });
      }
    }
    var row = bar.querySelector
      ? bar.querySelector('#hqsplit376Row') : null;
    if (!row) {
      row = document.createElement('div');
      row.id = 'hqsplit376Row';
      var lab = document.createElement('span');
      lab.className = 'hqsplit376Lab';
      lab.textContent = '🕘 常看与最近';
      row.appendChild(lab);
      var chips = document.createElement('span');
      chips.id = 'hqsplit376Chips';
      chips.className = 'hqsplit376Item';
      row.appendChild(chips);
      var clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.id = 'hqsplit376Clear';
      clearBtn.className = 'hqsplit376ClearBtn';
      clearBtn.textContent = '清空最近';
      if (clearBtn.addEventListener) {
        clearBtn.addEventListener('click', function () {
          hqsplit376ClearRecent();
        });
      }
      row.appendChild(clearBtn);
      var status = document.createElement('div');
      status.id = 'hqsplit376Status';
      if (status.setAttribute) status.setAttribute('aria-live', 'polite');
      row.appendChild(status);
      if (bar.appendChild) bar.appendChild(row);
      else return false;
      force = true;
    }
    var titles = {};
    _hqsplit376Children(root).forEach(function (card) {
      if (_hqsplit376IsCard(card)) titles[card.id] = _hqsplit376TitleOf(card);
    });
    var items = hqsplit376DisplayItems(
      _hqsplit376Recent, _hqsplit376Pins, titles);
    var sig = _hqsplit376Pins.join(',') + '|' +
      _hqsplit376Recent.map(function (it) { return it.id; }).join(',') +
      '|' + Object.keys(titles).join(',') + '|' + _hqsplit376Hint;
    if (!force && sig === _hqsplit376Sig) return true;
    _hqsplit376Sig = sig;
    hqsplit376ApplyPins(root, _hqsplit376Pins);
    var chipsEl = null, statusEl = null, clearEl = null;
    _hqsplit376Children(row).forEach(function (c) {
      if (c.id === 'hqsplit376Chips') chipsEl = c;
      if (c.id === 'hqsplit376Status') statusEl = c;
      if (c.id === 'hqsplit376Clear') clearEl = c;
    });
    if (chipsEl) {
      while (chipsEl.children && chipsEl.children.length) {
        chipsEl.removeChild(chipsEl.children[0]);
      }
      items.forEach(function (it) {
        var wrap = document.createElement('span');
        wrap.className = 'hqsplit376Item';
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'hqsplit376Chip';
        chip.textContent = (it.pinned ? '📌 ' : '🕘 ') + it.title;
        if (chip.setAttribute) {
          chip.setAttribute('data-hqsplit376-card', it.id);
          chip.setAttribute('data-pinned', it.pinned ? '1' : '0');
          chip.setAttribute('aria-label', '跳到「' + it.title + '」这张卡');
        }
        if (chip.addEventListener) {
          chip.addEventListener('click', function () {
            hqsplit376Jump(root, it.id, it.title);
          });
        }
        wrap.appendChild(chip);
        var pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.className = 'hqsplit376PinBtn';
        pinBtn.textContent = it.pinned ? '取消置顶' : '置顶';
        if (pinBtn.setAttribute) {
          pinBtn.setAttribute('data-hqsplit376-pin-for', it.id);
          pinBtn.setAttribute('aria-pressed', it.pinned ? 'true' : 'false');
          pinBtn.setAttribute('aria-label',
            (it.pinned ? '取消置顶「' : '置顶「') + it.title + '」');
        }
        if (pinBtn.addEventListener) {
          pinBtn.addEventListener('click', function () {
            _hqsplit376TogglePinUi(root, it.id, it.title);
          });
        }
        wrap.appendChild(pinBtn);
        chipsEl.appendChild(wrap);
      });
    }
    if (clearEl) {
      if (!clearEl.style) clearEl.style = {};
      clearEl.style.display = _hqsplit376Recent.length ? '' : 'none';
    }
    if (statusEl) {
      var pinPresent = items.filter(function (it) { return it.pinned; }).length;
      statusEl.textContent = hqsplit376StatusText(
        items, pinPresent, _hqsplit376Hint);
    }
    return true;
  } catch (e) { return false; }
}
function hqsplit376Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById &&
      document.getElementById('hqsplit376-style');
    var cssOk = el && el.textContent === V376HQ_CSS;
    _hqsplit376Sync(false);
    if (cssOk) return false;
    return hqsplit376Install();
  } catch (e) { return false; }
}
var _hqsplit376Watching = false;
function hqsplit376Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById &&
      document.getElementById('hqsplit376-style');
    if (old) { old.textContent = V376HQ_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'hqsplit376-style';
      el.textContent = V376HQ_CSS;
      document.head.appendChild(el);
    }
    _hqsplit376Sync(false);
    if (!_hqsplit376Watching && typeof setInterval === 'function') {
      _hqsplit376Watching = true;
      setInterval(hqsplit376Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function hqsplit376Mount() { return hqsplit376Install(); }
hqsplit376Install();
/* ================= 总部分组查看第五步结束 v3.76 ================= */
