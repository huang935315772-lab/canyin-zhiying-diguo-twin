/* ================= 总部分组查看第六步（sandbox/hqsplit378.js）v3.78 =================
 * 前五步：分组条挑一摊看（v3.70）、记住上次看的那摊
 * （v3.71）、摊内小目录点名跳卡（v3.72）、打词找卡与
 * 只看有事要办的（v3.75）、常看置顶与最近看过
 * （v3.76）。哪一摊有事，还得一摊摊点开才知道。第六
 * 步把这件事摆到明面上：
 *   · 每摊有事徽标：分组按钮上多一颗小红牌，写清这一
 *     摊有几张卡写着待处理、逾期、欠费这类要动手的话；
 *     没事的摊不挂牌，「全部」那颗挂的是各摊加起来的
 *     数。条收着只剩一行时也看得见，不用先展开。
 *   · 一键只看本摊有事：条里再补一行「哪摊有事」，有
 *     事的摊按多少排、每摊一颗按钮，点下去就切到那一
 *     摊、同时打开「只看有事要办的」，眼前只剩要动手
 *     的卡；「看全部摊」一点就都回来。
 *   · 记住上次摊位：这一页打开着的这段时间里记下正在
 *     看哪一摊，重新打开总部页先回到那一摊（与 v3.71
 *     同一件事，谁先摆好谁算，不会来回跳）；上次看的
 *     是「全部」就停在全部，不硬切。
 * 只看不改账：数的是卡上写着的话，摆的是卡与按钮，
 * 不动任何一笔钱、不改经营数，也不往存档里记东西，
 * 刷新页面就从头开始。按钮不小于 44px、带字带形，这
 * 一行自己会换行，长摊名完整换行不溢出、不压卡；红
 * 牌不接点击，点它就是点分组按钮本身。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 hqsplit376.js 之后（这一行补在
 *     常看行下面），本文件自执行挂载（文件末尾
 *     hqsplit378Install()，与 v3.76 同法），集成组也可
 *     显式调 hqsplit378Mount()，重复调不会摆出第二行；
 *     分组条还没挂上时什么都不做、不动任何卡，巡检会
 *     等条挂上再补。未拼入也不影响总部页照常打开。
 *   - 想单独核对可调 hqsplit378TodoCounts(总部页)、
 *     hqsplit378BusyGroups(计数)、
 *     hqsplit378BadgeText(张数)、
 *     hqsplit378StatusText(计数)、
 *     hqsplit378Remember(摊位) 与
 *     hqsplit378ShowBusy(分组条, 摊位)。
 * 函数名查重：hqsplit378 / _hqsplit378 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过）。 */
var _hqsplit378LastGroup = 'all';
var _hqsplit378Bar = null;
var _hqsplit378Sig = '';
var _hqsplit378Hint = '';
var _hqsplit378HintGroup = '';
var _hqsplit378FallbackGroups = [
  { key: 'all', label: '全部', mark: '☰' },
  { key: 'ops', label: '经营门店', mark: '▣' },
  { key: 'fin', label: '财务税务', mark: '◆' },
  { key: 'reg', label: '合规监管', mark: '⚖' },
  { key: 'people', label: '人事组织', mark: '✦' },
  { key: 'life', label: '街坊生活', mark: '♡' },
];
/* 与找卡行同一批话：写着这些的卡算有事要办。找卡行
 * 在场就用它的说法，两处数的是一回事；不在场才用这
 * 份同样的名单兜底。 */
