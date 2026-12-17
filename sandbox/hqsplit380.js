/* ================= 总部分组查看第八步（sandbox/hqsplit380.js）v3.80 =================
 * 前七步：分组条挑一摊看（v3.70）、记住上次看的那摊
 * （v3.71）、摊内小目录点名跳卡（v3.72）、打词找卡与
 * 只看有事要办的（v3.75）、常看置顶与最近看过
 * （v3.76）、每摊有事徽标与一键只看本摊有事
 * （v3.78）、本摊先看这三张（v3.79）。先看三张只摆
 * 最急的三张，本摊到底一共有多少急事、急在哪几处，
 * 还得自己数。第八步把这件事一句话说清：
 *   · 本摊急事一句话汇总：条里再补一行，一句话报清本
 *     摊共几张急事卡、最急几张急在哪（逾期、断供这
 *     类原话）、待整改与待处理各几张；停在「全部」
 *     就报各摊加起来的数。切到哪一摊就报哪一摊的，
 *     卡上的话变了这句话跟着变。本摊没急事就直说没
 *     有，不硬凑。
 *   · 点汇总只看急事卡：点这句汇总，本摊没急事的卡先
 *     收起来，眼前只剩急事卡一张张办；再点一次都摆
 *     回来。切去别的摊自动都摆回来，不把上一摊收着
 *     的卡带到下一摊。收起只加一层记号，摘掉就恢复
 *     原样，不碰别的行收卡的摆法。
 * 只看不改账：数的是卡上写着的话，摆的是按钮与收起
 * 记号，不动任何一笔钱、不改经营数，也不往存档里记
 * 东西，刷新页面就从头开始。汇总按钮不小于 44px、
 * 带字带形不只靠颜色（⚑ 与急事原话都写在按钮上），
 * 长话完整换行不溢出、不压卡。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 hqsplit379.js 之后（这一行补在
 *     先看这三张那一行下面），本文件自执行挂载（文件
 *     末尾 hqsplit380Install()，与 v3.79 同法），集成
 *     组也可显式调 hqsplit380Mount()，重复调不会摆出
 *     第二行；分组条还没挂上时什么都不做、不动任何
 *     卡，巡检会等条挂上再补。未拼入也不影响总部页
 *     照常打开。
 *   - 想单独核对可调 hqsplit380Summary(总部页, 摊位)、
 *     hqsplit380SummaryText(汇总, 正在只看急事) 与
 *     hqsplit380Toggle(分组条)。
 * 函数名查重：hqsplit380 / _hqsplit380 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过）。 */
var _hqsplit380Bar = null;
var _hqsplit380Sig = '';
var _hqsplit380On = false;
var _hqsplit380Group = '';
/* 急事分三等，与先看这三张那一行同一批话；那一行在
 * 场就用它的算法，两处数的是同一批急事。 */
