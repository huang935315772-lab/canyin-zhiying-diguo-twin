/* ================= 界面深优 v3.41（sandbox/ui-deep-v341.js） ================= */
/* v3.38–v3.40 九张新卡深优：组织管理/两融监管/竞品舆情/组织动态/
 * 设备食安/创始人总览/组织闭环/并购整合/区域预算。字阶提档、状态签
 * 去恒绿、涨跌红提亮、预览结论带、设备食安整卡样式补齐（此前
 * es339-* 零规则裸奔）、触控 44 与焦点圈重申、禁用钮可读、长名与
 * 金额不撑破、减少动态。只动样式呈现，不改数值/存档；K线终端保留
 * 参考图原样、零选择器触及。自己挂样式，重复拼入只挂一次。
 * 另带创始人收口只读条：只读创始人总览现账摆下一步，不写账、
 * 不落键、不产生现金，金额不在条里重复摆（免得和卡上 KPI 重复）。 */
var UI341_CSS = [
"/* 九卡字阶：11→12、11.5→12.5（行高收至1.7，密度不丢） */",
'#orgPageCard [style*="font-size:11.5px"],#marginCard [style*="font-size:11px"],',
'#marginCard [style*="font-size:11.5px"],#rivalSent338Card [style*="font-size:11px"],',
'#rivalSent338Card [style*="font-size:11.5px"],#orgDynCard [style*="font-size:11.5px"],',
'#founderViewCard [style*="font-size:11px"],#founderViewCard [style*="font-size:11.5px"],',
'#orgLoopCard [style*="font-size:11.5px"],#maIntegCard [style*="font-size:11px"],',
'#maIntegCard [style*="font-size:11.5px"],#mktRegionCard [style*="font-size:11px"],',
'#mktRegionCard [style*="font-size:11.5px"]',
"{font-size:12.5px!important;line-height:1.7}",
'#marginCard [style*="font-size:11px"],#rivalSent338Card [style*="font-size:11px"],',
'#founderViewCard [style*="font-size:11px"],#maIntegCard [style*="font-size:11px"],',
'#mktRegionCard [style*="font-size:11px"]{font-size:12px!important}',
"/* 小节题 12.5→13.5、盒题 13→14，与正文拉开一档 */",
'#marginCard [style*="font-size:12.5px"],#rivalSent338Card [style*="font-size:12.5px"],',
'#founderViewCard [style*="font-size:12.5px"],#orgLoopCard [style*="font-size:12.5px"],',
'#maIntegCard [style*="font-size:12.5px"]',
"{font-size:13.5px!important;letter-spacing:.02em}",
'#orgPageCard [style*="font-size:13px"],#orgDynCard [style*="font-size:13px"],',
'#orgLoopCard [style*="font-size:13px"],#mktRegionCard [style*="font-size:13px"]',
"{font-size:14px!important;letter-spacing:.02em}",
"/* 回执句（role=status）12→12.5 加金边，与正文分开 */",
"#orgPageCard [role=status],#orgDynCard [role=status],#orgLoopCard [role=status],",
"#mktRegionCard [role=status],#equipSafe339Box [role=status]",
"{font-size:12.5px!important;line-height:1.7}",
"/* KPI：值 17→19 不折断、格子放宽防参差（金额永不截，靠换格） */",
'#marginCard [style*="font-size:17px"],#rivalSent338Card [style*="font-size:17px"],',
'#founderViewCard [style*="font-size:17px"],#maIntegCard [style*="font-size:17px"],',
'#mktRegionCard [style*="font-size:17px"]',
"{font-size:19px!important;font-weight:900;letter-spacing:-.01em;white-space:nowrap;",
" font-variant-numeric:tabular-nums}",
'#marginCard [style*="min-width:120px"],#rivalSent338Card [style*="min-width:120px"],',
'#founderViewCard [style*="min-width:120px"],#maIntegCard [style*="min-width:120px"],',
'#mktRegionCard [style*="min-width:120px"]',
"{flex:1 1 156px!important;min-width:156px!important}",
"",
"/* 状态签：竞品裸 .pill 状态多变（跟进中/已收尾），中性化不再恒绿；",
"   形已在文案里（statusMark），不再叠 ::before 免得双形 */",
"#rivalSent338Card .pill{background:rgba(125,195,255,.14);color:#CFE6F7;",
" border:1px solid rgba(125,195,255,.35)}",
"/* 设备食安裸 .pill 语义就是尚可/风险低，留柔绿但带 ● 形，",
"   与金签（★ 优秀）、mid（●）、warn（▲）靠形+字分开，不只靠色 */",
"#equipSafe339Box .pill:not(.mid):not(.warn):not(.gold):not(.blue):not(.red)",
"{background:rgba(63,191,127,.16);color:#B9F0D2;border:1px solid rgba(63,191,127,.45)}",
'#equipSafe339Box .pill:not(.mid):not(.warn):not(.gold):not(.blue):not(.red)::before',
'{content:"●";font-size:8px}',
"#maIntegCard .pill.gold{white-space:nowrap}",
"/* 涨跌红提亮（#d33 对深底约3.7:1 → #FF7A6B 约6.6:1）；形已在文案",
"   （▲▼●），不叠 ::before；绿 #1a9e54 约4.8:1 保留 */",
'#marginCard [style*="color:#d33"],#founderViewCard [style*="color:#d33"],',
'#maIntegCard [style*="color:#d33"]{color:#FF7A6B!important}',
"/* 主按钮热边：内联 var(--acc,#2e7d5b) 深绿对深底约3.3:1，提亮柔绿 */",
'#marginCard button[style*="border:2px"],#rivalSent338Card button[style*="border:2px"],',
'#founderViewCard button[style*="border:2px"],#maIntegCard button[style*="border:2px"]',
"{border-color:#3FBF7F!important}",
"",
"/* 表单：字号继承卡面（内联 fieldStyle 没给 font）、金额右对齐等宽、",
"   长公司名 select 与 min-width 输入框不撑破卡 */",
"#orgPageCard button,#marginCard button,#marginCard input,#marginCard select,",
"#rivalSent338Card button,#orgDynCard button,#orgDynCard input,#orgDynCard select,",
"#equipSafe339Box button,#founderViewCard button,#founderViewCard input,",
"#founderViewCard select,#orgLoopCard button,#orgLoopCard input,#orgLoopCard select,",
"#maIntegCard button,#mktRegionCard button,#mktRegionCard input,#mktRegionCard select",
"{font:inherit;font-size:13px;min-height:44px;touch-action:manipulation;",
" -webkit-tap-highlight-color:transparent}",
'#marginCard input[type="number"],#founderViewCard input[type="number"],',
'#mktRegionCard input[type="number"]{text-align:right;font-variant-numeric:tabular-nums}',
"#marginCard select,#orgDynCard select,#founderViewCard select,#orgLoopCard select,",
"#mktRegionCard select{max-width:100%;text-overflow:ellipsis}",
"#orgDynCard input,#orgLoopCard input,#mktRegionCard input,#marginCard input,",
"#founderViewCard input{max-width:100%;box-sizing:border-box}",
"#marginCard label,#founderViewCard label{display:inline-block;margin:2px 8px 2px 0;",
" vertical-align:top}",
"/* 预览结论带：左金边＋柔底（两融/创始人/竞品，aria-live 区原样保留） */",
"#marginCard [data-mg-buy-preview],#marginCard [data-mg-sell-preview],",
"#founderViewCard [data-fv-stake-preview],#founderViewCard [data-fv-dividend-preview],",
"#rivalSent338Card .rs338-preview",
"{border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.07);",
" padding:8px 12px!important;border-radius:0 10px 10px 0;line-height:1.7}",
"/* 禁用钮：文案本身是说明（何时再办/为什么办不了），去半透明、",
"   虚线边+弱色区分于可点钮，不靠看不清来表示禁用 */",
"#orgPageCard button[disabled],#orgDynCard button[disabled],",
"#orgLoopCard button[disabled],#maIntegCard button[disabled]",
"{opacity:1!important;color:var(--mut);border-style:dashed!important;",
" box-shadow:none!important;cursor:not-allowed}",
"/* 组织管理十页签：换行排布、选中签金色下沿+形（● 已在文案） */",
"#orgPageCard [role=tablist]{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}",
"#orgPageCard [role=tab]{margin:0!important;min-width:0}",
'#orgPageCard [role=tab][aria-selected="true"]',
"{box-shadow:inset 0 -3px 0 var(--gold,#F09A1F);color:#FFF3D6}",
"#orgPageCard .orgpage-panel{min-width:0;overflow-wrap:break-word}",
"/* 区域额度条：轨道去灰、填充提亮（超支仍绿是结构问题，见汇报） */",
'#mktRegionCard [role="img"]{background:rgba(125,195,255,.16)!important}',
'#mktRegionCard [style*="background:var(--acc"]{background:#3FBF7F!important}',
"",
"/* 设备食安整卡（此前 es339-* 零规则裸奔，仿备料/评价定版） */",
"#equipSafe339Box .es339-note{font-size:12.5px;color:var(--mut);font-weight:600;",
" line-height:1.7;margin:6px 0}",
"#equipSafe339Box .es339-msg{font-size:12.5px;font-weight:800;color:#FFF3D6;",
" line-height:1.65;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);",
" padding-left:10px}",
"#equipSafe339Box .es339-row{border-bottom:1px solid rgba(125,195,255,.18);",
" padding:8px 0}",
"#equipSafe339Box .es339-line{display:flex;justify-content:space-between;gap:12px;",
" flex-wrap:wrap;font-size:12.5px;font-weight:600;color:var(--mut);",
" line-height:1.7;padding:2px 0}",
"#equipSafe339Box .es339-line>span:first-child{min-width:0;overflow-wrap:break-word}",
"#equipSafe339Box .es339-line b{color:#EAF2FB;font-weight:800;white-space:nowrap;",
" font-variant-numeric:tabular-nums}",
"#equipSafe339Box .es339-go{min-height:44px;padding:10px 16px;margin:6px 6px 2px 0}",
"#equipSafe339Box .es339-log{margin-top:8px}",
"",
"/* 九卡共用：长名/长金额换行不撑破、按钮长文案行高、锚点让开顶栏、",
"   宽表防御（九卡现无表，日后加表横滚不挤爆卡）、焦点圈重申 */",
"#orgPageCard,#marginCard,#rivalSent338Card,#orgDynCard,#founderViewCard,",
"#orgLoopCard,#maIntegCard,#mktRegionCard",
"{min-width:0;overflow-wrap:break-word;scroll-margin-top:70px}",
"#orgPageCard button,#marginCard button,#rivalSent338Card button,#orgDynCard button,",
"#equipSafe339Box button,#founderViewCard button,#orgLoopCard button,",
"#maIntegCard button,#mktRegionCard button{line-height:1.5;white-space:normal}",
"#orgPageCard table,#marginCard table,#rivalSent338Card table,#orgDynCard table,",
"#founderViewCard table,#orgLoopCard table,#maIntegCard table,#mktRegionCard table",
"{display:block;max-width:100%;overflow-x:auto;font-variant-numeric:tabular-nums}",
"#orgPageCard button:focus-visible,#marginCard button:focus-visible,",
"#marginCard input:focus-visible,#marginCard select:focus-visible,",
"#rivalSent338Card button:focus-visible,#orgDynCard button:focus-visible,",
"#orgDynCard input:focus-visible,#orgDynCard select:focus-visible,",
"#equipSafe339Box button:focus-visible,#founderViewCard button:focus-visible,",
"#founderViewCard input:focus-visible,#founderViewCard select:focus-visible,",
"#orgLoopCard button:focus-visible,#orgLoopCard input:focus-visible,",
"#orgLoopCard select:focus-visible,#maIntegCard button:focus-visible,",
"#mktRegionCard button:focus-visible,#mktRegionCard input:focus-visible,",
"#mktRegionCard select:focus-visible",
"{outline:2px solid var(--gold,#F09A1F);outline-offset:2px;",
" box-shadow:0 0 0 4px rgba(240,154,31,.22)}",
"/* 创始人收口只读条 */",
".ui341-strip{margin-top:10px;padding:9px 12px;border:1px solid rgba(245,200,107,.35);",
" border-radius:10px;background:rgba(232,137,12,.06)}",
".ui341-strip-t{font-size:13.5px;font-weight:800;color:#FFF3D6;letter-spacing:.02em;",
" margin-bottom:4px}",
".ui341-strip-line{font-size:12.5px;font-weight:600;color:var(--mut);line-height:1.7;",
" padding:2px 0;overflow-wrap:break-word}",
".ui341-strip-line b{color:#EAF2FB;font-weight:800}",
"@media(prefers-reduced-motion:reduce){",
" #orgPageCard button,#marginCard button,#rivalSent338Card button,#orgDynCard button,",
" #equipSafe339Box button,#founderViewCard button,#orgLoopCard button,",
" #maIntegCard button,#mktRegionCard button,.ui341-strip",
" {transition:none!important;animation:none!important}",
" #orgPageCard button:hover,#marginCard button:hover,#rivalSent338Card button:hover,",
" #orgDynCard button:hover,#equipSafe339Box button:hover,",
" #founderViewCard button:hover,#orgLoopCard button:hover,",
" #maIntegCard button:hover,#mktRegionCard button:hover{transform:none!important}",
"}"
].join("\n");
var _ui341Installed = false;
function ui341Install() {
  if (_ui341Installed) return false;
  try {
    if (typeof document === 'undefined' || !document.createElement) return false;
    if (document.getElementById && document.getElementById('ui341Style')) { _ui341Installed = true; return false; }
    var style = document.createElement('style');
    style.id = 'ui341Style';
    style.textContent = UI341_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _ui341Installed = true;
  return true;
}
/* ---------- 创始人收口只读条（六大系统轮动一小步：创始人收口） ----------
 * 只读创始人总览现账：最近的日子、提醒设没设、控股与两账户分开摆。
 * 不写账、不落键、不产生现金；金额只在卡上 KPI 摆一处，条里不重复。 */
function _ui341Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function ui341FounderStripHTML(view) {
  var v = view;
  if (!v) {
    try {
      if (typeof founderViewView !== 'function') return '';
      v = founderViewView();
    } catch (e) { return ''; }
  }
  if (!v) return '';
  var next = null;
  (v.calendar || []).forEach(function (r) { if (!next && r && !r.past) next = r; });
  var dayLine = next
    ? '最近的日子：<b>' + _ui341Esc(next.kind) + ' · ' + _ui341Esc(next.title) +
      '</b>（' + _ui341Esc(next.dateTxt) +
      (next.daysLeft === 0 ? '，就是今天' : '，还有 ' + next.daysLeft + ' 天') + '）。'
    : v.listed
      ? '最近的日子：眼下没有待办的解禁与分红日子，日子清爽。'
      : '最近的日子：还没挂牌，解禁与分红的日子等挂牌后再摆，不假装已经上市。';
  var plans = v.plans || {};
  var planLine = '提醒：增减持意向提醒' + (plans.stake ? '已设' : '还没设') +
    '，分红再投资计划' + (plans.dividend ? '已设' : '还没设') +
    '。到点只是提醒，买不买卖多少仍由老板亲手拍板，不自动下单。';
  var holdLine = '控股与账户：' + _ui341Esc(v.controlTxt || '控股比例暂缺') +
    '。个人账户与集团账户分开摆，私人开销不走公司账，公司开销也不从个人账户出。';
  return '<div class="ui341-strip-t">老板收口 · 下一步只看这几件</div>' +
    '<div class="ui341-strip-line">' + dayLine + '</div>' +
    '<div class="ui341-strip-line">' + planLine + '</div>' +
    '<div class="ui341-strip-line">' + holdLine + '</div>';
}
function ui341MountFounderStrip(root) {
  try {
    var doc = root || (typeof document !== 'undefined' ? document : null);
    if (!doc || !doc.querySelector || !doc.createElement) return false;
    var card = doc.querySelector('#founderViewCard');
    if (!card || card.querySelector('.ui341-strip')) return false;
    var html = ui341FounderStripHTML();
    if (!html) return false;
    var strip = doc.createElement('div');
    strip.className = 'ui341-strip';
    strip.setAttribute('aria-label', '老板收口');
    strip.innerHTML = html;
    card.appendChild(strip);
    return true;
  } catch (e) { return false; }
}
var _ui341Watching = false;
function ui341WatchFounderStrip() {
  if (_ui341Watching) return false;
  try {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return false;
    if (!document.body) {
      if (document.addEventListener) {
        document.addEventListener('DOMContentLoaded', function () { ui341WatchFounderStrip(); });
      }
      return false;
    }
    ui341MountFounderStrip();
    var mo = new MutationObserver(function () { ui341MountFounderStrip(); });
    mo.observe(document.body, { childList: true, subtree: true });
    _ui341Watching = true;
    return true;
  } catch (e) { return false; }
}
try { ui341Install(); } catch (e) {}
try { ui341WatchFounderStrip(); } catch (e) {}
