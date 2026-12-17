/* ================= 地图光影纵深与零重叠加固 v3.63（sandbox/ui-deep-v363.js） =================
 * 在 v3.62（绿化街道 + 四边零重叠）之上再收一档，按用户硬验收
 * 「干干净净没有一丁点 UI 界面重叠痕迹」逐边复核：所有页面边缘
 * 零重叠、零裁切、零遮挡，宁可留白滚动不可压盖。
 * 风格定版不变：明亮写实城市倾斜鸟瞰全屏作底、深色半透明玻璃
 * 面板浮于城市之上、金蓝点缀，不要暗沉不要太白，不贴图冒充，
 * 保留广州河流/路网/密度/商业区。
 * 一、地图纵深（建筑落地光影与地表层次）：楼影边缘随缩放柔化
 *     不再是硬切的灰块、平面楼体更实、公园绿地与地表覆盖分层
 *     更清、绿地描边加宽、高速与主干道路缘按等级分深浅。只改
 *     昼夜调色不覆盖的属性（模糊/不透明度/线宽），颜色与明暗
 *     仍归昼夜调色管，昼/昏/夜三态不打架。纯视觉，不改数值、
 *     不落存档键、不新增瓦片请求、实例封顶不变。
 * 二、零重叠加固。真实布局（twin.html 实测）：#twin 网格列
 *     94px / 1fr / 右列、行 60px / 1fr / 172px / 50px；左导航
 *     盒 margin-left 12px、宽 82px，右边缘在 x=94px；#center
 *     自 x=94px 起，区域胶囊托盘在其内 left:14~20px，起始
 *     x=108~114px，与导航右边缘留白 14~20px。本版加固点：
 *     ①壳层钳死 100dvw/100dvh 且横向溢出隐藏，任何子项撑不
 *       出视口四边；网格轨道 minmax(0,1fr)、子项 min 归零；
 *     ②顶栏右上完整：广州/配送 #dmCtl 靠右贴齐（margin-left
 *       auto 兜底，间隔件被压没也不飘）、日期天气 .tchip 与
 *       全部按钮不收缩，品牌/经营数字/声望让位省略；城市
 *       菜单右对齐钳进视口、内部滚动，不被顶栏剪掉；
 *     ③胶囊托盘三档 left/max-width 成对算术，右边缘始终落在
 *       地图区内、超高内部滚动，不压导航/顶栏/底卡/工具条；
 *     ④抽屉页宽高钳进视口（四边各留 16px）、页签横滚、正文
 *       内部滚动且滚动不外溢、宽表与网格不撑出界；
 *     ⑤浮层只落地图区：提示条/事件面板底边在底卡上方 16px
 *       （172+50+16=238），不压底卡与动态条，矮屏同步上收；
 *     ⑥1280 / 1440 / 1920 三档成对定义（1280~1439、1440~
 *       1919、1920 起），每档右列宽/顶栏间距/胶囊宽/底卡
 *       间距一起收，先收间距字号与副标签，不裁日期天气、
 *       不裁广州/配送、不裁右下按钮。
 * 纯视觉层：不改经营数值、不落存档键、开局零变化、不新增文案。
 * 地图未开时静默跳过，样式照常生效。 */
