/* CityLive 2D: dynamic city map — districts, traffic flow, day/night, weather.
   Entered from the national map; replaces the 3D city. */
(function () {
  const style = document.createElement('style');
  style.textContent = `
  #c2Full{position:fixed;inset:0;z-index:500;background:#0E141B;display:none;flex-direction:column}
  #c2Full.on{display:flex}
  #c2Bar{display:flex;align-items:center;gap:8px;padding:10px 12px;color:#EDEAE0;background:linear-gradient(180deg,#1B2129,#12161C);flex-wrap:wrap}
  #c2Bar button{background:#E8890C;color:#fff;border:none;border-radius:9px;padding:7px 12px;font-weight:800}
  #c2Wx{background:#232B35!important;color:#EDEAE0!important;border:1px solid #3A4552!important}
  #c2Clock{font-size:12px;color:#F3C26B;font-weight:700}
  #c2Layers{display:flex;gap:6px;padding:8px 12px;background:#141A21}
  .c2chip{border:1px solid #3A4552;background:#1B232D;color:#9AA3AD;border-radius:999px;padding:4px 11px;font-size:11px;font-weight:700}
  .c2chip.on{background:#E8890C;border-color:#E8890C;color:#fff}
  #c2Stage{flex:1;position:relative;overflow:hidden;background:#DFE5DA}
  #c2Stage svg{width:100%;height:100%;display:block;touch-action:none}
  .c2pin{cursor:pointer}
  @keyframes c2pulse{0%{opacity:.55}50%{opacity:.12}100%{opacity:.55}}
  .c2pulse{animation:c2pulse 2.2s infinite}
  #c2Sheet{position:absolute;left:10px;right:10px;bottom:12px;background:rgba(16,22,30,.94);color:#EDEAE0;border:1px solid rgba(243,194,107,.35);border-radius:14px;padding:12px 14px;display:none;z-index:5}
  #c2Sheet.on{display:block}
  #c2Sheet h4{margin:0 0 4px;font-size:15px}
  #c2Sheet p{margin:2px 0;font-size:12px;color:#B9C0C9;line-height:1.7}
  #c2Sheet .x{position:absolute;right:10px;top:8px;background:none;border:none;color:#9AA3AD;font-size:16px}
  `;
  document.head.appendChild(style);
  const overlay = document.createElement('div');
  overlay.id = 'c2Full';
  overlay.innerHTML = `<div id="c2Bar"><button id="c2Exit">← 返回地图</button><span id="c2Title">城市地图</span><span id="c2Clock"></span><button id="c2Wx"></button></div>
  <div id="c2Layers">
    <button class="c2chip on" data-l="heat">商圈热力</button>
    <button class="c2chip on" data-l="traffic">交通流量</button>
    <button class="c2chip on" data-l="rivals">竞品</button>
    <button class="c2chip on" data-l="cand">候选铺位</button>
  </div>
  <div id="c2Stage"></div><div id="c2Sheet"></div>`;
  document.body.appendChild(overlay);
  const stage = overlay.querySelector('#c2Stage');
  const sheet = overlay.querySelector('#c2Sheet');
  const clockEl = overlay.querySelector('#c2Clock');
  const wxEl = overlay.querySelector('#c2Wx');

  function hashN(str, salt) { let h = 7; const s = str + ':' + salt; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }
  const RIVER_CITIES = ['上海市', '广州市', '武汉市', '南京市', '重庆市', '杭州市', '成都市', '天津市'];
  const WXS = [
    { k: 'sun', name: '晴', icon: '☀', fx: '到店客流平稳' },
    { k: 'cloud', name: '多云', icon: '☁', fx: '客流无明显变化' },
    { k: 'rain', name: '小雨', icon: '🌧', fx: '外卖 +24% · 到店 -8%' },
    { k: 'storm', name: '暴雨', icon: '⛈', fx: '外卖 +45% · 到店 -22%' },
    { k: 'snow', name: '雪', icon: '❄', fx: '热饮火锅 +30% · 路况缓慢' },
    { k: 'fog', name: '雾', icon: '🌫', fx: '到店 -12% · 能见度低' }
  ];
  let open = false, raf = 0, cfg = null;
  let hour = 10, day = 214, wxIdx = 0, wxTimer = 0, wxHold = 0, tempBase = 24, flashT = 0, lightningAt = 6;
  let cars = [], roadPaths = [], view = { x: 0, y: 0, k: 1 };
  const layers = { heat: true, traffic: true, rivals: true, cand: true };

  const DIST = [
    { name: '核心商圈', fill: '#F3D9AE', roof: '#B08D5A' },
    { name: '写字楼', fill: '#D3DEE8', roof: '#7E97AC' },
    { name: '大学城', fill: '#DCE8D2', roof: '#8AA87E' },
    { name: '居民区', fill: '#EFE6D2', roof: '#B49B78' },
    { name: '老城区', fill: '#EBDCC8', roof: '#A8875F' },
    { name: '滨江新区', fill: '#D8E4DA', roof: '#84A48E' }
  ];

  function buildMap(c) {
    const R = rng(hashN(c.city, 'map2d'));
    const hasRiver = RIVER_CITIES.includes(c.city);
    const W = 400, H = 560;
    // avenues: slightly bent polylines
    const vX = [86, 200, 314].map(x => x + (R() - .5) * 22);
    const hY = [104, 218, 332, 446].map(y => y + (R() - .5) * 18);
    const vPath = vX.map((x, i) => `M ${x} -10 Q ${x + (i % 2 ? 14 : -14)} ${H / 2} ${x + (R() - .5) * 16} ${H + 10}`);
    const hPath = hY.map((y, i) => `M -10 ${y} Q ${W / 2} ${y + (i % 2 ? -12 : 12)} ${W + 10} ${y + (R() - .5) * 14}`);
    // district assignment per block (cols x rows)
    const cols = [8, ...vX, W - 8], rows = [8, ...hY, H - 8];
    const centerBi = 1 + Math.floor(R() * 2), centerBj = 1 + Math.floor(R() * 2);
    let blocks = '', footprints = '', labels = '', windows = '';
    const blockRects = [];
    for (let bi = 0; bi < 3; bi++) for (let bj = 0; bj < 4; bj++) {
      const x0 = cols[bi] + 7, x1 = cols[bi + 1] - 7, y0 = rows[bj] + 7, y1 = rows[bj + 1] - 7;
      const isC = bi === centerBi && bj === centerBj;
      const dt = isC ? DIST[0] : DIST[1 + Math.floor(R() * (DIST.length - 1))];
      blockRects.push({ x0, x1, y0, y1, dt, isC });
      blocks += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="7" fill="${dt.fill}"/>`;
      labels += `<text x="${(x0 + x1) / 2}" y="${y0 + 15}" font-size="9.5" font-weight="700" fill="#6B5F49" text-anchor="middle" opacity="0.85">${dt.name}</text>`;
      // building footprints inside the block
      const bw = x1 - x0, bh = y1 - y0;
      const nx = Math.max(2, Math.floor(bw / 26)), ny = Math.max(2, Math.floor(bh / 24));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        if (R() < .18) continue;
        const fx = x0 + 6 + i * (bw - 10) / nx + R() * 3, fy = y0 + 16 + j * (bh - 20) / ny + R() * 3;
        const fw = 9 + R() * 9, fh = 7 + R() * 7;
        footprints += `M${fx.toFixed(1)} ${fy.toFixed(1)}h${fw.toFixed(1)}v${fh.toFixed(1)}h${(-fw).toFixed(1)}Z`;
        if (R() < .5) windows += `<rect x="${(fx + fw / 2 - .8).toFixed(1)}" y="${(fy + fh / 2 - .8).toFixed(1)}" width="1.7" height="1.7" fill="#FFD9A0"/>`;
      }
    }
    // park block overlay on a random corner block
    const parkPool = blockRects.filter(b => !b.isC);
    const park = parkPool[Math.floor(R() * parkPool.length)];
    const parkSvg = `<rect x="${park.x0}" y="${park.y0}" width="${park.x1 - park.x0}" height="${park.y1 - park.y0}" rx="7" fill="#A9C795"/>
      ${Array.from({ length: 12 }, () => `<circle cx="${(park.x0 + R() * (park.x1 - park.x0)).toFixed(0)}" cy="${(park.y0 + R() * (park.y1 - park.y0)).toFixed(0)}" r="${(2.4 + R() * 2).toFixed(1)}" fill="#7FA663"/>`).join('')}
      <text x="${(park.x0 + park.x1) / 2}" y="${park.y0 + 15}" font-size="9.5" font-weight="700" fill="#41603A" text-anchor="middle">市民公园</text>`;
    // river
    const riverSvg = hasRiver ? `<path d="M -10 ${H * .78} Q ${W * .4} ${H * .7} ${W + 10} ${H * .84}" stroke="#8FB8D8" stroke-width="30" fill="none" stroke-linecap="round"/>
      <path d="M -10 ${H * .78} Q ${W * .4} ${H * .7} ${W + 10} ${H * .84}" stroke="#A9CCE8" stroke-width="22" fill="none" stroke-linecap="round"/>` : '';
    // heat blobs around center
    const cc = blockRects.find(b => b.isC);
    const heatSvg = `<g id="c2Heat"><circle cx="${(cc.x0 + cc.x1) / 2}" cy="${(cc.y0 + cc.y1) / 2}" r="86" fill="url(#c2hg)"/><circle cx="${(cc.x0 + cc.x1) / 2 + 60}" cy="${(cc.y0 + cc.y1) / 2 + 90}" r="52" fill="url(#c2hg)"/></g>`;
    // roads
    const roadsSvg = [...vPath, ...hPath].map(d => `<path d="${d}" stroke="#FFFFFF" stroke-width="13" fill="none" stroke-linecap="round"/>`).join('')
      + [...vPath, ...hPath].map(d => `<path class="c2road" d="${d}" stroke="#4A5058" stroke-width="9.5" fill="none" stroke-linecap="round"/>`).join('')
      + [...vPath, ...hPath].map(d => `<path d="${d}" stroke="#E8E4D2" stroke-width="0.8" fill="none" stroke-dasharray="7 6" opacity="0.8"/>`).join('');
    // minor streets
    let minor = '';
    for (let i = 0; i < 7; i++) { const x = 30 + R() * 340; minor += `<path d="M ${x} ${R() * 60} L ${x + (R() - .5) * 30} ${300 + R() * 200}" stroke="#FFFFFF" stroke-width="3.4" fill="none" opacity="0.5"/>`; }
    return { svg: { blocks, footprints, labels, windows, parkSvg, riverSvg, heatSvg, roadsSvg, minor }, cc, blockRects, R };
  }

  function pinSvg(x, y, kind, label) {
    if (kind === 'store') return `<g class="c2pin" data-kind="store" data-label="${label}" transform="translate(${x},${y})">
      <circle r="13" fill="#E8890C" opacity="0.3" class="c2pulse"/><circle r="8.5" fill="#E8890C" stroke="#fff" stroke-width="2"/>
      <text y="3.4" font-size="8.5" font-weight="800" fill="#fff" text-anchor="middle">店</text>
      <text y="-13" font-size="9" font-weight="800" fill="#7A4A00" text-anchor="middle" stroke="#FFF8EA" stroke-width="2.6" paint-order="stroke">${label}</text></g>`;
    if (kind === 'rival') return `<g class="c2pin" data-kind="rival" data-label="${label}" transform="translate(${x},${y})">
      <circle r="7" fill="#4A4238" stroke="#fff" stroke-width="1.8"/><text y="3" font-size="7.5" font-weight="800" fill="#EDEAE0" text-anchor="middle">竞</text>
      <text y="-11" font-size="8.5" font-weight="700" fill="#4A4238" text-anchor="middle" stroke="#FFF8EA" stroke-width="2.6" paint-order="stroke">${label}</text></g>`;
    return `<g class="c2pin" data-kind="cand" data-label="${label}" transform="translate(${x},${y})">
      <rect x="-11" y="-8" width="22" height="16" rx="3" fill="#FFF3D6" stroke="#E8890C" stroke-width="1.6" stroke-dasharray="4 2.4"/>
      <text y="3.4" font-size="8.5" font-weight="800" fill="#B96A00" text-anchor="middle">租</text>
      <text y="-13" font-size="8.5" font-weight="700" fill="#8A5A00" text-anchor="middle" stroke="#FFF8EA" stroke-width="2.6" paint-order="stroke">${label}</text></g>`;
  }

  function openCity(c) {
    cfg = c;
    tempBase = 19 + hashN(c.city, 'tmp') % 11; wxTimer = 0;
    const M = buildMap(c);
    const R = M.R;
    // place pins: stores near center & spread, rivals, candidates
    const spots = [];
    const near = (bx, by, jx, jy) => [bx + (R() - .5) * jx, by + (R() - .5) * jy];
    const ccx = (M.cc.x0 + M.cc.x1) / 2, ccy = (M.cc.y0 + M.cc.y1) / 2;
    let pins = '', trade = '';
    (c.stores || []).forEach((name, i) => {
      const b = M.blockRects[Math.floor(R() * M.blockRects.length)];
      const [x, y] = i === 0 ? near(ccx, ccy, 30, 26) : near((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 34, 30);
      spots.push({ kind: 'store', name, x, y });
      trade += `<circle cx="${x}" cy="${y}" r="34" fill="#E8890C" opacity="0.07"/><circle cx="${x}" cy="${y}" r="34" fill="none" stroke="#E8890C" stroke-width="0.8" stroke-dasharray="3 3" opacity="0.4"/>`;
      pins += pinSvg(x, y, 'store', name);
    });
    const rivalNames = ['老灶台', '川香阁', '巷子口'];
    let rivals = '';
    rivalNames.forEach((name, i) => {
      const b = M.blockRects[Math.floor(R() * M.blockRects.length)];
      const [x, y] = near((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 40, 34);
      spots.push({ kind: 'rival', name, x, y });
      rivals += pinSvg(x, y, 'rival', name);
    });
    let cands = '';
    const nCand = c.status === 'in' ? 1 : 2;
    for (let i = 0; i < nCand; i++) {
      const b = M.blockRects[Math.floor(R() * M.blockRects.length)];
      const [x, y] = near((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 30, 26);
      spots.push({ kind: 'cand', name: '候选铺位 ' + (i + 1), x, y, idx: i });
      cands += pinSvg(x, y, 'cand', '候选铺位 ' + (i + 1));
    }
    // mall + landmark markers
    const mallPin = `<g transform="translate(${ccx},${ccy + 34})"><rect x="-26" y="-9" width="52" height="18" rx="4" fill="#0F1B2D"/><text y="3.4" font-size="9" font-weight="800" fill="#F3C26B" text-anchor="middle">星火广场</text></g>`;
    // weather streaks + snow + fog + night layers
    let rainLines = '';
    for (let i = 0; i < 46; i++) rainLines += `<line x1="${(i * 37) % 430 - 20}" y1="${(i * 53) % 560}" x2="${(i * 37) % 430 - 26}" y2="${(i * 53) % 560 + 13}" stroke="#BFD4E6" stroke-width="1.1" opacity="0.75"/>`;
    let snowDots = '';
    for (let i = 0; i < 60; i++) snowDots += `<circle cx="${(i * 41) % 400}" cy="${(i * 67) % 560}" r="${1 + (i % 3) * 0.5}" fill="#FFFFFF" opacity="0.9"/>`;
    stage.innerHTML = `<svg viewBox="0 0 400 560" id="c2Svg">
      <defs><radialGradient id="c2hg"><stop offset="0%" stop-color="#E8890C" stop-opacity="0.34"/><stop offset="100%" stop-color="#E8890C" stop-opacity="0"/></radialGradient>
      <filter id="c2blur"><feGaussianBlur stdDeviation="7"/></filter></defs>
      <g id="c2World">
        <rect x="-60" y="-60" width="520" height="680" fill="#DFE5DA"/>
        ${M.svg.riverSvg}
        ${M.svg.blocks}
        ${M.svg.parkSvg}
        <path d="${M.svg.footprints}" fill="#9AA5A8" opacity="0.55"/>
        ${M.svg.minor}
        ${M.svg.roadsSvg}
        <g id="c2HeatWrap">${layers.heat ? M.svg.heatSvg : ''}</g>
        ${trade}
        ${mallPin}
        ${M.svg.labels}
        <rect id="c2Night" x="-60" y="-60" width="520" height="680" fill="#101E33" opacity="0" pointer-events="none"/>
        <g id="c2Windows" opacity="0">${M.svg.windows}</g>
        <g id="c2Rivals">${layers.rivals ? rivals : ''}</g>
        <g id="c2Cand">${layers.cand ? cands : ''}</g>
        ${pins}
        <g id="c2Cars"></g>
        <g id="c2Rain" opacity="0" pointer-events="none">${rainLines}</g>
        <g id="c2Snow" opacity="0" pointer-events="none">${snowDots}</g>
        <rect id="c2Fog" x="-60" y="-60" width="520" height="680" fill="#E8ECEE" opacity="0" filter="url(#c2blur)" pointer-events="none"/>
        <rect id="c2Flash" x="-60" y="-60" width="520" height="680" fill="#FFFFFF" opacity="0" pointer-events="none"/>
      </g></svg>`;
    overlay.querySelector('#c2Title').textContent = '城市地图 · ' + c.city;
    // traffic cars on the avenues
    const svg = stage.querySelector('#c2Svg');
    roadPaths = [...svg.querySelectorAll('.c2road')];
    const carsG = svg.querySelector('#c2Cars');
    cars = [];
    const carCols = ['#C0452F', '#4A6B8A', '#E8E6DF', '#39424D', '#E8890C', '#647680'];
    for (let i = 0; i < 16; i++) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      el.innerHTML = `<rect x="-4.6" y="-2.2" width="9.2" height="4.4" rx="1.8" fill="${carCols[i % carCols.length]}" stroke="rgba(0,0,0,.25)" stroke-width="0.5"/><rect x="-1.6" y="-1.6" width="3.6" height="3.2" rx="0.8" fill="#2A3238"/>`;
      carsG.appendChild(el);
      cars.push({ el, path: roadPaths[i % roadPaths.length], off: R(), speed: 0.014 + R() * 0.02, dir: i % 3 === 0 ? -1 : 1, rush: i >= 11 });
    }
    // pin clicks
    svg.querySelectorAll('.c2pin').forEach(pin => pin.addEventListener('click', ev => {
      ev.stopPropagation();
      const kind = pin.getAttribute('data-kind'), label = pin.getAttribute('data-label');
      showInfo(kind, label, spots.find(s => s.name === label));
    }));
    svg.addEventListener('click', () => sheet.classList.remove('on'));
    applyView();
    bindGestures(svg);
  }

  function showInfo(kind, label, spot) {
    let html = '';
    if (kind === 'store') {
      const perRev = cfg.rev && cfg.stores.length ? (cfg.rev / cfg.stores.length).toFixed(1) : '—';
      html = `月营收 <b>¥${perRev}万</b> · 评分 ${(4.5 + (hashN(label, 's') % 5) / 10).toFixed(1)}<br>员工 ${9 + hashN(label, 'e') % 8} 人 · 翻台率 ${(2.6 + (hashN(label, 'f') % 12) / 10).toFixed(1)} · 营业中<br>当前天气（${WXS[wxIdx].name}）：${WXS[wxIdx].fx}`;
      sheet.innerHTML = `<button class="x" onclick="document.getElementById('c2Sheet').classList.remove('on')">✕</button><h4>${label} · 星火餐厅</h4><p>${html}</p>`;
    } else if (kind === 'rival') {
      html = `同类直营品牌 · 人均 ¥${52 + hashN(label, 'p') % 30}<br>评分 ${(4.1 + (hashN(label, 's') % 7) / 10).toFixed(1)} · 晚市排队约 ${5 + hashN(label, 'q') % 12} 桌`;
      sheet.innerHTML = `<button class="x" onclick="document.getElementById('c2Sheet').classList.remove('on')">✕</button><h4>竞品 · ${label}</h4><p>${html}</p>`;
    } else {
      const i = spot ? spot.idx : 0;
      const rent = 3.2 + (hashN(cfg.city, 'rent' + i) % 40) / 10;
      const flow = 1.8 + (hashN(cfg.city, 'flow' + i) % 30) / 10;
      const sc = Math.max(45, Math.min(94, Math.round(cfg.score + 6 - i * 9)));
      html = `月租金 <b>¥${rent.toFixed(1)}万</b> · 日人流约 ${flow.toFixed(1)} 万<br>选址评分 <b>${sc} 分</b> · 面积 180㎡ · 临主街`;
      sheet.innerHTML = `<button class="x" onclick="document.getElementById('c2Sheet').classList.remove('on')">✕</button><h4>${label}</h4><p>${html}</p>`;
    }
    sheet.classList.add('on');
  }

  function applyView() {
    const w = stage.querySelector('#c2World');
    if (w) w.setAttribute('transform', `translate(${view.x},${view.y}) scale(${view.k})`);
  }
  let gesturesBound = false;
  function bindGestures(svg) {
    if (gesturesBound) return; gesturesBound = true;
    const ptrs = new Map(); let downAt = null, pinchD = 0;
    stage.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); downAt = { x: e.clientX, y: e.clientY }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    stage.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      const rect = stage.getBoundingClientRect();
      const sx = 400 / rect.width, sy = 560 / rect.height;
      if (ptrs.size === 1 && downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) {
        view.x += (e.clientX - prev[0]) * sx / view.k * view.k; view.y += (e.clientY - prev[1]) * sy;
        view.x = Math.max(-160, Math.min(160, view.x)); view.y = Math.max(-200, Math.min(200, view.y));
        applyView();
      } else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinchD) view.k = Math.max(0.75, Math.min(2.6, view.k * d / pinchD));
        pinchD = d; applyView();
      }
    });
    const end = e => { ptrs.delete(e.pointerId); if (ptrs.size === 0) downAt = null; };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('wheel', e => { e.preventDefault(); view.k = Math.max(0.75, Math.min(2.6, view.k * (1 - Math.sign(e.deltaY) * 0.08))); applyView(); }, { passive: false });
  }

  let lastT = 0;
  function loop(t) {
    if (!open) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min((t - lastT) / 1000 || 0.016, 0.05); lastT = t;
    hour += dt * 0.5; if (hour >= 24) { hour -= 24; day++; }
    const wx = WXS[wxIdx];
    wxTimer += dt; if (wxHold > 0) wxHold -= dt;
    if (wxTimer > 25 && wxHold <= 0) { wxTimer = 0; let n; do { n = Math.floor(Math.random() * WXS.length); } while (n === wxIdx); wxIdx = n; }
    // day/night factor
    const dayF = Math.max(0, Math.sin((hour - 6) / 12 * Math.PI));
    const nightF = Math.max(0, 1 - dayF * 1.7);
    const nightEl = stage.querySelector('#c2Night');
    if (nightEl) nightEl.setAttribute('opacity', (nightF * 0.52).toFixed(2));
    const winEl = stage.querySelector('#c2Windows');
    if (winEl) winEl.setAttribute('opacity', (nightF * 0.95).toFixed(2));
    // weather overlays
    flashT = Math.max(0, flashT - dt);
    if (wx.k === 'storm') { lightningAt -= dt; if (lightningAt <= 0) { flashT = 0.13; lightningAt = 5 + Math.random() * 9; } }
    const rainEl = stage.querySelector('#c2Rain'), snowEl = stage.querySelector('#c2Snow'), fogEl = stage.querySelector('#c2Fog'), flashEl = stage.querySelector('#c2Flash');
    if (rainEl) { const on = wx.k === 'rain' || wx.k === 'storm'; rainEl.setAttribute('opacity', on ? 0.85 : 0); if (on) rainEl.setAttribute('transform', `translate(${((t / 9) % 26) - 13},${(t / 9) % 26})`); }
    if (snowEl) { const on = wx.k === 'snow'; snowEl.setAttribute('opacity', on ? 0.95 : 0); if (on) snowEl.setAttribute('transform', `translate(${Math.sin(t / 900) * 6},${(t / 26) % 60 - 30})`); }
    if (fogEl) fogEl.setAttribute('opacity', wx.k === 'fog' ? 0.5 : 0);
    if (flashEl) flashEl.setAttribute('opacity', flashT > 0 ? 0.55 : 0);
    // traffic
    const rush = (hour >= 7 && hour < 9.5) || (hour >= 16.5 && hour < 19.5);
    const spdF = wx.k === 'rain' ? 0.6 : wx.k === 'storm' ? 0.5 : wx.k === 'snow' ? 0.55 : wx.k === 'fog' ? 0.7 : 1;
    if (layers.traffic) for (const car of cars) {
      car.el.style.display = car.rush && !rush ? 'none' : '';
      if (car.el.style.display === 'none') continue;
      const L = car.path.getTotalLength();
      car.off = (car.off + dt * car.speed * spdF * car.dir + 1) % 1;
      const pt = car.path.getPointAtLength(car.off * L);
      const pt2 = car.path.getPointAtLength(((car.off + 0.004 * car.dir) + 1) % 1 * L);
      const ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI;
      car.el.setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)}) rotate(${ang.toFixed(0)})`);
    }
    // HUD
    const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
    const phase = hour < 5 ? '打烊' : hour < 10 ? '早市' : hour < 14 ? '午市' : hour < 17 ? '下午茶' : hour < 21 ? '晚市' : '夜宵';
    clockEl.textContent = `第 ${day} 天 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${phase}`;
    const tOff = { sun: 2, cloud: 0, rain: -3, storm: -4, snow: -11, fog: -2 }[wx.k];
    wxEl.textContent = `${wx.icon} ${wx.name} ${Math.round(tempBase + tOff + (dayF - 0.5) * 3)}°`;
  }

  overlay.querySelectorAll('.c2chip').forEach(ch => ch.addEventListener('click', () => {
    const l = ch.getAttribute('data-l');
    layers[l] = !layers[l];
    ch.classList.toggle('on', layers[l]);
    if (!cfg) return;
    if (l === 'heat') { const h = stage.querySelector('#c2Heat'); if (h) h.style.display = layers.heat ? '' : 'none'; }
    if (l === 'rivals') { const g = stage.querySelector('#c2Rivals'); if (g) g.style.display = layers.rivals ? '' : 'none'; }
    if (l === 'cand') { const g = stage.querySelector('#c2Cand'); if (g) g.style.display = layers.cand ? '' : 'none'; }
    if (l === 'traffic') { const g = stage.querySelector('#c2Cars'); if (g) g.style.display = layers.traffic ? '' : 'none'; }
  }));
  wxEl.addEventListener('click', () => { wxIdx = (wxIdx + 1) % WXS.length; wxTimer = 0; wxHold = 60; });
  overlay.querySelector('#c2Exit').addEventListener('click', () => window.CITY2D.close());

  window.CITY2D = {
    open(c) {
      view = { x: 0, y: 0, k: 1 };
      openCity(c);
      sheet.classList.remove('on');
      overlay.classList.add('on');
      open = true;
      lastT = 0;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    },
    close() { open = false; cancelAnimationFrame(raf); overlay.classList.remove('on'); },
    setTime(h) { hour = h; },
    setWx(i) { wxIdx = i; wxTimer = 0; wxHold = 600; },
    state() { return { hour, wx: WXS[wxIdx].name, clock: clockEl.textContent, wxText: wxEl.textContent, cars: cars.length }; }
  };
})();