var _hqsplit380Urgent = [
  [3, ['逾期', '欠费', '断供', '催办', '告警', '立即处理',
    '到期未', '未缴']],
  [2, ['待整改', '整改中', '缺货', '待缴纳', '待复查']],
  [1, ['待办', '待处理', '未处理', '待审批', '待确认',
    '去处理', '去审批']],
];
var V380HQ_CSS = [
  '#hqsplit380Row{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px;' +
    'align-items:center;border-top:1px dashed rgba(216,178,106,.35);' +
    'padding-top:8px}',
  '#hqsplit380Row .hqsplit380Lab{flex:0 0 auto;max-width:100%;' +
    'font-size:12.5px;font-weight:800;color:#E8C87E;line-height:1.5}',
  '.hqsplit380Btn{flex:1 1 260px;min-height:44px;min-width:44px;' +
    'max-width:100%;box-sizing:border-box;padding:8px 14px;' +
    'border-radius:14px;cursor:pointer;font-size:12.5px;' +
    'font-weight:800;line-height:1.5;text-align:left;' +
    'white-space:normal;overflow-wrap:anywhere;' +
    'border:1px solid rgba(232,120,90,.8);' +
    'background:rgba(20,36,44,.55);color:#F3EAD8}',
  '.hqsplit380Btn.hqsplit380Calm{border-color:rgba(216,178,106,.55);' +
    'cursor:default}',
  '.hqsplit380Btn[aria-pressed="true"]{' +
    'background:rgba(179,64,42,.55);' +
    'border-color:rgba(255,205,170,.9)}',
  '.hqsplit380Btn:focus-visible{' +
    'outline:2px solid rgba(245,200,107,.95);outline-offset:2px}',
  '#hqsplit380Status{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;font-size:12.5px;line-height:1.6;' +
    'color:#E8C87E;overflow-wrap:anywhere}',
  /* 只看急事时收起的卡：只摘这一层记号就恢复原样 */
  '.hqsplit380Hide{display:none!important}',
  '@media (prefers-reduced-motion: reduce){' +
    '#hqsplit380Row{scroll-behavior:auto}}',
].join('\n');
function _hqsplit380Groups() {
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
function _hqsplit380LabelOf(key) {
  var label = key;
  _hqsplit380Groups().forEach(function (g) {
    if (g.key === key) label = g.label;
  });
  return key === 'other' ? '没归摊的' : label;
}
function hqsplit380GroupOf(id, title) {
  try {
    if (typeof hqsplit379GroupOf === 'function') {
      return hqsplit379GroupOf(id, title);
    }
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
function hqsplit380Score(text) {
  try {
    if (typeof hqsplit379Score === 'function') {
      return hqsplit379Score(text);
    }
  } catch (e) {}
  var t = String(text == null ? '' : text);
  var score = 0, hits = 0, reason = '', best = 0;
  _hqsplit380Urgent.forEach(function (tier) {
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
/* 这张卡急到哪一等：看它最急的那句原话归哪一等 */
function _hqsplit380TierOf(reason) {
  for (var i = 0; i < _hqsplit380Urgent.length; i++) {
    if (_hqsplit380Urgent[i][1].indexOf(reason) >= 0) {
      return _hqsplit380Urgent[i][0];
    }
  }
  return 0;
}
function _hqsplit380Children(root) {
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
function _hqsplit380TitleOf(card) {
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
function _hqsplit380IsCard(card) {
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
/* 本摊急事汇总：共几张卡、几张急事、最急/待整改/待
 * 处理各几张、最急的原话是哪几句。没归摊的卡在「全
 * 部」里照样算进来。 */
function hqsplit380Summary(root, group) {
  var want = group || 'all';
  var out = { group: want, label: _hqsplit380LabelOf(want),
    total: 0, urgent: 0, hot: 0, mid: 0, low: 0,
    reasons: [], ids: [] };
  var known = _hqsplit380Groups().some(function (g) {
    return g.key === want;
  });
  if (!known && want !== 'other') return out;
  var picked = [];
  _hqsplit380Children(root).forEach(function (card, idx) {
    if (!_hqsplit380IsCard(card)) return;
    var title = _hqsplit380TitleOf(card);
    var g = hqsplit380GroupOf(card.id, title);
    if (want !== 'all' && g !== want) return;
    out.total += 1;
    var s = hqsplit380Score(card.textContent);
    if (s.score <= 0) return;
    var tier = _hqsplit380TierOf(s.reason);
    if (tier >= 3) out.hot += 1;
    else if (tier === 2) out.mid += 1;
    else out.low += 1;
    picked.push({ id: String(card.id || ''), score: s.score,
      hits: s.hits, reason: s.reason, tier: tier, order: idx });
  });
  picked.sort(function (a, b) {
    return b.score - a.score || b.hits - a.hits || a.order - b.order;
  });
  out.urgent = picked.length;
  out.ids = picked.map(function (c) { return c.id; });
  picked.forEach(function (c) {
    if (c.tier >= 3 && c.reason && out.reasons.indexOf(c.reason) < 0 &&
        out.reasons.length < 3) {
      out.reasons.push(c.reason);
    }
  });
  return out;
}
function hqsplit380SummaryText(sum, on) {
  var s = sum || {};
  var label = s.label || '全部';
  if (!s.urgent) {
    return '✓ 「' + label + '」这会儿没有急事卡，共' +
      (s.total || 0) + '张照常翻看就行。';
  }
  var parts = [];
  if (s.hot) {
    parts.push('最急' + s.hot + '张' +
      (s.reasons && s.reasons.length
        ? '（' + s.reasons.join('、') + '）' : ''));
  }
  if (s.mid) parts.push('待整改这类' + s.mid + '张');
  if (s.low) parts.push('待处理这类' + s.low + '张');
  var head = '⚑ 「' + label + '」急事共' + s.urgent + '张：' +
    parts.join('，') + '。';
  return head + (on
    ? '正在只看这' + s.urgent + '张，点这里都摆回来。'
    : '点这里只看这' + s.urgent + '张急事卡。');
}
function _hqsplit380GroupBtns(bar) {
  if (!bar || !bar.querySelectorAll) return [];
  try {
    return Array.prototype.slice.call(
      bar.querySelectorAll('[data-hqsplit370-group]'));
  } catch (e) { return []; }
}
function _hqsplit380CurrentOf(bar) {
  var btns = _hqsplit380GroupBtns(bar);
  for (var i = 0; i < btns.length; i++) {
    if (btns[i].getAttribute &&
        btns[i].getAttribute('aria-pressed') === 'true') {
      return btns[i].getAttribute('data-hqsplit370-group') || 'all';
    }
  }
  return 'all';
}
function _hqsplit380SetHide(card, on) {
  if (!card) return;
  var parts = String(card.className || '').split(/\s+/)
    .filter(function (c) { return c && c !== 'hqsplit380Hide'; });
  if (on) parts.push('hqsplit380Hide');
  card.className = parts.join(' ');
}
/* 按当前开关收卡：开着时本摊没急事的卡收起来，急事
 * 卡与别的摊的卡不动；关着时把收起记号全摘掉。 */
function _hqsplit380Apply(bar) {
  var root = bar && bar.parentNode;
  if (!root) return 0;
  var hidden = 0;
  _hqsplit380Children(root).forEach(function (card) {
    if (!_hqsplit380IsCard(card)) {
      _hqsplit380SetHide(card, false);
      return;
    }
    if (!_hqsplit380On) {
      _hqsplit380SetHide(card, false);
      return;
    }
    var g = hqsplit380GroupOf(card.id, _hqsplit380TitleOf(card));
    var inScope = _hqsplit380Group === 'all' || g === _hqsplit380Group;
    var urgent = hqsplit380Score(card.textContent).score > 0;
    var hide = inScope && !urgent;
    _hqsplit380SetHide(card, hide);
    if (hide) hidden += 1;
  });
  return hidden;
}
/* 点汇总：只看本摊急事卡，再点都摆回来。本摊没急事
 * 时点下去什么都不收，话照实说。 */
function hqsplit380Toggle(bar) {
  var root = bar && bar.parentNode;
  if (!root) return { on: false, urgent: 0, hidden: 0 };
  var current = _hqsplit380CurrentOf(bar);
  var sum = hqsplit380Summary(root, current);
  if (!_hqsplit380On && !sum.urgent) {
    _hqsplit380Sig = '';
    _hqsplit380Sync(true);
    return { on: false, urgent: 0, hidden: 0 };
  }
  _hqsplit380On = !_hqsplit380On;
  _hqsplit380Group = _hqsplit380On ? current : '';
  var hidden = _hqsplit380Apply(bar);
  _hqsplit380Sig = '';
  _hqsplit380Sync(true);
  return { on: _hqsplit380On, urgent: sum.urgent, hidden: hidden };
}
/* 这一行摆进分组条里面先看这三张那一行下面；汇总没
 * 变就不重摆，免得正点着被抽走。切了摊就把收起的卡
 * 都摆回来，汇总跟着报新那一摊。 */
function _hqsplit380Sync(force) {
  try {
    if (typeof document === 'undefined' || !document.getElementById ||
        !document.createElement) return false;
    var bar = document.getElementById('hqsplit370Bar');
    if (!bar || !bar.querySelectorAll) return false;
    if (!_hqsplit380GroupBtns(bar).length) return false;
    var root = bar.parentNode;
    if (!root || !root.children) return false;
    if (_hqsplit380Bar !== bar) {
      _hqsplit380Bar = bar;
      _hqsplit380Sig = '';
      _hqsplit380On = false;
      _hqsplit380Group = '';
    }
    var current = _hqsplit380CurrentOf(bar);
    if (_hqsplit380On && current !== _hqsplit380Group) {
      _hqsplit380On = false;
      _hqsplit380Group = '';
      _hqsplit380Apply(bar);
      force = true;
    } else if (_hqsplit380On) {
      _hqsplit380Apply(bar);
    }
    var sum = hqsplit380Summary(root, current);
    if (_hqsplit380On && !sum.urgent) {
      _hqsplit380On = false;
      _hqsplit380Group = '';
      _hqsplit380Apply(bar);
      force = true;
    }
    var row = bar.querySelector
      ? bar.querySelector('#hqsplit380Row') : null;
    if (!row) {
      row = document.createElement('div');
      row.id = 'hqsplit380Row';
      var lab = document.createElement('span');
      lab.className = 'hqsplit380Lab';
      lab.textContent = '⚑ 本摊急事';
      row.appendChild(lab);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'hqsplit380Btn';
      btn.className = 'hqsplit380Btn';
      if (btn.addEventListener) {
        btn.addEventListener('click', function () {
          hqsplit380Toggle(bar);
        });
      }
      row.appendChild(btn);
      var status = document.createElement('div');
      status.id = 'hqsplit380Status';
      if (status.setAttribute) status.setAttribute('aria-live', 'polite');
      row.appendChild(status);
      if (bar.appendChild) bar.appendChild(row);
      else return false;
      force = true;
    }
    var sig = current + '|' + (_hqsplit380On ? 'on' : 'off') + '|' +
      sum.total + '/' + sum.urgent + '/' + sum.hot + '/' + sum.mid +
      '/' + sum.low + '|' + sum.reasons.join(',');
    if (!force && sig === _hqsplit380Sig) return true;
    _hqsplit380Sig = sig;
    var btnEl = null, statusEl = null;
    _hqsplit380Children(row).forEach(function (c) {
      if (c.id === 'hqsplit380Btn') btnEl = c;
      if (c.id === 'hqsplit380Status') statusEl = c;
    });
    if (btnEl) {
      btnEl.textContent = hqsplit380SummaryText(sum, _hqsplit380On);
      btnEl.className = 'hqsplit380Btn' +
        (sum.urgent ? '' : ' hqsplit380Calm');
      if (btnEl.setAttribute) {
        btnEl.setAttribute('aria-pressed',
          _hqsplit380On ? 'true' : 'false');
        btnEl.setAttribute('aria-label', sum.urgent
          ? (_hqsplit380On
            ? '都摆回来，不再只看急事卡'
            : '只看「' + sum.label + '」这' + sum.urgent + '张急事卡')
          : '「' + sum.label + '」这会儿没有急事卡');
      }
    }
    if (statusEl) {
      statusEl.textContent = !sum.urgent
        ? '本摊没有要先办的急事，照常翻看就行。'
        : (_hqsplit380On
          ? '正在只看「' + sum.label + '」' + sum.urgent +
            '张急事卡，再点上面那句就都摆回来。'
          : '点上面那句汇总，就只看「' + sum.label + '」' +
            sum.urgent + '张急事卡。');
    }
    return true;
  } catch (e) { return false; }
}
function hqsplit380Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById &&
      document.getElementById('hqsplit380-style');
    var cssOk = el && el.textContent === V380HQ_CSS;
    _hqsplit380Sync(false);
    if (cssOk) return false;
    return hqsplit380Install();
  } catch (e) { return false; }
}
var _hqsplit380Watching = false;
function hqsplit380Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById &&
      document.getElementById('hqsplit380-style');
    if (old) { old.textContent = V380HQ_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'hqsplit380-style';
      el.textContent = V380HQ_CSS;
      document.head.appendChild(el);
    }
    _hqsplit380Sync(false);
    if (!_hqsplit380Watching && typeof setInterval === 'function') {
      _hqsplit380Watching = true;
      setInterval(hqsplit380Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function hqsplit380Mount() { return hqsplit380Install(); }
hqsplit380Install();
/* ================= 总部分组查看第八步结束 v3.80 ================= */
