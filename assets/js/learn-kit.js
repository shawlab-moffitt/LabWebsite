/* Small helpers shared by the Learn games */
window.LearnKit = (function () {
  // Make a canvas fill its container width at a fixed aspect ratio, sharp on retina screens.
  function fitCanvas(canvas, aspect, onResize) {
    var ctx = canvas.getContext('2d');
    var state = { w: 0, h: 0, ctx: ctx };
    var lastW = -1;
    function resize() {
      var w = canvas.parentElement.clientWidth;
      if (w === lastW) return;
      lastW = w;
      var h = Math.round(w * (window.innerWidth < 640 ? aspect.mobile : aspect.desktop));
      var dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      state.w = w; state.h = h;
      if (onResize) onResize(w, h);
    }
    window.addEventListener('resize', resize);
    resize();
    return state;
  }
  // Pointer position in CSS pixels relative to the canvas
  function pointer(canvas, e) {
    var r = canvas.getBoundingClientRect();
    var t = e.touches && e.touches[0] ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // A little multiple-choice quiz rendered into a container
  function quiz(el, items, onDone) {
    var i = 0, score = 0;
    function show() {
      if (i >= items.length) { if (onDone) onDone(score, items.length); return; }
      var it = items[i], h = '<div class="q">' + (i + 1) + '. ' + it.q + '</div><div class="opts">';
      it.options.forEach(function (o, j) { h += '<button class="opt" data-j="' + j + '">' + o + '</button>'; });
      h += '</div><div class="why" hidden></div>';
      el.innerHTML = h;
      Array.prototype.forEach.call(el.querySelectorAll('.opt'), function (b) {
        b.onclick = function () {
          var j = +b.getAttribute('data-j'), ok = j === it.answer;
          if (ok) score++;
          Array.prototype.forEach.call(el.querySelectorAll('.opt'), function (bb, k) {
            bb.disabled = true;
            if (k === it.answer) bb.classList.add('right'); else if (k === j) bb.classList.add('wrong');
          });
          var why = el.querySelector('.why');
          why.innerHTML = '<b style="color:' + (ok ? '#2e8b57">Correct! ' : '#c0392b">Not quite. ') + '</b>' + it.why +
            '<div class="lg-controls"><button class="lg-btn primary">' + (i === items.length - 1 ? 'Finish' : 'Next question') + '</button></div>';
          why.hidden = false;
          why.querySelector('button').onclick = function () { i++; show(); };
        };
      });
    }
    show();
  }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return { fitCanvas: fitCanvas, pointer: pointer, rnd: rnd, pick: pick, ease: ease, gauss: gauss, quiz: quiz, reduceMotion: reduceMotion };
})();
