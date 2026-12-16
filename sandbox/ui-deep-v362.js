/* ================= 地图纵深与顶栏防重叠 v3.62（sandbox/ui-deep-v362.js） =================
 * 在 v3.61（逐页深优 + 建筑材质）之上继续一档，并按用户硬验收
 * 「干干净净没有一丁点 UI 界面重叠痕迹」把四边与抽屉页修干净：
 * 所有页面边缘零重叠、零裁切、零遮挡，宁可留白滚动不可压盖。
 * 风格定版不变：明亮写实城市倾斜鸟瞰全屏作底、深色半透明玻璃
 * 面板浮于城市之上、金蓝点缀，不要暗沉不要太白，不贴图冒充，
 * 保留广州河流/路网/密度/商业区。
 * 一、地图纵深（绿化与街道细节）：行道树冠更饱满有描边、道路
 *     两侧绿带与人行道加宽分层、绿道更醒目、斑马线更实、路灯
 *     更清楚、地名光晕加宽。只改昼夜调色不覆盖的属性（半径/
 *     线宽/虚线/描边/光晕宽），颜色与明暗仍归昼夜调色管，
 *     昼/昏/夜三态不打架。纯视觉，不改经营数值。
 * 二、四边零重叠。真实布局（twin.html 实测）：#twin 网格列
 *     94px / 1fr / 302px、行 60px / 1fr / 172px / 50px；左导航
 *     盒 margin-left 12px、宽 82px，右边缘在 x=94px；#center
 *     自 x=94px 起，区域胶囊托盘 left:16px 在其内，起始
 *     x=110px，与导航右边缘留白 16px。v3.61 重叠根因：
 *     ①网格子项 min-width/min-height:auto，内容把轨道撑出界
 *       压住邻区（胶囊被导航压、底卡压动态条）；
 *     ②顶栏旧规则给所有子项 flex-shrink:0 且日期天气真类名
 *       是 .tchip 不是 .clock/.date，广州/配送 #dmCtl 又挂在
 *       顶栏最末，被整体挤出右边缘裁切，城市菜单还被
 *       overflow:hidden 剪掉；
 *     ③左导航 13 颗按钮每颗约 62px 高，盒底被底卡顶住、
 *       末几颗半截露在外面；
 *     ④动态条两端有 28px 渐隐遮罩、按钮不收缩，右下按钮
 *       被遮罩与右下提示气泡盖住；提示气泡与动态提示条
 *       固定定位压在底卡/胶囊上。
 *     修法：网格轨道全用 minmax(0,1fr) 且子项 min 尺寸归零；
 *     顶栏品牌/经营数字/声望可收缩省略、日期天气与全部按钮
 *     （含广州/配送）不收缩完整显示；左导航按钮收紧到
 *     44px、盒高只占中间行、内部滚动、底边完整；右面板与
 *     底卡四边留白、内部滚动；动态条去遮罩、文字收缩省略、
 *     按钮完整；提示气泡与提示条挪到地图区内不压任何面板；
 *     抽屉页宽高钳进视口、页签横滚、正文内部滚动、宽表与
 *     网格不撑出界。1920/1440/1280/1024/860 五档宽度与
 *     860/700 两档高度自适应，先收间距字号与副标签，不裁
 *     日期天气、不裁按钮。
 * 纯视觉层：不改经营数值、不落存档键、开局零变化、不新增文案。
 * 地图未开时静默跳过，样式照常生效。 */
