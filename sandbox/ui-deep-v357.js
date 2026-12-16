/* ================= 界面深优 v3.57（sandbox/ui-deep-v357.js） =================
 * 全页面统一沉浸式设计语言：江夜深蓝+墨绿+黄铜金，地图为
 * 主角，顶栏左导航玻璃品牌感，老板视角数据层次，卡片分层
 * 微动效。三套体系分开（企业经营/专业金融/沉浸场景）品牌
 * 质感统一。只动样式，不改业务逻辑数值存档。 */
var UI357_ROOTS = ['#personal355Box', '#supply356Box', '#romance356Box',
  '.personal355-card', '.supply356-card', '.romance356-card'];
function _ui357Sel(suffix) {
  return UI357_ROOTS.map(function (r) { return r + suffix; }).join(',');
}
var UI357_CSS = [
  /* —— 全局氛围：明快高级、柔和光影、地图成主角 —— */
  ':root{--ink:#17324A;--mut:#5B7186;--line:rgba(23,90,80,.20);--gold:#E8890C;--gold2:#A86A12;--cyan:#0E7C86}',
  'body{color:#17324A!important}',
  'body{background:radial-gradient(1200px 700px at 75% -10%,rgba(255,214,150,.75),transparent 60%),' +
    'radial-gradient(900px 650px at 5% 110%,rgba(150,225,205,.65),transparent 55%),' +
    'linear-gradient(160deg,#FDF6E9,#EFF7F2 52%,#E8F1F7)!important}',
  '#center canvas{filter:saturate(1.22) contrast(1.03) brightness(1.10)}',
  '#center{box-shadow:inset 0 0 90px rgba(255,190,90,.18)}',
  /* —— 玻璃质感统一 —— */
  '.glass{background:linear-gradient(165deg,rgba(255,253,248,.92),rgba(248,252,249,.88) 60%,rgba(238,248,243,.90))!important;color:#17324A;' +
    'border:1px solid rgba(232,137,12,.30)!important;border-radius:16px!important;' +
    'backdrop-filter:blur(14px) saturate(1.25);-webkit-backdrop-filter:blur(14px) saturate(1.25);' +
    'box-shadow:0 14px 34px rgba(80,110,90,.18),inset 0 1px 0 rgba(255,255,255,.9)}',
  /* —— 顶栏：品牌+老板三数 —— */
  '#top{border-bottom:2px solid rgba(240,154,31,.45)!important}',
  '#top .brand .bt{font-size:21px;letter-spacing:3px;color:#8A5A10;' +
    'text-shadow:0 2px 14px rgba(240,154,31,.45)}',
  '#top .tstat{background:linear-gradient(160deg,rgba(255,196,86,.38),rgba(255,255,255,.75));' +
    'border:1px solid rgba(240,190,110,.35);border-radius:12px;padding:5px 14px;' +
    'transition:transform .18s ease,box-shadow .18s ease}',
  '#top .tstat:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(240,154,31,.25)}',
  '#top .tstat .v{font-size:20px;font-weight:900;color:#17324A;letter-spacing:.5px}',
  '#top .tbtn{border-radius:11px;transition:all .18s ease}',
  '#top .tbtn:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(95,194,247,.3)}',
  /* —— 左导航 —— */
  '#rail button{border-radius:12px;transition:all .18s ease}',
  '#rail button:hover{background:rgba(95,194,247,.12);transform:translateX(2px)}',
  '#rail button.on{background:linear-gradient(90deg,rgba(240,154,31,.30),rgba(240,154,31,.06))!important;' +
    'box-shadow:inset 3px 0 0 var(--gold),0 6px 18px rgba(240,154,31,.22)}',
  /* —— 卡片分层与标题 —— */
  '.miniCard,.revCard,.kpiS{border-radius:14px;transition:transform .18s ease,box-shadow .18s ease}',
  '.miniCard:hover,.revCard:hover{transform:translateY(-2px);' +
    'box-shadow:0 16px 36px rgba(80,110,90,.25),0 0 0 1px rgba(240,190,110,.35)}',
  '.miniCard h4{font-size:14px;letter-spacing:1px;color:#8A5A10;' +
    'border-bottom:1px solid rgba(240,190,110,.25);padding-bottom:7px}',
  '.kpiS .v,.kpi3 .v{color:#17324A;text-shadow:0 2px 10px rgba(240,154,31,.3)}',
  '.kpiRow .kpiS:first-child{background:linear-gradient(160deg,rgba(255,196,86,.45),rgba(255,253,248,.95))!important}',
  /* —— 按钮/标签/表格（企业经营体系） —— */
  '.actBtn{border-radius:11px!important;transition:all .16s ease;font-weight:800}',
  '.actBtn:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(240,154,31,.28)}',
  '.actBtn:active{transform:translateY(0) scale(.98)}',
  '.pill{border-radius:999px;padding:2px 10px;font-weight:800}',
  'table.tbl th{color:#8A5A10;letter-spacing:.5px;border-bottom:2px solid rgba(240,154,31,.4)}',
  'table.tbl tr:hover td{background:rgba(95,194,247,.07)}',
  /* —— 抽屉页（各部门/财务/组织/营销/供应链/社交/机构） —— */
  '#sheet{border-left:2px solid rgba(240,154,31,.4)}',
  '#sheet .sh{background:linear-gradient(90deg,rgba(255,196,86,.35),rgba(190,235,215,.45))!important}',
  '#sheet .sh .st,#sheet h2{letter-spacing:1.5px;color:#FFE9BC}',
  /* —— 待办/排名层次 —— */
  '.todoRow{border-radius:10px;padding:7px 10px;transition:background .16s ease}',
  '.todoRow:hover{background:rgba(240,154,31,.10)}',
  '#ticker{border-top:1px solid rgba(240,190,110,.3)}',
  '#districts button,#mapTools button{border-radius:11px;transition:all .16s ease}',
  '#districts button:hover,#mapTools button:hover{border-color:var(--gold2);color:#FFE9BC}',
  '#mapTools button.on{background:linear-gradient(160deg,rgba(240,154,31,.35),rgba(240,154,31,.12))}',
  /* —— 滚动条 —— */
  '::-webkit-scrollbar{width:9px;height:9px}',
  '::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(240,154,31,.55),rgba(95,194,247,.4));border-radius:99px}',
  '::-webkit-scrollbar-track{background:rgba(240,246,240,.8)}',
  /* —— v3.54-56 新卡 —— */
  _ui357Sel('') + '{min-width:0;overflow-wrap:break-word;font-variant-numeric:tabular-nums}',
  _ui357Sel(' [style*="font-size:12px"]') + '{font-size:12.5px!important;line-height:1.65}',
  _ui357Sel(' [style*="opacity:.75"]') + ',' + _ui357Sel(' [style*="opacity:.85"]') +
    '{opacity:1!important;color:var(--mut)}',
  _ui357Sel(' button') + '{font:inherit;min-height:44px;min-width:44px;line-height:1.5;' +
    'white-space:normal;touch-action:manipulation}',
  'button:focus-visible{outline:2px solid var(--gold,#F09A1F);outline-offset:2px;' +
    'box-shadow:0 0 0 4px rgba(240,154,31,.22)}',
  _ui357Sel(' button[disabled]') +
    '{opacity:1!important;color:var(--mut);border-style:dashed!important;cursor:not-allowed}',
  '#sheet{background:linear-gradient(170deg,#FFFDF8,#F2F8F3)!important;color:#17324A}',
  '.miniCard,.revCard,.kpiS,.kpi3{background:linear-gradient(165deg,rgba(255,255,255,.94),rgba(246,250,246,.9))!important;color:#17324A}',
  '.kvR{color:#41586C;border-bottom-color:rgba(23,90,80,.12)}',
  '#rail button{color:#33506A}#rail button.on{color:#7A4D08!important}',
  '.tbtn,.tkBtn,.spd button{background:rgba(255,255,255,.85)!important;color:#33506A!important}',
  'table.tbl td{color:#33506A}',
  '#districts button,#mapTools button{background:rgba(255,255,255,.92)!important;color:#33506A!important;border-color:rgba(232,137,12,.35)!important}',
  '#districts button.on,#mapTools button.on{background:linear-gradient(160deg,#FFC456,#F09A1F)!important;color:#fff!important}',
  '#cityPanel,#cityPanel *,#sheet,#sheet *,.bcard,.bcard *{color:#33506A!important}',
  '#cityPanel h3,#sheet h2,#sheet h3,.bcard h3,#cityPanel .cn{color:#8A5A10!important}',
  '#cityPanel .v,.bcard .v,#sheet .v{color:#17324A!important}',
  '#top .tchip,#top .tchip *{color:#5B7186!important}',
  '.actBtn{color:#7A4D08!important;background:linear-gradient(160deg,rgba(255,196,86,.35),rgba(255,255,255,.9))!important;border:1px solid rgba(232,137,12,.45)!important}',
  '.actBtn.blue{color:#0E5A66!important;background:linear-gradient(160deg,rgba(150,225,205,.45),rgba(255,255,255,.9))!important}',
  '.actBtn.red{color:#9C2B1B!important;background:linear-gradient(160deg,rgba(255,180,160,.45),rgba(255,255,255,.9))!important}',
  '@media (prefers-reduced-motion: reduce){*{transition:none!important;animation:none!important}}',
].join('\n');
function ui357Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    if (document.getElementById && document.getElementById('ui357-style')) return true;
    var el = document.createElement('style');
    el.id = 'ui357-style';
    el.textContent = UI357_CSS;
    document.head.appendChild(el);
    return true;
  } catch (e) { return false; }
}
ui357Install();
/* ================= 界面深优结束 v3.57 ================= */
