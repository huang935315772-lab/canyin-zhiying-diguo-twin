/* ================= 总部分组查看第七步（sandbox/hqsplit379.js）v3.79 =================
 * 前六步：分组条挑一摊看（v3.70）、记住上次看的那摊
 * （v3.71）、摊内小目录点名跳卡（v3.72）、打词找卡与
 * 只看有事要办的（v3.75）、常看置顶与最近看过
 * （v3.76）、每摊有事徽标与一键只看本摊有事
 * （v3.78）。知道哪摊有事之后，进了那一摊还得自己一
 * 张张翻着找先办哪张。第七步把这件事摆到明面上：
 *   · 本摊先看这三张：条里再补一行，按卡上写着的话排
 *     先后——逾期、欠费、断供这类最急的在前，待整改、
 *     缺货这类次之，待处理这类随后；同一张卡写着好几
 *     处急事的排得更靠前，一样急的按卡原先的先后。
 *     只摆三张，点一颗就跳到那张卡、卡边亮一圈金边，
 *     不用再整摊翻。切到哪一摊就排哪一摊的；停在
 *     「全部」就排各摊加起来最急的三张。打开着「只看
 *     有事要办的」时只挑有事的卡，免得点过去那张卡
 *     正收着看不见。本摊这会儿没急事，就摆最前三张
 *     照常翻看，并把话说清，不硬凑急事。
 * 只看不改账：排的是卡上写着的话，摆的是按钮与金边，
 * 不动任何一笔钱、不改经营数，也不往存档里记东西，
 * 刷新页面就从头开始。按钮不小于 44px、带字带形不只
 * 靠颜色（名次圈、⚑ 与急事原话都写在按钮上），这一
 * 行自己会换行，长卡名完整换行不溢出、不压卡。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 hqsplit378.js 之后（这一行补在
 *     哪摊有事那一行下面），本文件自执行挂载（文件末
 *     尾 hqsplit379Install()，与 v3.78 同法），集成组
 *     也可显式调 hqsplit379Mount()，重复调不会摆出第
 *     二行；分组条还没挂上时什么都不做、不动任何卡，
 *     巡检会等条挂上再补。未拼入也不影响总部页照常
 *     打开。
 *   - 想单独核对可调 hqsplit379Score(卡上的话)、
 *     hqsplit379Pick(总部页, 摊位, 张数, 只挑有事)、
 *     hqsplit379ChipText(一张, 名次)、
 *     hqsplit379StatusText(三张, 摊名) 与
 *     hqsplit379Go(分组条, 卡号)。
 * 函数名查重：hqsplit379 / _hqsplit379 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过，node_modules 里的
 * 乱码串不算）。 */
var _hqsplit379Bar = null;
var _hqsplit379Sig = '';
var _hqsplit379FlashId = '';
/* 急事分三等：越急分越高。名单与找卡行、哪摊有事那
 * 一行说的是同一批话，只是这里再分个先后。 */
