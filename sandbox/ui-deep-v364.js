/* ================= 地图纵深与零重叠加固 v3.64（sandbox/ui-deep-v364.js） =================
 * 在 v3.63（建筑落地光影 + 四边零重叠）之上再进一档，仍守用户
 * 硬验收「干干净净没有一丁点 UI 界面重叠痕迹」：所有页面边缘
 * 零重叠、零裁切、零遮挡，宁可留白滚动不可压盖。
 * 风格定版不变：明亮写实城市倾斜鸟瞰全屏作底、深色半透明玻璃
 * 面板浮于城市之上、金蓝点缀，不要暗沉不要太白，不贴图冒充，
 * 保留广州河流/路网/密度/商业区。
 * 一、地图纵深（水面反光/绿化街道/远景雾层）：江面更实、岸线
 *     高光带随缩放变宽变柔像天光落在水上、岸线描边微柔不生硬；
 *     主干道两侧绿带边缘柔化读作成片树冠、园路与人行道更清；
 *     次干道路缘补齐分级（高速/主干/次干逐级变淡）；远景高楼
 *     雾晕略增，拉开近楼与远楼的层次；江名描边微柔不抢楼群。
 *     只改昼夜调色不覆盖的属性（模糊/不透明度/线宽/描边），
 *     颜色与明暗仍归昼夜调色管，昼/昏/夜三态不打架。纯视觉，
 *     不改数值、不落存档键、不新增瓦片请求、实例封顶不变。
 * 二、零重叠再加固。v3.63 的壳层钳视口、顶栏右上完整、胶囊
 *     避左导航、浮层避底卡、抽屉钳视口与 1280/1440/1920 三档
 *     成对算术原样重申（同值，不与上一版打架），另补新卡挂载
 *     区防溢出：本版各组新卡无论挂进地图区、底卡区、右面板、
 *     抽屉正文还是弹窗，一律钳在挂载区内——宽高不超区、超高
 *     内部滚动、长词与宽表不撑界、图片画布不溢出；既有卡
 *     （商圈卡/地图工具/底卡/机会卡）排除在通用钳外，沿用
 *     各自已验算的尺寸，不被通用规则改小改位。
 * 纯视觉层：不改经营数值、不落存档键、开局零变化、不新增文案。
 * 地图未开时静默跳过，样式照常生效。 */
