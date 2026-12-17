/* Game 2 — Immune Patrol.
   The player guides T cells to a tumor with a chemokine signal, then deals with two ways tumors fight back:
   PD-L1 switching T cells off through PD-1, and tumor-helping macrophages (with ER-stress-inhibitor reprogramming as a hypothesis). */
(function () {
  var K = window.LearnKit;
  var canvas = document.getElementById('cvs');
  var overlay = document.getElementById('overlay'), ovTitle = document.getElementById('ovTitle'), ovText = document.getElementById('ovText'), ovBtn = document.getElementById('start');
  var hudTime = document.getElementById('hudTime'), hudTumor = document.getElementById('hudTumor'), hudT = document.getElementById('hudT');
  var panel = document.getElementById('panel'), pd1Btn = document.getElementById('pd1'), erBtn = document.getElementById('er');
  var research = document.getElementById('game').getAttribute('data-research');

  var C = { tumor: '#9b7fd9', tumorEdge: '#6b4fb3', tumorNuc: '#45307f', antigen: '#d64541', pdl1: '#f1c40f', t: '#4aa3df', tEdge: '#1f6fa8', pd1: '#1a5276',
            tired: '#b8bcc8', tiredEdge: '#8a8f9c', m2: '#e59866', m2Edge: '#ba4a00', m1: '#58d68d', m1Edge: '#1e8449', beacon: '#3a41b8', vessel: '#f1c6cc' };
  var TOTAL = 90, PHASE2 = 25, PHASE3 = 50, MAX_TUMOR = 90;

  var view = K.fitCanvas(canvas, { desktop: 0.6, mobile: 1.2 });
  var tumor = [], tcells = [], macros = [], fx = [], msgs = [], beacon = null;
  var time, phase, running = false, last = 0, spawnT = 0, growT = 0, pd1Doses, pd1Until, erUsed, killed, exhausted, eaten, ended;

  function small() { return view.w < 640; }
  function rC() { return small() ? 9 : 11; }       // cancer cell radius
  function rT() { return small() ? 7 : 8.5; }      // T cell radius
  function rM() { return small() ? 15 : 18; }      // macrophage radius
  function vesselTop() { return view.h - 30; }
  function center() { return { x: view.w * (small() ? .5 : .68), y: view.h * (small() ? .36 : .44) }; }

  /* ---------- setup ---------- */
  function reset() {
    tumor = []; tcells = []; macros = []; fx = []; msgs = []; beacon = null;
    time = TOTAL; phase = 1; spawnT = 0; growT = 0; pd1Doses = 3; pd1Until = 0; erUsed = false; killed = 0; exhausted = 0; eaten = 0; ended = false;
    var c = center();
    tumor.push(cancer(c.x, c.y));
    for (var i = 0; i < 17; i++) grow(true);
    for (i = 0; i < 4; i++) spawnT1(true);
    pd1Btn.disabled = true; erBtn.disabled = true;
    pd1Btn.textContent = 'Anti-PD-1 drug (3)'; erBtn.textContent = 'ER stress inhibitor';
    panel.innerHTML = '<h4>Step 1 · Guide your T cells</h4><p>T cells come out of the <b>blood vessel</b> and wander. On their own they rarely find the tumor. Cells near a tumor release <b>chemokines</b>, chemical signals that T cells follow like a scent trail.</p><p><b>Tap or drag on the tissue</b> to place a chemokine signal and lead your T cells into the tumor. They attack on contact.</p>';
  }
  function cancer(x, y) { return { x: x, y: y, born: performance.now(), dead: false, pdl1: phase >= 2 && Math.random() < .6, hp: 1, wob: Math.random() * 6 }; }
  function grow(silent) {
    var live = tumor.filter(function (c) { return !c.dead; });
    if (!live.length) return;
    var r = rC();
    for (var tries = 0; tries < 12; tries++) {
      var p = K.pick(live), a = Math.random() * 6.283, x = p.x + Math.cos(a) * r * 2.05, y = p.y + Math.sin(a) * r * 2.05;
      if (x < r + 4 || x > view.w - r - 4 || y < 34 + r || y > vesselTop() - r - 6) continue;
      var clash = live.some(function (o) { return Math.hypot(o.x - x, o.y - y) < r * 1.9; }) || macros.some(function (m) { return Math.hypot(m.x - x, m.y - y) < r + rM(); });
      if (!clash) { var n = cancer(x, y); if (silent) n.born = 0; tumor.push(n); return; }
    }
  }
  function spawnT1(start) {
    var x = K.rnd(view.w * .05, view.w * (small() ? .95 : .55)), y = start ? K.rnd(view.h * .45, vesselTop() - 20) : vesselTop() + 6;
    tcells.push({ x: x, y: y, vx: 0, vy: -20, state: 'search', target: null, t0: 0, kills: 0, heading: Math.random() * 6.283 });
  }
  function addMacrophages() {
    var c = center(), n = 4;
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.283 + .4, d = (small() ? 70 : 95);
      macros.push({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d * .8, state: 'm2', k: 0, eatT: K.rnd(1, 2), target: null, wob: Math.random() * 6 });
    }
  }

  /* ---------- input: chemokine beacon ---------- */
  var dragging = false;
  function setBeacon(e) {
    if (!running) return;
    var p = K.pointer(canvas, e);
    if (p.y > vesselTop()) p.y = vesselTop() - 4;
    beacon = { x: p.x, y: p.y, t: performance.now() };
  }
  canvas.addEventListener('mousedown', function (e) { dragging = true; setBeacon(e); });
  window.addEventListener('mouseup', function () { dragging = false; });
  canvas.addEventListener('mousemove', function (e) { if (dragging) setBeacon(e); });
  canvas.addEventListener('touchstart', function (e) { if (!running) return; setBeacon(e); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', function (e) { if (!running) return; setBeacon(e); e.preventDefault(); }, { passive: false });

  pd1Btn.onclick = function () {
    if (pd1Doses <= 0 || !running) return;
    pd1Doses--; pd1Until = performance.now() + 9000;
    // releasing the brake can reawaken some recently switched-off T cells
    tcells.forEach(function (t) { if (t.state === 'tired' && Math.random() < .5) { t.state = 'search'; t.kills = 0; fx.push({ kind: 'ring', x: t.x, y: t.y, t: performance.now(), color: C.t }); } });
    pd1Btn.textContent = 'Anti-PD-1 drug (' + pd1Doses + ')';
    panel.innerHTML = '<h4>Anti-PD-1 given</h4><p>The antibody covers <b>PD-1</b> on your T cells, so PD-L1 can\'t switch them off for a while. Some switched-off T cells wake up again. Lead them back in!</p>';
  };
  erBtn.onclick = function () {
    if (erUsed || !running) return;
    erUsed = true; erBtn.disabled = true; erBtn.textContent = 'ER stress inhibitor (used)';
    macros.forEach(function (m) { m.state = 'switching'; m.k = 0; });
    panel.innerHTML = '<h4>Reprogramming the macrophages (hypothesis)</h4><p>Blocking ER stress signaling flips the macrophages from <b style="color:#ba4a00">tumor-helping</b> to <b style="color:#1e8449">tumor-fighting</b>. Now they eat cancer cells and send out signals that call in more T cells.</p>';
  };

  /* ---------- simulation ---------- */
  function update(dt, now) {
    time -= dt;
    if (phase === 1 && TOTAL - time >= PHASE2) return pause(2);
    if (phase === 2 && TOTAL - time >= PHASE3) return pause(3);
    if (time <= 0) { time = 0; return end(); }
    pd1Btn.disabled = !(phase >= 2 && pd1Doses > 0 && now > pd1Until);
    erBtn.disabled = !(phase >= 3 && !erUsed);

    var liveT = tumor.filter(function (c) { return !c.dead; });
    if (!liveT.length) return end(true);
    if (liveT.length >= MAX_TUMOR) return end(false);

    // tumor growth, faster when tumor-helping macrophages are nearby
    var m2 = macros.filter(function (m) { return m.state === 'm2'; }).length;
    growT -= dt * (1 + .35 * m2);
    if (growT <= 0) { growT = 1.25; grow(); }

    // new T cells arrive from the blood vessel (more when reprogrammed macrophages call them)
    var active = tcells.filter(function (t) { return t.state !== 'tired' && t.state !== 'gone'; }).length;
    var m1 = macros.filter(function (m) { return m.state === 'm1'; }).length;
    spawnT -= dt * (1 + .4 * m1);
    if (spawnT <= 0 && active < 18) { spawnT = 1.6; spawnT1(false); }

    var beaconOn = beacon && now - beacon.t < 9000, pdBlocked = now < pd1Until;
    var speed = small() ? 46 : 58;
    tcells.forEach(function (t) {
      if (t.state === 'gone') return;
      if (t.state === 'tired') { t.x += Math.cos(t.heading) * 4 * dt; t.y += Math.sin(t.heading) * 4 * dt; t.heading += K.rnd(-1, 1) * dt; return; }
      if (t.state === 'attack') {
        var c = t.target;
        if (!c || c.dead) { t.state = 'search'; t.target = null; return; }
        if (now - t.t0 > 700) {
          c.dead = true; c.deadAt = now; killed++; t.kills++; t.state = 'search'; t.target = null;
          fx.push({ kind: 'burst', x: c.x, y: c.y, t: now, color: C.tumor });
          if (t.kills >= 5) { t.state = 'tired'; exhausted++; say('Worn out', t.x, t.y - 12, C.tiredEdge); }
        }
        return;
      }
      // search: random walk + chemotaxis up the beacon gradient and toward chemokines from reprogrammed macrophages
      t.heading += K.rnd(-2.2, 2.2) * dt;
      var ax = Math.cos(t.heading), ay = Math.sin(t.heading), pull = 0, gx = 0, gy = 0;
      if (beaconOn) { var dx = beacon.x - t.x, dy = beacon.y - t.y, d = Math.hypot(dx, dy) || 1; gx += dx / d * 1.6; gy += dy / d * 1.6; pull = 1; }
      macros.forEach(function (m) { if (m.state !== 'm1') return; var dx = m.x - t.x, dy = m.y - t.y, d = Math.hypot(dx, dy) || 1; if (d < 260) { gx += dx / d * .6; gy += dy / d * .6; pull = 1; } });
      // cancer cells very close by are sensed directly
      var near = null, nd = 1e9;
      tumor.forEach(function (c) { if (c.dead) return; var d = Math.hypot(c.x - t.x, c.y - t.y); if (d < nd) { nd = d; near = c; } });
      if (near && nd < 55) { gx += (near.x - t.x) / nd * 1.4; gy += (near.y - t.y) / nd * 1.4; pull = 1; }
      if (pull) { ax = ax * .6 + gx; ay = ay * .6 + gy; }
      else { ay -= .25; } // without signals they mostly drift around near where they entered
      var n = Math.hypot(ax, ay) || 1;
      var slow = 1;
      macros.forEach(function (m) { if (m.state === 'm2' && Math.hypot(m.x - t.x, m.y - t.y) < rM() * 3.2) slow = .45; });
      t.vx = ax / n * speed * slow; t.vy = ay / n * speed * slow;
      t.heading = Math.atan2(t.vy, t.vx);
      t.x = Math.max(6, Math.min(view.w - 6, t.x + t.vx * dt)); t.y = Math.max(36, Math.min(vesselTop() + 8, t.y + t.vy * dt));
      // suppression by tumor-helping macrophages can switch T cells off
      macros.forEach(function (m) {
        if (m.state === 'm2' && Math.hypot(m.x - t.x, m.y - t.y) < rM() * 3.2 && Math.random() < .35 * dt) { t.state = 'tired'; exhausted++; say('Suppressed', t.x, t.y - 12, C.m2Edge); }
      });
      if (t.state !== 'search') return;
      // contact with a cancer cell
      if (near && nd < rC() + rT() + 1) {
        if (near.pdl1 && !pdBlocked) {
          t.state = 'tired'; exhausted++; say('PD-1 off!', t.x, t.y - 12, '#b7950b');
          fx.push({ kind: 'ring', x: t.x, y: t.y, t: now, color: C.pdl1 });
        } else { t.state = 'attack'; t.target = near; t.t0 = now; }
      }
    });

    // macrophages
    macros.forEach(function (m) {
      m.wob += dt;
      if (m.state === 'switching') { m.k += dt / 2.5; if (m.k >= 1) { m.state = 'm1'; fx.push({ kind: 'ring', x: m.x, y: m.y, t: now, color: C.m1 }); } return; }
      if (m.state !== 'm1') return;
      if (!m.target || m.target.dead) { var best = null, bd = 1e9; tumor.forEach(function (c) { if (c.dead) return; var d = Math.hypot(c.x - m.x, c.y - m.y); if (d < bd) { bd = d; best = c; } }); m.target = best; }
      if (!m.target) return;
      var dx = m.target.x - m.x, dy = m.target.y - m.y, d = Math.hypot(dx, dy) || 1;
      if (d > rM() + rC()) { m.x += dx / d * 22 * dt; m.y += dy / d * 22 * dt; }
      else { m.eatT -= dt; if (m.eatT <= 0) { m.eatT = 2.2; m.target.dead = true; m.target.deadAt = now; m.target.eaten = true; eaten++; killed++; fx.push({ kind: 'gulp', x: m.target.x, y: m.target.y, t: now, color: C.m1 }); m.target = null; } }
    });

    tcells = tcells.filter(function (t) { return !(t.state === 'tired' && Math.random() < .004); });
    tumor = tumor.filter(function (c) { return !c.dead || now - c.deadAt < 500; });
    fx = fx.filter(function (f) { return now - f.t < 700; });
    msgs = msgs.filter(function (m) { return now - m.t < 1300; });
  }

  function say(text, x, y, color) { msgs.push({ text: text, x: x, y: y, color: color, t: performance.now() }); }

  function pause(next) {
    running = false; phase = next;
    if (next === 2) {
      tumor.forEach(function (c) { if (!c.dead && Math.random() < .6) c.pdl1 = true; });
      ovTitle.textContent = 'Step 2 · The tumor switches T cells off';
      ovText.innerHTML = 'Many cancer cells now carry <b style="color:#b7950b">PD-L1</b> (yellow dots). When it touches <b>PD-1</b>, a receptor on T cells, the T cell is switched off and turns grey. This "checkpoint" is a brake that normally protects healthy tissue, and tumors hijack it.<br><br>You now have <b>3 doses of anti-PD-1</b>, a checkpoint inhibitor drug used in the clinic.';
      panel.innerHTML = '<h4>Step 2 · PD-1 and PD-L1</h4><p>Grey T cells have been switched off by PD-L1. Give <b>anti-PD-1</b>, then guide fresh T cells into the PD-L1 cells while the drug works.</p>';
    } else {
      addMacrophages();
      ovTitle.textContent = 'Step 3 · Macrophages join the tumor\'s side';
      ovText.innerHTML = 'Large <b style="color:#ba4a00">tumor-associated macrophages</b> have moved in. Here they <b>help the tumor</b>: they slow and switch off nearby T cells and feed tumor growth. Anti-PD-1 can\'t fix that.<br><br><b>A hypothesis we are exploring:</b> stress in the tumor\'s endoplasmic reticulum (<b>ER stress</b>) helps lock macrophages in this tumor-helping state. Blocking it with an <b>ER stress inhibitor</b> might reprogram them to fight the tumor. Try it!';
      panel.innerHTML = '<h4>Step 3 · Reprogram the macrophages</h4><p>Press <b>ER stress inhibitor</b> and watch the macrophages switch sides. Keep guiding your T cells, and use any anti-PD-1 doses you have left.</p>';
    }
    ovBtn.textContent = 'Continue'; overlay.hidden = false;
  }

  function end(won) {
    running = false; ended = true;
    var left = tumor.filter(function (c) { return !c.dead; }).length;
    var verdict = won === true ? 'You cleared the tumor!' : won === false ? 'The tumor escaped' : 'Time\'s up';
    ovTitle.textContent = verdict;
    ovText.innerHTML = (won === false ? 'The tumor grew faster than your immune cells could control it. That happens in real patients too, which is why researchers look for new ways to help the immune system.<br><br>' : '') +
      'Cancer cells removed: <b>' + killed + '</b> (eaten by macrophages: <b>' + eaten + '</b>) · Cancer cells left: <b>' + left + '</b> · T cells switched off: <b>' + exhausted + '</b>' +
      '<br><br>The takeaway: T cells must be <b>guided</b> into the tumor, protected from the <b>PD-1 brake</b>, and helped by the cells around them, like <b>macrophages</b>.';
    ovBtn.textContent = 'Play again'; overlay.hidden = false;
    document.getElementById('quizWrap').hidden = false;
    panel.innerHTML = '<h4>Why this matters</h4><p>Checkpoint drugs like anti-PD-1 help many patients, but not everyone. One reason is the tumor\'s surroundings, including macrophages. Our lab studies these interactions in patient data. Collaborators have shown that reprogramming tumor macrophages can activate anti-tumor immunity (<a href="https://pubmed.ncbi.nlm.nih.gov/38636522/">Immunity, 2024</a>), and that removing the ER stress sensor PERK boosts anti-tumor T cell responses (<a href="https://pubmed.ncbi.nlm.nih.gov/36150390/">Cancer Cell, 2022</a>). See our <a href="' + research + '">research</a>.</p>';
  }

  /* ---------- drawing ---------- */
  function draw(now) {
    var ctx = view.ctx; ctx.clearRect(0, 0, view.w, view.h);
    var vy = vesselTop(), g = ctx.createLinearGradient(0, vy, 0, view.h);
    g.addColorStop(0, '#f6d5d9'); g.addColorStop(1, '#eab4bb'); ctx.fillStyle = g; ctx.fillRect(0, vy, view.w, view.h - vy);
    ctx.fillStyle = '#a5505d'; ctx.font = '600 ' + (small() ? 11 : 12) + 'px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('Blood vessel: new T cells enter here', 10, vy + 19);
    if (now < pd1Until) { ctx.fillStyle = 'rgba(74,163,223,.06)'; ctx.fillRect(0, 0, view.w, vy); }

    // chemokine gradient
    if (beacon && now - beacon.t < 9000) {
      var fade = 1 - (now - beacon.t) / 9000, rad = small() ? 110 : 150;
      var rg = ctx.createRadialGradient(beacon.x, beacon.y, 0, beacon.x, beacon.y, rad);
      rg.addColorStop(0, 'rgba(58,65,184,' + (.28 * fade) + ')'); rg.addColorStop(1, 'rgba(58,65,184,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(beacon.x, beacon.y, rad, 0, 7); ctx.fill();
      for (var i = 0; i < 3; i++) { var k = ((now / 1200) + i / 3) % 1; ctx.strokeStyle = 'rgba(58,65,184,' + (.45 * (1 - k) * fade) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(beacon.x, beacon.y, 8 + k * rad * .7, 0, 7); ctx.stroke(); }
      ctx.fillStyle = C.beacon; ctx.beginPath(); ctx.arc(beacon.x, beacon.y, 4, 0, 7); ctx.fill();
    }

    // macrophages (drawn under the tumor)
    macros.forEach(function (m) {
      var r = rM(), col = m.state === 'm1' ? C.m1 : C.m2, edge = m.state === 'm1' ? C.m1Edge : C.m2Edge;
      if (m.state === 'switching') { col = mix(C.m2, C.m1, m.k); edge = mix(C.m2Edge, C.m1Edge, m.k); }
      if (m.state === 'm2') { ctx.fillStyle = 'rgba(229,152,102,.12)'; ctx.beginPath(); ctx.arc(m.x, m.y, r * 3.2, 0, 7); ctx.fill(); }
      if (m.state === 'm1') { ctx.strokeStyle = 'rgba(88,214,141,.35)'; ctx.lineWidth = 1.5; var kk = (now / 1500) % 1; ctx.beginPath(); ctx.arc(m.x, m.y, r + kk * 60, 0, 7); ctx.stroke(); }
      ctx.beginPath();
      for (var j = 0; j <= 28; j++) { var a = j / 28 * 6.283, rr = r * (1 + .16 * Math.sin(a * 4 + m.wob * 1.3) + .08 * Math.sin(a * 7 - m.wob)); ctx[j ? 'lineTo' : 'moveTo'](m.x + Math.cos(a) * rr, m.y + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(m.x - r * .2, m.y, r * .38, r * .26, .5, 0, 7); ctx.fillStyle = edge; ctx.fill();
    });

    // tumor cells
    tumor.forEach(function (c) {
      var r = rC(), s = c.born ? Math.max(0, Math.min(1, (now - c.born) / 400)) : 1, a = 1;
      if (c.dead) { var k = Math.max(0, Math.min(1, (now - c.deadAt) / 500)); a = 1 - k; s = c.eaten ? 1 - k : 1 + k * .5; }
      ctx.globalAlpha = a;
      ctx.beginPath();
      for (var j = 0; j <= 18; j++) { var an = j / 18 * 6.283, rr = r * s * (1 + .09 * Math.sin(an * 5 + c.wob)); ctx[j ? 'lineTo' : 'moveTo'](c.x + Math.cos(an) * rr, c.y + Math.sin(an) * rr); }
      ctx.fillStyle = C.tumor; ctx.fill(); ctx.strokeStyle = C.tumorEdge; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x + r * .1, c.y, r * s * .45, 0, 7); ctx.fillStyle = C.tumorNuc; ctx.fill();
      ctx.fillStyle = C.antigen; ctx.beginPath(); ctx.arc(c.x + Math.cos(c.wob) * r * s, c.y + Math.sin(c.wob) * r * s, 2.2, 0, 7); ctx.fill();
      if (c.pdl1 && !c.dead) {
        var on = now >= pd1Until;
        for (j = 0; j < 3; j++) { var ang = c.wob + 2 + j * 2.09; ctx.fillStyle = on ? C.pdl1 : 'rgba(241,196,15,.35)'; ctx.beginPath(); ctx.arc(c.x + Math.cos(ang) * (r * s + 1), c.y + Math.sin(ang) * (r * s + 1), 2.6, 0, 7); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    });

    // T cells
    tcells.forEach(function (t) {
      var r = rT(), tired = t.state === 'tired';
      ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, 7);
      ctx.fillStyle = tired ? C.tired : C.t; ctx.fill(); ctx.strokeStyle = tired ? C.tiredEdge : C.tEdge; ctx.lineWidth = 1.6; ctx.stroke();
      // PD-1 receptors: small Y shapes
      ctx.strokeStyle = tired ? C.tiredEdge : C.pd1; ctx.lineWidth = 1.3;
      for (var j = 0; j < 4; j++) {
        var a = t.heading + j * 1.571 + .78, bx = t.x + Math.cos(a) * r, by = t.y + Math.sin(a) * r, ex = t.x + Math.cos(a) * (r + 4), ey = t.y + Math.sin(a) * (r + 4);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(a + .6) * 2.5, ey + Math.sin(a + .6) * 2.5); ctx.moveTo(ex, ey); ctx.lineTo(ex + Math.cos(a - .6) * 2.5, ey + Math.sin(a - .6) * 2.5); ctx.stroke();
      }
      if (t.state === 'attack') { ctx.strokeStyle = 'rgba(214,69,65,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(t.x, t.y, r + 4 + 2 * Math.sin(now / 60), 0, 7); ctx.stroke(); }
    });

    fx.forEach(function (f) {
      var k = Math.max(0, (now - f.t) / 700); ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.color; ctx.lineWidth = 2.5;
      if (f.kind === 'burst') for (var i = 0; i < 8; i++) { var an = i / 8 * 6.283; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(an) * (6 + 14 * k), f.y + Math.sin(an) * (6 + 14 * k)); ctx.lineTo(f.x + Math.cos(an) * (10 + 22 * k), f.y + Math.sin(an) * (10 + 22 * k)); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(f.x, f.y, 10 + 26 * k, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
    ctx.textAlign = 'center'; ctx.font = '700 13px system-ui, sans-serif';
    msgs.forEach(function (m) { var k = Math.max(0, (now - m.t) / 1300); ctx.globalAlpha = 1 - k; ctx.fillStyle = m.color; ctx.fillText(m.text, m.x, m.y - 18 * k); ctx.globalAlpha = 1; });

    var live = tumor.filter(function (c) { return !c.dead; }).length, act = tcells.filter(function (t) { return t.state === 'search' || t.state === 'attack'; }).length;
    hudTime.textContent = Math.ceil(time) + 's left'; hudTumor.textContent = 'Tumor: ' + live + '/' + MAX_TUMOR; hudT.textContent = 'Active T cells: ' + act;
  }
  function mix(a, b, k) {
    var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); }), pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
    return 'rgb(' + pa.map(function (v, i) { return Math.round(v + (pb[i] - v) * k); }).join(',') + ')';
  }

  function loop(now) {
    var dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
    if (running) update(dt, now);
    draw(now);
    requestAnimationFrame(loop);
  }

  ovBtn.onclick = function () {
    if (ended || (phase === 1 && time === TOTAL)) reset();
    overlay.hidden = true; running = true; last = performance.now();
  };

  K.quiz(document.getElementById('quiz'), [
    { q: 'How do T cells find a tumor?', options: ['They are fired at it like bullets', 'They follow chemical signals called chemokines', 'They are already inside every tumor'], answer: 1,
      why: 'T cells crawl through tissue and follow chemokine gradients. Some tumors give off few of these signals, so T cells never get in. These are called "cold" tumors.' },
    { q: 'What happens when PD-L1 on a cancer cell binds PD-1 on a T cell?', options: ['The T cell gets stronger', 'The T cell is switched off', 'The cancer cell dies'], answer: 1,
      why: 'PD-1 is an immune checkpoint, a brake. Anti-PD-1 drugs block it so T cells can keep working.' },
    { q: 'In the game, how could blocking ER stress help?', options: ['It kills T cells', 'It might reprogram tumor-helping macrophages into tumor-fighting ones (a hypothesis being tested)', 'It removes PD-L1 from cancer cells'], answer: 1,
      why: 'Macrophages can either help or fight tumors. The idea that ER stress keeps them tumor-helping, and that blocking it flips them, is a research hypothesis. Testing ideas like this is what labs like ours do.' }
  ], function (s, n) {
    document.getElementById('quiz').innerHTML = '<p><b>You scored ' + s + ' / ' + n + '.</b> Can we make T cells that don\'t wear out? <a href="' + document.getElementById('game').getAttribute('data-next') + '">Play T Cell Fitness &rarr;</a></p>';
  });

  reset();
  requestAnimationFrame(function (t) { last = t; loop(t); });
})();