var V362_CSS = [
  /* ========== 零、壳层网格：轨道与子项都不许把邻区撑出界 ========== */
  '@media (min-width:961px){#twin{--v362-rail:94px;--v362-city:302px;' +
    'grid-template-columns:var(--v362-rail) minmax(0,1fr) var(--v362-city);' +
    'grid-template-rows:60px minmax(0,1fr) 172px 50px}}',
  '#twin>*{min-width:0;min-height:0;box-sizing:border-box}',
  '#center{position:relative!important;z-index:1;min-width:0;min-height:0;overflow:hidden}',

  /* ========== 一、顶栏：日期天气与按钮完整，品牌数字让位省略 ========== */
  /* overflow:visible 只为城市菜单与铃铛角标不被剪；防溢出靠下面的收缩分工 */
  '#top{position:relative;z-index:50;display:flex;align-items:center;flex-wrap:nowrap;' +
    'overflow:visible;gap:8px;padding:0 12px;box-sizing:border-box;min-width:0}',
  '#top>*{min-width:0;box-sizing:border-box}',
  '#top .brand{flex:0 1 auto;min-width:0;overflow:hidden}',
  '#top .brand>div{min-width:0}',
  '#top .brand .bt,#top .brand .bm,#top .brand .bs{white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#top .tchip,#top .clock,#top .date,#top .weather{flex:0 0 auto;white-space:nowrap;' +
    'overflow:visible;text-overflow:clip;font-variant-numeric:tabular-nums;' +
    'padding:6px 12px;border-radius:999px;color:#FFF3D6;' +
    'border:1px solid rgba(245,200,107,.46);' +
    'background:linear-gradient(160deg,rgba(245,200,107,.16),rgba(83,183,245,.10));' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 6px 18px rgba(2,8,18,.34)}',
  '#top .sp{flex:1 1 0;min-width:0}',
  '#top .tstat{flex:0 1 auto;min-width:0;overflow:hidden}',
  '#top .tstat>div{min-width:0}',
  '#top .tstat .ic{flex:0 0 auto}',
  '#top .tstat .k,#top .tstat .v,#top .tstat .l{white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#top #immPrestige{flex:0 1 auto;min-width:0;overflow:hidden;' +
    'text-overflow:ellipsis;white-space:nowrap}',
  '@media (max-width:1600px){#top #immPrestige{display:none!important}}',
  '#top .tbtn{flex:0 0 auto;width:44px;min-width:44px;height:44px;min-height:44px;' +
    'white-space:nowrap;box-sizing:border-box}',
  '#top #dmCtl{flex:0 0 auto;display:flex;gap:6px;align-items:center;position:relative}',
  '#top #dmCtl .tbtn{width:auto;min-width:44px;padding:0 10px;white-space:nowrap}',
  '#dmCityMenu{max-width:min(260px,calc(100vw - 24px));' +
    'max-height:calc(100dvh - 84px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '#dmCityMenu button{min-height:40px;white-space:nowrap;overflow:hidden;' +
    'text-overflow:ellipsis;box-sizing:border-box}',

  /* ========== 二、左导航 / 右面板 / 底卡：四边留白，内部滚动 ========== */
  '@media (min-width:961px){' +
    '#rail{position:relative;z-index:30;margin:12px 0 10px 12px;padding:10px 7px 12px;' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}' +
    '#rail button{width:100%}' +
    '#cityPanel{position:relative;z-index:20;margin:12px 12px 10px 0;padding:14px;' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}' +
    '#bottom{display:grid;gap:10px;padding:4px 12px 10px;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}}',
  '#rail button{flex:0 0 auto;min-height:44px;padding:6px 2px;gap:3px;' +
    'box-sizing:border-box;overflow:hidden}',
  '#rail button .ic{height:20px;flex:0 0 auto}',
  '#rail button:hover{transform:none}',
  '#rail .grow{flex:1 0 8px;min-height:8px}',
  '#cityPanel .cityHead{min-width:0}',
  '#cityPanel .cityHead img{flex:0 0 auto;width:72px;height:60px}',
  '#cityPanel .cityHead>div{min-width:0}',
  '#cityPanel .cs{white-space:normal;gap:8px}',
  '#cityPanel .cs b{flex:0 0 auto;white-space:nowrap;margin-left:auto}',
  '#cityPanel .rings{gap:8px}',
  '#cityPanel .ring{flex:1 1 0;min-width:0}',
  '#cityPanel .ring svg{max-width:100%;height:auto}',
  '#cityPanel .cpRow{gap:10px;min-width:0}',
  '#cityPanel .cpRow b{flex:0 0 auto;white-space:nowrap;text-align:right}',
  '#cityPanel canvas{max-width:100%}',
  '#bottom .bcard,#bottom #oppCard{min-width:0;min-height:0;box-sizing:border-box}',
  '#bottom .bcard{overflow-y:auto;overflow-x:hidden;padding:12px 14px;scrollbar-width:thin}',
  '#bottom .bcard:hover{transform:none}',
  '#bottom .bcard h3,#cityPanel h3{min-width:0}',
  '#bottom .bcard h3 .more,#cityPanel h3 .more{flex:0 0 auto;white-space:nowrap;margin-left:auto}',
  '#bottom .kpis3{min-width:0}',
  '#bottom .kpi3{flex:1 1 0;min-width:0;box-sizing:border-box}',
  '#bottom .kpi3 .v,#bottom .kpi3 .l,#bottom .kpi3 .d{white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#bottom .rankRow,#bottom .todoRow{min-width:0}',
  '#bottom .rankRow .rn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#bottom .rankRow .rv2,#bottom .rankRow .rd2,#bottom .todoRow .tg{' +
    'flex:0 0 auto;white-space:nowrap}',
  '#oppCard .ov{padding:12px 14px 14px;box-sizing:border-box}',
  '#oppCard .ot,#oppCard .od,#oppCard .ob{flex:0 0 auto}',
  '#oppCard .od{margin-top:auto}',
  '#oppCard .ob{margin-top:8px;max-width:100%;white-space:nowrap}',

  /* ========== 三、区域胶囊：玻璃托盘内换行，不压导航/顶栏/底卡 ========== */
  /* 托盘在 #center 内：center 起于导航列右边缘 x=94px，left:16px 即 x=110px */
  '#districts{position:absolute;top:12px!important;left:16px!important;right:auto;' +
    'z-index:5;display:flex;flex-wrap:wrap;align-items:flex-start;align-content:flex-start;' +
    'gap:7px;box-sizing:border-box;height:auto;' +
    'max-width:min(680px,calc(100% - 32px));max-height:calc(100% - 96px);' +
    'overflow-y:auto;overflow-x:hidden;padding:8px;border-radius:16px;' +
    'background:radial-gradient(420px 160px at 88% -30%,rgba(245,200,107,.14),transparent 58%),' +
    'linear-gradient(165deg,rgba(18,36,60,.72),rgba(9,19,36,.68));' +
    'border:1px solid rgba(125,195,255,.24);border-top:1px solid rgba(245,200,107,.44);' +
    'backdrop-filter:blur(14px) saturate(1.24);-webkit-backdrop-filter:blur(14px) saturate(1.24);' +
    'box-shadow:0 16px 40px rgba(2,8,18,.42),inset 0 1px 0 rgba(255,255,255,.16);' +
    'scrollbar-width:thin}',
  '#districts::-webkit-scrollbar{width:7px}',
  '#districts::-webkit-scrollbar-thumb{border-radius:7px;' +
    'background:linear-gradient(180deg,rgba(245,200,107,.55),rgba(83,183,245,.45))}',
  '#districts button{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;' +
    'white-space:nowrap;height:44px;min-height:44px;max-height:44px;line-height:1.1;' +
    'padding:7px 15px;border-radius:999px;box-sizing:border-box;' +
    'transition:transform .16s ease,color .16s ease,border-color .16s ease}',
  '#districts button:hover{transform:translateY(-1px);color:#FFD98A;' +
    'border-color:rgba(245,200,107,.70)}',
  '#districts button.on{background:linear-gradient(160deg,#FFD98A,#F5A83D)!important;' +
    'color:#3A2703!important;font-weight:900;border-color:rgba(255,243,214,.85);' +
    'box-shadow:0 8px 22px rgba(245,168,61,.42),inset 0 1px 0 rgba(255,255,255,.65)}',
  /* 地图工具条与商圈卡同样只在地图区内，超高内部滚动 */
  '#mapTools{left:16px;bottom:12px;right:auto;max-width:calc(100% - 32px);' +
    'max-height:calc(100% - 96px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'align-content:flex-start;scrollbar-width:thin}',
  '#mapTools button{flex:0 0 auto;white-space:nowrap;height:40px;min-height:40px;' +
    'padding:0 11px;box-sizing:border-box}',
  '#tradeCard{width:min(224px,calc(100% - 32px));max-height:calc(100% - 32px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '#tradeCard .tn,#tradeCard .tr{min-width:0}',
  '#tradeCard .tr b{flex:0 0 auto;white-space:nowrap;margin-left:12px}',

  /* ========== 四、动态条：去两端遮罩，文字让位，右下按钮完整 ========== */
  '#ticker{position:relative;z-index:20;display:flex;align-items:center;gap:10px;' +
    'padding:0 12px;overflow:hidden;box-sizing:border-box;min-width:0;' +
    '-webkit-mask-image:none;mask-image:none}',
  '#ticker .lb{flex:0 0 auto;white-space:nowrap}',
  '#tickTxt{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#ticker .tkBtn{flex:0 0 auto;white-space:nowrap;height:42px;min-height:42px;' +
    'padding:0 13px;box-sizing:border-box}',
  '#ticker .spd{flex:0 0 auto;white-space:nowrap}',
  '#ticker .spd button{height:42px;min-height:42px;min-width:42px;padding:0 10px;' +
    'box-sizing:border-box}',

  /* ========== 五、浮层只落地图区，不压底卡/右面板/胶囊 ========== */
  /* 提示条：居中于地图列（94px 导航列与 302px 右列之间）、底卡上方 */
  '#toast{top:auto;bottom:302px;left:calc(94px + (100vw - 396px) / 2);' +
    'width:min(560px,calc(100vw - 460px));max-width:calc(100vw - 460px);' +
    'max-height:calc(100dvh - 320px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'transform:translate(-50%,16px)}',
  '#toast.on{transform:translate(-50%,0)}',
  '#toast .tt,#toast .ts{min-width:0;overflow-wrap:anywhere}',
  '#toast button{flex:0 0 auto;white-space:nowrap}',
  '#evPanel{right:326px;bottom:238px;width:min(380px,calc(100vw - 460px));' +
    'max-width:calc(100vw - 460px);max-height:calc(100dvh - 314px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '#crSheet{max-width:calc(100vw - 460px)!important;max-height:calc(100dvh - 320px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  /* 金额小提示：从右下角（压底卡与动态条）挪到地图区左下、工具条上方 */
  '#ui329AmtHint{left:110px;right:auto;bottom:388px;max-width:calc(100vw - 460px);' +
    'box-sizing:border-box;flex-wrap:wrap}',
  '#ui329AmtHint button{flex:0 0 auto;white-space:nowrap}',

  /* ========== 六、抽屉页与弹窗：钳进视口，内部滚动不撑出界 ========== */
  '#sheetWrap{padding:16px;box-sizing:border-box}',
  '#sheet{width:min(1120px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'height:min(680px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);' +
    'display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box}',
  '#sheet .sh{flex:0 0 auto;display:flex;align-items:center;flex-wrap:wrap;' +
    'gap:8px 10px;padding:12px 16px;box-sizing:border-box}',
  '#sheet .sh>*{min-width:0;box-sizing:border-box}',
  '#sheet .sh .st{flex:0 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#sheet .sh .ss,#sheet .sh .crumb{flex:1 1 0;min-width:0;white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#sheet .sh .x{flex:0 0 auto;white-space:nowrap}',
  '#sheetTabs{flex:0 0 auto;display:flex;gap:7px;padding:8px 16px 10px;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;scrollbar-width:thin}',
  '#sheetTabs button{flex:0 0 auto;white-space:nowrap;min-height:40px;box-sizing:border-box}',
  '#sheetBody{flex:1 1 auto;min-width:0;min-height:0;overflow-y:auto;overflow-x:auto;' +
    'padding:16px 18px 20px;box-sizing:border-box;scrollbar-width:thin}',
  '#sheetBody *:not(table):not(thead):not(tbody):not(tr):not(td):not(th){min-width:0}',
  '#sheetBody img,#sheetBody svg,#sheetBody video{max-width:100%;height:auto}',
  '#sheetBody canvas{max-width:100%}',
  '#sheetBody table{max-width:100%}',
  '#sheetBody pre{max-width:100%;overflow-x:auto;box-sizing:border-box}',
  '#sheetBody input,#sheetBody select,#sheetBody textarea{max-width:100%;box-sizing:border-box}',
  '#sheetBody button{max-width:100%;overflow-wrap:anywhere}',
  '#sheetBody .grid2{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}',
  '#sheetBody .deptGrid,#sheetBody .campGrid{' +
    'grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr))}',
  '#sheetBody .kpiRow{grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr))}',
  '#sheetBody .wbNav{flex:0 1 148px;min-width:0;max-height:100%;overflow-y:auto;overflow-x:hidden}',
  '#sheetBody .wbNav button{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.imm-overlay{padding:16px;box-sizing:border-box}',
  '.imm-dialog{width:min(560px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'max-height:calc(100dvh - 32px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '.imm-dialog.imm-wide{width:min(680px,calc(100vw - 32px))}',
  '#twin-start-screen{overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '#twin-start-screen>*{max-width:calc(100vw - 32px);box-sizing:border-box}',

  /* ========== 七、五档宽度：1920 / 1440 / 1280 / 1024 / 860 ========== */
  '@media (min-width:1920px){#twin{--v362-city:320px}#top{gap:12px;padding:0 18px}' +
    '#districts{left:20px!important;max-width:min(760px,calc(100% - 40px))}' +
    '#bottom{gap:12px;padding:4px 16px 12px}#ticker{padding:0 16px}}',
  '@media (max-width:1440px) and (min-width:961px){#twin{--v362-city:292px}' +
    '#top{gap:7px;padding:0 10px}#top .tchip{padding:5px 9px;font-size:12.5px}' +
    '#top .tstat{padding:5px 8px}#districts{max-width:min(620px,calc(100% - 28px))}}',
  '@media (max-width:1280px){#top{gap:6px;padding:0 10px}' +
    '#top .brand .bm,#top .brand .bs{display:none}' +
    '#top .brand .bt{font-size:17px}' +
    '#top .tchip,#top .clock,#top .date,#top .weather{padding:5px 8px;font-size:12px}' +
    '#top .tstat{padding:4px 7px}#top .tstat .v{font-size:15px}#top .tstat .l{font-size:10px}' +
    '#top .tstat .ic{width:26px;height:26px}' +
    '#top .tbtn{width:40px;min-width:40px;height:40px;min-height:40px}' +
    '#top #dmCtl .tbtn{width:auto;padding:0 8px}' +
    '#districts{left:14px!important;max-width:min(600px,calc(100% - 28px));padding:7px}' +
    '#districts button{padding:6px 12px;font-size:12px}' +
    '#bottom{gap:8px;padding:4px 10px 8px}#bottom .bcard{padding:10px 12px}' +
    '#ticker{gap:8px}#ticker .tkBtn{padding:0 10px}}',
  '@media (max-width:1280px) and (min-width:961px){#twin{--v362-city:280px}}',
  '@media (max-width:1024px){#top .brand{max-width:120px}' +
    '#top .tstat .l{display:none}#top .tstat{padding:4px 6px}' +
    '#top .tbtn{width:36px;min-width:36px;height:36px;min-height:36px}' +
    '#top #dmCtl .tbtn{width:auto;padding:0 7px;font-size:12px}' +
    '#districts{top:10px!important;left:12px!important;max-width:calc(100% - 24px);' +
    'max-height:46%;padding:7px}' +
    '#districts button{padding:5px 10px;font-size:11.5px}' +
    '#sheet{width:calc(100vw - 24px);max-width:calc(100vw - 24px);' +
    'height:calc(100dvh - 24px);max-height:calc(100dvh - 24px)}}',
  '@media (max-width:1024px) and (min-width:961px){#twin{--v362-city:248px}}',
  '@media (max-width:960px){#districts{left:70px!important;right:10px;' +
    'max-width:calc(100% - 80px);max-height:calc(100% - 24px)}' +
    '#rail{max-width:calc(100vw - 20px);overflow-x:auto;overflow-y:hidden;' +
    'box-sizing:border-box}' +
    '#rail button{flex:0 0 auto;width:auto}' +
    '#toast{left:50%;bottom:104px;width:calc(100vw - 24px);max-width:calc(100vw - 24px)}' +
    '#evPanel{right:10px;bottom:104px;width:min(380px,calc(100vw - 20px));' +
    'max-width:calc(100vw - 20px);max-height:calc(100dvh - 168px)}' +
    '#ui329AmtHint{left:12px;bottom:116px;max-width:calc(100vw - 24px)}}',
  '@media (max-width:860px){#top{gap:5px;padding:0 8px}' +
    '#top .brand{max-width:96px}' +
    '#top .tchip,#top .clock,#top .date,#top .weather{padding:4px 7px;font-size:11.5px}' +
    '#top .tstat .ic{display:none}' +
    '#top .tbtn{width:34px;min-width:34px;height:34px;min-height:34px}' +
    '#top #dmCtl .tbtn{width:auto;padding:0 6px;font-size:11.5px}' +
    '#districts{gap:6px}#districts button{padding:5px 9px;font-size:11px}' +
    '#ticker{gap:6px;padding:0 8px}#ticker .tkBtn{padding:0 8px;font-size:11.5px}' +
    '#ticker .spd button{min-width:36px;padding:0 7px}}',

  /* ========== 八、三档高度：导航一屏放完，底卡与动态条同步收 ========== */
  '@media (max-height:980px) and (min-width:961px){' +
    '#twin{grid-template-rows:58px minmax(0,1fr) 160px 48px}' +
    '#rail button{min-height:40px;padding:5px 2px;gap:2px}' +
    '#rail button .sub{display:none}}',
  '@media (max-height:860px) and (min-width:961px){' +
    '#twin{grid-template-rows:56px minmax(0,1fr) 148px 46px}' +
    '#rail{margin-top:10px;margin-bottom:8px;padding:8px 7px 10px}' +
    '#rail button{min-height:36px;padding:4px 2px;gap:2px}' +
    '#rail button .sub{display:none}' +
    '#cityPanel{margin-top:10px;margin-bottom:8px}' +
    '#bottom{padding-bottom:8px}' +
    '#ticker .tkBtn,#ticker .spd button{height:38px;min-height:38px}' +
    '#toast{bottom:272px}#evPanel{bottom:272px}#ui329AmtHint{bottom:348px}}',
  '@media (max-height:700px) and (min-width:961px){' +
    '#twin{grid-template-rows:54px minmax(0,1fr) 132px 44px}' +
    '#rail button{min-height:30px;padding:2px;font-size:11px}' +
    '#rail button .ic{height:16px}' +
    '#ticker .tkBtn,#ticker .spd button{height:36px;min-height:36px}' +
    '#toast{bottom:252px}#evPanel{bottom:252px}#ui329AmtHint{bottom:328px}}',

  /* ========== 九、焦点金圈 / 减少动态 ========== */
  '#top button:focus-visible,#districts button:focus-visible,#rail button:focus-visible,' +
    '#ticker button:focus-visible,#sheetTabs button:focus-visible{' +
    'outline:2px solid #F5C86B!important;outline-offset:2px;' +
    'box-shadow:0 0 0 5px rgba(245,200,107,.30),0 10px 24px rgba(2,8,18,.40)}',
  '@media (prefers-reduced-motion: reduce){' +
    '#districts button,#top .tbtn,#rail button,#bottom .bcard{' +
    'transition:none!important;transform:none!important}}',
].join('\n');