var V364_CSS = [
  /* ========== 零、壳层：钳死视口，轨道与子项都不许撑出四边 ========== */
  'html,body{max-width:100dvw;overflow-x:hidden}',
  '#twin{width:100dvw;height:100dvh;max-width:100dvw;max-height:100dvh;' +
    'overflow:hidden;box-sizing:border-box}',
  '@media (min-width:961px){#twin{--v364-rail:94px;--v364-city:302px;' +
    'grid-template-columns:var(--v364-rail) minmax(0,1fr) var(--v364-city);' +
    'grid-template-rows:60px minmax(0,1fr) 172px 50px}}',
  '#twin>*{min-width:0;min-height:0;max-width:100%;box-sizing:border-box}',
  '#center{position:relative!important;z-index:1;min-width:0;min-height:0;overflow:hidden}',

  /* ========== 一、地图纵深：画布通透一档，雾层只在远处不挡操作 ========== */
  '#crMap canvas{filter:saturate(1.18) contrast(1.07) brightness(1.03)}',
  /* 雾天远处更浓、近处透亮，不再整屏一层平灰；不挡点击 */
  '#crFog{background:linear-gradient(180deg,rgba(232,236,238,.96) 0%,' +
    'rgba(232,236,238,.72) 42%,rgba(232,236,238,.40) 100%);pointer-events:none}',
  '#crAtmo{pointer-events:none}',

  /* ========== 二、顶栏右上完整：日期天气与广州/配送不缩，品牌数字让位 ========== */
  '#top{position:relative;z-index:50;display:flex;align-items:center;flex-wrap:nowrap;' +
    'overflow:visible;gap:8px;padding:0 12px;box-sizing:border-box;min-width:0;max-width:100dvw}',
  '#top>*{min-width:0;max-width:100%;box-sizing:border-box}',
  '#top .brand{flex:0 1 auto;min-width:0;overflow:hidden}',
  '#top .brand .bt,#top .brand .bm,#top .brand .bs{white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#top .tchip,#top .clock,#top .date,#top .weather{flex:0 0 auto;white-space:nowrap;' +
    'overflow:visible;text-overflow:clip;font-variant-numeric:tabular-nums}',
  '#top .sp{flex:1 1 0;min-width:0}',
  '#top .tstat{flex:0 1 auto;min-width:0;overflow:hidden}',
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

  /* ========== 三、胶囊避左导航 + 地图区新卡挂载防溢出 ========== */
  /* 托盘在 #center 内：center 起于导航列右边缘 x=94px，left:16px 即 x=110px */
  '#districts{position:absolute;top:12px!important;left:16px!important;right:auto;' +
    'z-index:5;display:flex;flex-wrap:wrap;align-items:flex-start;align-content:flex-start;' +
    'gap:7px;box-sizing:border-box;height:auto;' +
    'max-width:min(680px,calc(100% - 32px));max-height:calc(100% - 96px);' +
    'overflow-y:auto;overflow-x:hidden;padding:8px;border-radius:16px;' +
    'scrollbar-width:thin;overscroll-behavior:contain}',
  '#districts button{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;' +
    'white-space:nowrap;height:44px;min-height:44px;max-height:44px;line-height:1.1;' +
    'padding:7px 15px;border-radius:999px;box-sizing:border-box}',
  '#mapTools{left:16px;bottom:12px;right:auto;z-index:6;max-width:calc(100% - 32px);' +
    'max-height:calc(100% - 96px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'align-content:flex-start;scrollbar-width:thin}',
  '#mapTools button{flex:0 0 auto;white-space:nowrap;height:40px;min-height:40px;' +
    'padding:0 11px;box-sizing:border-box}',
  '#tradeCard{z-index:6;width:min(224px,calc(100% - 32px));max-height:calc(100% - 32px);' +
    'overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  /* 新卡挂进地图区：四边各留 16px、超高内部滚动，不压导航/顶栏/底卡；
     既有商圈卡与地图工具排除在外，尺寸沿用已验算值 */
  '#center>.glass:not(#mapTools):not(#tradeCard){max-width:calc(100% - 32px);' +
    'max-height:calc(100% - 32px);overflow-y:auto;overflow-x:hidden;' +
    'box-sizing:border-box;scrollbar-width:thin;overscroll-behavior:contain}',
  '#center>.glass:not(#mapTools):not(#tradeCard) *{min-width:0}',
  '#center>.glass img,#center>.glass svg,#center>.glass canvas{max-width:100%;height:auto}',
  '#center>.glass table{max-width:100%}',

  /* ========== 四、左导航 / 右面板 / 底卡 / 动态条：新卡不撑界 ========== */
  '@media (min-width:961px){' +
    '#rail{position:relative;z-index:30;margin:12px 0 10px 12px;padding:10px 7px 12px;' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}' +
    '#cityPanel{position:relative;z-index:20;margin:12px 12px 10px 0;padding:14px;' +
    'overflow-y:auto;overflow-x:hidden;scrollbar-width:thin}' +
    '#bottom{display:grid;gap:10px;padding:4px 12px 10px;overflow:hidden;' +
    'grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,1fr) minmax(0,.92fr)}}',
  '#rail>*{max-width:100%;box-sizing:border-box}',
  '#rail button{flex:0 0 auto;width:100%;min-height:44px;padding:6px 2px;gap:3px;' +
    'box-sizing:border-box;overflow:hidden}',
  '#rail button:hover{transform:none}',
  /* 右面板新卡：整宽钳在面板内，长词换行、宽表与图片不溢出 */
  '#cityPanel>*{min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}',
  '#cityPanel img,#cityPanel svg,#cityPanel video{max-width:100%;height:auto}',
  '#cityPanel canvas{max-width:100%}',
  '#cityPanel table{max-width:100%}',
  '#cityPanel pre{max-width:100%;overflow-x:auto;box-sizing:border-box}',
  '#cityPanel input,#cityPanel select,#cityPanel textarea{max-width:100%;box-sizing:border-box}',
  '#cityPanel button{max-width:100%;overflow-wrap:anywhere}',
  '#cityPanel .cpRow{gap:10px;min-width:0}',
  '#cityPanel .cpRow b{flex:0 0 auto;white-space:nowrap;text-align:right}',
  '#bottom .bcard,#bottom #oppCard{min-width:0;min-height:0;box-sizing:border-box}',
  '#bottom .bcard{overflow-y:auto;overflow-x:hidden;padding:12px 14px;scrollbar-width:thin}',
  '#bottom .bcard:hover{transform:none}',
  /* 底卡区新卡：占一格不撑格，超高内部滚动；既有底卡与机会卡排除在外 */
  '#bottom>*:not(.bcard):not(#oppCard){min-width:0;min-height:0;max-width:100%;' +
    'max-height:100%;overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'scrollbar-width:thin;overscroll-behavior:contain}',
  '#bottom>* *{min-width:0}',
  '#bottom img,#bottom svg,#bottom canvas{max-width:100%;height:auto}',
  '#bottom table{max-width:100%}',
  '#bottom .kpi3{flex:1 1 0;min-width:0;box-sizing:border-box}',
  '#bottom .kpi3 .v,#bottom .kpi3 .l,#bottom .kpi3 .d{white-space:nowrap;' +
    'overflow:hidden;text-overflow:ellipsis}',
  '#oppCard .ob{margin-top:8px;max-width:100%;white-space:nowrap}',
  /* 动态条：文字让位省略，右下按钮完整，新挂件不撑出右边缘 */
  '#ticker{position:relative;z-index:20;display:flex;align-items:center;gap:10px;' +
    'padding:0 12px;overflow:hidden;box-sizing:border-box;min-width:0;' +
    '-webkit-mask-image:none;mask-image:none}',
  '#ticker>*{min-width:0;max-width:100%;box-sizing:border-box}',
  '#ticker .lb{flex:0 0 auto;white-space:nowrap}',
  '#tickTxt{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#ticker .tkBtn{flex:0 0 auto;white-space:nowrap;height:42px;min-height:42px;' +
    'padding:0 13px;box-sizing:border-box}',
  '#ticker .spd{flex:0 0 auto;white-space:nowrap}',
  '#ticker .spd button{height:42px;min-height:42px;min-width:42px;padding:0 10px;' +
    'box-sizing:border-box}',

  /* ========== 五、浮层只落地图区，不压底卡/右面板/胶囊 ========== */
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
  '#ui329AmtHint{left:110px;right:auto;bottom:462px;max-width:calc(100vw - 460px);' +
    'box-sizing:border-box;flex-wrap:wrap}',
  '#ui329AmtHint button{flex:0 0 auto;white-space:nowrap}',

  /* ========== 六、抽屉页与弹窗：钳进视口四边各留 16px，新卡内部滚动 ========== */
  '#sheetWrap{padding:16px;box-sizing:border-box;max-width:100dvw;max-height:100dvh;' +
    'overflow:hidden}',
  '#sheet{width:min(1120px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'height:min(680px,calc(100dvh - 32px));max-height:calc(100dvh - 32px);' +
    'display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box}',
  '#sheet .sh{flex:0 0 auto;display:flex;align-items:center;flex-wrap:wrap;' +
    'gap:8px 10px;padding:12px 16px;box-sizing:border-box}',
  '#sheet .sh>*{min-width:0;max-width:100%;box-sizing:border-box}',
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
  /* 抽屉正文新卡：整宽钳在正文内，不撑出抽屉四边 */
  '#sheetBody>*{min-width:0;max-width:100%;box-sizing:border-box}',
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
  '.imm-overlay{padding:16px;box-sizing:border-box;max-width:100dvw;max-height:100dvh}',
  '.imm-dialog{width:min(560px,calc(100vw - 32px));max-width:calc(100vw - 32px);' +
    'max-height:calc(100dvh - 32px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box}',
  '.imm-dialog.imm-wide{width:min(680px,calc(100vw - 32px))}',
  '.imm-dialog>*{min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}',
  '.imm-dialog img,.imm-dialog svg,.imm-dialog canvas{max-width:100%;height:auto}',
  '.imm-dialog table{max-width:100%}',
  '#twin-start-screen{overflow-y:auto;overflow-x:hidden;box-sizing:border-box;' +
    'max-width:100dvw;max-height:100dvh}',
  '#twin-start-screen>*{max-width:calc(100vw - 32px);box-sizing:border-box}',

  /* ========== 七、三档宽度：1280 / 1440 / 1920 成对收放 ========== */
  /* 1920 档：右列 320，胶囊 left 20 起 x=114、宽至多 760，地图区宽 1506 */
  '@media (min-width:1920px){#twin{--v364-city:320px}#top{gap:12px;padding:0 18px}' +
    '#districts{left:20px!important;max-width:min(760px,calc(100% - 40px))}' +
    '#bottom{gap:12px;padding:4px 16px 12px}#ticker{padding:0 16px}' +
    '#sheet{width:min(1240px,calc(100vw - 48px));max-width:calc(100vw - 48px)}}',
  /* 1440 档：右列 300，胶囊 left 16 起 x=110、宽至多 660，地图区宽 1046 */
  '@media (min-width:1440px) and (max-width:1919px){#twin{--v364-city:300px}' +
    '#top{gap:8px;padding:0 12px}' +
    '#districts{left:16px!important;max-width:min(660px,calc(100% - 32px))}}',
  /* 1280 档：右列 280，胶囊 left 14 起 x=108、宽至多 600，地图区宽 906；
     先收间距字号与品牌副标签，日期天气与广州/配送完整 */
  '@media (min-width:1280px) and (max-width:1439px){#twin{--v364-city:280px}' +
    '#top{gap:6px;padding:0 10px}' +
    '#top .brand .bm,#top .brand .bs{display:none}' +
    '#top .brand .bt{font-size:17px}' +
    '#top .tchip,#top .clock,#top .date,#top .weather{padding:5px 8px;font-size:12px}' +
    '#top .tstat{padding:4px 7px}#top .tstat .v{font-size:15px}#top .tstat .l{font-size:10px}' +
    '#top .tbtn{width:40px;min-width:40px;height:40px;min-height:40px}' +
    '#top #dmCtl .tbtn{width:auto;padding:0 8px}' +
    '#districts{left:14px!important;max-width:min(600px,calc(100% - 28px));padding:7px}' +
    '#districts button{padding:6px 12px;font-size:12px}' +
    '#bottom{gap:8px;padding:4px 10px 8px}#bottom .bcard{padding:10px 12px}' +
    '#ticker{gap:8px}#ticker .tkBtn{padding:0 10px}}',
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
  '@media (max-width:960px){#rail{max-width:calc(100vw - 20px);overflow-x:auto;' +
    'overflow-y:hidden;box-sizing:border-box}' +
    '#rail button{flex:0 0 auto;width:auto}' +
    '#districts{left:70px!important;right:10px;' +
    'max-width:calc(100% - 80px);max-height:calc(100% - 24px)}' +
    '#center>.glass:not(#mapTools):not(#tradeCard){max-width:calc(100% - 20px);' +
    'max-height:calc(100% - 20px)}' +
    '#toast{left:50%;bottom:104px;width:calc(100vw - 24px);max-width:calc(100vw - 24px)}' +
    '#evPanel{right:10px;bottom:104px;width:min(380px,calc(100vw - 20px));' +
    'max-width:calc(100vw - 20px);max-height:calc(100dvh - 168px)}' +
    '#ui329AmtHint{left:12px;bottom:116px;max-width:calc(100vw - 24px)}}',

  /* ========== 八、矮屏：浮层底边与行高同步收 ========== */
  '@media (max-height:980px) and (min-width:961px){' +
    '#twin{grid-template-rows:58px minmax(0,1fr) 160px 48px}' +
    '#rail button{min-height:40px;padding:5px 2px;gap:2px}' +
    '#rail button .sub{display:none}' +
    '#toast{bottom:370px}#evPanel{bottom:292px}#ui329AmtHint{bottom:448px}}',
  '@media (max-height:860px) and (min-width:961px){' +
    '#twin{grid-template-rows:56px minmax(0,1fr) 148px 46px}' +
    '#rail button{min-height:36px;padding:4px 2px;gap:2px}' +
    '#rail button .sub{display:none}' +
    '#ticker .tkBtn,#ticker .spd button{height:38px;min-height:38px}' +
    '#toast{bottom:356px}#evPanel{bottom:278px}#ui329AmtHint{bottom:434px}}',
  '@media (max-height:700px) and (min-width:961px){' +
    '#twin{grid-template-rows:54px minmax(0,1fr) 132px 44px}' +
    '#rail button{min-height:30px;padding:2px;font-size:11px}' +
    '#ticker .tkBtn,#ticker .spd button{height:36px;min-height:36px}' +
    '#toast{bottom:338px}#evPanel{bottom:260px}#ui329AmtHint{bottom:416px}}',

  /* ========== 九、焦点金圈 / 减少动态 ========== */
  '#top button:focus-visible,#districts button:focus-visible,#rail button:focus-visible,' +
    '#ticker button:focus-visible,#sheetTabs button:focus-visible{' +
    'outline:2px solid #F5C86B!important;outline-offset:2px;' +
    'box-shadow:0 0 0 5px rgba(245,200,107,.30),0 10px 24px rgba(2,8,18,.40)}',
  '@media (prefers-reduced-motion: reduce){' +
    '#districts button,#top .tbtn,#rail button,#bottom .bcard{' +
    'transition:none!important;transform:none!important}}',
].join('\n');