var _hqsplit378TodoWords = [
  '待办', '待处理', '未处理', '待审批', '待复查', '待确认',
  '待缴纳', '待整改', '逾期', '到期未', '欠费', '未缴',
  '断供', '缺货', '催办', '告警', '去处理', '立即处理',
  '去审批', '整改中',
];
var V378HQ_CSS = [
  '#hqsplit378Row{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px;' +
    'align-items:center;border-top:1px dashed rgba(216,178,106,.35);' +
    'padding-top:8px}',
  '#hqsplit378Row .hqsplit378Lab{flex:0 0 auto;max-width:100%;' +
    'font-size:12.5px;font-weight:800;color:#E8C87E;line-height:1.5}',
  '.hqsplit378Chips{display:inline-flex;flex-wrap:wrap;gap:8px;' +
    'max-width:100%;min-width:0;box-sizing:border-box}',
  '.hqsplit378Chip,.hqsplit378AllBtn{min-height:44px;min-width:44px;' +
    'max-width:100%;box-sizing:border-box;padding:8px 14px;' +
    'border-radius:999px;cursor:pointer;font-size:12.5px;' +
    'font-weight:800;line-height:1.35;text-align:center;' +
    'white-space:normal;overflow-wrap:anywhere;' +
    'border:1px solid rgba(216,178,106,.55);' +
    'background:rgba(20,36,44,.55);color:#F3EAD8}',
  '.hqsplit378Chip{border-color:rgba(232,120,90,.8)}',
  '.hqsplit378Chip:focus-visible,.hqsplit378AllBtn:focus-visible{' +
    'outline:2px solid rgba(245,200,107,.95);outline-offset:2px}',
  '#hqsplit378Status{flex:1 1 100%;max-width:100%;min-width:0;' +
    'box-sizing:border-box;font-size:12.5px;line-height:1.6;' +
    'color:#E8C87E;overflow-wrap:anywhere}',
  /* 红牌挂在分组按钮里：只报数不接点击，点它就是点
   * 分组按钮；不撑高按钮、不挤出条外 */
  '.hqsplit378Badge{display:inline-flex;align-items:center;' +
    'flex:0 0 auto;max-width:100%;box-sizing:border-box;' +
    'margin-left:6px;padding:1px 8px;border-radius:999px;' +
    'pointer-events:none;white-space:nowrap;line-height:1.5;' +
    'font-size:11.5px;font-weight:800;color:#FFF3E8;' +
    'background:#B3402A;border:1px solid rgba(255,205,170,.85)}',
  '@media (prefers-reduced-motion: reduce){' +
    '#hqsplit378Row{scroll-behavior:auto}}',
].join('\n');
function _hqsplit378Groups() {
  try {
    if (typeof hqsplit370Groups === 'function') {
      var gs = hqsplit370Groups();
      if (Array.isArray(gs) && gs.length) return gs;
    }
  } catch (e) {}
  return _hqsplit378FallbackGroups.map(function (g) {
    return { key: g.key, label: g.label, mark: g.mark };
  });
}
function _hqsplit378IsGroup(key) {
  return _hqsplit378Groups().some(function (g) { return g.key === key; });
}
function hqsplit378HasTodo(text) {
  try {
    if (typeof hqsplit375HasTodo === 'function') {
      return !!hqsplit375HasTodo(text);
    }
  } catch (e) {}
  var t = String(text == null ? '' : text);
  for (var i = 0; i < _hqsplit378TodoWords.length; i++) {
    if (t.indexOf(_hqsplit378TodoWords[i]) >= 0) return true;
  }
  return false;
}
/* 这张卡归哪一摊：分组条在场就用它的归法，两处认的
 * 是同一摊；不在场按卡名头与标题里的事兜底，认不出
 * 回 'other'，那张卡一直摆着。 */
