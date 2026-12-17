/* Game 1 — What is cancer? A tissue of cells that follow the rules, until mutations break them. */
(function () {
  var K = window.LearnKit;
  var canvas = document.getElementById('cvs');
  var hudN = document.getElementById('hudNormal'), hudM = document.getElementById('hudMutant'), hudY = document.getElementById('hudYears');
  var panel = document.getElementById('panel'), controls = document.getElementById('controls');
  var overlay = document.getElementById('overlay');

  var COLORS = { n: '#f3b8c6', nEdge: '#d98aa0', nNuc: '#b25a76', m: '#8a6bd1', mEdge: '#6b4fb3', mNuc: '#45307f', focus: '#3a41b8' };
  var grid = [], cols = 0, rows = 0, sp = 26, R = 12, offX = 0, offY = 0;
  var muts = { acc: false, brake: false, repair: false };
  var running = false, tick = 0, lastStep = 0, years = 0, step = 0;

  var view = K.fitCanvas(canvas, { desktop: 0.55, mobile: 1.0 }, build);

  function build(w, h) {
    sp = w < 640 ? 22 : 26; R = sp * 0.47;
    cols = Math.floor((w - sp / 2) / sp); rows = Math.floor((h - 34) / (sp * 0.87));
    offX = (w - (cols - 1) * sp - sp / 2) / 2; offY = 34 + (h - 34 - (rows - 1) * sp * 0.87) / 2;
    reset();
  }
  function pos(c, r) { return { x: offX + c * sp + (r % 2 ? sp / 2 : 0), y: offY + r * sp * 0.87 }; }
  function neighbors(c, r) {
    var odd = r % 2, d = odd ? [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[-1, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
    var out = [];
    d.forEach(function (v) { var cc = c + v[0], rr = r + v[1]; if (cc >= 0 && rr >= 0 && cc < cols && rr < rows) out.push([cc, rr]); });
    return out;
  }
  function reset() {
    grid = [];
    for (var r = 0; r < rows; r++) { grid.push([]); for (var c = 0; c < cols; c++) grid[r].push(Math.random() < 0.9 ? newCell('n', -1) : null); }
    var cc = Math.floor(cols / 2), rr = Math.floor(rows / 2);
    grid[rr][cc] = newCell('m', -1); grid[rr][cc].focus = true;
    muts = { acc: false, brake: false, repair: false }; years = 0; tick = 0;
  }
  function newCell(type, born) { return { t: type, born: born, dying: 0, hue: type === 'm' ? K.rnd(-12, 12) : 0 }; }

  function stepSim() {
    tick++; years += 0.25;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var cell = grid[r][c]; if (!cell || cell.dying) continue;
      var nb = neighbors(c, r), empty = nb.filter(function (p) { return !grid[p[1]][p[0]]; });
      if (cell.t === 'n' || (!muts.acc && !muts.brake)) {
        // healthy rules: replace lost cells only, occasional natural turnover (the followed lineage is kept alive)
        if (cell.t === 'n' && Math.random() < 0.004) cell.dying = tick;
        else if (empty.length && Math.random() < 0.05) { var e = K.pick(empty); grid[e[1]][e[0]] = newCell(cell.t, tick); }
      } else {
        var pDiv = muts.repair ? 0.32 : muts.acc ? 0.2 : 0.06;
        if (Math.random() < pDiv) {
          var targets = empty.length ? empty : (muts.brake ? nb.filter(function (p) { var o = grid[p[1]][p[0]]; return o && o.t === 'n' && !o.dying; }) : []);
          if (targets.length) {
            var t = K.pick(targets), old = grid[t[1]][t[0]];
            if (old) old.dying = tick; // squeezed out
            var child = newCell('m', tick); child.hue = Math.max(-38, Math.min(38, cell.hue + (muts.repair ? K.rnd(-14, 14) : K.rnd(-3, 3))));
            if (old) child.pending = t; else grid[t[1]][t[0]] = child;
            if (old) old.replaceWith = child;
          }
        }
      }
    }
    // remove cells that finished dying
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      var x = grid[r][c];
      if (x && x.dying && tick - x.dying > 2) grid[r][c] = x.replaceWith || null;
    }
  }

  function draw(now) {
    var ctx = view.ctx; ctx.clearRect(0, 0, view.w, view.h);
    var nN = 0, nM = 0;
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var cell = grid[r][c]; if (!cell) continue;
      var p = pos(c, r), s = 1, a = 1;
      if (cell.born >= 0) s = Math.min(1, (tick - cell.born + (now - lastStep) / 140) / 2.2 + 0.25);
      if (cell.dying) { var k = Math.min(1, (tick - cell.dying + (now - lastStep) / 140) / 2.5); a = 1 - k; s = 1 - 0.4 * k; }
      else if (cell.t === 'n') nN++; else nM++;
      ctx.globalAlpha = a;
      var mutant = cell.t === 'm' && (muts.acc || muts.brake || muts.repair);
      var fill = cell.t === 'n' ? COLORS.n : (mutant ? 'hsl(' + (258 + cell.hue) + ',52%,62%)' : COLORS.n);
      ctx.beginPath(); ctx.arc(p.x, p.y, R * s, 0, 7); ctx.fillStyle = fill; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = cell.t === 'n' || !mutant ? COLORS.nEdge : COLORS.mEdge; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x + (mutant ? R * .08 : 0), p.y, R * s * (mutant ? 0.48 : 0.36), 0, 7);
      ctx.fillStyle = cell.t === 'n' || !mutant ? COLORS.nNuc : COLORS.mNuc; ctx.fill();
      if (cell.focus) { ctx.lineWidth = 3; ctx.strokeStyle = COLORS.focus; ctx.beginPath(); ctx.arc(p.x, p.y, R * s + 3, 0, 7); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    hudN.textContent = 'Healthy: ' + nN;
    hudM.textContent = 'Mutant: ' + nM;
    hudY.textContent = 'Year ' + Math.floor(years);
  }

  function loop(now) {
    if (running && now - lastStep > 140) { stepSim(); lastStep = now; }
    draw(now);
    requestAnimationFrame(loop);
  }

  var STEPS = [
    {
      title: 'Healthy tissue keeps itself in balance',
      text: '<p>Every pink circle is a cell. Healthy cells follow rules: they divide <b>only to replace cells that are lost</b>, and they stop when they touch their neighbors. Watch the gaps refill, then stop.</p><p>The cell with the blue ring is the one we will follow. Each cell carries DNA with instructions for these rules.</p>',
      btn: 'Mutation 1: stuck accelerator', act: function () { muts.acc = true; }
    },
    {
      title: 'Mutation 1: the accelerator is stuck',
      text: '<p>A mutation in a growth gene (an <b>oncogene</b>, such as <i>RAS</i>) acts like a car accelerator stuck on: the cell keeps getting the signal to divide.</p><p>Notice that the purple cells still can\'t push their neighbors aside. One mutation is usually <b>not enough</b> to cause cancer.</p>',
      btn: 'Mutation 2: broken brakes', act: function () { muts.brake = true; }
    },
    {
      title: 'Mutation 2: the brakes fail',
      text: '<p>A second mutation breaks a <b>tumor suppressor</b> gene (such as <i>TP53</i>), the cell\'s brakes. Now mutant cells ignore crowding, squeeze out healthy neighbors and no longer self-destruct when damaged.</p>',
      btn: 'Mutation 3: broken DNA repair', act: function () { muts.repair = true; }
    },
    {
      title: 'Mutation 3: DNA repair breaks down',
      text: '<p>When DNA repair genes fail, new mutations pile up quickly. The tumor becomes a mix of slightly different cells (see the shades of purple). This variety helps tumors adapt, for example to resist treatment.</p><p>This is <b>cancer</b>: cells that have broken the rules and grow out of control.</p>',
      btn: null
    }
  ];

  function showStep() {
    var s = STEPS[Math.min(step, STEPS.length - 1)];
    panel.innerHTML = '<h4>' + s.title + '</h4>' + s.text;
    controls.innerHTML = '';
    if (s.btn) addBtn(s.btn, true, function () { s.act(); step++; showStep(); });
    addBtn('Restart', false, function () { reset(); step = 0; var q = document.getElementById('quiz'); q.hidden = true; q.innerHTML = ''; showStep(); });
    if (step === 3) { step = 4; offerQuiz(); }
  }
  function addBtn(label, primary, fn, id) {
    var b = document.createElement('button'); b.className = 'lg-btn' + (primary ? ' primary' : ''); b.textContent = label; b.onclick = fn;
    if (id) b.id = id; controls.appendChild(b); return b;
  }
  function offerQuiz() {
    addBtn('Take the 3-question quiz', true, startQuiz, 'toQuiz');
  }
  function startQuiz() {
    var q = document.getElementById('quiz'); q.hidden = false;
    K.quiz(q, [
      { q: 'What makes a cell cancerous?', options: ['It divides at all', 'It breaks the rules that control when it divides and dies', 'It is infected by a virus'], answer: 1,
        why: 'All tissues have dividing cells. Cancer cells are different because mutations let them divide without the usual controls and avoid dying.' },
      { q: 'In the simulation, why did the tumor only take off after the second mutation?', options: ['The first mutation was repaired', 'Cancer usually needs several mutations, such as a stuck accelerator plus broken brakes', 'The healthy cells attacked it'], answer: 1,
        why: 'Most cancers need several "hits". This is one reason cancer risk rises with age: mutations add up over many years.' },
      { q: 'Why does a tumor end up as a mix of different cells?', options: ['Broken DNA repair lets new mutations pile up in different cells', 'Healthy cells turn purple', 'All tumor cells are identical'], answer: 0,
        why: 'Tumor cells keep mutating, so a tumor contains many related but different cells. Our lab studies this variety in patient data, because it affects which treatments work.' }
    ], function (s, n) {
      q.innerHTML = '<p><b>You scored ' + s + ' / ' + n + '.</b> Next: how does the immune system fight back? <a href="' + document.getElementById('game').getAttribute('data-next') + '">Play Immune Patrol &rarr;</a></p>';
    });
    q.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.getElementById('start').onclick = function () { overlay.hidden = true; running = true; showStep(); };
  requestAnimationFrame(loop);
})();