/* ---------- 水面反光与绿化街道层次：只改昼夜调色不覆盖的项 ---------- */
var V364_PAINT = [
  /* 江面更实，天光反光才有底；水色仍归昼夜调色管 */
  ['water', 'fill-opacity', 0.96],
  /* 岸线高光带随缩放变宽变柔，像天光落在水面上 */
  ['water-shine', 'line-blur',
    ['interpolate', ['linear'], ['zoom'], 11.5, 4.2, 13, 5.6, 15, 7.4, 16.5, 9.0]],
  ['water-shine', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 11.5, 3.0, 13, 5.4, 15, 8.4, 16.5, 12.0]],
  /* 岸线描边微柔，江岸与街面交界不生硬 */
  ['water-line', 'line-width',
    ['interpolate', ['linear'], ['zoom'], 11, 1.0, 13, 1.7, 15, 2.5]],
  ['water-line', 'line-blur', 0.6],
  /* 主干道两侧绿带边缘柔化，读作成片树冠不是绿条 */
  ['green-belt', 'line-blur',
    ['interpolate', ['linear'], ['zoom'], 13.4, 2.0, 15, 3.2, 16.5, 4.4]],
  ['green-belt', 'line-opacity', 0.80],
  /* 园路与人行道更清，街面层次分得开 */
  ['paths-green', 'line-opacity', 0.86],
  ['road-sidewalk', 'line-blur', 1.2],
  ['road-sidewalk', 'line-opacity', 0.58],
  /* 次干道路缘补齐分级：高速最实、主干次之、次干最淡 */
  ['casing-minor', 'line-opacity', 0.82],
  /* 远景高楼雾晕略增，近楼实、远楼虚，纵深拉开 */
  ['b3-skyline-halo', 'fill-extrusion-opacity',
    ['interpolate', ['linear'], ['zoom'], 12.0, 0, 12.6, 0.34, 13.8, 0.26, 14.45, 0]],
  /* 江名描边微柔，浮在水面上不抢楼群 */
  ['labels-water', 'text-halo-width', 1.6],
  ['labels-water', 'text-halo-blur', 0.6],
];

