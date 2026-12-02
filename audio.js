// Tycoon UI prototype — procedural audio engine (zero audio files, all Web Audio synthesis).
// Ambience modes follow the UI: home (restaurant street + weather), store (kitchen), hq (office), quiet.
// Starts on first user gesture (browser autoplay policy). Mute persists in localStorage.
(function () {
  let ctx = null, master = null, started = false;
  let muted = false;
  try { muted = localStorage.getItem('tui_muted') === '1'; } catch (e) { /* ignore */ }
  let mode = 'quiet', rainLevel = 0, birdOn = false;
  const L = {}; // ambience layers

  function noiseBuffer() {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; // brownish component
      d[i] = (w * 0.5 + last * 2.2) * 0.6;
    }
    return buf;
  }
  let sharedBuf = null;
  function layer(filterType, freq, q, baseGain) {
    const src = ctx.createBufferSource();
    src.buffer = sharedBuf; src.loop = true;
    src.playbackRate.value = 0.85 + Math.random() * 0.3;
    const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
    return { g, base: baseGain };
  }
  function ramp(param, v, t = 1.2) { param.setTargetAtTime(v, ctx.currentTime, t / 3); }
  function applyMode() {
    if (!started) return;
    const m = {
      home:  { tone: 0.05, murmur: 0.05, sizzle: 0.006, rain: rainLevel * 0.085 },
      store: { tone: 0.04, murmur: 0.06, sizzle: 0.02, rain: 0 },
      hq:    { tone: 0.028, murmur: 0.012, sizzle: 0, rain: rainLevel * 0.012 },
      quiet: { tone: 0.016, murmur: 0.006, sizzle: 0, rain: 0 }
    }[mode];
    ramp(L.tone.g.gain, m.tone * L.tone.base);
    ramp(L.murmur.g.gain, m.murmur * L.murmur.base);
    ramp(L.sizzle.g.gain, m.sizzle * L.sizzle.base);
    ramp(L.rain.g.gain, m.rain * L.rain.base);
  }
  function start() {
    if (started) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 6;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    sharedBuf = noiseBuffer();
    L.tone = layer('lowpass', 320, 0.4, 1);
    L.murmur = layer('bandpass', 500, 0.6, 1);
    L.sizzle = layer('highpass', 5200, 0.4, 1);
    L.rain = layer('bandpass', 950, 0.35, 1);
    started = true;
    applyMode();
    scheduleLoops();
    murmurWalk();
  }
  function murmurWalk() {
    if (!started) return;
    if (mode === 'home' || mode === 'store') {
      const v = (0.7 + Math.random() * 0.6);
      L.murmur.g.gain.setTargetAtTime((mode === 'store' ? 0.06 : 0.05) * v, ctx.currentTime, 0.7);
    }
    setTimeout(murmurWalk, 1400 + Math.random() * 1600);
  }
  function env(gainNode, t0, peak, dur) {
    const g = gainNode.gain;
    g.setValueAtTime(0, t0);
    g.linearRampToValueAtTime(peak, t0 + 0.012);
    g.exponentialRampToValueAtTime(0.0004, t0 + dur);
  }
  function pan(node) {
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = Math.random() * 1.4 - 0.7; node.connect(p); p.connect(master); return p; }
    node.connect(master); return node;
  }
  function blip(freq, dur, peak, type = 'sine', glideTo = null) {
    if (!started || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, ctx.currentTime + dur);
    o.connect(g); pan(g);
    env(g, ctx.currentTime, peak, dur);
    o.start(); o.stop(ctx.currentTime + dur + 0.05);
  }
  function noiseHit(freq, q, dur, peak, rate = 1) {
    if (!started || muted) return;
    const s = ctx.createBufferSource(); s.buffer = sharedBuf;
    s.playbackRate.value = rate; s.offset = Math.random() * 1.2;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    s.connect(f); f.connect(g); pan(g);
    env(g, ctx.currentTime, peak, dur);
    s.start(); s.stop(ctx.currentTime + dur + 0.05);
  }
  const R = (a, b) => a + Math.random() * (b - a);
  function schedule(fn, a, b, cond) {
    (function loop() {
      setTimeout(() => { if (started && !muted && cond()) fn(); loop(); }, R(a, b) * 1000);
    })();
  }
  function scheduleLoops() {
    schedule(() => { // dish clinks
      blip(R(1900, 2500), 0.09, 0.035); setTimeout(() => blip(R(2300, 2900), 0.07, 0.025), R(40, 110));
    }, 1.6, 5.5, () => mode === 'home' || mode === 'store');
    schedule(() => { // muffled voice blips
      const f = R(240, 460);
      blip(f, R(0.09, 0.16), mode === 'hq' ? 0.008 : 0.02, 'triangle', f * R(1.1, 1.35));
    }, 0.7, 2.4, () => mode !== 'quiet');
    schedule(() => { // keyboard cluster in HQ
      const n = 3 + Math.floor(Math.random() * 6);
      for (let i = 0; i < n; i++) setTimeout(() => noiseHit(R(1800, 3200), 2.5, 0.03, 0.05, 1.6), i * R(55, 120));
    }, 1.1, 3.6, () => mode === 'hq');
    schedule(() => SFX.ding(), 7, 15, () => mode === 'store');       // order bell
    schedule(() => SFX.ding(), 14, 26, () => mode === 'home');
    schedule(() => { // thunder
      if (!started || muted) return;
      const s = ctx.createBufferSource(); s.buffer = sharedBuf; s.playbackRate.value = 0.32;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(380, ctx.currentTime);
      f.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 1.9);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0004, ctx.currentTime + 2.3);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(); s.stop(ctx.currentTime + 2.4);
    }, 9, 19, () => rainLevel >= 0.95);
    schedule(() => { // morning birds
      const f = R(2300, 2900);
      blip(f, 0.09, 0.016, 'sine', f * 1.35);
      setTimeout(() => blip(f * 1.1, 0.08, 0.013, 'sine', f * 1.45), 150);
    }, 3, 7.5, () => mode === 'home' && birdOn);
    schedule(() => noiseHit(R(300, 500), 1.2, 0.25, 0.02, 0.7), 6, 13, () => mode === 'store'); // pot clang-ish thud
  }

  const SFX = {
    click() { blip(1350, 0.035, 0.045, 'triangle'); noiseHit(3000, 2, 0.02, 0.02, 1.8); },
    pop() { blip(460, 0.11, 0.11, 'sine', 150); },
    ding() {
      if (!started || muted) return;
      blip(1567, 0.8, 0.045); blip(2093, 0.45, 0.02);
    },
    buy() {
      if (!started || muted) return;
      blip(987, 0.07, 0.07, 'triangle');
      setTimeout(() => blip(1318, 0.13, 0.07, 'triangle'), 65);
      setTimeout(() => noiseHit(4200, 1.5, 0.12, 0.03, 1.4), 40);
    },
    whoosh() { noiseHit(750, 0.9, 0.2, 0.05, 0.9); },
    error() { blip(170, 0.13, 0.05, 'square', 130); }
  };
  window.SFX = SFX;
  window.TUI_AUDIO = { get mode() { return mode; }, get started() { return started; }, get muted() { return muted; } };

  /* ---------- scene detection ---------- */
  function vis(el) { return el && el.style.display !== 'none'; }
  function detect() {
    const hqFull = document.getElementById('hqFull');
    const vStores = document.getElementById('v-stores');
    const segLive = document.getElementById('seg-live');
    const vHome = document.getElementById('v-home');
    const on = el => el && el.classList.contains('on');
    let next = 'quiet';
    if (hqFull && hqFull.classList.contains('on')) {
      const st = document.getElementById('hqStage');
      next = (window.STORE3D && st && st.contains(window.STORE3D.canvas)) ? 'store' : 'hq';
    }
    else if (on(vStores) && vis(segLive)) next = 'store';
    else if (on(vHome)) next = 'home';
    // weather & phase from the home scene chips
    const chips = [...document.querySelectorAll('.scene .schip')].map(c => c.textContent).join(' ');
    rainLevel = /暴雨/.test(chips) ? 1 : /小雨|雨/.test(chips) ? 0.55 : /雪/.test(chips) ? 0.14 : /雾/.test(chips) ? 0.08 : 0;
    birdOn = /早市/.test(chips);
    if (next !== mode) { mode = next; applyMode(); }
    else if (started) applyMode();
  }
  setInterval(detect, 900);

  /* ---------- wiring ---------- */
  function toastOnce() {
    if (document.getElementById('atoast')) return;
    const t = document.createElement('div'); t.id = 'atoast'; t.textContent = '🔊 环境音已开启（右上角可关）';
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('on'));
    setTimeout(() => t.classList.remove('on'), 2000);
  }
  document.addEventListener('pointerdown', function kick() {
    start();
    if (!muted) setTimeout(toastOnce, 350);
    document.removeEventListener('pointerdown', kick);
  });
  document.addEventListener('click', e => {
    if (!started) start();
    const buyBtn = e.target.closest('#ashop .buybtn');
    if (buyBtn) { if (!buyBtn.disabled) { SFX.buy(); setTimeout(() => SFX.pop(), 180); } else SFX.error(); return; }
    if (e.target.closest('#hqEnter, #hqExit')) { SFX.whoosh(); return; }
    if (e.target.closest('#sndBtn')) return;
    if (e.target.closest('button, .schip2, .hqchip')) SFX.click();
  });
  const btn = document.getElementById('sndBtn');
  function paintBtn() { if (btn) { btn.textContent = muted ? '🔇' : '🔊'; btn.style.opacity = muted ? 0.55 : 1; } }
  if (btn) {
    paintBtn();
    btn.addEventListener('click', () => {
      muted = !muted;
      try { localStorage.setItem('tui_muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (!started) start();
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.1);
      paintBtn();
      if (!muted) SFX.pop();
    });
  }
})();
