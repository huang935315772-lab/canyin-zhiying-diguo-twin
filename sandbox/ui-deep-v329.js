/* ================= 界面深优 v3.29（sandbox/ui-deep-v329.js） =================
 * 只动样式与界面呈现：信息降噪、状态带字带形不只靠颜色、容器分层；
 * 焦点双圈、触控至少 44px、长名截断而金额永不截、减少动态、数字等宽。
 * 不改任何数值逻辑、不改存档、不改版本字串；K 线终端保留原样，
 * 只给读数加等宽数字，不挪位、不改色。
 *
 * 集成（集成组照此接一行）：本文件排在 immersion-ui.js 之后拼入即可，
 * 加载时自己挂样式与「金额点读」，重复拼入只挂一次。挂不上就静默，
 * 原界面照常。刷新页面回到原样，不进存档。
 *
 * 新交互「金额点读」：点任意一处金额（指标卡、账行、表格里的钱），
 * 就地浮出一张小卡，把这笔钱的完整写法与它所在的名目原样放大摆出来，
 * 再点任意处或按 Esc 收起。数字全部抄界面上现成的账面文字，
 * 不另算、不补数；按钮与输入框里的金额不抢点，原操作照常。 */
var UI329_CSS = [
  /* ---------- 通用底座：数字等宽、焦点双圈、减少动态 ---------- */
  '.kpiS .v,.kvR .r,.imm-fv,.ccalAmt,.pstRowS,.ss-ledger,.d3-stats,.hq3-stats,.hd3-stats,#kltReadout,#lstReadout,table.pl td,table.tbl td,.pill{font-variant-numeric:tabular-nums lining-nums}',
  'button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--gold,#F5C86B);outline-offset:2px;box-shadow:0 0 0 5px rgba(10,22,40,.92),0 0 0 7px rgba(245,200,107,.55)}',
  'button,a,input,select,textarea{touch-action:manipulation;-webkit-tap-highlight-color:rgba(245,200,107,.25)}',
  '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}',
  /* ---------- 容器分层：外卡沉、内卡浮、标题定锚 ---------- */
  '.miniCard.glass{border-top:2px solid rgba(245,200,107,.38);box-shadow:0 10px 26px rgba(0,0,0,.34),inset 0 1px 0 rgba(255,243,214,.07)}',
  '.miniCard .kpiS.glass,.miniCard .miniCard.glass{border-top:1px solid rgba(125,195,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.05)}',
  '.miniCard h4{text-wrap:balance;letter-spacing:.02em}',
  '.kpiS{min-width:0}',
  '.kpiS .l{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.kpiS .v{white-space:nowrap;overflow:visible}',
  '.kpiS .d{line-height:1.55;text-wrap:pretty}',
  '.kvR{gap:12px;min-height:44px}',
  '.kvR>span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis}',
  '.kvR .r{flex:none;white-space:nowrap;overflow:visible}',
  '.cpNote,.imm-empty{line-height:1.7;text-wrap:pretty}',
  /* ---------- 状态不只靠颜色：形与字一起 ---------- */
  '.pill{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}',
  '.pill.warn::before{content:"▲";font-size:9px}',
  '.pill.red::before{content:"✕";font-size:9px;font-weight:900}',
  '.pill.mid::before{content:"●";font-size:8px}',
  '.pill.blue::before{content:"◆";font-size:8px}',
  '.pill.gold::before{content:"★";font-size:9px}',
  '.alertStrip{border-left:3px solid var(--gold,#F5C86B);line-height:1.65}',
  '.alertChip{min-height:32px;display:inline-flex;align-items:center}',
  /* ---------- 顶栏与左栏 ---------- */
  '#rail button{min-height:44px}',
  '#rail button .ic{flex:none}',
  '#immBell{position:relative;min-width:44px;min-height:44px}',
  '#immPrestige{white-space:nowrap;font-variant-numeric:tabular-nums}',
  '.actBtn{min-height:44px;padding-top:8px;padding-bottom:8px}',
  'select,input[type="text"],input[type="number"],input[type="search"],input[type="email"],input[type="password"]{min-height:44px}',
  '@media (pointer:coarse){table.pl button,table.tbl button,.imm-qrow button{min-height:44px;min-width:44px}}',
  /* ---------- 地图与城市面板 ---------- */
  '#cityPanel{overscroll-behavior:contain;scrollbar-width:thin}',
  '.cpRow{gap:12px;min-height:28px;align-items:baseline}',
  '.cpRow>span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.cpRow b{flex:none;white-space:nowrap;font-variant-numeric:tabular-nums}',
  '.cpTbl td{font-variant-numeric:tabular-nums}',
  '.cpTbl td:first-child{max-width:9em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.dyn-panel,.dyn-overview{overscroll-behavior:contain}',
  '.pstTab{min-height:44px}',
  '.pstRowN{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.pstRowS{flex:none;white-space:nowrap}',
  /* ---------- 底卡与待办 ---------- */
  '.mbItem,.ccalItem{min-height:44px;gap:12px}',
  '.mbTitle,.ccalTitle{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.ccalAmt{flex:none;white-space:nowrap;overflow:visible}',
  '.imm-qrow{min-height:44px}',
  '.imm-q-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.imm-mrow{min-height:44px}',
  /* ---------- 总部十四中心与部门工作台 ---------- */
  '.deptGrid .dept,.orgNode{min-width:0}',
  '.dept .dt2,.orgNode .sn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.wbNav button,[data-wb]{min-height:44px}',
  '.wbBody,.wbWrap{overscroll-behavior:contain}',
  '.bar2{border-radius:99px;overflow:hidden}',
  '.staffBar{border-radius:99px;overflow:hidden}',
  '.revCard .rh{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.revCard .rc{white-space:nowrap;font-variant-numeric:tabular-nums}',
  /* ---------- 门店与总部与房产的立体装修 ---------- */
  '.d3-btn,.hq3-btn,.hd3-btn{min-height:44px;min-width:44px}',
  '.d3-tab,.hq3-tab,.hd3-tab{min-height:44px}',
  '.d3-card .nm,.hq3-card .nm,.hd3-card .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.d3-card .pr,.hq3-card .pr,.hd3-card .pr{white-space:nowrap;font-variant-numeric:tabular-nums}',
  '.d3-card .ds,.hq3-card .ds,.hd3-card .ds{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.5}',
  '.d3-selbar button,.hq3-selbar button,.hd3-selbar button{min-height:44px;min-width:44px}',
  '.d3-side,.hq3-side,.hd3-side{overscroll-behavior:contain;scrollbar-width:thin}',
  /* ---------- 资本市场与私人银行与创始人房产 ---------- */
  'table.tbl th,table.pl th{text-wrap:balance}',
  'table.tbl td,table.pl td{line-height:1.5}',
  '.formGrid label{line-height:1.6}',
  '.formGrid input,.formGrid select{min-height:44px;font-variant-numeric:tabular-nums}',
  '.cap-stocks td:first-child{max-width:11em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  /* K 线终端保留原样：只让读数等宽对齐，不挪位、不改色、不加框 */
  '#kltReadout{font-variant-numeric:tabular-nums lining-nums}',
  /* ---------- 设置与弹窗 ---------- */
  '.setRow{min-height:44px;gap:12px}',
  '.imm-overlay{overscroll-behavior:contain}',
  '.imm-dialog{max-height:calc(100dvh - 36px);overscroll-behavior:contain;scrollbar-width:thin}',
  '.imm-title{text-wrap:balance}',
  '.imm-fk{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.imm-fv{flex:none;white-space:nowrap;overflow:visible}',
  '.imm-opt{min-height:48px}',
  /* ---------- 启动屏 ---------- */
  '.ss-btn{min-height:52px}',
  '.ss-btn-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.ss-btn-sub{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.5}',
  '.ss-phase-btn{min-height:44px;min-width:44px}',
  '.ss-savedat{font-variant-numeric:tabular-nums;white-space:nowrap}',
  /* ---------- 金额点读 ---------- */
  '.kpiS .v,.kvR .r,.imm-fv,.ccalAmt{cursor:zoom-in}',
  '#ui329AmtPop{position:fixed;z-index:950;max-width:min(340px,calc(100vw - 32px));padding:14px 16px 12px;border-radius:12px;background:rgba(10,22,40,.97);border:1px solid rgba(245,200,107,.65);box-shadow:0 16px 42px rgba(0,0,0,.6);color:#EAF2FB}',
  '#ui329AmtPop .ui329-k{font-size:12px;font-weight:800;color:var(--mut,#9FB4CC);line-height:1.5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#ui329AmtPop .ui329-v{font-size:24px;font-weight:900;color:#FFF3D6;line-height:1.3;margin-top:2px;white-space:nowrap;font-variant-numeric:tabular-nums lining-nums}',
  '#ui329AmtPop .ui329-n{font-size:11.5px;font-weight:700;color:var(--mut,#9FB4CC);margin-top:6px;line-height:1.6}',
  '#ui329AmtHint{position:fixed;right:18px;bottom:18px;z-index:940;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 14px;border-radius:99px;background:rgba(10,22,40,.94);border:1px solid rgba(245,200,107,.5);box-shadow:0 12px 30px rgba(0,0,0,.5);color:#FFF3D6;font-size:12.5px;font-weight:800}',
  '#ui329AmtHint button{min-height:44px;min-width:44px;border-radius:99px;border:1px solid rgba(245,200,107,.55);background:rgba(232,137,12,.18);color:#FFD98A;font-family:inherit;font-weight:900;cursor:pointer}'
].join('\n');