function v364ApplyMap(map) {
  try {
    if (!map || !map.getLayer || !map.setPaintProperty) return false;
    V364_PAINT.forEach(function (row) {
      try { if (map.getLayer(row[0])) map.setPaintProperty(row[0], row[1], row[2]); } catch (e) {}
    });
    return !!(map.getLayer('water') && map.getLayer('water-shine'));
  } catch (e) { return false; }
}
/* 切城重建样式会丢属性：查一处落点，不在就重落，不靠猜时机 */
function v364PaintIntact(map) {
  try {
    if (!map || !map.getPaintProperty) return true;
    return map.getPaintProperty('water', 'fill-opacity') === 0.96;
  } catch (e) { return false; }
}
var _v364Map = null, _v364PaintDone = false, _v364Watching = false;
function v364Tick() {
  try {
    var cr = (typeof CITYREAL !== 'undefined') ? CITYREAL :
      (typeof window !== 'undefined' ? window.CITYREAL : null);
    var map = cr && cr._map ? cr._map() : null;
    if (!map) { _v364Map = null; _v364PaintDone = false; return false; }
    var fresh = map !== _v364Map;
    if (fresh || !_v364PaintDone || !v364PaintIntact(map)) {
      _v364Map = map;
      _v364PaintDone = v364ApplyMap(map);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
function v364Install() {
  try {
    if (typeof document === 'undefined' || !document.head) return false;
    var old = document.getElementById && document.getElementById('v364-style');
    if (old) { old.textContent = V364_CSS; }
    else {
      var el = document.createElement('style');
      el.id = 'v364-style';
      el.textContent = V364_CSS;
      document.head.appendChild(el);
    }
    v364Tick();
    if (!_v364Watching && typeof setInterval === 'function') {
      _v364Watching = true;
      setInterval(v364Tick, 1500);
    }
    return true;
  } catch (e) { return false; }
}
v364Install();
/* ================= 地图纵深与零重叠加固结束 v3.64 ================= */
