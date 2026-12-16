/* ================= 界面深优 v3.45（sandbox/ui-deep-v345.js） =================
 * v3.42–v3.44 九张新卡深优：配送时效/街坊出行路线/集团钱账一屏/
 * 部门协调与人才梯队/市场研究与市场对增长的看法/收银结算/街坊生活圈/
 * 班组岗位/品牌声量与口碑。字阶提档、状态色提亮带字带形（形与字已在
 * 文案里，不叠 ::before 免双形）、状态签不截断、金额等宽不截、KPI
 * 放宽不折断、预览/回执结论带、触控 44 与焦点圈重申、禁用钮可读、
 * 减少动态。只动样式呈现，不改数值/存档/文案；K线终端保留参考图
 * 原样、零选择器触及（全部选择器只圈九卡根节点）。自己挂样式，
 * 重复拼入只挂一次。拼版须整文件带入（含下方根节点常量），只拼
 * ui345Install 会因缺常量在运行时报错。结构项（钱账回执 aria-live、
 * 重画后焦点恢复、禁用原因关联等）见 ~/workspace/v345-ui.md，
 * 归九个模块文件各自落地，本文件不碰那九个文件。 */
var UI345_ROOTS = [
  '#delivery342Box', '#popRoute342Card', '#finLedger342Box', '#orgPeopleCard',
  '#mktexpect-card', '#storecheckout343Box', '#popLife344Card',
  '#storecrew344Box', '#brand344-card'
];
function _ui345Sel(suffix) {
  return UI345_ROOTS.map(function (r) { return r + suffix; }).join(',');
}
var UI345_CSS = [
"/* 九卡根：长店名/长金额换行不撑破、数字等宽、锚点让开顶栏 */",
_ui345Sel('') + "{min-width:0;overflow-wrap:break-word;scroll-margin-top:70px;" +
" font-variant-numeric:tabular-nums}",
"/* 字阶：11→12、11.5→12.5（行高收至1.65，密度不丢） */",
_ui345Sel(' [style*="font-size:11.5px"]') +
"{font-size:12.5px!important;line-height:1.65}",
_ui345Sel(' [style*="font-size:11px"]') +
"{font-size:12px!important;line-height:1.6}",
"/* 12→12.5（空态/回执/净家底结论）、12.5→13（钱账行名/创始人盒题） */",
_ui345Sel(' [style*="font-size:12px"]') +
"{font-size:12.5px!important;line-height:1.65}",
_ui345Sel(' [style*="font-size:12.5px"]') +
"{font-size:13px!important;line-height:1.6}",
"/* 盒题 13→14、钱账小节 13.5→14.5、钱账卡题 16→17，与正文拉开一档 */",
_ui345Sel(' [style*="font-size:13px"]') +
"{font-size:14px!important;letter-spacing:.02em}",
'#finLedger342Box [style*="font-size:13.5px"]' +
"{font-size:14.5px!important;letter-spacing:.02em;color:#FFF3D6}",
'#finLedger342Box [style*="font-size:16px"]' +
"{font-size:17px!important;letter-spacing:.02em;color:#FFF3D6}",
"/* 说明段与街坊小字：全局 cpNote 11.5 与 <small> 同步提档 */",
_ui345Sel(' .cpNote') + "{font-size:12.5px;line-height:1.65;text-wrap:pretty}",
'#popRoute342Card small,#popLife344Card small' +
"{font-size:12.5px;line-height:1.65;color:var(--mut)}",
"",
"/* KPI：值 17→19、格子 120→168 放宽。九卡 KPI 值多是路名/时段/看法",
"   这类词而非纯金额，故不 nowrap 硬撑：整词优先、实在放不下才断，",
"   金额永不截断省略（靠换格与断行完整摆出） */",
_ui345Sel(' [style*="font-size:17px"]') +
"{font-size:19px!important;font-weight:900;letter-spacing:-.01em;line-height:1.3;" +
" overflow-wrap:break-word}",
_ui345Sel(' [style*="min-width:120px"]') +
"{flex:1 1 168px!important;min-width:168px!important}",
"/* 钱账 KPI 值 15→17（内联已 nowrap，保留）、格子 140→168 */",
'#finLedger342Box [style*="font-size:15px"]' +
"{font-size:17px!important;font-weight:900;letter-spacing:-.01em}",
'#finLedger342Box [style*="min-width:140px"]' +
"{flex:1 1 168px!important;min-width:168px!important}",
"/* 钱账逐行：行名可缩、金额 13→14.5 整笔不截、来源小字已提档 */",
'#finLedger342Box [style*="white-space:nowrap"]' +
"{white-space:nowrap;overflow:visible;text-overflow:clip}",
"",
"/* 三张门店卡（配送/收银/班组）自带 <style>：正文 13 行高放宽、",
"   说明去 opacity（压在深底上对比不足）改弱色、行内数等宽 */",
'#delivery342Box .dv342,#storecheckout343Box .storecheckout,' +
'#storecrew344Box .storecrew{font-size:13px;line-height:1.65}',
'#delivery342Box .dv342-note,#storecheckout343Box .storecheckout-note,' +
'#storecrew344Box .storecrew-note' +
"{opacity:1;color:var(--mut);font-size:12.5px;line-height:1.65;margin:5px 0}",
'#delivery342Box .dv342-line,#storecheckout343Box .storecheckout-line,' +
'#storecrew344Box .storecrew-line{font-size:13px;line-height:1.6;padding:2px 0}',
'#delivery342Box .dv342-line>span:first-child,' +
'#storecheckout343Box .storecheckout-line>span:first-child,' +
'#storecrew344Box .storecrew-line>span:first-child' +
"{min-width:0;overflow-wrap:break-word}",
'#delivery342Box .dv342-row,#storecheckout343Box .storecheckout-row,' +
'#storecrew344Box .storecrew-row{padding:10px 0}',
"/* 状态签提亮：原深绿/深黄/深红对深底仅约2.2–3.6:1 → 柔绿/亮黄/亮红",
"   约5.2–8.3:1；字与形（●▲■）已在签文里，只靠色不成立的问题不存在，",
"   再加柔底让签形完整、字不截断 */",
'#delivery342Box .dv342-pill,#storecheckout343Box .storecheckout-pill,' +
'#storecrew344Box .storecrew-pill' +
"{font-size:12.5px;font-weight:800;line-height:1.5;padding:3px 10px;" +
" white-space:nowrap;overflow:visible;text-overflow:clip;vertical-align:middle}",
'#delivery342Box .dv342-good,#storecheckout343Box .storecheckout-good,' +
'#storecrew344Box .storecrew-good' +
"{color:#3FBF7F;background:rgba(63,191,127,.14)}",
'#delivery342Box .dv342-mid,#storecheckout343Box .storecheckout-mid,' +
'#storecrew344Box .storecrew-mid' +
"{color:#FFC24D;background:rgba(255,194,77,.13)}",
'#delivery342Box .dv342-warn,#storecheckout343Box .storecheckout-warn,' +
'#storecrew344Box .storecrew-warn' +
"{color:#FF7A6B;background:rgba(255,122,107,.13)}",
"/* 街坊两卡状态签：全局 .pill 带 ellipsis 会把签字截掉，九卡内取消截断",
"   并允许换行；裸签中性化不再恒绿（日期/发薪/强弱语义多变），",
"   金签保留金色但字色提亮；形与字已在签文里，不叠 ::before */",
'#popRoute342Card .pill,#popLife344Card .pill' +
"{font-size:12.5px;font-weight:800;line-height:1.5;padding:3px 10px;" +
" white-space:normal;overflow:visible;text-overflow:clip;vertical-align:middle;" +
" background:rgba(125,195,255,.14);color:#CFE6F7;" +
" border:1px solid rgba(125,195,255,.35)}",
'#popRoute342Card .pill.gold,#popLife344Card .pill.gold' +
"{background:rgba(245,200,107,.16);color:#FFE1A1;" +
" border:1px solid rgba(245,200,107,.5)}",
"/* 来路/时段小卡：230 下限窄屏会撑卡，改弹性基宽、窄时整卡换行 */",
'#popRoute342Card [style*="min-width:230px"],' +
'#popLife344Card [style*="min-width:230px"]' +
"{flex:1 1 240px!important;min-width:min(240px,100%)!important;max-width:none!important}",
"/* 强弱条：轨道边去灰、填充最小可见宽（占比小也不消失） */",
'#popRoute342Card [aria-hidden="true"],#popLife344Card [aria-hidden="true"]' +
"{border-color:rgba(125,195,255,.35)!important}",
'#popRoute342Card [style*="background:var(--acc"],' +
'#popLife344Card [style*="background:var(--acc"]{min-width:3px}',
"",
"/* 预览结论带：三张门店卡动作预览行（直系 <b> 是来客增幅）左金边＋柔底，",
"   增幅数放大金色整笔摆；不支持 :has 的浏览器只是没带，不影响内容 */",
'#delivery342Box .dv342-line:has(>b),' +
'#storecheckout343Box .storecheckout-line:has(>b),' +
'#storecrew344Box .storecrew-line:has(>b)' +
"{border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.07);" +
" padding:8px 12px;border-radius:0 10px 10px 0;margin:6px 0;align-items:center}",
'#delivery342Box .dv342-line:has(>b)>b,' +
'#storecheckout343Box .storecheckout-line:has(>b)>b,' +
'#storecrew344Box .storecrew-line:has(>b)>b' +
"{font-size:16px;color:#FFE1A1;white-space:nowrap}",
"/* 回执带：已有金边的回执补柔底与内距；门店卡回执框同待遇；",
"   钱账回执无类名，靠其内联样式定位（结构补 role 见清单）；",
"   街坊回执为空时不占一行 */",
'#orgPeopleCard .orgpeople-msg,#mktexpect-card .mktexpect-msg,' +
'#brand344-card .brand344-msg' +
"{background:rgba(232,137,12,.07);padding:8px 12px;border-radius:0 10px 10px 0}",
'#delivery342Box .dv342-msg,#storecheckout343Box .storecheckout-msg,' +
'#storecrew344Box .storecrew-msg' +
"{font-size:12.5px;font-weight:800;color:#FFF3D6;line-height:1.65;" +
" border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.07);" +
" padding:8px 12px;border-radius:0 10px 10px 0}",
'#finLedger342Box [style*="margin-top:8px;font-size:12px"]' +
"{border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.07);" +
" padding:8px 12px;border-radius:0 10px 10px 0;color:#FFF3D6}",
'#popRoute342Card .popRoute342Msg:not(:empty),' +
'#popLife344Card .popLife344Msg:not(:empty)' +
"{display:block;font-size:12.5px;font-weight:800;color:#FFF3D6;line-height:1.65;" +
" border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.07);" +
" padding:8px 12px;border-radius:0 10px 10px 0;margin:6px 0}",
'#popRoute342Card .toolRow:has(>span:empty),' +
'#popLife344Card .toolRow:has(>span:empty){display:none}',
"/* 街坊状态结论行（正办/还没办）：结论带，扫一眼先看这句 */",
'#popRoute342Card [style*="font-size:11.5px"][style*="margin-top:6px"],' +
'#popLife344Card [style*="font-size:11.5px"][style*="margin-top:6px"]' +
"{border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.07);" +
" padding:8px 12px;border-radius:0 10px 10px 0}",
"/* 盒题字色提亮，与盒内正文分开（组织/市场/品牌三卡） */",
'#orgPeopleCard .orgpeople-title{color:#FFF3D6}',
"",
"/* 触控与表单：钮与下拉一律 44 高、字号继承卡面、长文案换行不截、",
"   下拉长中心名不撑破卡且深底可读（原生下拉不再透出浅底） */",
_ui345Sel(' button') + ',' + _ui345Sel(' select') +
"{font:inherit;font-size:13px;min-height:44px;min-width:44px;line-height:1.5;" +
" white-space:normal;touch-action:manipulation;-webkit-tap-highlight-color:transparent}",
'#orgPeopleCard select{max-width:100%;box-sizing:border-box;' +
" background:rgba(10,28,52,.88)!important;color:#EAF2FB}",
"/* 选中店钮：除金边与加粗外再加金色下沿与柔底，不只靠边框粗细 */",
'#popRoute342Card button[aria-pressed="true"],' +
'#popLife344Card button[aria-pressed="true"]' +
"{background:rgba(245,200,107,.14);color:#FFF3D6;" +
" box-shadow:inset 0 -3px 0 var(--gold,#F09A1F)}",
"/* 禁用钮：文案本身是说明（为什么办不了/何时再办），去半透明、",
"   虚线边＋弱色区分于可点钮，不靠看不清来表示禁用 */",
_ui345Sel(' button[disabled]') +
"{opacity:1!important;color:var(--mut);border-style:dashed!important;" +
" box-shadow:none!important;cursor:not-allowed}",
"/* 焦点圈重申（键盘走查九卡不丢焦点位置） */",
_ui345Sel(' button:focus-visible') + ',' + _ui345Sel(' select:focus-visible') +
"{outline:2px solid var(--gold,#F09A1F);outline-offset:2px;" +
" box-shadow:0 0 0 4px rgba(240,154,31,.22)}",
"/* 宽表防御（九卡现无表，日后加表横滚不挤爆卡） */",
_ui345Sel(' table') +
"{display:block;max-width:100%;overflow-x:auto;font-variant-numeric:tabular-nums}",
"@media(prefers-reduced-motion:reduce){",
" " + _ui345Sel(' button') + ',' + _ui345Sel(' select') +
" {transition:none!important;animation:none!important}",
" " + _ui345Sel(' button:hover') + "{transform:none!important}",
"}"
].join("\n");
var _ui345Installed = false;
function ui345Install() {
  if (_ui345Installed) return false;
  try {
    if (typeof document === 'undefined' || !document.createElement) return false;
    if (document.getElementById && document.getElementById('ui345Style')) { _ui345Installed = true; return false; }
    var style = document.createElement('style');
    style.id = 'ui345Style';
    style.textContent = UI345_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _ui345Installed = true;
  return true;
}
try { ui345Install(); } catch (e) {}
