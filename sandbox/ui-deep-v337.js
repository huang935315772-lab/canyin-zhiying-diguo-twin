/* ================= 界面深优 v3.37（sandbox/ui-deep-v337.js） =================
 * v3.34–v3.36 九张新卡：备料/评价两卡样式补齐、七卡字阶提档、状态签
 * 中性化带形、涨跌提亮带形、预览结论带；主壳小字重申、ticker 行高
 * 与 44px 钮对齐、details 摘要统一。只动样式呈现，不改数值/存档；
 * K线终端保留原样、零选择器触及。自己挂样式，重复拼入只挂一次。 */
var UI337_CSS = [
"/* 七卡字阶提档：11→12、11.5→12.5（KPI 17 与小节 12.5 不在此列） */",
'#orderBookCard [style*="font-size:11.5px"],#couponCard [style*="font-size:11px"],',
'#couponCard [style*="font-size:11.5px"],#fundCard [style*="font-size:11px"],',
'#fundCard [style*="font-size:11.5px"],#popNearCard [style*="font-size:11px"],',
'#popNearCard [style*="font-size:11.5px"],#orgStaffCard [style*="font-size:11.5px"],',
'#takeoverCard [style*="font-size:11px"],#takeoverCard [style*="font-size:11.5px"],',
'#memberDeep336Card [style*="font-size:11px"],#memberDeep336Card [style*="font-size:11.5px"]',
"{font-size:12.5px!important;line-height:1.65}",
"/* KPI：值 17→19 不折断、格子放宽防参差（金额永不截） */",
'#couponCard [style*="font-size:17px"],#fundCard [style*="font-size:17px"],',
'#popNearCard [style*="font-size:17px"],#takeoverCard [style*="font-size:17px"],',
'#memberDeep336Card [style*="font-size:17px"]',
"{font-size:19px!important;font-weight:900;letter-spacing:-.01em;white-space:nowrap}",
'#couponCard [style*="min-width:120px"],#fundCard [style*="min-width:120px"],',
'#popNearCard [style*="min-width:120px"],#takeoverCard [style*="min-width:120px"],',
'#memberDeep336Card [style*="min-width:120px"]',
"{flex:1 1 156px!important;min-width:156px!important}",
"/* 状态签中性化：裸 .pill 不再恒绿，带 ● 形；结构映射五档后删本段对应行 */",
"#couponCard .pill,#fundCard .pill,#popNearCard .pill,#memberDeep336Card .pill",
"{background:rgba(125,195,255,.14);color:#CFE6F7;border:1px solid rgba(125,195,255,.35)}",
"#couponCard .pill::before,#fundCard .pill::before,#popNearCard .pill::before,",
'#memberDeep336Card .pill::before{content:"●";font-size:8px}',
"/* 涨跌带形＋红提亮（#d33 对深底约3.97:1 → #FF7A6B 约5.9:1；绿 #1a9e54 保留加形） */",
'#orderBookCard [style*="color:#d33"],#fundCard [style*="color:#d33"],',
'#takeoverCard [style*="color:#d33"]{color:#FF7A6B!important}',
'#fundCard [style*="color:#d33"]::before,#takeoverCard [style*="color:#d33"]::before{content:"▲ "}',
'#fundCard [style*="color:#1a9e54"]::before,#takeoverCard [style*="color:#1a9e54"]::before{content:"▼ "}',
"/* 盘口五档价只提亮不加形（每档加形是噪音），涨跌%与八路 stance 由结构加形 */",
"/* 表单：金额/股数框右对齐等宽；长 select 不撑破卡 */",
'#orderBookCard input[type="number"],#couponCard input[type="number"],',
'#fundCard input[type="number"],#takeoverCard input[type="number"],',
'#memberDeep336Card input[type="number"]{text-align:right;font-variant-numeric:tabular-nums}',
"#orderBookCard select,#takeoverCard select,#couponCard select,",
"#fundCard select,#memberDeep336Card select{max-width:100%}",
"/* 预览段结论带：左金边＋柔底，关键数靠结构加形 */",
"#couponCard [data-cpn-preview],#fundCard [data-fund-preview],",
"#takeoverCard [data-tk-block-preview],#takeoverCard [data-tk-offer-preview],",
"#memberDeep336Card [data-md336-preview]",
"{border-left:3px solid var(--gold,#F09A1F);background:rgba(232,137,12,.07);",
" padding:8px 12px;border-radius:0 10px 10px 0;line-height:1.7}",
"/* 基金禁用赎回钮去 opacity（文案说明归结构） */",
"#fundCard button[disabled]{opacity:1!important;color:var(--mut)}",
"",
"/* 备料＋评价两卡全套（此前零规则裸奔，仿厨房定版、两卡共用一套） */",
"#orderInv334Box .oi334-note,#orderReview336Box .or336-note",
"{font-size:12.5px;color:var(--mut);font-weight:600;line-height:1.65;margin:6px 0}",
"#orderInv334Box .oi334-msg,#orderReview336Box .or336-msg",
"{font-size:12.5px;font-weight:800;color:#FFF3D6;line-height:1.6;margin:6px 0;",
" border-left:3px solid var(--gold,#F09A1F);padding-left:10px}",
"#orderInv334Box .oi334-row,#orderReview336Box .or336-row",
"{border-bottom:1px solid rgba(125,195,255,.18);padding:8px 0}",
"#orderInv334Box .oi334-line,#orderReview336Box .or336-line",
"{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;",
" font-size:12.5px;font-weight:600;color:var(--mut);line-height:1.65;padding:2px 0}",
"#orderInv334Box .oi334-line b,#orderReview336Box .or336-line b",
"{color:#EAF2FB;font-weight:800;white-space:nowrap}",
"#orderInv334Box .oi334-bar,#orderReview336Box .or336-bar{margin:4px 0 8px}",
"/* 备料条：轨道去浅米色、吃紧条纹化不只靠色、够用提亮柔绿 */",
"#orderInv334Box .oi334-bar{background:rgba(125,195,255,.16)!important}",
'#orderInv334Box .oi334-bar i[style*="#b23a2e"]',
"{background:repeating-linear-gradient(45deg,#E5484D 0 6px,#8F2B23 6px 12px)!important}",
'#orderInv334Box .oi334-bar i[style*="#4a7c59"]{background:#3FBF7F!important}',
"/* 评价三段条：提亮明快＋差评条纹＋段间分隔 */",
'#orderReview336Box .or336-bar i[style*="#4a7c59"]{background:#3FBF7F!important}',
'#orderReview336Box .or336-bar i[style*="#d9a441"]{background:#F5C86B!important}',
'#orderReview336Box .or336-bar i[style*="#b23a2e"]',
"{background:repeating-linear-gradient(45deg,#E5484D 0 6px,#8F2B23 6px 12px)!important}",
"#orderReview336Box .or336-bar i+i{border-left:1px solid rgba(8,17,32,.65)}",
"#orderInv334Box .oi334-go,#orderReview336Box .or336-go",
"{min-height:44px;padding:10px 16px;margin-top:8px}",
"#orderInv334Box .oi334-detail,#orderReview336Box .or336-detail",
"{margin-top:10px;padding:8px 12px;border:1px solid rgba(245,200,107,.35);",
" border-radius:10px;background:rgba(232,137,12,.06)}",
"#orderInv334Box .oi334-log,#orderReview336Box .or336-log{margin-top:8px}",
"",
"/* 主壳批量（覆盖式追加；小字以高特异性重申，防壳层终值盖回） */",
"#top .brand .bs{font-size:10px}",
"#top .tstat .l{font-size:11px}",
"#rail button .sub{font-size:10.5px}",
".kpi3 .d{font-size:11.5px}",
".todoRow .tg{font-size:11.5px}",
"@media(min-width:961px) and (max-width:1280px){#top .brand .bs{display:none}}",
"/* ticker 行高与 44px 钮对齐：底卡让 20px（.bcard 已可滚）；只在桌面档，",
"   不盖手机横屏行高 */",
"@media(min-width:961px){#twin{grid-template-rows:58px 1fr 152px 52px}}",
"#toast{transition:opacity .45s,transform .45s}",
"#toast button{min-height:44px}",
"/* details summary 统一（结构折叠落地后生效，先挂无害） */",
".miniCard details>summary{min-height:44px;display:flex;align-items:center;gap:8px;",
" cursor:pointer;font-size:13px;font-weight:800;color:#FFF3D6;list-style:none}",
".miniCard details>summary::-webkit-details-marker{display:none}",
'.miniCard details>summary::before{content:"▸";color:var(--gold,#F09A1F)}',
'.miniCard details[open]>summary::before{content:"▾"}',
"@media(prefers-reduced-motion:reduce){",
" .miniCard details>summary{transition:none}",
"}"
].join("\n");
var _ui337Installed = false;
function ui337Install() {
  if (_ui337Installed) return false;
  try {
    if (typeof document === 'undefined' || !document.createElement) return false;
    if (document.getElementById && document.getElementById('ui337Style')) { _ui337Installed = true; return false; }
    var style = document.createElement('style');
    style.id = 'ui337Style';
    style.textContent = UI337_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _ui337Installed = true;
  return true;
}
try { ui337Install(); } catch (e) {}