function hqsplit378GroupOf(id, title) {
  try {
    if (typeof hqsplit370GroupOf === 'function') {
      return hqsplit370GroupOf(id, title);
    }
  } catch (e) {}
  var nid = String(id == null ? '' : id).trim().toLowerCase()
    .replace(/box$/, '');
  if (nid === 'depttbl' || nid === 'v365dir' ||
      nid === 'hqsplit370bar') return 'other';
  if (/^(tax|funds|fin|cash|cost)/.test(nid)) return 'fin';
  if (/^(reg|compliance|gov|law|audit)/.test(nid)) return 'reg';
  if (/^(employee|org|hr|talent|people)/.test(nid)) return 'people';
  if (/^(family|resident|wealth|life|social|marry)/.test(nid)) {
    return 'life';
  }
  if (/^(supply|inv\d|equip|utility|marketing|store|kitchen|delivery|order|causal)/.test(nid)) {
    return 'ops';
  }
  var t = String(title == null ? '' : title);
  var rules = [
    ['reg', ['食品安全', '食安', '市场监管', '监管', '合规',
      '消防', '许可证', '抽检', '巡查']],
    ['fin', ['税务', '申报', '纳税', '发票', '资金', '成本',
      '账单', '财务', '银行', '贷款', '预算', '现金', '利润']],
    ['people', ['员工', '人事', '组织', '招聘', '绩效', '编制',
      '汇报', '督导', '人才', '高管']],
    ['life', ['街坊', '居民', '家人', '家庭', '日子', '邻里',
      '个人生活']],
    ['ops', ['门店', '采购', '库存', '设备', '营销', '配送',
      '厨房', '订单', '水电', '供应商', '客流', '天气',
      '扩张', '建设', '巡店', '排队']],
  ];
  for (var i = 0; i < rules.length; i++) {
    for (var j = 0; j < rules[i][1].length; j++) {
      if (t.indexOf(rules[i][1][j]) >= 0) return rules[i][0];
    }
  }
  return 'other';
}
function _hqsplit378Children(root) {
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
function _hqsplit378TitleOf(card) {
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
function _hqsplit378IsCard(card) {
  if (!card) return false;
  var tag = String(card.tagName == null ? '' : card.tagName).toLowerCase();
  if (tag === 'script' || tag === 'style') return false;
  var id = String(card.id == null ? '' : card.id).toLowerCase();
  /* 分组条、去处目录、部门名单哪一摊都看得见，不数它
   * 们有没有事，免得红牌挂到不相干的卡上 */
  if (id === 'hqsplit370bar' || id === 'v365dir' ||
      id === 'v372hqdir' || id === 'depttbl') return false;
  if (!String(card.textContent == null ? '' : card.textContent).trim() &&
      !(card.children && card.children.length) &&
      !(card.innerHTML && String(card.innerHTML).trim())) return false;
  return true;
}
/* 每摊几张卡、其中几张有事：别的摊收着的卡照样数，
 * 这正是红牌的用处——不用点开就知道哪摊要动手。 */
function hqsplit378TodoCounts(root) {
  var todo = { all: 0, ops: 0, fin: 0, reg: 0, people: 0,
    life: 0, other: 0 };
  var cards = { all: 0, ops: 0, fin: 0, reg: 0, people: 0,
    life: 0, other: 0 };
  _hqsplit378Children(root).forEach(function (card) {
    if (!_hqsplit378IsCard(card)) return;
    var g = hqsplit378GroupOf(card.id, _hqsplit378TitleOf(card));
    if (!(g in todo) || g === 'all') g = 'other';
    cards.all += 1;
    cards[g] += 1;
    if (hqsplit378HasTodo(card.textContent)) {
      todo.all += 1;
      todo[g] += 1;
    }
  });
  return { todo: todo, cards: cards };
}
function hqsplit378BadgeText(n) {
  var v = typeof n === 'number' && isFinite(n) ? Math.floor(n) : 0;
  return v > 0 ? '⚑ 有事' + v : '';
}
/* 有事的摊按多少排，多的在前；一样多就按分组条上原
 * 先的先后。没归摊的卡有事也报，点它去「全部」里看。 */
function hqsplit378BusyGroups(counts) {
  var todo = (counts && counts.todo) || {};
  var out = [];
  _hqsplit378Groups().forEach(function (g, idx) {
    if (g.key === 'all') return;
    var n = +todo[g.key] || 0;
    if (n > 0) {
      out.push({ key: g.key, label: g.label, mark: g.mark,
        todo: n, order: idx });
    }
  });
  if ((+todo.other || 0) > 0) {
    out.push({ key: 'other', label: '没归摊的', mark: '•',
      todo: +todo.other, order: 99 });
  }
  out.sort(function (a, b) {
    return b.todo - a.todo || a.order - b.order;
  });
  return out.map(function (g) {
    return { key: g.key, label: g.label, mark: g.mark, todo: g.todo };
  });
}
function hqsplit378StatusText(counts, hint) {
  if (hint) return String(hint);
  var busy = hqsplit378BusyGroups(counts);
  if (!busy.length) {
    return '这会儿各摊都没有写着待处理、逾期这类话的卡，' +
      '照常翻看就行。';
  }
  var parts = busy.map(function (g) {
    return g.label + ' ' + g.todo + ' 张';
  });
  return '哪摊有事一眼看清：' + parts.join('、') +
    '。点一颗就只看那一摊有事要办的卡。';
}
/* 记住正在看哪一摊：只记摊位名，认不出的不记、还停
 * 在上回那摊。 */
function hqsplit378Remember(group) {
  if (_hqsplit378IsGroup(group)) _hqsplit378LastGroup = group;
  return _hqsplit378LastGroup;
}
function _hqsplit378GroupBtns(bar) {
  if (!bar || !bar.querySelectorAll) return [];
  try {
    return Array.prototype.slice.call(
      bar.querySelectorAll('[data-hqsplit370-group]'));
  } catch (e) { return []; }
}
function _hqsplit378BtnFor(bar, group) {
  var btns = _hqsplit378GroupBtns(bar);
  for (var i = 0; i < btns.length; i++) {
    var g = btns[i].getAttribute
      ? btns[i].getAttribute('data-hqsplit370-group') : '';
    if (g === group) return btns[i];
  }
  return null;
}
function _hqsplit378CurrentOf(bar) {
  var btns = _hqsplit378GroupBtns(bar);
  for (var i = 0; i < btns.length; i++) {
    if (btns[i].getAttribute &&
        btns[i].getAttribute('aria-pressed') === 'true') {
      return btns[i].getAttribute('data-hqsplit370-group') || 'all';
    }
  }
  return 'all';
}
function _hqsplit378TodoBtn(bar) {
  try {
    if (bar && bar.querySelector) {
      var b = bar.querySelector('#hqsplit375Todo');
      if (b) return b;
    }
  } catch (e) {}
  try {
    if (typeof document !== 'undefined' && document.getElementById) {
      return document.getElementById('hqsplit375Todo');
    }
  } catch (e) {}
  return null;
}
function _hqsplit378Click(el) {
  if (!el) return false;
  try {
    if (el.click) { el.click(); return true; }
  } catch (e) {}
  return false;
}
/* 一键只看本摊有事：先切到那一摊，再把找卡行的「只
 * 看有事要办的」打开（已经开着就不重复点，免得点成
 * 关掉）。没归摊的去「全部」里看。切摊会把条重摆，
 * 这一行随后由巡检补回，话先记下摆回来时接着说。 */
function hqsplit378ShowBusy(bar, group) {
  var target = group === 'other' ? 'all' : group;
  if (!_hqsplit378IsGroup(target)) {
    return { group: _hqsplit378LastGroup, switched: false,
      todoOn: false };
  }
  var btn = _hqsplit378BtnFor(bar, target);
  if (!btn) {
    return { group: _hqsplit378LastGroup, switched: false,
      todoOn: false };
  }
  var switched = _hqsplit378CurrentOf(bar) !== target;
  if (switched) _hqsplit378Click(btn);
  var todoBtn = _hqsplit378TodoBtn(bar);
  var todoOn = !!(todoBtn && todoBtn.getAttribute &&
    todoBtn.getAttribute('aria-pressed') === 'true');
  if (todoBtn && !todoOn) {
    _hqsplit378Click(todoBtn);
    todoBtn = _hqsplit378TodoBtn(bar);
    todoOn = !!(todoBtn && todoBtn.getAttribute &&
      todoBtn.getAttribute('aria-pressed') === 'true');
  }
  hqsplit378Remember(target);
  var label = target;
  _hqsplit378Groups().forEach(function (g) {
    if (g.key === target) label = g.label;
  });
  _hqsplit378Hint = '正在只看「' +
    (group === 'other' ? '没归摊的' : label) +
    '」有事要办的卡，点「看全部摊」就都回来。';
  _hqsplit378HintGroup = target;
  _hqsplit378Sig = '';
  _hqsplit378Sync(true);
  return { group: target, switched: switched, todoOn: todoOn };
}
/* 都回来：切回全部摊，「只看有事要办的」也关掉 */
function hqsplit378ShowAll(bar) {
  var btn = _hqsplit378BtnFor(bar, 'all');
  if (!btn) return false;
  if (_hqsplit378CurrentOf(bar) !== 'all') _hqsplit378Click(btn);
  var todoBtn = _hqsplit378TodoBtn(bar);
  if (todoBtn && todoBtn.getAttribute &&
      todoBtn.getAttribute('aria-pressed') === 'true') {
    _hqsplit378Click(todoBtn);
  }
  hqsplit378Remember('all');
  _hqsplit378Hint = '';
  _hqsplit378HintGroup = '';
  _hqsplit378Sig = '';
  _hqsplit378Sync(true);
  return true;
}
function _hqsplit378SyncBadges(bar, counts) {
  _hqsplit378GroupBtns(bar).forEach(function (btn) {
    var g = btn.getAttribute
      ? btn.getAttribute('data-hqsplit370-group') : '';
    var n = g === 'all' ? counts.todo.all : (+counts.todo[g] || 0);
    var text = hqsplit378BadgeText(n);
    var badges = _hqsplit378Children(btn).filter(function (c) {
      return (' ' + String(c.className || '') + ' ')
        .indexOf(' hqsplit378Badge ') >= 0;
    });
    if (!text) {
      badges.forEach(function (b) {
        if (btn.removeChild) btn.removeChild(b);
      });
      return;
    }
    var badge = badges[0];
    badges.slice(1).forEach(function (b) {
      if (btn.removeChild) btn.removeChild(b);
    });
    if (!badge) {
      if (typeof document === 'undefined' || !document.createElement) {
        return;
      }
      badge = document.createElement('span');
      badge.className = 'hqsplit378Badge';
      if (btn.appendChild) btn.appendChild(badge);
    }
    if (badge.textContent !== text) badge.textContent = text;
    if (btn.setAttribute) {
      var tip = '这一摊有 ' + n +
        ' 张卡写着待处理、逾期这类要动手的话';
      if (!btn.getAttribute || btn.getAttribute('title') !== tip) {
        btn.setAttribute('title', tip);
      }
    }
  });
}
/* 这一行摆进分组条里面常看行下面（不另占总部页一张
 * 卡的位置）；有事的摊没变就不重摆，免得正点着被抽
 * 走。红牌每次都对齐，卡上的话变了牌上的数跟着变。 */
function _hqsplit378Sync(force) {
  try {
    if (typeof document === 'undefined' || !document.getElementById ||
        !document.createElement) return false;
    var bar = document.getElementById('hqsplit370Bar');
    if (!bar || !bar.querySelectorAll) return false;
    if (!_hqsplit378GroupBtns(bar).length) return false;
    var root = bar.parentNode;
    if (!root || !root.children) return false;
    var current = _hqsplit378CurrentOf(bar);
    if (_hqsplit378Bar !== bar) {
      /* 换了一张新的总部页：还停在全部、上回看的是别
       * 的摊，就先回到上回那摊；已经回到那摊（v3.71
       * 先摆好）就不重复点。切摊会重摆条，红牌与这一
       * 行等巡检下一轮补齐。 */
      _hqsplit378Bar = bar;
      _hqsplit378Sig = '';
      if (!bar._hqsplit378Restored) {
        bar._hqsplit378Restored = true;
        if (current === 'all' && _hqsplit378LastGroup !== 'all') {
          var back = _hqsplit378BtnFor(bar, _hqsplit378LastGroup);
          if (back && _hqsplit378Click(back)) return true;
        }
      }
    }
    hqsplit378Remember(current);
    if (_hqsplit378Hint && current !== _hqsplit378HintGroup) {
      _hqsplit378Hint = '';
      _hqsplit378HintGroup = '';
    }
    var counts = hqsplit378TodoCounts(root);
    _hqsplit378SyncBadges(bar, counts);
    var row = bar.querySelector
      ? bar.querySelector('#hqsplit378Row') : null;
    if (!row) {
      row = document.createElement('div');
      row.id = 'hqsplit378Row';
      var lab = document.createElement('span');
      lab.className = 'hqsplit378Lab';
      lab.textContent = '⚑ 哪摊有事';
      row.appendChild(lab);
      var chips = document.createElement('span');
      chips.id = 'hqsplit378Chips';
      chips.className = 'hqsplit378Chips';
      row.appendChild(chips);
      var allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.id = 'hqsplit378All';
      allBtn.className = 'hqsplit378AllBtn';
      allBtn.textContent = '☰ 看全部摊';
      if (allBtn.setAttribute) {
        allBtn.setAttribute('aria-label',
          '看全部摊的卡，有事没事都摆回来');
      }
      if (allBtn.addEventListener) {
        allBtn.addEventListener('click', function () {
          hqsplit378ShowAll(bar);
        });
      }
      row.appendChild(allBtn);
      var status = document.createElement('div');
      status.id = 'hqsplit378Status';
      if (status.setAttribute) status.setAttribute('aria-live', 'polite');
      row.appendChild(status);
      if (bar.appendChild) bar.appendChild(row);
      else return false;
      force = true;
    }
    var sig = counts.todo.all + '/' + counts.todo.ops + '/' +
      counts.todo.fin + '/' + counts.todo.reg + '/' +
      counts.todo.people + '/' + counts.todo.life + '/' +
      counts.todo.other + '|' + current + '|' + _hqsplit378Hint;
    if (!force && sig === _hqsplit378Sig) return true;
    _hqsplit378Sig = sig;
    var chipsEl = null, statusEl = null;
    _hqsplit378Children(row).forEach(function (c) {
      if (c.id === 'hqsplit378Chips') chipsEl = c;
      if (c.id === 'hqsplit378Status') statusEl = c;
    });
    if (chipsEl) {
      while (chipsEl.children && chipsEl.children.length) {
        chipsEl.removeChild(chipsEl.children[0]);
      }
      hqsplit378BusyGroups(counts).forEach(function (g) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'hqsplit378Chip';
        chip.textContent = g.mark + ' ' + g.label +
          ' · 有事 ' + g.todo + ' 张';
        if (chip.setAttribute) {
          chip.setAttribute('data-hqsplit378-group', g.key);
          chip.setAttribute('aria-label',
            '只看' + g.label + '这一摊有事要办的卡');
        }
        if (chip.addEventListener) {
          chip.addEventListener('click', function () {
            hqsplit378ShowBusy(bar, g.key);
          });
        }
        chipsEl.appendChild(chip);
      });
    }
    if (statusEl) {
      statusEl.textContent = hqsplit378StatusText(
        counts, _hqsplit378Hint);
    }
    return true;
  } catch (e) { return false; }
}
function hqsplit378Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById &&
      document.getElementById('hqsplit378-style');
    var cssOk = el && el.textContent === V378HQ_CSS;
    _hqsplit378Sync(false);
    if (cssOk) return false;
    return hqsplit378Install();
  } catch (e) { return false; }
}
var _hqsplit378Watching = false;
function hqsplit378Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById &&
      document.getElementById('hqsplit378-style');
    if (old) { old.textContent = V378HQ_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'hqsplit378-style';
      el.textContent = V378HQ_CSS;
      document.head.appendChild(el);
    }
    _hqsplit378Sync(false);
    if (!_hqsplit378Watching && typeof setInterval === 'function') {
      _hqsplit378Watching = true;
      setInterval(hqsplit378Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function hqsplit378Mount() { return hqsplit378Install(); }
hqsplit378Install();
/* ================= 总部分组查看第六步结束 v3.78 ================= */
