/* Game 2 — Immune Patrol. Send T cells after cancer cells; learn antigens, self vs non-self, and checkpoint shields. */
(function () {
  var K = window.LearnKit;
  var canvas = document.getElementById('cvs');
  var overlay = document.getElementById('overlay'), ovTitle = document.getElementById('ovTitle'), ovText = document.getElementById('ovText'), ovBtn = document.getElementById('start');
  var hudScore = document.getElementById('hudScore'), hudTime = document.getElementById('hudTime'), hudTumor = document.getElementById('hudTumor');
  var panel = document.getElementById('panel'), drugBtn = document.getElementById('drug');

  var view = K.fitCanvas(canvas, { desktop: 0.58, mobile: 1.15 });
  var cells = [], tcells = [], fx = [], msgs = [];
  var score = 0, time = 60, phase = 0, running = false, last = 0, spawnT = 0, doses = 3, drugUntil = 0, kills = 0, mistakes = 0, blocked = 0;
  var MAX_TUMOR = 30;

  function R() { return view.w < 640 ? 17 : 20; }
  function vessel() { return view.h - 26; }
  function addCell(type, x, y) {
    var r = R();
    cells.push({ type: type, x: x != null ? x : K.rnd(r + 6, view.w - r - 6), y: y != null ? y : K.rnd(44, vessel() - r - 14),
      vx: K.rnd(-8, 8), vy: K.rnd(-8, 8), r: r, born: performance.now(), shield: type === 'c' && phase >= 1 && Math.random() < 0.65,
      divideAt: performance.now() + K.rnd(9000, 13000), wob: Math.random() * 6, dead: false, targeted: false });
  }
  function reset() {
    cells = []; tcells = []; fx = []; msgs = []; score = 0; time = 60; phase = 0; doses = 3; drugUntil = 0; kills = 0; mistakes = 0; blocked = 0;
    var nH = view.w < 640 ? 9 : 13; for (var i = 0; i < nH; i++) addCell('h');
    for (i = 0; i < 3; i++) addCell('c');
    drugBtn.disabled = true; drugBtn.textContent = 'Checkpoint inhibitor (' + doses + ')';
    panel.innerHTML = '<h4>Find the cancer cells</h4><p>Cancer cells carry mutated proteins, shown as <b style="color:#d64541">red flags</b> (called <b>antigens</b>). Your T cells recognize these flags. Healthy cells have none, so T cells should leave them alone.</p>';
  }

  function say(text, x, y, color) { msgs.push({ text: text, x: x, y: y, color: color, t: performance.now() }); }

  function tap(e) {
    if (!running) return;
    var p = K.pointer(canvas, e), best = null, bd = 1e9;
    cells.forEach(function (c) { if (c.dead || c.targeted) return; var d = Math.hypot(c.x - p.x, c.y - p.y); if (d < c.r + 14 && d < bd) { bd = d; best = c; } });
    if (!best) return;
    best.targeted = true;
    var sx = K.rnd(view.w * .2, view.w * .8);
    tcells.push({ x: sx, y: vessel() + 10, target: best, state: 'go' });
    e.preventDefault && e.preventDefault();
  }
  canvas.addEventListener('mousedown', tap);
  canvas.addEventListener('touchstart', tap, { passive: false });

  drugBtn.onclick = function () {
    if (doses <= 0) return;
    doses--; drugUntil = performance.now() + 7000;
    drugBtn.textContent = 'Checkpoint inhibitor (' + doses + ')'; drugBtn.disabled = true;
    panel.innerHTML = '<h4>Checkpoint inhibitor given</h4><p>This drug is an antibody that blocks the PD-1/PD-L1 "off switch". For a few seconds, shields can\'t stop your T cells. Attack!</p>';
  };

  function update(dt, now) {
    time -= dt; if (time <= 0) { time = 0; return end(false); }
    if (phase === 0 && time <= 40) return newPhase();
    drugBtn.disabled = !(phase >= 1 && doses > 0 && now > drugUntil);
    // tumor growth and new arrivals
    spawnT -= dt;
    if (spawnT <= 0) { spawnT = K.rnd(2.8, 4.2); if (Math.random() < .45) addCell('c'); else if (cells.filter(function (c) { return c.type === 'h'; }).length < 16) addCell('h'); }
    cells.forEach(function (c) {
      if (c.dead) return;
      c.vx += K.rnd(-20, 20) * dt; c.vy += K.rnd(-20, 20) * dt; c.vx *= .98; c.vy *= .98;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.x < c.r) { c.x = c.r; c.vx = Math.abs(c.vx); } if (c.x > view.w - c.r) { c.x = view.w - c.r; c.vx = -Math.abs(c.vx); }
      if (c.y < 40) { c.y = 40; c.vy = Math.abs(c.vy); } if (c.y > vessel() - c.r - 8) { c.y = vessel() - c.r - 8; c.vy = -Math.abs(c.vy); }
      if (c.type === 'c' && now > c.divideAt && !c.targeted) {
        c.divideAt = now + K.rnd(9000, 13000);
        addCell('c', c.x + K.rnd(-c.r, c.r), c.y + K.rnd(-c.r, c.r));
        fx.push({ kind: 'ring', x: c.x, y: c.y, t: now, color: '#8a6bd1' });
      }
    });
    // T cells travel and act
    var speed = view.w < 640 ? 420 : 560;
    tcells.forEach(function (t) {
      if (t.state !== 'go') return;
      var c = t.target, dx = c.x - t.x, dy = c.y - t.y, d = Math.hypot(dx, dy);
      if (d < c.r) return hit(t, c, now);
      t.x += dx / d * speed * dt; t.y += dy / d * speed * dt;
    });
    tcells = tcells.filter(function (t) { return t.state === 'go' || now - t.t < 900; });
    cells = cells.filter(function (c) { return !c.dead || now - c.deadAt < 500; });
    fx = fx.filter(function (f) { return now - f.t < 700; });
    msgs = msgs.filter(function (m) { return now - m.t < 1400; });
    var tumor = cells.filter(function (c) { return c.type === 'c' && !c.dead; }).length;
    if (tumor >= MAX_TUMOR) end(true);
  }

  function hit(t, c, now) {
    t.t = now;
    if (c.type === 'h') {
      t.state = 'done'; c.targeted = false; score = Math.max(0, score - 5); mistakes++;
      say('No match!', c.x, c.y - c.r - 6, '#c0392b');
      panel.innerHTML = '<h4>That was a healthy cell</h4><p>A T cell only attacks cells whose flags match its receptor. Healthy cells show only normal "self" proteins. When the immune system attacks healthy cells, it causes <b>autoimmune disease</b>.</p>';
    } else if (c.shield && now > drugUntil) {
      t.state = 'off'; c.targeted = false; blocked++;
      say('Switched off!', c.x, c.y - c.r - 6, '#b7950b');
      panel.innerHTML = '<h4>The PD-L1 shield switched your T cell off</h4><p>Cancer cells can display <b>PD-L1</b>, which binds <b>PD-1</b> on T cells and acts like an "off switch". It\'s a normal brake that protects healthy tissue, hijacked by the tumor. Use the <b>checkpoint inhibitor</b> button to block it.</p>';
    } else {
      t.state = 'kill'; c.dead = true; c.deadAt = now; score += 10; kills++;
      fx.push({ kind: 'burst', x: c.x, y: c.y, t: now, color: '#8a6bd1' });
      say('+10', c.x, c.y - c.r - 6, '#2e8b57');
    }
  }

  function newPhase() {
    phase = 1; running = false;
    cells.forEach(function (c) { if (c.type === 'c' && Math.random() < .6) c.shield = true; });
    ovTitle.textContent = 'The tumor fights back';
    ovText.innerHTML = 'Some cancer cells now carry a <b style="color:#b7950b">yellow shield</b>: the protein <b>PD-L1</b>. It switches off T cells that touch it.<br><br>You have 3 doses of a <b>checkpoint inhibitor</b>, an immunotherapy drug that removes the shields for a few seconds.';
    ovBtn.textContent = 'Continue'; overlay.hidden = false;
  }

  function end(lost) {
    running = false;
    var left = cells.filter(function (c) { return c.type === 'c' && !c.dead; }).length;
    ovTitle.textContent = lost ? 'The tumor escaped' : 'Time\'s up!';
    ovText.innerHTML = (lost ? 'The tumor grew faster than your T cells could clear it. That happens in real patients too, which is why scientists work on ways to boost the immune response.<br><br>' : '') +
      'Score: <b>' + score + '</b> · Cancer cells destroyed: <b>' + kills + '</b> · T cells switched off: <b>' + blocked + '</b> · Healthy cells targeted: <b>' + mistakes + '</b>';
    ovBtn.textContent = 'Play again'; overlay.hidden = false; phase = 9;
    document.getElementById('quizWrap').hidden = false;
  }

  function drawCell(ctx, c, now) {
    var a = c.dead ? Math.max(0, Math.min(1, 1 - (now - c.deadAt) / 500)) : 1, s = Math.max(0, Math.min(1, (now - c.born) / 400));
    var r = Math.max(0.1, c.r * (c.dead ? 1 + Math.max(0, now - c.deadAt) / 700 : s));
    ctx.globalAlpha = a;
    if (c.type === 'h') {
      ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, 7); ctx.fillStyle = '#f3b8c6'; ctx.fill(); ctx.strokeStyle = '#d98aa0'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x, c.y, r * .38, 0, 7); ctx.fillStyle = '#b25a76'; ctx.fill();
    } else {
      ctx.beginPath();
      for (var i = 0; i <= 24; i++) { var ang = i / 24 * Math.PI * 2, rr = r * (1 + .1 * Math.sin(ang * 5 + c.wob + now / 600)); ctx[i ? 'lineTo' : 'moveTo'](c.x + Math.cos(ang) * rr, c.y + Math.sin(ang) * rr); }
      ctx.fillStyle = '#9b7fd9'; ctx.fill(); ctx.strokeStyle = '#6b4fb3'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(c.x + r * .1, c.y, r * .5, 0, 7); ctx.fillStyle = '#45307f'; ctx.fill();
      // antigen flags
      for (i = 0; i < 4; i++) {
        var an = i * Math.PI / 2 + c.wob, fx0 = c.x + Math.cos(an) * r, fy0 = c.y + Math.sin(an) * r, fx1 = c.x + Math.cos(an) * (r + 7), fy1 = c.y + Math.sin(an) * (r + 7);
        ctx.strokeStyle = '#d64541'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx0, fy0); ctx.lineTo(fx1, fy1); ctx.stroke();
        ctx.fillStyle = '#d64541'; ctx.beginPath(); ctx.arc(fx1, fy1, 2.8, 0, 7); ctx.fill();
      }
      if (c.shield && !c.dead) {
        var off = now < drugUntil;
        ctx.setLineDash(off ? [3, 6] : []); ctx.lineWidth = off ? 1.5 : 4;
        ctx.strokeStyle = off ? 'rgba(183,149,11,.35)' : 'rgba(241,196,15,.9)';
        ctx.beginPath(); ctx.arc(c.x, c.y, r + 11, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    ctx.globalAlpha = 1;
  }
  function drawT(ctx, t, now) {
    var a = t.state === 'go' ? 1 : Math.max(0, Math.min(1, 1 - (now - t.t) / 900)), r = view.w < 640 ? 9 : 11;
    ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, 7);
    ctx.fillStyle = t.state === 'off' ? '#b8bcc8' : '#4aa3df'; ctx.fill(); ctx.strokeStyle = t.state === 'off' ? '#8a8f9c' : '#1f6fa8'; ctx.lineWidth = 2; ctx.stroke();
    // receptor spikes
    for (var i = 0; i < 6; i++) { var an = i * Math.PI / 3 + now / 300; ctx.beginPath(); ctx.moveTo(t.x + Math.cos(an) * r, t.y + Math.sin(an) * r); ctx.lineTo(t.x + Math.cos(an) * (r + 5), t.y + Math.sin(an) * (r + 5)); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    var ctx = view.ctx; ctx.clearRect(0, 0, view.w, view.h);
    // blood vessel where T cells come from
    var vy = vessel(); var g = ctx.createLinearGradient(0, vy, 0, view.h);
    g.addColorStop(0, '#f6d5d9'); g.addColorStop(1, '#eab4bb'); ctx.fillStyle = g; ctx.fillRect(0, vy, view.w, view.h - vy);
    ctx.fillStyle = '#a5505d'; ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Blood vessel: T cells arrive from here', 10, vy + 17);
    if (now < drugUntil) { ctx.fillStyle = 'rgba(74,163,223,.07)'; ctx.fillRect(0, 0, view.w, vy); }
    cells.forEach(function (c) { drawCell(ctx, c, now); });
    tcells.forEach(function (t) { drawT(ctx, t, now); });
    fx.forEach(function (f) {
      var k = Math.max(0, (now - f.t) / 700); ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.color; ctx.lineWidth = 3;
      if (f.kind === 'burst') for (var i = 0; i < 10; i++) { var an = i / 10 * 6.283; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(an) * 12 * k * 3, f.y + Math.sin(an) * 12 * k * 3); ctx.lineTo(f.x + Math.cos(an) * (16 + 30 * k), f.y + Math.sin(an) * (16 + 30 * k)); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(f.x, f.y, 20 + 25 * k, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
    ctx.textAlign = 'center'; ctx.font = '700 14px system-ui, sans-serif';
    msgs.forEach(function (m) { var k = Math.max(0, (now - m.t) / 1400); ctx.globalAlpha = 1 - k; ctx.fillStyle = m.color; ctx.fillText(m.text, m.x, m.y - 20 * k); ctx.globalAlpha = 1; });
    var tumor = cells.filter(function (c) { return c.type === 'c' && !c.dead; }).length;
    hudScore.textContent = 'Score: ' + score; hudTime.textContent = Math.ceil(time) + 's left'; hudTumor.textContent = 'Tumor: ' + tumor + '/' + MAX_TUMOR;
  }

  function loop(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (running) update(dt, now);
    draw(now);
    requestAnimationFrame(loop);
  }

  ovBtn.onclick = function () {
    if (phase === 9 || phase === 0 && time === 60) { if (phase === 9) { phase = 0; } reset(); }
    overlay.hidden = true; running = true; last = performance.now();
    if (phase === 1) { drugBtn.disabled = false; panel.innerHTML = '<h4>Shields up</h4><p>Tap shielded cancer cells after giving the checkpoint inhibitor, or pick off the unshielded ones first.</p>'; }
  };

  K.quiz(document.getElementById('quiz'), [
    { q: 'How does a T cell know which cell to attack?', options: ['It attacks the biggest cell', 'Its receptor recognizes specific antigens, like mutated proteins on cancer cells', 'It attacks every cell it meets'], answer: 1,
      why: 'Each T cell has a receptor that fits particular antigens. Mutations in cancer cells can create new antigens ("neoantigens") that T cells see as foreign.' },
    { q: 'What does PD-L1 on a cancer cell do?', options: ['Feeds the T cell', 'Binds PD-1 on T cells and switches them off', 'Makes the cancer cell divide'], answer: 1,
      why: 'PD-1/PD-L1 is an immune "checkpoint", a brake that normally prevents immune damage to healthy tissue. Tumors can use it to hide.' },
    { q: 'What does a checkpoint inhibitor drug do?', options: ['Kills cancer cells directly', 'Blocks the PD-1/PD-L1 brake so T cells can keep attacking', 'Stops all immune cells'], answer: 1,
      why: 'Checkpoint inhibitors release the brake on the patient\'s own T cells. They work very well for some patients but not others. Finding out why, from patient data, is a big part of computational immunology.' }
  ], function (s, n) {
    document.getElementById('quiz').innerHTML = '<p><b>You scored ' + s + ' / ' + n + '.</b> How do scientists find these cells in real tumors? <a href="' + document.getElementById('game').getAttribute('data-next') + '">Play Cell Sorter &rarr;</a></p>';
  });

  reset();
  requestAnimationFrame(function (t) { last = t; loop(t); });
})();