/* ---------- 绿化与街道细节：只改昼夜调色不覆盖的项 ---------- */
var V362_PAINT = [
  /* 行道树冠更饱满、描边更实，落在街面有体积感 */
  ['trees', 'circle-radius',
    ['interpolate', ['linear'], ['zoom'], 13.2, 4.2, 14.4, 6.6, 15.5, 9.0, 16.5, 11.2]],
  ['trees', 'circle-stroke-width', 1.2],
  /* 楼顶冠饰与树冠的立体渐变开满，高低层次更清楚 */
  ['crowns', 'fill-extrusion-vertical-gradient', true],
  ['tree-canopy', 'fill-extrusion-vertical-gradient', true],
  /* 道路绿带与人行道加宽分层，街面不再只有一条灰带 */
  ['green-belt', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 13.4, 11, 15, 17, 16.5, 23]],
  ['road-sidewalk', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 13.6, 8.6, 15, 12.6, 16.5, 17.6]],
  ['road-sidewalk', 'line-opacity', 0.58],
  /* 绿道更醒目，斑马线更实，路灯更清楚 */
  ['paths-green', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 14.5, 1.6, 17, 3.8]],
  ['paths-green', 'line-opacity', 0.86],
  ['road-crossing', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 14.6, 6.0, 15.5, 8.8, 16.5, 11]],
  ['road-crossing', 'line-dasharray', [0.38, 5.2]],
  ['street-lamp', 'circle-radius',
    ['interpolate', ['linear'], ['zoom'], 13.4, 2.0, 15, 3.0, 16.5, 3.8]],
  ['street-lamp', 'circle-stroke-width', 0.9],
  /* 地名/路名/场所名光晕加宽，明亮街景上读得清 */
  ['labels-places', 'text-halo-width', 1.4],
  ['labels-roads', 'text-halo-width', 1.2],
  ['labels-pois', 'text-halo-width', 1.3],
];