var _hqsplit379Urgent = [
  [3, ['逾期', '欠费', '断供', '催办', '告警', '立即处理',
    '到期未', '未缴']],
  [2, ['待整改', '整改中', '缺货', '待缴纳', '待复查']],
  [1, ['待办', '待处理', '未处理', '待审批', '待确认',
    '去处理', '去审批']],
];
var _hqsplit379Ranks = ['①', '②', '③', '④', '⑤'];
var V379HQ_CSS = [
  '#hqsplit379Row{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px;' +
    'align-items:center;border-top:1px dashed rgba(216,178,106,.35);' +
    'padding-top:8px}',
  '#hqsplit379Row .hqsplit379Lab{flex:0 0 auto;max-width:100%;' +
    'font-size:12.5px;font-weight:800;color:#E8C87E;line-height:1.5}',
  '.hqsplit379Chips{display:inline-flex;flex-wrap:wrap;gap:8px;' +
    'max-width:100%;min-width:0;box-sizing:border-box}',
  '.hqsplit379Chip{min-height:44px;min-width:44px;' +
    'max-width:100%;box-sizing:border-box;padding:8px 14px;' +
    'border-radius:999px;cursor:pointer;font-size:12.5px;' +
    'font-weight:800;line-height:1.35;text-align:center;' +
    'white-space:normal;overflow-wrap:anywhere;' +
    'border:1px solid rgba(216,178,106,.55);' +
    'background:rgba(20,36,44,.55);color:#F3EAD8}',
  '.hqsplit379Chip.hqsplit379Hot{border-color:rgba(232,120,90,.8)}',
  '.hqsplit379Chip:focus-visible{' +
    'outline:2px solid rgba(245,200,107,.95);outline-offset:2px}',
  '#hqsplit379Status{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;font-size:12.5px;line-height:1.6;' +
    'color:#E8C87E;overflow-wrap:anywhere}',
  /* 跳过去的那张卡亮一圈金边，只圈边不盖字 */
  '.hqsplit379Flash{outline:3px solid rgba(245,200,107,.95)!important;' +
    'outline-offset:-3px;scroll-margin-top:76px}',
  '@media (prefers-reduced-motion: reduce){' +
    '#hqsplit379Row{scroll-behavior:auto}}',
].join('\n');
function _hqsplit379Groups() {
  try {
    if (typeof hqsplit370Groups === 'function') {
      var gs = hqsplit370Groups();
      if (Array.isArray(gs) && gs.length) return gs;
    }
  } catch (e) {}
  return [
    { key: 'all', label: '全部', mark: '☰' },
    { key: 'ops', label: '经营门店', mark: '▣' },
    { key: 'fin', label: '财务税务', mark: '◆' },
    { key: 'reg', label: '合规监管', mark: '⚖' },
    { key: 'people', label: '人事组织', mark: '✦' },
    { key: 'life', label: '街坊生活', mark: '♡' },
  ];
}
function _hqsplit379LabelOf(key) {
  var label = key;
  _hqsplit379Groups().forEach(function (g) {
    if (g.key === key) label = g.label;
  });
  return key === 'other' ? '没归摊的' : label;
}
/* 这张卡归哪一摊：哪摊有事那一行在场就用它的归法，
 * 两处认的是同一摊；不在场按卡号头兜底。 */
function hqsplit379GroupOf(id, title) {
  try {
    if (typeof hqsplit378GroupOf === 'function') {
      return hqsplit378GroupOf(id, title);
    }
  } catch (e) {}
  var nid = String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
  if (/^(tax|funds|fin|cash|cost)/.test(nid)) return 'fin';
  if (/^(reg|compliance|gov|law|audit)/.test(nid)) return 'reg';
  if (/^(employee|org|hr|talent|people)/.test(nid)) return 'people';
  if (/^(family|resident|wealth|life|social|marry)/.test(nid)) {
    return 'life';
  }
  if (/^(supply|inv\d|equip|utility|marketing|store|kitchen|delivery|order|causal)/.test(nid)) {
    return 'ops';
  }
  return 'other';
}
/* 一张卡有多急：急事原话每出现一处加分，越急加得越
 * 多；同一句话写很多遍封顶，免得一张卡刷满整行。 */
