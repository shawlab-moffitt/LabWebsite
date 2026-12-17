/* Game 3 — T Cell Fitness. A side-by-side experiment: unedited T cells vs T cells with BCL11B deleted.
   Teaches stemness (a self-renewing reserve), effector function, exhaustion, and gene editing to improve T cell fitness. */
(function () {
  var K = window.LearnKit;
  var canvas = document.getElementById('cvs'), chartCv = document.getElementById('chart');
  var overlay = document.getElementById('overlay'), ovTitle = document.getElementById('ovTitle'), ovText = document.getElementById('ovText'), ovBtn = document.getElementById('start');
  var panel = document.getElementById('panel'), controls = document.getElementById('controls'), hud = document.getElementById('hud');
  var research = document.getElementById('game').getAttribute('data-research');

  var C = { stem: '#85c1e9', stemEdge: '#2874a6', eff: '#2e86c1', effEdge: '#1b4f72', exh: '#c3c7d1', exhEdge: '#8a8f9c',
            tumor: '#9b7fd9', tumorEdge: '#6b4fb3', tumorNuc: '#45307f', lineA: '#c0392b', lineB: '#1e8449' };
  // biology knobs for the two kinds of T cells (simplified, for teaching)
  var PROFILES = {
    wt:  { name: 'Unedited T cells', stemLoss: 0.22, divideEvery: 2.6, killsToExhaust: 3, killTime: 0.7 },
    ko:  { name: 'BCL11B-deleted T cells', stemLoss: 0.004, divideEvery: 2.4, killsToExhaust: 9, killTime: 0.55 }
  };
  var RUN = 45;

  var view = K.fitCanvas(canvas, { desktop: 0.52, mobile: 1.45 });
  var chart = K.fitCanvas(chartCv, { desktop: 0.2, mobile: 0.42 });
  var lanes = [], stage = 'intro', t = 0, running = false, last = 0, edit = { k: 0, on: false };

  function small() { return view.w < 640; }
  function laneRect(i) {
    if (small()) { var h = (view.h - 12) / 2; return { x: 0, y: i * (h + 12), w: view.w, h: h }; }
    var w = (view.w - 12) / 2; return { x: i * (w + 12), y: 0, w: w, h: view.h };
  }
  function rC() { return small() ? 6.5 : 8; }
  function rT() { return small() ? 5.5 : 6.5; }

  function makeLane(i, profile, active) {
    var R = laneRect(i), L = { i: i, p: PROFILES[profile], key: profile, active: active, tumor: [], cells: [], hist: [], kills: 0, fx: [] };
    var cx = R.x + R.w * .5, cy = R.y + R.h * .32;
    L.tumor.push({ x: cx, y: cy });
    for (var k = 0; k < 34; k++) growTumor(L);
    for (k = 0; k < 6; k++) L.cells.push(tcell(L, 'stem', R.x + R.w * (.2 + k * .12), R.y + R.h - 26));
    return L;
  }
  function tcell(L, kind, x, y) { return { kind: kind, x: x, y: y, h: Math.random() * 6.283, kills: 0, div: K.rnd(.5, 2), busy: 0, target: null, born: performance.now() }; }
  function growTumor(L) {
    var R = laneRect(L.i), r = rC(), live = L.tumor.filter(function (c) { return !c.dead; });
    if (!live.length || live.length > 140) return;
    for (var tries = 0; tries < 10; tries++) {
      var p = K.pick(live), a = Math.random() * 6.283, x = p.x + Math.cos(a) * r * 2.05, y = p.y + Math.sin(a) * r * 2.05;
      if (x < R.x + r + 6 || x > R.x + R.w - r - 6 || y < R.y + 30 || y > R.y + R.h * .72) continue;
      if (!live.some(function (o) { return Math.hypot(o.x - x, o.y - y) < r * 1.9; })) { L.tumor.push({ x: x, y: y, born: performance.now() }); return; }
    }
  }

  function stepLane(L, dt, now) {
    var R = laneRect(L.i), P = L.p, r = rC();
    var live = L.tumor.filter(function (c) { return !c.dead; });
    L.growT = (L.growT || 0) - dt; if (L.growT <= 0) { L.growT = .9; growTumor(L); }
    var effectors = L.cells.filter(function (c) { return c.kind === 'eff'; }).length;
    L.cells.forEach(function (c) {
      if (c.kind === 'stem') {
        // stem-like T cells: a reserve that self-renews and keeps producing fresh effector cells
        c.div -= dt;
        if (c.div <= 0) { c.div = P.divideEvery * K.rnd(.8, 1.2); if (effectors < 45) { L.cells.push(tcell(L, 'eff', c.x + K.rnd(-8, 8), c.y - 8)); L.fx.push({ x: c.x, y: c.y, t: now, color: C.stemEdge }); } }
        if (Math.random() < P.stemLoss * dt) { c.kind = 'eff'; return; }   // losing stemness
        c.h += K.rnd(-1.5, 1.5) * dt; c.x += Math.cos(c.h) * 8 * dt; c.y += Math.sin(c.h) * 4 * dt;
        c.x = Math.max(R.x + 8, Math.min(R.x + R.w - 8, c.x)); c.y = Math.max(R.y + R.h * .78, Math.min(R.y + R.h - 10, c.y));
        return;
      }
      if (c.kind === 'exh') { c.y += 3 * dt; return; }
      if (c.busy > 0) {
        c.busy -= dt;
        if (c.busy <= 0 && c.target && !c.target.dead) {
          c.target.dead = true; c.target.deadAt = now; L.kills++; c.kills++;
          L.fx.push({ x: c.target.x, y: c.target.y, t: now, color: C.tumor, burst: true });
          if (c.kills >= P.killsToExhaust) c.kind = 'exh';
        }
        if (c.busy <= 0) c.target = null;
        return;
      }
      var near = null, nd = 1e9;
      live.forEach(function (o) { var d = Math.hypot(o.x - c.x, o.y - c.y); if (d < nd) { nd = d; near = o; } });
      var sp = small() ? 34 : 42;
      if (near) {
        if (nd < r + rT() + 1) { c.busy = P.killTime; c.target = near; return; }
        var dx = (near.x - c.x) / nd, dy = (near.y - c.y) / nd; c.h = Math.atan2(dy, dx) + K.rnd(-.5, .5);
      } else { c.h += K.rnd(-2, 2) * dt; sp *= .5; } // nothing left to attack: slow patrol
      c.x += Math.cos(c.h) * sp * dt; c.y += Math.sin(c.h) * sp * dt;
      // bounce off the edges of the lane instead of piling up against them
      if (c.x < R.x + 6 || c.x > R.x + R.w - 6) { c.h = Math.PI - c.h; c.x = Math.max(R.x + 6, Math.min(R.x + R.w - 6, c.x)); }
      if (c.y < R.y + 24 || c.y > R.y + R.h - 6) { c.h = -c.h; c.y = Math.max(R.y + 24, Math.min(R.y + R.h - 6, c.y)); }
    });
    L.cells = L.cells.filter(function (c) { return !(c.kind === 'exh' && (c.y > R.y + R.h || Math.random() < .03 * dt)); });
    L.tumor = L.tumor.filter(function (c) { return !c.dead || now - c.deadAt < 450; });
    L.fx = L.fx.filter(function (f) { return now - f.t < 600; });
  }

  function counts(L) {
    var o = { stem: 0, eff: 0, exh: 0, tumor: 0 };
    L.cells.forEach(function (c) { o[c.kind]++; });
    o.tumor = L.tumor.filter(function (c) { return !c.dead; }).length; return o;
  }

  /* ---------- drawing ---------- */
  function drawLane(ctx, L, now) {
    var R = laneRect(L.i);
    ctx.fillStyle = L.key === 'ko' ? '#f4fbf6' : '#fdf6f5'; ctx.fillRect(R.x, R.y, R.w, R.h);
    ctx.strokeStyle = '#e3e5ec'; ctx.strokeRect(R.x + .5, R.y + .5, R.w - 1, R.h - 1);
    ctx.fillStyle = 'rgba(133,193,233,.18)'; ctx.fillRect(R.x, R.y + R.h * .78, R.w, R.h * .22);
    ctx.fillStyle = '#5d6d7e'; ctx.font = '600 ' + (small() ? 10 : 11) + 'px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('T cell reserve (lymph node)', R.x + 8, R.y + R.h - 8);
    ctx.font = '700 ' + (small() ? 12 : 14) + 'px system-ui, sans-serif'; ctx.fillStyle = L.key === 'ko' ? C.lineB : C.lineA;
    ctx.fillText(L.p.name, R.x + 10, R.y + 18);
    if (!L.active) return;
    var r = rC();
    L.tumor.forEach(function (c) {
      var a = 1, s = c.born ? Math.max(0, Math.min(1, (now - c.born) / 350)) : 1;
      if (c.dead) { a = Math.max(0, 1 - (now - c.deadAt) / 450); }
      ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(c.x, c.y, r * s, 0, 7); ctx.fillStyle = C.tumor; ctx.fill(); ctx.strokeStyle = C.tumorEdge; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x, c.y, r * s * .45, 0, 7); ctx.fillStyle = C.tumorNuc; ctx.fill(); ctx.globalAlpha = 1;
    });
    L.cells.forEach(function (c) {
      var rr = rT() * (c.kind === 'stem' ? 1.25 : 1);
      var fill = c.kind === 'stem' ? C.stem : c.kind === 'eff' ? C.eff : C.exh, edge = c.kind === 'stem' ? C.stemEdge : c.kind === 'eff' ? C.effEdge : C.exhEdge;
      if (c.kind === 'stem') { ctx.strokeStyle = 'rgba(40,116,166,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(c.x, c.y, rr + 3 + Math.sin(now / 400 + c.h) * 1.5, 0, 7); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(c.x, c.y, rr, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1.3; ctx.stroke();
      if (c.kind === 'eff' && c.busy > 0) { ctx.strokeStyle = 'rgba(214,69,65,.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(c.x, c.y, rr + 3, 0, 7); ctx.stroke(); }
      if (c.kind === 'stem') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c.x, c.y, rr * .35, 0, 7); ctx.fill(); }
    });
    L.fx.forEach(function (f) {
      var k = (now - f.t) / 600; ctx.globalAlpha = Math.max(0, 1 - k); ctx.strokeStyle = f.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, (f.burst ? 6 : 8) + k * (f.burst ? 16 : 12), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    });
  }

  function drawEditing(ctx, now) {
    var R = laneRect(1), cx = R.x + R.w / 2, cy = R.y + R.h * .42, w = Math.min(R.w * .85, 330);
    ctx.fillStyle = '#f7f8fb'; ctx.fillRect(R.x + 1, R.y + 26, R.w - 2, R.h - 27);
    // DNA double helix with three genes
    var x0 = cx - w / 2, amp = 12;
    for (var s = 0; s < 2; s++) {
      ctx.strokeStyle = s ? '#5dade2' : '#a569bd'; ctx.lineWidth = 3; ctx.beginPath();
      for (var x = 0; x <= w; x += 4) { var y = cy + Math.sin(x / 18 + now / 600 + s * Math.PI) * amp; ctx[x ? 'lineTo' : 'moveTo'](x0 + x, y); }
      ctx.stroke();
    }
    var genes = [{ n: 'Gene A', f: .18 }, { n: 'BCL11B', f: .5, target: true }, { n: 'Gene C', f: .82 }];
    ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    genes.forEach(function (g) {
      var gx = x0 + w * g.f, gone = g.target && edit.k > .55, a = g.target ? Math.max(0, 1 - Math.max(0, edit.k - .45) * 4) : 1;
      ctx.globalAlpha = a;
      ctx.fillStyle = g.target ? '#f5b7b1' : '#d6eaf8'; ctx.strokeStyle = g.target ? '#c0392b' : '#5dade2'; ctx.lineWidth = 1.5;
      roundRect(ctx, gx - 30, cy - 13, 60, 26, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2c3e50'; ctx.fillText(g.n, gx, cy + 4);
      ctx.globalAlpha = 1;
      if (g.target && gone) { ctx.strokeStyle = '#c0392b'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; roundRect(ctx, gx - 30, cy - 13, 60, 26, 5); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#c0392b'; ctx.fillText('deleted', gx, cy + 32); }
    });
    // CRISPR scissors moving in
    if (edit.on || edit.k > 0) {
      var tx = x0 + w * .5, sx = tx + (1 - Math.min(1, edit.k * 2)) * (w * .6), sy = cy - 44, open = edit.k < .5 ? Math.abs(Math.sin(now / 120)) * .5 : .05;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = '#34495e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(open) * 26, Math.sin(open) * 26); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-open) * 26, Math.sin(-open) * 26); ctx.stroke();
      ctx.beginPath(); ctx.arc(-8, 6, 6, 0, 7); ctx.arc(-8, -6, 6, 0, 7); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#34495e'; ctx.font = '600 11px system-ui, sans-serif'; ctx.fillText('CRISPR', sx, sy - 34);
    }
    ctx.fillStyle = '#5d6d7e'; ctx.font = '600 ' + (small() ? 11 : 12) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(edit.k >= 1 ? 'BCL11B removed from the T cells\' DNA' : 'Gene editing station', cx, R.y + R.h * .72);
  }
  function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawChart() {
    var ctx = chart.ctx, W = chart.w, H = chart.h; ctx.clearRect(0, 0, W, H);
    var L0 = 38, B = H - 22, T = 18, Rr = W - 10;
    ctx.strokeStyle = '#e3e5ec'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L0, T); ctx.lineTo(L0, B); ctx.lineTo(Rr, B); ctx.stroke();
    ctx.fillStyle = '#7a7a7a'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('seconds', (L0 + Rr) / 2, H - 4);
    ctx.save(); ctx.translate(11, (T + B) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('tumor size', 0, 0); ctx.restore();
    ctx.textAlign = 'left'; ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = '#4a4a4a'; ctx.fillText('Tumor size over time', L0 + 4, 12);
    var maxY = 1; lanes.forEach(function (L) { L.hist.forEach(function (v) { maxY = Math.max(maxY, v); }); });
    lanes.forEach(function (L) {
      if (!L.active || !L.hist.length) return;
      ctx.strokeStyle = L.key === 'ko' ? C.lineB : C.lineA; ctx.lineWidth = 2.5; ctx.beginPath();
      L.hist.forEach(function (v, i) { var x = L0 + (Rr - L0) * i / (RUN * 4), y = B - (B - T) * v / maxY; ctx[i ? 'lineTo' : 'moveTo'](x, y); });
      ctx.stroke();
    });
  }

  function updateHud() {
    var parts = lanes.filter(function (L) { return L.active; }).map(function (L) {
      var c = counts(L);
      return '<span style="color:' + (L.key === 'ko' ? C.lineB : C.lineA) + '"><b>' + L.p.name + ':</b></span> tumor ' + c.tumor + ' · stem-like ' + c.stem + ' · effector ' + c.eff + ' · exhausted ' + c.exh;
    });
    hud.innerHTML = parts.join('<br>') + (running ? '<br><span class="muted">' + Math.ceil(RUN - t) + 's left in this experiment</span>' : '');
  }

  var histT = 0;
  function loop(now) {
    var dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (running) {
      t += dt; histT += dt;
      lanes.forEach(function (L) { if (L.active) stepLane(L, dt, now); });
      if (histT >= .25) { histT = 0; lanes.forEach(function (L) { if (L.active) L.hist.push(counts(L).tumor); }); }
      if (t >= RUN) finishRun();
    }
    if (edit.on) { edit.k = Math.min(1, edit.k + dt / 2.6); if (edit.k >= 1) { edit.on = false; afterEdit(); } }
    var ctx = view.ctx; ctx.clearRect(0, 0, view.w, view.h);
    lanes.forEach(function (L) { drawLane(ctx, L, now); });
    if (stage === 'control' || stage === 'edit') drawEditing(ctx, now);
    drawChart(); updateHud();
    requestAnimationFrame(loop);
  }

  function btn(label, primary, fn) { var b = document.createElement('button'); b.className = 'lg-btn' + (primary ? ' primary' : ''); b.textContent = label; b.onclick = fn; controls.appendChild(b); return b; }

  /* ---------- stages ---------- */
  function startControl() {
    stage = 'control'; t = 0; running = true;
    lanes = [makeLane(0, 'wt', true), makeLane(1, 'ko', false)];
    controls.innerHTML = '';
    panel.innerHTML = '<h4>Experiment 1 · Ordinary T cells</h4><p>Light-blue cells with a white center are <b>stem-like T cells</b>. They wait in reserve and keep making fresh <b>effector T cells</b> (dark blue), the ones that kill cancer cells.</p><p>Watch closely: stem-like cells soon turn into effectors and the reserve runs out. Effectors become <b>exhausted</b> (grey) after a few kills, so the tumor comes back.</p>';
  }
  function finishRun() {
    running = false;
    if (stage === 'control') {
      stage = 'edit';
      var c = counts(lanes[0]);
      panel.innerHTML = '<h4>The T cells ran out of steam</h4><p>Tumor cells left: <b>' + c.tumor + '</b>. Stem-like cells left: <b>' + c.stem + '</b>. This is <b>T cell exhaustion</b>, a major reason the immune system, and therapies like CAR-T, can lose the fight.</p><p>Can we build a fitter T cell? Our lab and Dr. Dorina Avram\'s lab study a gene called <b>BCL11B</b>, which controls how T cells develop. Let\'s remove it with CRISPR gene editing.</p>';
      controls.innerHTML = '';
      btn('Delete BCL11B with CRISPR', true, function () { edit.on = true; this.disabled = true; panel.innerHTML = '<h4>Editing…</h4><p>CRISPR acts like molecular scissors guided to one exact spot in the DNA. Here it cuts out <b>BCL11B</b> in the T cells.</p>'; });
    } else if (stage === 'compare') {
      stage = 'done';
      var a = counts(lanes[0]), b = counts(lanes[1]);
      panel.innerHTML = '<h4>Results</h4><p><b style="color:' + C.lineA + '">Unedited:</b> ' + a.tumor + ' tumor cells left, ' + a.stem + ' stem-like T cells left, ' + lanes[0].kills + ' cancer cells killed.<br>' +
        '<b style="color:' + C.lineB + '">BCL11B-deleted:</b> ' + b.tumor + ' tumor cells left, ' + b.stem + ' stem-like T cells left, ' + lanes[1].kills + ' cancer cells killed.</p>' +
        '<p>Without BCL11B, the T cells keep their <b>stemness</b>, so the reserve keeps producing fresh fighters. Their effectors also <b>keep working longer</b> before becoming exhausted. Improving T cell "fitness" this way could make immunotherapies such as CAR-T last longer. See our <a href="' + research + '">research</a> and the related <a href="https://pubmed.ncbi.nlm.nih.gov/37115913/">Bcl11b study in <i>Science Immunology</i></a>.</p>';
      controls.innerHTML = '';
      btn('Take the 3-question quiz', true, function () { var q = document.getElementById('quiz'); q.hidden = false; runQuiz(q); q.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      btn('Run again', false, startCompare);
    }
  }
  function afterEdit() {
    panel.innerHTML = '<h4>Edited T cells ready</h4><p>Now a fair test: the same tumor, side by side, with ordinary T cells on one side and BCL11B-deleted T cells on the other. Watch the stem-like reserve and the grey exhausted cells, and compare the tumor size lines below.</p>';
    controls.innerHTML = '';
    btn('Run the side-by-side experiment', true, startCompare);
  }
  function startCompare() {
    stage = 'compare'; t = 0; histT = 0; running = true;
    lanes = [makeLane(0, 'wt', true), makeLane(1, 'ko', true)];
    controls.innerHTML = '';
    panel.innerHTML = '<h4>Experiment 2 · Side by side</h4><p>Left/top: ordinary T cells. Right/bottom: BCL11B-deleted T cells. Same tumor, same starting number of T cells.</p>';
    var q = document.getElementById('quiz'); q.hidden = true; q.innerHTML = '';
  }

  function runQuiz(q) {
    K.quiz(q, [
      { q: 'What makes "stem-like" T cells valuable?', options: ['They kill faster than any other cell', 'They self-renew and keep producing fresh effector T cells', 'They turn into cancer cells'], answer: 1,
        why: 'Stem-like T cells are a renewable reserve. Patients whose T cells keep more stemness often respond better to immunotherapy.' },
      { q: 'What is T cell exhaustion?', options: ['T cells sleeping at night', 'T cells losing their ability to kill after long exposure to the tumor', 'T cells dividing too much'], answer: 1,
        why: 'Constant fighting wears T cells down. They lose effector function and express brakes such as PD-1.' },
      { q: 'In the experiment, why did BCL11B-deleted T cells do better?', options: ['They kept their stemness and effector function longer, so they resisted exhaustion', 'They made the tumor smaller by themselves without killing', 'They removed PD-L1 from tumor cells'], answer: 0,
        why: 'Editing BCL11B is one way to tune T cell "fitness". It is an active research area, and this game is a simplified model of the idea.' }
    ], function (s, n) {
      q.innerHTML = '<p><b>You scored ' + s + ' / ' + n + '.</b> How do scientists measure stem-like and exhausted T cells in real tumors? <a href="' + document.getElementById('game').getAttribute('data-next') + '">Play Cell Sorter &rarr;</a></p>';
    });
  }

  ovBtn.onclick = function () { overlay.hidden = true; startControl(); last = performance.now(); };
  lanes = [makeLane(0, 'wt', false), makeLane(1, 'ko', false)];
  panel.innerHTML = '<p>Press <b>Start</b> to begin.</p>';
  requestAnimationFrame(function (n) { last = n; loop(n); });
})();