function v362ApplyMap(map) {
  try {
    if (!map || !map.getLayer || !map.setPaintProperty) return false;
    V362_PAINT.forEach(function (row) {
      try { if (map.getLayer(row[0])) map.setPaintProperty(row[0], row[1], row[2]); } catch (e) {}
    });
    return !!(map.getLayer('trees') && map.getLayer('road-sidewalk'));
  } catch (e) { return false; }
}
/* 切城重建样式会丢属性：查一处落点，不在就重落，不靠猜时机 */
function v362PaintIntact(map) {
  try {
    if (!map || !map.getPaintProperty) return true;
    return map.getPaintProperty('trees', 'circle-stroke-width') === 1.2;
  } catch (e) { return false; }
}
var _v362Map = null, _v362PaintDone = false, _v362Watching = false;
function v362Tick() {
  try {
    var cr = (typeof CITYREAL !== 'undefined') ? CITYREAL :
      (typeof window !== 'undefined' ? window.CITYREAL : null);
    var map = cr && cr._map ? cr._map() : null;
    if (!map) { _v362Map = null; _v362PaintDone = false; return false; }
    var fresh = map !== _v362Map;
    if (fresh || !_v362PaintDone || !v362PaintIntact(map)) {
      _v362Map = map;
      _v362PaintDone = v362ApplyMap(map);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function v362Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v362-style');
    if (old) { old.textContent = V362_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v362-style';
      el.textContent = V362_CSS;
      document.head.appendChild(el);
    }
    v362Tick();
    if (!_v362Watching && typeof setInterval === 'function') {
      _v362Watching = true;
      setInterval(v362Tick, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v362Install();
/* ================= 地图纵深与顶栏防重叠结束 v3.62 ================= */
