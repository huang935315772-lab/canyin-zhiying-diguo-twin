/* ================= 地图纵深与总部分组第三步零重叠 v3.72（sandbox/ui-deep-v372.js） =================
 * 集成说明（集成组）：拼版排在 ui-deep-v371 之后；同步 twin
 * 仓库 sandbox/ 镜像再拼版。本文件自执行挂载（文件末尾
 * v372Install()，与 v3.71 同法），集成组也可显式调
 * ui372Mount()，重复调不会摆出第二份。分组条仍由
 * hqsplit370Mount 挂，本文件只在条内补小目录，条没挂上时
 * 什么都不做、不藏任何卡。
 * 一、地图纵深继续：画布色彩再进一档，舞台与主界面地图区
 *     的远景雾叠上街面暖光与四角压暗，远楼沉进雾里、近处
 *     店牌与街灯更亮；地名描边、图钉与站点牌光晕再加一层，
 *     排队角标也带一圈暖晕。雾与光不接点击，不挡拖图、
 *     点标记与地图控件；不新增瓦片请求、不贴图。
 * 二、总部分组查看第三步：分组条内加摊内小目录——一枚
 *     计数徽标写清这一摊现在摆着几张、另外几张先收着，
 *     下面一排小名牌就是眼前摆着的卡，点哪张就滑到哪张
 *     并亮一圈金边，末尾一颗「回到这一页最上面」。只看
 *     不改账：点名牌只是滑过去看，不动任何一笔钱、不改
 *     任何经营数，也不往存档里记东西；认不出分组条或
 *     总部页时什么都不做。
 * 三、零重叠加固：1280 / 1440 / 1920 三档宽度逐档钳制
 *     （右面板、底卡、抽屉、弹层四边不出界），宽表在卡
 *     内横滚，长词断行，本版新卡挂载区防溢出。
 * 纯视觉/查看层：不改经营数值、不落存档键。 */