function hqsplit379Score(text) {
  var t = String(text == null ? '' : text);
  var score = 0, hits = 0, reason = '', best = 0;
  _hqsplit379Urgent.forEach(function (tier) {
    tier[1].forEach(function (word) {
      var n = 0, at = t.indexOf(word);
      while (at >= 0 && n < 3) {
        n += 1;
        at = t.indexOf(word, at + word.length);
      }
      if (n > 0) {
        score += tier[0] * n;
        hits += n;
        if (tier[0] > best) { best = tier[0]; reason = word; }
      }
    });
  });
  return { score: score, hits: hits, reason: reason };
}
function _hqsplit379Children(root) {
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
function _hqsplit379TitleOf(card) {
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
function _hqsplit379IsCard(card) {
  if (!card) return false;
  var tag = String(card.tagName == null ? '' : card.tagName).toLowerCase();
  if (tag === 'script' || tag === 'style') return false;
  var id = String(card.id == null ? '' : card.id).toLowerCase();
  if (id === 'hqsplit370bar' || id === 'v365dir' ||
      id === 'v372hqdir' || id === 'depttbl') return false;
  if (!String(card.textContent == null ? '' : card.textContent).trim() &&
      !(card.children && card.children.length) &&
      !(card.innerHTML && String(card.innerHTML).trim())) return false;
  return true;
}
/* 挑先看的几张：本摊的卡按急事排，急的在前，一样急
 * 按原先先后；只挑有事时没急事的卡不摆。没归摊的卡
 * 在「全部」里照样能被挑中。 */
function hqsplit379Pick(root, group, limit, onlyTodo) {
  var want = group || 'all';
  var n = typeof limit === 'number' && limit > 0
    ? Math.floor(limit) : 3;
  var out = [];
  _hqsplit379Children(root).forEach(function (card, idx) {
    if (!_hqsplit379IsCard(card)) return;
    var title = _hqsplit379TitleOf(card);
    var g = hqsplit379GroupOf(card.id, title);
    if (want !== 'all' && g !== want) return;
    var s = hqsplit379Score(card.textContent);
    if (onlyTodo && s.score <= 0) return;
    out.push({ id: String(card.id || ''), title: title || '这张卡',
      group: g, score: s.score, hits: s.hits, reason: s.reason,
      order: idx });
  });
  out.sort(function (a, b) {
    return b.score - a.score || b.hits - a.hits || a.order - b.order;
  });
  return out.slice(0, n).map(function (c) {
    return { id: c.id, title: c.title, group: c.group,
      score: c.score, hits: c.hits, reason: c.reason };
  });
}
function hqsplit379ChipText(item, rank) {
  var mark = _hqsplit379Ranks[rank] || ('第' + (rank + 1) + '张');
  var title = item && item.title ? String(item.title) : '这张卡';
  if (item && item.score > 0 && item.reason) {
    return mark + ' ⚑ ' + title + ' · ' + item.reason;
  }
  return mark + ' ' + title;
}
function hqsplit379StatusText(picks, group) {
  var label = _hqsplit379LabelOf(group || 'all');
  var list = Array.isArray(picks) ? picks : [];
  if (!list.length) {
    return '「' + label + '」这会儿没有要先看的卡，照常翻看就行。';
  }
  var hot = list.filter(function (c) { return c.score > 0; }).length;
  if (!hot) {
    return '「' + label + '」这会儿没有写着待处理、逾期这类话的卡，' +
      '先看最前这' + list.length + '张也行，点一颗就跳过去。';
  }
  return '「' + label + '」先看这' + list.length + '张：最急的排在' +
    '最前，点一颗就跳到那张卡。';
}
function _hqsplit379GroupBtns(bar) {
  if (!bar || !bar.querySelectorAll) return [];
  try {
    return Array.prototype.slice.call(
      bar.querySelectorAll('[data-hqsplit370-group]'));
  } catch (e) { return []; }
}
function _hqsplit379CurrentOf(bar) {
  var btns = _hqsplit379GroupBtns(bar);
  for (var i = 0; i < btns.length; i++) {
    if (btns[i].getAttribute &&
        btns[i].getAttribute('aria-pressed') === 'true') {
      return btns[i].getAttribute('data-hqsplit370-group') || 'all';
    }
  }
  return 'all';
}
function _hqsplit379OnlyTodo(bar) {
  try {
    var b = bar && bar.querySelector
      ? bar.querySelector('#hqsplit375Todo') : null;
    if (!b && typeof document !== 'undefined' &&
        document.getElementById) {
      b = document.getElementById('hqsplit375Todo');
    }
    return !!(b && b.getAttribute &&
      b.getAttribute('aria-pressed') === 'true');
  } catch (e) { return false; }
}
function _hqsplit379SetFlash(card, on) {
  if (!card) return;
  var parts = String(card.className || '').split(/\s+/)
    .filter(function (c) { return c && c !== 'hqsplit379Flash'; });
  if (on) parts.push('hqsplit379Flash');
  card.className = parts.join(' ');
}
/* 点一颗跳到那张卡：滚过去、卡边亮金边，上一张的金
 * 边摘掉。卡不在了就什么都不做，不报错。 */
function hqsplit379Go(bar, cardId) {
  var root = bar && bar.parentNode;
  if (!root) return false;
  var target = null;
  _hqsplit379Children(root).forEach(function (card) {
    if (String(card.id || '') === String(cardId || '')) target = card;
    else _hqsplit379SetFlash(card, false);
  });
  if (!target) return false;
  _hqsplit379SetFlash(target, true);
  _hqsplit379FlashId = String(cardId || '');
  try {
    if (target.scrollIntoView) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (e) {}
  return true;
}
/* 这一行摆进分组条里面哪摊有事那一行下面；三张没变
 * 就不重摆，免得正点着被抽走。切摊、卡上的话变了，
 * 下一轮就跟着重排。 */
function _hqsplit379Sync(force) {
  try {
    if (typeof document === 'undefined' || !document.getElementById ||
        !document.createElement) return false;
    var bar = document.getElementById('hqsplit370Bar');
    if (!bar || !bar.querySelectorAll) return false;
    if (!_hqsplit379GroupBtns(bar).length) return false;
    var root = bar.parentNode;
    if (!root || !root.children) return false;
    if (_hqsplit379Bar !== bar) {
      _hqsplit379Bar = bar;
      _hqsplit379Sig = '';
    }
    var current = _hqsplit379CurrentOf(bar);
    var onlyTodo = _hqsplit379OnlyTodo(bar);
    var picks = hqsplit379Pick(root, current, 3, onlyTodo);
    var row = bar.querySelector
      ? bar.querySelector('#hqsplit379Row') : null;
    if (!row) {
      row = document.createElement('div');
      row.id = 'hqsplit379Row';
      var lab = document.createElement('span');
      lab.className = 'hqsplit379Lab';
      lab.textContent = '★ 本摊先看这三张';
      row.appendChild(lab);
      var chips = document.createElement('span');
      chips.id = 'hqsplit379Chips';
      chips.className = 'hqsplit379Chips';
      row.appendChild(chips);
      var status = document.createElement('div');
      status.id = 'hqsplit379Status';
      if (status.setAttribute) status.setAttribute('aria-live', 'polite');
      row.appendChild(status);
      if (bar.appendChild) bar.appendChild(row);
      else return false;
      force = true;
    }
    var sig = current + '|' + (onlyTodo ? 'todo' : 'all') + '|' +
      picks.map(function (c) {
        return c.id + ':' + c.score + ':' + c.title;
      }).join(',');
    if (!force && sig === _hqsplit379Sig) return true;
    _hqsplit379Sig = sig;
    var chipsEl = null, statusEl = null;
    _hqsplit379Children(row).forEach(function (c) {
      if (c.id === 'hqsplit379Chips') chipsEl = c;
      if (c.id === 'hqsplit379Status') statusEl = c;
    });
    if (chipsEl) {
      while (chipsEl.children && chipsEl.children.length) {
        chipsEl.removeChild(chipsEl.children[0]);
      }
      picks.forEach(function (item, rank) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'hqsplit379Chip' +
          (item.score > 0 ? ' hqsplit379Hot' : '');
        chip.textContent = hqsplit379ChipText(item, rank);
        if (chip.setAttribute) {
          chip.setAttribute('data-hqsplit379-card', item.id);
          chip.setAttribute('aria-label',
            '跳到「' + item.title + '」这张卡' +
            (item.reason ? '，卡上写着' + item.reason : ''));
        }
        if (chip.addEventListener) {
          chip.addEventListener('click', function () {
            hqsplit379Go(bar, item.id);
          });
        }
        chipsEl.appendChild(chip);
      });
    }
    if (statusEl) {
      statusEl.textContent = hqsplit379StatusText(picks, current);
    }
    return true;
  } catch (e) { return false; }
}
function hqsplit379Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById &&
      document.getElementById('hqsplit379-style');
    var cssOk = el && el.textContent === V379HQ_CSS;
    _hqsplit379Sync(false);
    if (cssOk) return false;
    return hqsplit379Install();
  } catch (e) { return false; }
}
var _hqsplit379Watching = false;
function hqsplit379Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById &&
      document.getElementById('hqsplit379-style');
    if (old) { old.textContent = V379HQ_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'hqsplit379-style';
      el.textContent = V379HQ_CSS;
      document.head.appendChild(el);
    }
    _hqsplit379Sync(false);
    if (!_hqsplit379Watching && typeof setInterval === 'function') {
      _hqsplit379Watching = true;
      setInterval(hqsplit379Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function hqsplit379Mount() { return hqsplit379Install(); }
hqsplit379Install();
/* ================= 总部分组查看第七步结束 v3.79 ================= */
