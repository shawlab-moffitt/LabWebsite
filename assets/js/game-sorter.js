/* Game 3 — Cell Sorter. Single-cell RNA-seq in a nutshell: measure genes in each cell, let the computer group similar cells, then name the groups with marker genes. */
(function () {
  var K = window.LearnKit;
  var canvas = document.getElementById('cvs'), overlay = document.getElementById('overlay');
  var panel = document.getElementById('panel'), controls = document.getElementById('controls'), genesEl = document.getElementById('genes'), legend = document.getElementById('legend');

  var GENES = {
    EPCAM: 'found on many tumor cells that come from tissue linings (carcinomas)',
    CD3E: 'part of the T-cell receptor complex, found on all T cells',
    CD8A: 'marks killer (cytotoxic) T cells',
    MS4A1: 'also called CD20, marks B cells, which make antibodies',
    CD68: 'marks macrophages, "big eater" cells that swallow debris',
    PDCD1: 'makes PD-1, the "off switch" receptor on T cells (from Immune Patrol!)'
  };
  // cluster definitions: center (0..1), size, mean expression per gene
  var TYPES = [
    { id: 'tumor', name: 'Tumor cells', cx: .23, cy: .34, sd: .07, n: 70, color: '#8a6bd1', expr: { EPCAM: .9 } },
    { id: 'cd8', name: 'Killer T cells', cx: .72, cy: .3, sd: .05, n: 46, color: '#2e86c1', expr: { CD3E: .85, CD8A: .85, PDCD1: 'half' } },
    { id: 'cd4', name: 'Helper T cells', cx: .82, cy: .6, sd: .05, n: 40, color: '#48c9b0', expr: { CD3E: .85 } },
    { id: 'b', name: 'B cells', cx: .5, cy: .78, sd: .05, n: 34, color: '#e67e22', expr: { MS4A1: .9 } },
    { id: 'mac', name: 'Macrophages', cx: .2, cy: .76, sd: .055, n: 40, color: '#d35400', expr: { CD68: .9 } }
  ];
  var TASKS = [
    { id: 'tumor', ask: 'Find the <b>tumor cells</b>.', hint: 'Try coloring by <b>EPCAM</b>.' },
    { id: 'b', ask: 'Find the <b>B cells</b>.', hint: 'B cells are marked by <b>MS4A1</b> (CD20).' },
    { id: 'mac', ask: 'Find the <b>macrophages</b>.', hint: 'Macrophages are marked by <b>CD68</b>.' },
    { id: 'cd8', ask: 'Two groups are T cells (try <b>CD3E</b>). Which one is the <b>killer T cells</b>?', hint: 'Killer T cells also carry <b>CD8A</b>.' },
    { id: 'cd4', ask: 'Last one: which group is the <b>helper T cells</b>?', hint: 'They have the T-cell marker <b>CD3E</b> but not <b>CD8A</b>.' }
  ];

  var view = K.fitCanvas(canvas, { desktop: 0.6, mobile: 1.05 }, function () { layoutTargets(); });
  var cells = [], stage = 0, anim = null, colorGene = null, task = 0, named = {}, flash = null;

  function build() {
    cells = [];
    var small = window.innerWidth < 640;
    TYPES.forEach(function (t) {
      var n = small ? Math.round(t.n * .75) : t.n;
      for (var i = 0; i < n; i++) {
        var e = {};
        Object.keys(GENES).forEach(function (g) {
          var m = t.expr[g] === 'half' ? (i % 2 ? .85 : .05) : (t.expr[g] || .04);
          e[g] = Math.max(0, Math.min(1, m + K.gauss() * .1));
        });
        cells.push({ type: t, e: e, gx: t.cx + K.gauss() * t.sd, gy: t.cy + K.gauss() * t.sd * 1.1,
          mx: .5 + K.gauss() * .09, my: .5 + K.gauss() * .11, x: 0, y: 0, ph: Math.random() * 6 });
      }
    });
    cells.sort(function () { return Math.random() - .5; });
    layoutTargets();
  }
  function layoutTargets() { /* positions are computed in draw from fractions */ }

  function px(fx) { return 20 + fx * (view.w - 40); }
  function py(fy) { return 30 + fy * (view.h - 50); }

  function colorFor(c) {
    if (colorGene) { var v = c.e[colorGene]; return 'rgb(' + Math.round(220 - 162 * v) + ',' + Math.round(222 - 157 * v) + ',' + Math.round(232 - 48 * v) + ')'; }
    if (named[c.type.id]) return c.type.color;
    return '#9aa0ae';
  }

  function draw(now) {
    var ctx = view.ctx; ctx.clearRect(0, 0, view.w, view.h);
    var k = 0;
    if (anim) { k = Math.min(1, (now - anim.t0) / anim.dur); if (K.reduceMotion) k = 1; }
    var r = view.w < 640 ? 4 : 5;
    if (stage <= 1) { // test tube / mixed sample
      ctx.fillStyle = '#eef0f8'; ctx.strokeStyle = '#c9cde0'; ctx.lineWidth = 2;
      var tw = Math.min(view.w * .5, 300), th = view.h * .78, tx = view.w / 2 - tw / 2, ty = view.h * .12;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th - tw / 2); ctx.arc(view.w / 2, ty + th - tw / 2, tw / 2, Math.PI, 0, true); ctx.lineTo(tx + tw, ty); ctx.fill(); ctx.stroke();
    }
    cells.forEach(function (c, i) {
      var mx = view.w / 2 + (c.mx - .5) * Math.min(view.w * .5, 300) * 1.6, my = view.h * .55 + (c.my - .5) * view.h * .9;
      mx += Math.sin(now / 900 + c.ph) * 2; my += Math.cos(now / 1100 + c.ph) * 2;
      var gx = px(c.gx), gy = py(c.gy), x, y;
      if (stage <= 1) { x = mx; y = my; }
      else if (stage === 2 && anim) { var kk = K.ease(Math.max(0, Math.min(1, k * 1.4 - (i % 40) / 120))); x = mx + (gx - mx) * kk; y = my + (gy - my) * kk; }
      else { x = gx; y = gy; }
      c.x = x; c.y = y;
      var fill = colorFor(c);
      if (stage === 1 && anim) { // sequencing flash: each cell lights up in turn
        var t = (now - anim.t0) / 14 - i; if (t > 0 && t < 12) fill = '#f1c40f';
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill();
    });
    // labels for named clusters
    ctx.font = '700 ' + (view.w < 640 ? 12 : 14) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
    TYPES.forEach(function (t) {
      if (!named[t.id]) return;
      var x = px(t.cx), y = py(t.cy - t.sd * 2.6);
      var w = ctx.measureText(t.name).width + 14;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(x - w / 2, y - 14, w, 20);
      ctx.fillStyle = t.color; ctx.fillText(t.name, x, y + 1);
    });
    if (flash && now - flash.t < 600) { ctx.globalAlpha = 1 - (now - flash.t) / 600; ctx.strokeStyle = flash.ok ? '#2e8b57' : '#c0392b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(flash.x, flash.y, 40 + (now - flash.t) / 12, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (anim && k >= 1 && anim.done) { var d = anim.done; anim = null; d(); }
    requestAnimationFrame(draw);
  }

  function btn(label, primary, fn) { var b = document.createElement('button'); b.className = 'lg-btn' + (primary ? ' primary' : ''); b.textContent = label; b.onclick = fn; controls.appendChild(b); return b; }

  function showStage() {
    controls.innerHTML = '';
    if (stage === 0) {
      panel.innerHTML = '<h4>A tumor sample is a crowd of different cells</h4><p>A biopsy contains tumor cells, but also many immune cells: T cells, B cells, macrophages and more. Under a microscope many of them look alike, shown here as grey dots.</p><p>To tell them apart, we read which <b>genes</b> each cell is using.</p>';
      btn('Sequence every cell', true, function () { stage = 1; anim = { t0: performance.now(), dur: cells.length * 14 + 300, done: function () { stage = 1.5; showStage(); } }; controls.innerHTML = ''; panel.innerHTML = '<h4>Sequencing…</h4><p>Each cell gets its own barcode, and the machine counts the RNA messages from about 20,000 genes in every cell.</p>'; });
    } else if (stage === 1.5) {
      panel.innerHTML = '<h4>Now every cell is a long list of numbers</h4><p>That is a huge table: thousands of cells × 20,000 genes. No one can read that by eye, so we use <b>computational</b> methods. The computer places cells with similar gene activity close together. This is called <b>clustering</b>.</p>';
      btn('Cluster the cells', true, function () { stage = 2; anim = { t0: performance.now(), dur: 2200, done: function () { stage = 3; showStage(); } }; controls.innerHTML = ''; panel.innerHTML = '<h4>Clustering…</h4><p>Similar cells drift together.</p>'; });
    } else if (stage === 3) {
      genesEl.hidden = false; renderGenes(); showTask();
    }
  }

  function renderGenes() {
    genesEl.innerHTML = '<div style="font-size:.85rem;font-weight:600;margin-bottom:.4rem">Color cells by gene activity:</div>';
    var wrap = document.createElement('div'); wrap.className = 'lg-controls'; wrap.style.marginTop = '0';
    Object.keys(GENES).forEach(function (g) {
      if (g === 'PDCD1' && task < TASKS.length) return;
      var b = document.createElement('button'); b.className = 'lg-btn' + (colorGene === g ? ' primary' : ''); b.textContent = g;
      b.onclick = function () { colorGene = colorGene === g ? null : g; renderGenes(); updateLegend(); };
      wrap.appendChild(b);
    });
    genesEl.appendChild(wrap);
    updateLegend();
  }
  function updateLegend() {
    legend.innerHTML = colorGene ? '<div><b>' + colorGene + '</b> ' + GENES[colorGene] + '.</div><div class="lg-legend" style="margin-top:.3rem"><span style="--c:#3a41b8">Gene very active</span><span style="--c:#dcdee8">Gene off</span></div>'
      : (stage >= 3 ? 'Tap a gene to color the cells by how active it is. Tap it again to go back to group colors.' : '');
  }
  function showTask() {
    if (task >= TASKS.length) return finish();
    panel.innerHTML = '<h4>Name the groups (' + (task + 1) + '/' + TASKS.length + ')</h4><p>' + TASKS[task].ask + ' Color by a gene, then <b>tap the group</b> on the map.</p>';
  }
  function finish() {
    colorGene = null; renderGenes();
    panel.innerHTML = '<h4>You mapped the tumor\'s immune landscape!</h4><p>Now try the bonus gene <b>PDCD1</b> (PD-1). About half of the killer T cells light up: they are <b>exhausted</b>, switched off by the tumor, just like in Immune Patrol.</p><p>Our lab uses this kind of analysis on patient samples to find which immune cells are present, which are switched off, and which genes might be new treatment targets.</p>';
    controls.innerHTML = '';
    btn('Take the 3-question quiz', true, function () { var q = document.getElementById('quiz'); q.hidden = false; runQuiz(q); q.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    btn('Start over', false, restart);
  }
  function restart() { var q = document.getElementById('quiz'); q.hidden = true; q.innerHTML = ''; stage = 0; task = 0; named = {}; colorGene = null; genesEl.hidden = true; legend.innerHTML = ''; build(); showStage(); }

  function tap(e) {
    if (stage !== 3 || task >= TASKS.length) return;
    var p = K.pointer(canvas, e), best = null, bd = 1e9;
    TYPES.forEach(function (t) { var d = Math.hypot(px(t.cx) - p.x, py(t.cy) - p.y); if (d < bd) { bd = d; best = t; } });
    if (!best || bd > Math.max(60, view.w * .12)) return;
    var ok = best.id === TASKS[task].id;
    flash = { x: px(best.cx), y: py(best.cy), ok: ok, t: performance.now() };
    if (ok) {
      named[best.id] = true; task++;
      if (task < TASKS.length) { showTask(); panel.insertAdjacentHTML('afterbegin', '<p style="color:#2e8b57;font-weight:700;margin-bottom:.3rem">Correct: ' + best.name + '!</p>'); }
      else finish();
    } else if (named[best.id]) {
      panel.querySelector('p').innerHTML = 'That group is already named: <b>' + best.name + '</b>. ' + TASKS[task].ask;
    } else {
      panel.querySelector('p').innerHTML = '<span style="color:#c0392b;font-weight:700">Not that one.</span> ' + TASKS[task].hint + ' ' + TASKS[task].ask;
    }
    e.preventDefault && e.preventDefault();
  }
  canvas.addEventListener('mousedown', tap);
  canvas.addEventListener('touchstart', tap, { passive: false });

  function runQuiz(q) {
    K.quiz(q, [
      { q: 'What does single-cell RNA sequencing measure?', options: ['The size of each cell', 'Which genes each individual cell is using', 'How fast the tumor grows'], answer: 1,
        why: 'It counts RNA messages gene by gene, cell by cell, giving a "molecular fingerprint" for thousands of cells at once.' },
      { q: 'Why do we need a computer to sort the cells?', options: ['The table has thousands of cells × ~20,000 genes, far too much to read by eye', 'Cells are invisible', 'Computers can see colors better'], answer: 0,
        why: 'Clustering algorithms group cells with similar patterns across thousands of genes. Making sense of data at that scale is what computational biologists do.' },
      { q: 'Some killer T cells in the tumor express PD-1 (PDCD1). What might that suggest?', options: ['They are B cells', 'They may be exhausted, and a checkpoint inhibitor might help reactivate them', 'They are healthy tissue cells'], answer: 1,
        why: 'PD-1-high T cells are often "exhausted". Measuring them in patient samples helps researchers understand who may respond to immunotherapy.' }
    ], function (s, n) {
      q.innerHTML = '<p><b>You scored ' + s + ' / ' + n + '.</b> Ready for real research questions? <a href="' + document.getElementById('game').getAttribute('data-next') + '">Play Lab Detective &rarr;</a></p>';
    });
  }

  document.getElementById('start').onclick = function () { overlay.hidden = true; showStage(); };
  build();
  requestAnimationFrame(draw);
})();