/* 金额长相：带 ¥ 或带万/亿/元/% 的短文字才算，免得把整段话当金额。 */
function ui329IsAmtText(txt) {
  var s = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
  if (!s || s.length > 42) return false;
  if (/[¥￥]/.test(s) && /\d/.test(s)) return true;
  return /^-?[\d,]+(\.\d+)?\s*(万|亿|元|%)$/.test(s);
}
function ui329Clean(txt) {
  return String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
}
/* 名目：指标卡看它的标名，账行看行首，表格看同行第一格，
 * 再不行看所在卡片的标题；都读不到就只摆金额本身。 */
function ui329LabelOf(el) {
  try {
    var card = el && el.closest ? el.closest('.kpiS') : null;
    if (card && card.querySelector) {
      var l = card.querySelector('.l');
      if (l && ui329Clean(l.textContent)) return ui329Clean(l.textContent);
      var d = card.querySelector('.d');
      if (d && ui329Clean(d.textContent)) return ui329Clean(d.textContent);
    }
    var row = el && el.closest ? el.closest('.kvR,.ccalItem,.mbItem,tr') : null;
    if (row && row.querySelector) {
      var first = row.querySelector('td,th,span');
      if (first && first !== el && ui329Clean(first.textContent) &&
          !ui329IsAmtText(first.textContent)) {
        return ui329Clean(first.textContent).slice(0, 40);
      }
    }
    var box = el && el.closest ? el.closest('.miniCard,.imm-dialog,#cityPanel') : null;
    if (box && box.querySelector) {
      var h = box.querySelector('h4,.imm-title,.cpT');
      if (h && ui329Clean(h.textContent)) return ui329Clean(h.textContent).slice(0, 40);
    }
  } catch (e) {}
  return '';
}
var _ui329Pop = null, _ui329Hint = null, _ui329Used = false;
function ui329ClosePop() {
  if (_ui329Pop && _ui329Pop.parentNode) _ui329Pop.parentNode.removeChild(_ui329Pop);
  _ui329Pop = null;
}
function ui329HideHint() {
  if (_ui329Hint && _ui329Hint.parentNode) _ui329Hint.parentNode.removeChild(_ui329Hint);
  _ui329Hint = null;
}
function ui329ShowPop(el) {
  if (typeof document === 'undefined' || !document.body) return false;
  ui329ClosePop();
  var pop = document.createElement('div');
  pop.id = 'ui329AmtPop';
  pop.setAttribute('role', 'status');
  pop.setAttribute('aria-live', 'polite');
  var label = ui329LabelOf(el);
  var k = document.createElement('div'); k.className = 'ui329-k';
  k.textContent = label || '这笔钱';
  var v = document.createElement('div'); v.className = 'ui329-v';
  v.textContent = ui329Clean(el.textContent);
  var n = document.createElement('div'); n.className = 'ui329-n';
  n.textContent = '账面上的完整写法就是这样。再点任意处收起。';
  pop.appendChild(k); pop.appendChild(v); pop.appendChild(n);
  document.body.appendChild(pop);
  try {
    var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    var w = pop.offsetWidth || 300, h = pop.offsetHeight || 120;
    var x = r ? r.left : 24, y = r ? r.bottom + 10 : 24;
    x = Math.max(16, Math.min(x, window.innerWidth - w - 16));
    if (y + h > window.innerHeight - 16) y = Math.max(16, (r ? r.top : 24) - h - 10);
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  } catch (e) { pop.style.left = '16px'; pop.style.top = '16px'; }
  _ui329Pop = pop;
  _ui329Used = true;
  ui329HideHint();
  return true;
}
function ui329OnClick(e) {
  var t = e && e.target;
  if (!t || !t.closest) return;
  if (_ui329Pop && t.closest('#ui329AmtPop')) return;
  /* 按钮、链接、输入框、启动屏与行情图上的点按一律不抢。 */
  if (t.closest('button,a,input,select,textarea,canvas,[data-ss],.ss-btn,#ui329AmtHint')) {
    ui329ClosePop();
    return;
  }
  var el = t.closest('.kpiS .v,.kvR .r,.imm-fv,.ccalAmt,.cpRow b,.revCard .rc,table.pl td,table.tbl td');
  if (el && ui329IsAmtText(el.textContent)) { ui329ShowPop(el); return; }
  ui329ClosePop();
}
var _ui329Installed = false;
function ui329Install() {
  if (_ui329Installed) return false;
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function') return false;
  try {
    if (document.getElementById && document.getElementById('ui329Style')) {
      _ui329Installed = true; return false;
    }
    var style = document.createElement('style');
    style.id = 'ui329Style';
    style.textContent = UI329_CSS;
    (document.head || document.documentElement).appendChild(style);
  } catch (e) { return false; }
  _ui329Installed = true;
  try {
    document.addEventListener('click', ui329OnClick, false);
    document.addEventListener('keydown', function (e) {
      if (e && (e.key === 'Escape' || e.keyCode === 27)) ui329ClosePop();
    }, false);
    /* 一句小提示摆在右下角，点过金额或点「知道了」就收走，
     * 只活在这一页，不进存档。 */
    var armHint = function () {
      try {
        if (_ui329Used || !document.body || document.getElementById('ui329AmtHint')) return;
        var hint = document.createElement('div');
        hint.id = 'ui329AmtHint';
        var txt = document.createElement('span');
        txt.textContent = '点一下金额，就能看清完整的数字';
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = '知道了';
        btn.setAttribute('aria-label', '收起这句提示');
        btn.addEventListener('click', ui329HideHint);
        hint.appendChild(txt); hint.appendChild(btn);
        document.body.appendChild(hint);
        _ui329Hint = hint;
      } catch (err) {}
    };
    if (document.readyState === 'loading' && document.addEventListener) {
      document.addEventListener('DOMContentLoaded', armHint);
    } else armHint();
  } catch (e) {}
  return true;
}
try { ui329Install(); } catch (e) {}
