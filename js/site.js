/* Two-scene opening driven by scroll: open sea, then the island and the spyglass. */
(() => {
  const SHEET = {w: 2048, h: 1360}, CAPT = 'assets/capt.webp', PLANTS = 'assets/plants.webp';
  // sprite boxes on the 2048x1360 sheets: x, y, w, h
  const BOX = {
    capt:  [CAPT, 34, 153, 1246, 1074],
    chest: [CAPT, 1475, 830, 446, 392],
    palm:  [PLANTS, 19, 32, 910, 1284],
    bushL: [PLANTS, 515, 820, 860, 496],
    bushR: [PLANTS, 1528, 908, 499, 405]
  };
  const LAY = {
    land: {
      w: 1600, h: 900,
      wave: {y0: 748, y1: 272, gap0: 1, gap1: .6},
      ship: {x0: 1165, w0: 640, x1: 1400, w1: 170},
      palm: {x: -120, y: -112, w: 620}, capt: {x: 60, y: 318, w: 540}, chest: {x: 575, y: 665, w: 185},
      bushL: {x: 60, y: 716, w: 700}, bushR: {x: 1370, y: 740, w: 300},
      lens: {x: 845, y: 452, r: 186}
    },
    port: {
      w: 800, h: 1500,
      wave: {y0: 1335, y1: 380, gap0: 1, gap1: .7},
      ship: {x0: 425, w0: 570, x1: 670, w1: 150},
      palm: {x: -190, y: -20, w: 520}, capt: {x: -50, y: 520, w: 430}, chest: {x: 590, y: 1330, w: 170},
      bushL: {x: -60, y: 1360, w: 460}, bushR: {x: 400, y: 1400, w: 200},
      lens: {x: 572, y: 640, r: 184}
    }
  };
  let L = LAY.land;

  // wave layers, back to front. dy = offset from the main swell, span = open line over part of the width
  const BACK = [
    {dy: -100, a: 20, k: 1.5, v: .9, ph: 0, fill: 'var(--band)'},
    {dy: -52, a: 23, k: 1.9, v: 1.15, ph: 1.7, fill: 'var(--paper)'}
  ];
  const FRONT = [
    {dy: 0, a: 25, k: 1.7, v: 1.3, ph: 3.1, fill: 'var(--band2)'},
    {dy: 26, a: 18, k: 2.4, v: 1, ph: 4.4, span: [.06, .44]},
    {dy: 48, a: 22, k: 1.45, v: 1.4, ph: .6, fill: 'var(--paper)'},
    {dy: 76, a: 15, k: 2.1, v: 1.2, ph: 5.1, span: [.52, .97]},
    {dy: 104, a: 24, k: 1.8, v: 1.25, ph: 2.2, fill: 'var(--paper)'},
    {dy: 130, a: 14, k: 2.7, v: 1, ph: 1.1, span: [0, .62]},
    {dy: 158, a: 20, k: 1.6, v: 1.1, ph: 3.8}
  ];

  const $ = id => document.getElementById(id);
  const scene = $('scene'), frame = $('frame'), stage = $('home'), top = $('top');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, k) => a + (b - a) * k;
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const out = k => 1 - Math.pow(1 - k, 3);
  const back = k => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);

  let DW = 1600, DX = 0, DY = 0, S = 1;
  for (const id in BOX) {
    const [url, x, y, w, h] = BOX[id], el = $(id);
    el.style.backgroundImage = `url("${url}")`;
    el.style.backgroundSize = `${SHEET.w / w * 100}% ${SHEET.h / h * 100}%`;
    el.style.backgroundPosition = `${x / (SHEET.w - w) * 100}% ${y / (SHEET.h - h) * 100}%`;
    el.__a = h / w;
  }
  $('ship').style.backgroundImage = 'url("assets/ship.webp")';
  $('cloudA').innerHTML = '<svg viewBox="0 0 300 80" width="300" height="80"><path fill="#d3cebe" d="M0 79c14-3 26-3 38-10-4-16 10-30 30-26 6-22 42-34 62-16 16-12 42-6 50 14 10-2 18 2 22 8 24 22 66 26 98 30z"/></svg>';

  function resize() {
    const W = frame.clientWidth, H = frame.clientHeight, pt = H > W;
    L = pt ? LAY.port : LAY.land;
    document.documentElement.classList.toggle('portrait', pt);
    S = Math.min(W / L.w, H / L.h);
    DW = W / S; DX = (DW - L.w) / 2; DY = (H / S - L.h) / 2;
    scene.style.width = L.w + 'px'; scene.style.height = L.h + 'px';
    scene.style.transform = `translate(${DX * S}px,${DY * S}px) scale(${S})`;
    for (const id of ['wBack', 'wFront', 'ray']) { const s = $(id); s.setAttribute('width', L.w); s.setAttribute('height', L.h); }
    for (const id in BOX) { const c = L[id], s = $(id).style; s.width = c.w + 'px'; s.height = c.w * $(id).__a + 'px'; s.left = c.x + 'px'; s.top = c.y + 'px'; }
    const g = L.lens, s = $('lens').style;
    s.width = s.height = g.r * 2 + 'px'; s.left = g.x - g.r + 'px'; s.top = g.y - g.r + 'px';
    // sight lines from the end of the spyglass to the rim of the lens
    const c = L.capt, tx = c.x + c.w * .985, ty = c.y + c.w * .163;
    const d = Math.hypot(g.x - tx, g.y - ty), a = Math.atan2(g.y - ty, g.x - tx), b = Math.acos(clamp(g.r / d, -1, 1));
    const pt1 = q => `${(g.x - g.r * Math.cos(a + q)).toFixed(1)} ${(g.y - g.r * Math.sin(a + q)).toFixed(1)}`;
    $('ray').firstElementChild.setAttribute('d', `M${tx} ${ty - c.w * .055}L${pt1(b)}L${pt1(-b)}L${tx} ${ty + c.w * .055}`);
    dirty = 1;
  }

  const yAt = (l, x, t, p) => {
    const W = L.wave, base = mix(W.y0, W.y1, p) + l.dy * mix(W.gap0, W.gap1, p);
    const a = l.a * mix(1, .72, p), f = 2 * Math.PI / 1100 * l.k * (1 - .35 * p);
    return base + a * Math.sin(f * x + t * l.v + l.ph) + a * .45 * Math.sin(f * 2.3 * x - t * l.v * .7 + l.ph * 1.7);
  };
  const paths = {};
  function build(id, layers) {
    paths[id] = layers.map(l => {
      const a = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      a.setAttribute('stroke', 'var(--line)'); a.setAttribute('stroke-width', 3.2); a.setAttribute('stroke-linecap', 'round');
      a.setAttribute('fill', l.fill || 'none'); $(id).appendChild(a); return a;
    });
  }
  build('wBack', BACK); build('wFront', FRONT);
  function drawWaves(id, layers, t, p) {
    const x0 = -DX - 20, x1 = L.w + DX + 20, H = L.h + DY + 40;
    layers.forEach((l, n) => {
      const a = l.span ? x0 + (x1 - x0) * l.span[0] : x0, b = l.span ? x0 + (x1 - x0) * l.span[1] : x1;
      let d = '';
      for (let x = a, first = 1; ; x += 22) {
        const q = Math.min(x, b);
        d += (first ? 'M' : 'L') + q.toFixed(1) + ' ' + yAt(l, q, t, p).toFixed(1); first = 0;
        if (q >= b) break;
      }
      if (l.fill) d += `L${x1} ${H}L${x0} ${H}Z`;
      paths[id][n].setAttribute('d', d);
    });
  }

  // soft palm-frond shade falling across the page
  (function shade() {
    const c = $('shade').getContext('2d'), W = 128, H = 72;
    c.scale(.5, .5);
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(120,114,96,.9)'; c.lineCap = 'round';
    for (const [x0, y0, x1, y1, w] of [[-10, 26, 38, -8, 8], [-8, 46, 58, -2, 5], [-10, 62, 74, 6, 4], [14, 78, 96, 16, 4], [40, 82, 118, 22, 3], [78, 80, 140, 34, 5], [-12, 74, 22, 56, 6]]) {
      c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + 6, (y0 + y1) / 2 + 8, x1, y1); c.stroke();
    }
  })();

  // cursor
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const cur = $('cur'), ping = $('ping');
  let mx = 0, my = 0, cx = 0, cy = 0, down = 0, hot = 0, pingT = -1e9, px = 0, py = 0;
  if (fine) {
    addEventListener('pointermove', e => {
      if (!document.documentElement.classList.contains('fine')) { cx = e.clientX; cy = e.clientY; document.documentElement.classList.add('fine'); }
      mx = e.clientX; my = e.clientY;
    });
    addEventListener('pointerdown', e => { down = 1; pingT = performance.now(); px = e.clientX; py = e.clientY; });
    addEventListener('pointerup', () => { down = 0; });
  }

  const tf = (el, x, y, s = 1, r = 0) => { el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`; };
  const t0 = performance.now();
  let last = t0, p = -1, dirty = 1;

  function target() {
    const q = clamp(scrollY / Math.max(1, stage.offsetHeight - innerHeight));
    return calm.matches ? (q > .4 ? 1 : 0) : seg(q, .04, .74);
  }

  function sea(now, dt) {
    const want = target();
    if (p < 0 || calm.matches) p = want; else p += (want - p) * (1 - Math.exp(-dt * 9));
    if (Math.abs(want - p) < .0005) p = want;
    const t = calm.matches ? 0 : (now - t0) / 1000;
    drawWaves('wBack', BACK, t, p); drawWaves('wFront', FRONT, t, p);

    // ship rides the main swell, shrinking to the horizon
    const c = L.ship, sw = mix(c.w0, c.w1, p), sx = mix(c.x0, c.x1, p), ship = $('ship').style, wy = yAt(FRONT[0], sx, t, p);
    const slope = (yAt(FRONT[0], sx + 90, t, p) - yAt(FRONT[0], sx - 90, t, p)) / 180;
    ship.width = ship.height = sw + 'px';
    ship.left = sx - sw / 2 + 'px'; ship.top = wy + sw * .05 - sw + 'px';
    ship.transform = `rotate(${(Math.atan(slope) * 57.3 * .75).toFixed(2)}deg)`;

    const cl = $('cloudA').style;
    cl.left = ((L.w * .72 - t * 16) % (L.w + 700) + L.w + 700) % (L.w + 700) - 400 + 'px';
    cl.top = (L === LAY.land ? 150 : 110) + 'px'; cl.opacity = 1 - seg(p, .3, .7);

    const t1 = $('t1');
    t1.style.opacity = 1 - seg(p, .3, .5);
    t1.style.visibility = p > .55 ? 'hidden' : '';
    tf(t1, 0, -p * 40);

    // the island slides in from the left, foreground rises last
    const e = io(seg(p, .04, .8)), sway = Math.sin(t * .8), off = DX + 80;
    tf($('palm'), mix(-L.palm.w - off, 0, e), mix(-170, 0, e), 1, sway * .7);
    tf($('capt'), mix(-L.capt.w - off, 0, e), 0, 1, Math.sin(t * 1.1) * .4 * p);
    tf($('chest'), mix(-L.chest.x - L.chest.w - off, 0, e), mix(120, 0, e));
    const b = out(seg(p, .5, .95)), low = DY + 340;
    tf($('bushL'), 0, mix(low, 0, b)); tf($('bushR'), 0, mix(low, 0, b));

    // then the glass comes into focus
    const lk = seg(p, .74, .96), lens = $('lens').style;
    lens.opacity = clamp(lk * 3); lens.transform = `scale(${lk ? mix(.2, 1, back(lk)) : 0})`;
    $('ray').style.opacity = seg(p, .7, .8);

    const h = $('h2'), hk = seg(p, .55, .85);
    h.style.opacity = hk * hk; tf(h, 0, mix(70, 0, out(hk)));
    const pk = seg(p, .78, .92), pe = $('p2');
    pe.style.opacity = pk; tf(pe, 0, mix(16, 0, pk));
    const bk = seg(p, .86, 1), be = $('btn2').style;
    be.opacity = bk; be.transform = `scale(${mix(.7, 1, back(bk))})`;
    $('t2').style.visibility = p > .5 ? 'visible' : 'hidden';

    $('shade').style.transform = `translate(${(Math.sin(t * .35) * 2.2).toFixed(2)}%,${(Math.cos(t * .27) * 1.6).toFixed(2)}%) rotate(${(Math.sin(t * .22) * .8).toFixed(2)}deg)`;
  }

  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const end = stage.offsetHeight;
    const solid = scrollY > end - frame.clientHeight + 12;
    top.classList.toggle('solid', solid);
    top.classList.toggle('away', !solid && p > .2);
    // no work for the sea once it has scrolled away, and none for a still sea that is already drawn
    if (scrollY < end && (!calm.matches || dirty || target() !== p)) { sea(now, dt); dirty = 0; }
    if (fine) {
      const under = document.elementFromPoint(mx, my);
      hot = under && under.closest('a') ? 1 : 0;
      const light = !!(under && under.closest('.deep') && !under.closest('.pill'));
      cur.classList.toggle('light', light); ping.classList.toggle('light', light);
      const f = 1 - Math.exp(-dt * 22);
      cx += (mx - cx) * f; cy += (my - cy) * f;
      cur.style.transform = `translate(${cx}px,${cy}px) scale(${down ? .7 : hot ? 1.35 : 1})`;
      const k = seg(now, pingT, pingT + 650);
      ping.style.opacity = k < 1 ? 1 - k : 0;
      ping.style.transform = `translate(${px}px,${py}px) scale(${1 + out(k) * 1.9})`;
    }
    requestAnimationFrame(loop);
  }

  resize(); addEventListener('resize', resize);
  sea(t0, 0);
  requestAnimationFrame(loop);
})();