var V372_CSS = [
  /* —— 地图纵深：画布色彩（接 v3.71 的 1.28/1.12/1.05 再进一档） —— */
  '#crMap canvas{filter:saturate(1.30) contrast(1.13) brightness(1.06)}',
  /* 远景雾叠街面暖光：上缘浅雾渐隐、下缘一层傍晚暖光、四角轻压暗 */
  '#crStage::before{content:"";position:absolute;inset:0;z-index:1;' +
    'pointer-events:none;background:' +
    'linear-gradient(180deg,rgba(226,238,248,.36) 0%,rgba(226,238,248,.15) 18%,' +
    'rgba(226,238,248,0) 38%),' +
    'linear-gradient(0deg,rgba(255,196,96,.13) 0%,rgba(255,196,96,0) 26%),' +
    'radial-gradient(120% 90% at 50% 42%,rgba(0,0,0,0) 62%,rgba(10,24,44,.16) 100%),' +
    'linear-gradient(90deg,rgba(190,216,196,.10) 0%,rgba(190,216,196,0) 16%,' +
    'rgba(168,200,224,.10) 84%,rgba(168,200,224,.16) 100%)}',
  '#center::before{content:"";position:absolute;inset:0;z-index:1;' +
    'pointer-events:none;background:' +
    'linear-gradient(180deg,rgba(226,238,248,.28) 0%,rgba(226,238,248,.11) 16%,' +
    'rgba(226,238,248,0) 34%),' +
    'linear-gradient(0deg,rgba(255,196,96,.10) 0%,rgba(255,196,96,0) 22%),' +
    'radial-gradient(120% 90% at 50% 42%,rgba(0,0,0,0) 64%,rgba(10,24,44,.13) 100%)}',
  /* 区县条与图层按钮浮在雾层之上，雾不压控件；条再长也在舞台内横滚 */
  '#districts,#mapTools{z-index:3;max-width:calc(100% - 16px);box-sizing:border-box}',
  '#districts{overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable}',
  /* —— 顶栏下旧空带清除：旧地图条不再占一整条横带。城市切换
     顶栏已有入口，旧城市条收起；区县胶囊改成浮在地图上的
     深玻璃小条，贴顶栏下沿、避开左导航，地图直接衔接顶栏。 —— */
  '#crCitySw{display:none!important}',
  '#crDistSw{position:absolute!important;top:66px;left:110px;z-index:5;' +
    'width:max-content;max-width:calc(100vw - 440px);box-sizing:border-box;' +
    'padding:6px!important;border-radius:999px;overflow-x:auto;overflow-y:hidden;' +
    'background:linear-gradient(160deg,rgba(15,28,48,.88),rgba(8,16,30,.88))!important;' +
    'border:1px solid rgba(125,195,255,.40);' +
    'box-shadow:0 8px 22px rgba(1,4,10,.45);backdrop-filter:blur(8px);' +
    '-webkit-backdrop-filter:blur(8px);scrollbar-width:none}',
  '#crDistSw button{min-height:44px;box-sizing:border-box}',
  /* 地名描边再加一圈：亮底图、绿带与水岸边上字都站得住 */
  '.cr-pin .lb{text-shadow:0 1px 2px rgba(4,12,26,.72),0 0 7px rgba(4,12,26,.48);' +
    'box-shadow:0 3px 11px rgba(4,12,26,.54),0 0 10px rgba(255,214,140,.28),' +
    'inset 0 1px 0 rgba(255,243,214,.42)}',
  '.cr-place{text-shadow:0 1px 2px rgba(4,12,26,.78),0 0 6px rgba(4,12,26,.52)}',
  '.cr-nat .nl{text-shadow:0 1px 2px rgba(4,12,26,.68),0 0 6px rgba(4,12,26,.48)}',
  /* 路灯光晕再进一层：图钉圆点双层暖晕，站点牌与小去处一层暖晕 */
  '.cr-pin .dot{box-shadow:0 0 0 3px rgba(245,200,107,.46),' +
    '0 0 16px 5px rgba(255,196,96,.50),0 0 30px 10px rgba(255,180,80,.20),' +
    '0 6px 14px rgba(6,18,34,.55)}',
  '.cr-pin .bdg{box-shadow:0 1px 4px rgba(10,24,44,.40),' +
    '0 0 9px rgba(255,196,96,.45),inset 0 1px 0 rgba(255,255,255,.45)}',
  '.cr-poi{box-shadow:0 1px 4px rgba(10,24,44,.40),0 0 10px rgba(255,214,140,.40),' +
    'inset 0 1px 0 rgba(255,255,255,.5)}',
  '.cr-station .nm{box-shadow:0 1px 4px rgba(10,24,44,.40),' +
    '0 0 11px rgba(140,190,235,.45)}',
  /* 地图控件四边钳制复核：署名与缩放钮不溢出舞台 */
  '#crStage .maplibregl-ctrl-attrib{max-width:calc(100% - 16px);' +
    'box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#crStage .maplibregl-ctrl-bottom-right{right:8px;bottom:8px;max-width:calc(100% - 16px)}',
  '#crStage .maplibregl-ctrl-group button{width:36px;height:36px}',
  /* —— 总部摊内小目录：占满条内一行，名牌换行不横溢 —— */
  '#v372HqDir{flex:1 1 100%;max-width:100%;min-width:0;box-sizing:border-box;' +
    'display:flex;flex-wrap:wrap;gap:6px;align-items:center;' +
    'border-top:1px solid rgba(216,178,106,.35);padding-top:8px}',
  '#v372HqBadge{flex:1 1 100%;max-width:100%;box-sizing:border-box;' +
    'font-size:12.5px;line-height:1.6;color:#E8C87E;overflow-wrap:anywhere}',
  '.v372HqChip,#v372HqTop{min-height:44px;max-width:100%;box-sizing:border-box;' +
    'padding:6px 12px;border-radius:999px;cursor:pointer;' +
    'font-size:12.5px;font-weight:700;line-height:1.35;text-align:center;' +
    'white-space:normal;overflow-wrap:anywhere;' +
    'border:1px solid rgba(216,178,106,.55);' +
    'background:rgba(20,36,44,.55);color:#F3EAD8}',
  '#v372HqTop{border-color:rgba(245,200,107,.9);color:#E8C87E}',
  /* —— 本版新卡挂载区防溢出：宽表卡内横滚、长词断行、按钮不超容器 —— */
  '#sheetBody [id$="372Box"]{max-width:100%;min-width:0;box-sizing:border-box;' +
    'overflow-x:hidden;overflow-wrap:anywhere}',
  '#sheetBody [id$="372Box"] table{display:block;max-width:100%;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;' +
    'scrollbar-gutter:stable;font-variant-numeric:tabular-nums}',
  '#sheetBody [id$="372Box"] td,#sheetBody [id$="372Box"] th{' +
    'overflow-wrap:anywhere}',
  '#sheetBody [id$="372Box"] button{max-width:100%;min-height:44px;' +
    'box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}',
  '#sheetBody [id$="372Box"] input,#sheetBody [id$="372Box"] select{' +
    'max-width:100%;box-sizing:border-box;min-width:0}',
  '#sheetBody [id$="372Box"] img,#sheetBody [id$="372Box"] svg{' +
    'max-width:100%;height:auto}',
  /* —— 宽表与长词：表在自己的框里横滚，话再长也断行不撑宽 —— */
  '#sheetBody .tblWrap,#cityPanel .tblWrap{max-width:100%;box-sizing:border-box;' +
    'overflow-x:auto;overflow-y:hidden;scrollbar-gutter:stable}',
  '#sheetBody table,#cityPanel table{max-width:100%;box-sizing:border-box}',
  '#sheetBody td,#sheetBody th,#cityPanel td,#cityPanel th{' +
    'overflow-wrap:anywhere;word-break:break-word}',
  '#sheetBody p,#sheetBody li,#sheetBody label{overflow-wrap:anywhere}',
  /* —— 抽屉与弹层四边钳制复核 —— */
  '#sheetWrap{padding:16px;box-sizing:border-box}',
  '#sheet{max-width:min(1120px,calc(100vw - 32px));' +
    'max-height:calc(100dvh - 32px);box-sizing:border-box}',
  '#sheetBody{max-width:100%;min-width:0;box-sizing:border-box;overflow-x:hidden}',
  '#crSheet{max-width:calc(100% - 20px);max-height:calc(100% - 24px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box;scrollbar-gutter:stable}',
  '#toast{max-width:calc(100vw - 32px);box-sizing:border-box;overflow-wrap:anywhere}',
  '#popBox{max-width:100%;box-sizing:border-box;min-width:0;overflow-wrap:anywhere}',
  /* —— 1280 窄宽：右面板、底卡与抽屉不横溢 —— */
  '@media (min-width:961px) and (max-width:1280px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;box-sizing:border-box;overflow-x:hidden;min-width:0}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:calc(100vw - 24px);max-height:calc(100dvh - 24px)}' +
    '#sheetWrap{padding:12px}}',
  /* —— 1440 中宽：底卡四列都留得住，抽屉四边留边 —— */
  '@media (min-width:1281px) and (max-width:1440px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;box-sizing:border-box;overflow-x:hidden;min-width:0}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:min(1120px,calc(100vw - 40px));' +
    'max-height:calc(100dvh - 40px)}}',
  /* —— 1920 宽屏：内容不被拉出界，弹层仍四边留边 —— */
  '@media (min-width:1441px) and (max-width:1920px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#cityPanel{max-width:100%;box-sizing:border-box;overflow-x:hidden;min-width:0}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0}' +
    '#bottom .bcard,#bottom #oppCard{min-width:0;max-width:100%;box-sizing:border-box}' +
    '#sheet{max-width:min(1120px,calc(100vw - 48px));' +
    'max-height:calc(100dvh - 48px)}' +
    '#toast{max-width:min(560px,calc(100vw - 48px))}}',
  '@media (min-width:1921px){' +
    '#twin{max-width:100vw;box-sizing:border-box}' +
    '#bottom{max-width:100%;box-sizing:border-box;min-width:0}' +
    '#sheet{max-width:min(1120px,calc(100vw - 64px));' +
    'max-height:calc(100dvh - 64px)}}',
  /* 减少动态：雾层不渐变、小目录不平滑滚 */
  '@media (prefers-reduced-motion: reduce){' +
    '#crAtmo,#crFog,#toast{transition:none!important}' +
    '.cr-pin .bdg.queue{animation:none!important}' +
    '#hqsplit370Bar,#sheetBody{scroll-behavior:auto}}',
].join('\n');
/* 每一摊叫什么：与分组条按钮上的话一致，只说游戏世界里的事 */
var V372_HQ_LABELS = {
  all: '全部', ops: '经营门店', fin: '财务税务',
  reg: '合规监管', people: '人事组织', life: '街坊生活',
};
var _V372_DIR_MAX = 24;
function _v372Children(root) {
  if (!root) return [];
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
function _v372TitleOf(card) {
  try {
    if (card.querySelector) {
      var h = card.querySelector('h4');
      if (h && h.textContent && String(h.textContent).trim()) {
        return String(h.textContent).trim();
      }
    }
  } catch (e) {}
  if (card.dataset && card.dataset.title) return String(card.dataset.title);
  try {
    if (card.getAttribute) {
      var dt = card.getAttribute('data-title');
      if (dt) return String(dt);
    }
  } catch (e) {}
  var txt = String(card.textContent == null ? '' : card.textContent);
  var first = txt.split('\n')[0].trim();
  return first ? first.slice(0, 40) : '这一张卡';
}
function _v372IsEmpty(card) {
  if (String(card.textContent == null ? '' : card.textContent).trim()) {
    return false;
  }
  if (card.children && card.children.length) return false;
  if (card.innerHTML && String(card.innerHTML).trim()) return false;
  return true;
}
/* 总部页上的卡分两堆：眼前摆着的、先收着的。分组条自己
 * 与空盒子不算卡；只数只看，从不摆弄卡的显隐。 */
function _v372Cards(root) {
  var shown = [], tucked = 0;
  _v372Children(root).forEach(function (card) {
    var tag = String(card.tagName == null ? '' : card.tagName).toLowerCase();
    if (tag === 'script' || tag === 'style') return;
    /* 去处条与分组条都不是卡，不计数——与分组条按钮上的
     * 张数说同一个数（v3.73 深查修正：原先把去处条也算
     * 进去，「全部 60 张」与「一共 61 张」对不上） */
    if (card.id === 'hqsplit370Bar' || card.id === 'v372HqDir' ||
        card.id === 'v365Dir') return;
    if (_v372IsEmpty(card)) return;
    if (card.style && card.style.display === 'none') { tucked += 1; return; }
    shown.push({ card: card, title: _v372TitleOf(card) });
  });
  return { shown: shown, tucked: tucked };
}
function v372HqTitles(root) {
  return _v372Cards(root).shown.map(function (it) { return it.title; });
}
function v372HqBadgeText(group, shown, tucked) {
  var label = V372_HQ_LABELS[group] || V372_HQ_LABELS.all;
  var txt = group === 'all' || !V372_HQ_LABELS[group]
    ? '全部都摆着，一共 ' + shown + ' 张，点下面哪张就滑到哪张看。'
    : '「' + label + '」这一摊现在摆着 ' + shown +
      ' 张，点下面哪张就滑到哪张看。';
  if (tucked > 0) {
    txt += '另外 ' + tucked + ' 张先收着，点上面那一摊就回来。';
  }
  return txt;
}
function _v372GroupOf(bar) {
  try {
    if (bar && bar.querySelector) {
      var on = bar.querySelector('[data-hqsplit370-group][aria-pressed="true"]');
      if (on && on.getAttribute) {
        return on.getAttribute('data-hqsplit370-group') || 'all';
      }
    }
  } catch (e) {}
  return 'all';
}
/* 点名牌滑到那张卡并亮一圈金边，过一会儿自己收掉；
 * 滑不动也不报错，卡还好好摆在那儿。 */
function _v372Jump(card) {
  try {
    if (card.scrollIntoView) {
      try { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      catch (e) { card.scrollIntoView(); }
    }
    if (card.style) {
      var prev = card.style.outline || '';
      card.style.outline = '2px solid rgba(245,200,107,.95)';
      card.style.outlineOffset = '2px';
      if (typeof setTimeout === 'function') {
        setTimeout(function () {
          try {
            card.style.outline = prev;
            card.style.outlineOffset = '';
          } catch (e) {}
        }, 1400);
      }
    }
    return true;
  } catch (e) { return false; }
}
/* 回到这一页最上面：先把总部页滚回顶，再把分组条带回眼前 */
function _v372Top(bar) {
  try {
    var body = typeof document !== 'undefined' && document.getElementById
      ? document.getElementById('sheetBody') : null;
    if (body) {
      if (body.scrollTo) {
        try { body.scrollTo({ top: 0, behavior: 'smooth' }); }
        catch (e) { body.scrollTop = 0; }
      } else { body.scrollTop = 0; }
    }
    if (bar && bar.scrollIntoView) {
      try { bar.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      catch (e) { bar.scrollIntoView(); }
    }
    return true;
  } catch (e) { return false; }
}
/* 小目录摆进分组条里面（不另占总部页一张卡的位置）；
 * 眼前摆着的卡没变就不重画，免得正点的名牌被抽走。 */
function _v372HqDirSync(bar, root) {
  try {
    if (!bar || !root || typeof document === 'undefined' ||
        !document.createElement) return false;
    var got = _v372Cards(root);
    var group = _v372GroupOf(bar);
    var sig = group + '|' + got.tucked + '|' +
      got.shown.map(function (it) { return it.title; }).join('');
    var dir = bar.querySelector ? bar.querySelector('#v372HqDir') : null;
    if (dir && dir._v372Sig === sig) return true;
    if (!dir) {
      dir = document.createElement('div');
      dir.id = 'v372HqDir';
      if (bar.appendChild) bar.appendChild(dir);
      else return false;
    }
    while (dir.firstChild && dir.removeChild) {
      dir.removeChild(dir.firstChild);
    }
    dir._v372Sig = sig;
    var badge = document.createElement('div');
    badge.id = 'v372HqBadge';
    badge.textContent = v372HqBadgeText(group, got.shown.length, got.tucked);
    dir.appendChild(badge);
    got.shown.slice(0, _V372_DIR_MAX).forEach(function (it) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'v372HqChip';
      chip.textContent = it.title.length > 18
        ? it.title.slice(0, 18) + '…' : it.title;
      if (chip.setAttribute) {
        chip.setAttribute('aria-label', '滑到「' + it.title + '」这张卡看');
      }
      if (chip.addEventListener) {
        chip.addEventListener('click', function () { _v372Jump(it.card); });
      }
      dir.appendChild(chip);
    });
    if (got.shown.length > _V372_DIR_MAX) {
      var more = document.createElement('span');
      more.className = 'v372HqChip';
      more.textContent = '还有 ' + (got.shown.length - _V372_DIR_MAX) +
        ' 张，往下翻着看';
      dir.appendChild(more);
    }
    var top = document.createElement('button');
    top.type = 'button';
    top.id = 'v372HqTop';
    top.textContent = '↑ 回到这一页最上面';
    if (top.addEventListener) {
      top.addEventListener('click', function () { _v372Top(bar); });
    }
    dir.appendChild(top);
    return true;
  } catch (e) { return false; }
}
/* 分组条守卫：认不出条、按钮或总部页就什么都不做、不藏卡。
 * 点哪一摊，条内重画后冒泡到这里，小目录当场跟着换；
 * 巡检也会补回被重画冲掉的小目录。 */
function v372HqWatch() {
  try {
    if (typeof document === 'undefined' || !document.getElementById) {
      return false;
    }
    var bar = document.getElementById('hqsplit370Bar');
    if (!bar || !bar.querySelectorAll) return false;
    var btns = bar.querySelectorAll('[data-hqsplit370-group]');
    if (!btns || !btns.length) return false;
    var root = bar.parentNode;
    if (!root || !root.children) return false;
    if (!bar._v372Armed) {
      bar._v372Armed = true;
      if (bar.addEventListener) {
        bar.addEventListener('click', function (ev) {
          try {
            var t = ev && ev.target;
            var g = t && t.getAttribute
              ? t.getAttribute('data-hqsplit370-group') : '';
            if (g) _v372HqDirSync(bar, root);
          } catch (e) {}
        });
      }
    }
    return _v372HqDirSync(bar, root);
  } catch (e) { return false; }
}
function v372Guard() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var el = document.getElementById && document.getElementById('v372-style');
    var cssOk = el && el.textContent === V372_CSS;
    v372HqWatch();
    if (cssOk) return false;
    return v372Install();
  } catch (e) { return false; }
}
var _v372Watching = false;
function v372Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v372-style');
    if (old) { old.textContent = V372_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v372-style';
      el.textContent = V372_CSS;
      document.head.appendChild(el);
    }
    v372HqWatch();
    if (!_v372Watching && typeof setInterval === 'function') {
      _v372Watching = true;
      setInterval(v372Guard, 1500);
    }
    return true;
  } catch (e) { return false; }
}
/* 集成组显式挂载口：与自执行同一件事，重复调不重摆 */
function ui372Mount() { return v372Install(); }
v372Install();
/* ================= 地图纵深与总部分组第三步零重叠结束 v3.72 ================= */