var V363_CSS = [
  /* ========== 零、壳层：钳死视口，轨道与子项都不许撑出四边 ========== */
  'html,body{max-width:100dvw;overflow-x:hidden}',
  '#twin{width:100dvw;height:100dvh;max-width:100dvw;max-height:100dvh;' +
    'overflow:hidden;box-sizing:border-box}',
  '@media (min-width:961px){#twin{--v363-rail:94px;--v363-city:302px;' +
    'grid-template-columns:var(--v363-rail) minmax(0,1fr) var(--v363-city);' +
    'grid-template-rows:60px minmax(0,1fr) 172px 50px}}',
  '#twin>*{min-width:0;min-height:0;max-width:100%;box-sizing:border-box}',
  '#center{position:relative!important;z-index:1;min-width:0;min-height:0;overflow:hidden}',

  /* ========== 一、顶栏右上完整：日期天气与广州/配送不缩，品牌数字让位 ========== */
  /* overflow:visible 只为城市菜单与铃铛角标不被剪；防溢出靠收缩分工 */
  '#top{position:relative;z-index:50;display:flex;align-items:center;flex-wrap:nowrap;' +
    'overflow:visible;gap:8px;padding:0 12px;box-sizing:border-box;min-width:0;max-width:100dvw}',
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
  /* 广州/配送靠右贴齐完整显示：间隔件被压到零也不飘、不出右边缘 */
  '#top #dmCtl{flex:0 0 auto;display:flex;gap:6px;align-items:center;position:relative;' +
    'margin-left:auto}',
  '#top #dmCtl .tbtn{width:auto;min-width:44px;padding:0 10px;white-space:nowrap}',
  '#dmCityMenu{right:0;left:auto;min-width:min(220px,calc(100vw - 24px));' +
    'max-width:min(260px,calc(100vw - 24px));' +
    'max-height:calc(100dvh - 84px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '#dmCityMenu button{min-height:40px;white-space:nowrap;overflow:hidden;' +
    'text-overflow:ellipsis;box-sizing:border-box}',

  /* ========== 二、左导航 / 右面板 / 底卡 / 动态条：四边留白，内部滚动 ========== */
  '@media (min-width:961px){' +
    '#rail{position:relative;z-index:30;margin:12px 0 10px 12px;padding:10px 7px 12px;' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}' +
    '#rail button{width:100%}' +
    '#cityPanel{position:relative;z-index:20;margin:12px 12px 10px 0;padding:14px;' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}' +
    '#bottom{display:grid;gap:10px;padding:4px 12px 10px;overflow:hidden;' +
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
  /* 动态条：去两端遮罩，文字让位省略，右下按钮完整 */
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

  /* ========== 三、区域胶囊避左导航：托盘只在地图区内换行滚动 ========== */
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
    'scrollbar-width:thin;overscroll-behavior:contain}',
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
  '#mapTools{left:16px;bottom:12px;right:auto;max-width:calc(100% - 32px);' +
    'max-height:calc(100% - 96px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'align-content:flex-start;scrollbar-width:thin}',
  '#mapTools button{flex:0 0 auto;white-space:nowrap;height:40px;min-height:40px;' +
    'padding:0 11px;box-sizing:border-box}',
  '#tradeCard{width:min(224px,calc(100% - 32px));max-height:calc(100% - 32px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '#tradeCard .tn,#tradeCard .tr{min-width:0}',
  '#tradeCard .tr b{flex:0 0 auto;white-space:nowrap;margin-left:12px}',

  /* ========== 四、浮层只落地图区，不压底卡/右面板/胶囊 ========== */
  /* 底边 238 = 底卡 172 + 动态条 50 + 留白 16；居中于地图列 */
  '#toast{top:auto;bottom:384px;left:calc(94px + (100vw - 396px) / 2);' +
    'width:min(560px,calc(100vw - 460px));max-width:calc(100vw - 460px);' +
    'max-height:calc(100dvh - 320px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'transform:translate(-50%,16px)}',
  '#toast.on{transform:translate(-50%,0)}',
  '#toast .tt,#toast .ts{min-width:0;overflow-wrap:anywhere}',
  '#toast button{flex:0 0 auto;white-space:nowrap}',
  '#evPanel{right:326px;bottom:306px;width:min(380px,calc(100vw - 460px));' +
    'max-width:calc(100vw - 460px);max-height:calc(100dvh - 314px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '#crSheet{max-width:calc(100vw - 460px)!important;max-height:calc(100dvh - 320px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  /* 金额小提示：地图区左下、提示条上方，不压底卡与动态条 */
  '#ui329AmtHint{left:110px;right:auto;bottom:462px;max-width:calc(100vw - 460px);' +
    'box-sizing:border-box;flex-wrap:wrap}',
  '#ui329AmtHint button{flex:0 0 auto;white-space:nowrap}',

  /* ========== 五、抽屉页与弹窗：钳进视口四边各留 16px，内部滚动 ========== */
  '#sheetWrap{padding:16px;box-sizing:border-box;max-width:100dvw;max-height:100dvh;' +
    'overflow:hidden}',
  '#sheet{width:min(1120px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'height:min(680px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);' +
    'display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box}',
  '#sheet .sh{flex:0 0 auto;display:flex;align-items:center;flex-wrap:wrap;' +
    'gap:8px 10px;padding:12px 16px;box-sizing:border-box}',
  '#sheet .sh>*{min-width:0;box-sizing:border-box}',
  '#sheet .sh .st{flex:0 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#sheet .sh .ss,#sheet .sh .crumb{flex:1 1 0;min-width:0;white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#sheet .sh .x{flex:0 0 auto;white-space:nowrap;min-width:40px;min-height:40px}',
  '#sheetTabs{flex:0 0 auto;display:flex;gap:7px;padding:8px 16px 10px;' +
    'overflow-x:auto;overflow-y:hidden;box-sizing:border-box;scrollbar-width:thin;' +
    'overscroll-behavior:contain}',
  '#sheetTabs button{flex:0 0 auto;white-space:nowrap;min-height:40px;box-sizing:border-box}',
  '#sheetBody{flex:1 1 auto;min-width:0;min-height:0;overflow-y:auto;overflow-x:auto;' +
    'padding:16px 18px 20px;box-sizing:border-box;scrollbar-width:thin;' +
    'overscroll-behavior:contain}',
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
  '.imm-overlay{padding:16px;box-sizing:border-box;max-width:100dvw;max-height:100dvh}',
  '.imm-dialog{width:min(560px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'max-height:calc(100dvh - 32px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '.imm-dialog.imm-wide{width:min(680px,calc(100vw - 32px))}',
  '#twin-start-screen{overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'max-width:100dvw;max-height:100dvh}',
  '#twin-start-screen>*{max-width:calc(100vw - 32px);box-sizing:border-box}',

  /* ========== 六、三档宽度：1280 / 1440 / 1920 成对收放 ========== */
  /* 1920 档：右列 320，胶囊 left 20 起 x=114、宽至多 760，地图区宽 1506 */
  '@media (min-width:1920px){#twin{--v363-city:320px}#top{gap:12px;padding:0 18px}' +
    '#districts{left:20px!important;max-width:min(760px,calc(100% - 40px))}' +
    '#bottom{gap:12px;padding:4px 16px 12px}#ticker{padding:0 16px}' +
    '#sheet{width:min(1240px,calc(100vw - 48px));max-width:calc(100vw - 48px)}}',
  /* 1440 档：右列 300，胶囊 left 16 起 x=110、宽至多 660，地图区宽 1046 */
  '@media (min-width:1440px) and (max-width:1919px){#twin{--v363-city:300px}' +
    '#top{gap:8px;padding:0 12px}' +
    '#districts{left:16px!important;max-width:min(660px,calc(100% - 32px))}}',
  /* 1280 档：右列 280，胶囊 left 14 起 x=108、宽至多 600，地图区宽 906；
     先收间距字号与品牌副标签，日期天气与广州/配送完整 */
  '@media (min-width:1280px) and (max-width:1439px){#twin{--v363-city:280px}' +
    '#top{gap:6px;padding:0 10px}' +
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
  /* 1280 以下沿用 v3.62 收法，只补抽屉与胶囊的硬钳 */
  '@media (max-width:1279px){#top{gap:6px;padding:0 10px}' +
    '#top .brand .bm,#top .brand .bs{display:none}' +
    '#districts{left:14px!important;max-width:min(600px,calc(100% - 28px))}}',
  '@media (max-width:1024px){#top .brand{max-width:120px}' +
    '#top .tstat .l{display:none}#top .tstat{padding:4px 6px}' +
    '#top .tbtn{width:36px;min-width:36px;height:36px;min-height:36px}' +
    '#top #dmCtl .tbtn{width:auto;padding:0 7px;font-size:12px}' +
    '#districts{top:10px!important;left:12px!important;max-width:calc(100% - 24px);' +
    'max-height:46%;padding:7px}' +
    '#districts button{padding:5px 10px;font-size:11.5px}' +
    '#sheet{width:calc(100vw - 24px);max-width:calc(100vw - 24px);' +
    'height:calc(100dvh - 24px);max-height:calc(100dvh - 24px)}}',
  '@media (max-width:960px){#districts{left:70px!important;right:10px;' +
    'max-width:calc(100% - 80px);max-height:calc(100% - 24px)}' +
    '#rail{max-width:calc(100vw - 20px);overflow-x:auto;overflow-y:hidden;' +
    'box-sizing:border-box}' +
    '#rail button{flex:0 0 auto;width:auto}' +
    '#toast{left:50%;bottom:104px;width:calc(100vw - 24px);max-width:calc(100vw - 24px)}' +
    '#evPanel{right:10px;bottom:104px;width:min(380px,calc(100vw - 20px));' +
    'max-width:calc(100vw - 20px);max-height:calc(100dvh - 168px)}' +
    '#ui329AmtHint{left:12px;bottom:116px;max-width:calc(100vw - 24px)}}',

  /* ========== 七、矮屏：导航一屏放完，底卡/动态条/浮层同步收 ========== */
  '@media (max-height:980px) and (min-width:961px){' +
    '#twin{grid-template-rows:58px minmax(0,1fr) 160px 48px}' +
    '#rail button{min-height:40px;padding:5px 2px;gap:2px}' +
    '#rail button .sub{display:none}' +
    '#toast{bottom:370px}#evPanel{bottom:292px}#ui329AmtHint{bottom:448px}}',
  '@media (max-height:860px) and (min-width:961px){' +
    '#twin{grid-template-rows:56px minmax(0,1fr) 148px 46px}' +
    '#rail{margin-top:10px;margin-bottom:8px;padding:8px 7px 10px}' +
    '#rail button{min-height:36px;padding:4px 2px;gap:2px}' +
    '#rail button .sub{display:none}' +
    '#cityPanel{margin-top:10px;margin-bottom:8px}' +
    '#bottom{padding-bottom:8px}' +
    '#ticker .tkBtn,#ticker .spd button{height:38px;min-height:38px}' +
    '#toast{bottom:356px}#evPanel{bottom:278px}#ui329AmtHint{bottom:434px}}',
  '@media (max-height:700px) and (min-width:961px){' +
    '#twin{grid-template-rows:54px minmax(0,1fr) 132px 44px}' +
    '#rail button{min-height:30px;padding:2px;font-size:11px}' +
    '#rail button .ic{height:16px}' +
    '#ticker .tkBtn,#ticker .spd button{height:36px;min-height:36px}' +
    '#toast{bottom:338px}#evPanel{bottom:260px}#ui329AmtHint{bottom:416px}}',

  /* ========== 八、焦点金圈 / 减少动态 ========== */
  '#top button:focus-visible,#districts button:focus-visible,#rail button:focus-visible,' +
    '#ticker button:focus-visible,#sheetTabs button:focus-visible{' +
    'outline:2px solid #F5C86B!important;outline-offset:2px;' +
    'box-shadow:0 0 0 5px rgba(245,200,107,.30),0 10px 24px rgba(2,8,18,.40)}',
  '@media (prefers-reduced-motion: reduce){' +
    '#districts button,#top .tbtn,#rail button,#bottom .bcard{' +
    'transition:none!important;transform:none!important}}',
].join('\n');

/* ---------- 建筑落地光影与地表层次：只改昼夜调色不覆盖的项 ---------- */
var V363_PAINT = [
  /* 楼影边缘随缩放柔化，落在街面是影子不是硬切灰块；
     影子的方向与浓淡仍归昼夜调色管 */
  ['b3-shadow', 'fill-blur',
    ['interpolate', ['linear'], ['zoom'], 12.4, 1.2, 14, 2.2, 15.5, 3.2, 16.5, 4.0]],
  /* 平面楼体更实，远看楼群轮廓不发虚 */
  ['buildings', 'fill-opacity', 0.92],
  /* 地表覆盖与公园绿地分层更清，绿地描边加宽读作园界 */
  ['landcover', 'fill-opacity', 0.78],
  ['landuse', 'fill-opacity', 0.96],
  ['landuse-line', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 12.6, 0.9, 14, 1.6, 16, 2.4]],
  /* 高速与主干道路缘按等级分深浅，路网主次一眼分清 */
  ['casing-highway', 'line-opacity', 0.96],
  ['casing-major', 'line-opacity', 0.90],
];

function v363ApplyMap(map) {
  try {
    if (!map || !map.getLayer || !map.setPaintProperty) return false;
    V363_PAINT.forEach(function (row) {
      try { if (map.getLayer(row[0])) map.setPaintProperty(row[0], row[1], row[2]); } catch (e) {}
    });
    return !!(map.getLayer('b3-shadow') && map.getLayer('buildings'));
  } catch (e) { return false; }
}
/* 切城重建样式会丢属性：查一处落点，不在就重落，不靠猜时机 */
function v363PaintIntact(map) {
  try {
    if (!map || !map.getPaintProperty) return true;
    return map.getPaintProperty('buildings', 'fill-opacity') === 0.92;
  } catch (e) { return false; }
}
var _v363Map = null, _v363PaintDone = false, _v363Watching = false;
function v363Tick() {
  try {
    var cr = (typeof CITYREAL !== 'undefined') ? CITYREAL :
      (typeof window !== 'undefined' ? window.CITYREAL : null);
    var map = cr && cr._map ? cr._map() : null;
    if (!map) { _v363Map = null; _v363PaintDone = false; return false; }
    var fresh = map !== _v363Map;
    if (fresh || !_v363PaintDone || !v363PaintIntact(map)) {
      _v363Map = map;
      _v363PaintDone = v363ApplyMap(map);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function v363Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v363-style');
    if (old) { old.textContent = V363_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v363-style';
      el.textContent = V363_CSS;
      document.head.appendChild(el);
    }
    v363Tick();
    if (!_v363Watching && typeof setInterval === 'function') {
      _v363Watching = true;
      setInterval(v363Tick, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v363Install();
/* ================= 地图光影纵深与零重叠加固结束 v3.63 ================= */
