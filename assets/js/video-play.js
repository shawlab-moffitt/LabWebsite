/* Puts a large play button over each video's cover picture, so a tap anywhere on it starts the video.
   Without this, phones only react to the tiny play icon in the corner. */
document.querySelectorAll('.tv video, .intro-video video').forEach(function (v) {
  var box = document.createElement('div'), b = document.createElement('button');
  box.style.cssText = 'position:relative';
  v.parentNode.insertBefore(box, v);
  box.appendChild(v);
  v.controls = false;
  b.type = 'button';
  b.setAttribute('aria-label', 'Play: ' + (v.getAttribute('aria-label') || 'video'));
  b.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:14px;background:none;cursor:pointer;display:flex;align-items:center;justify-content:center;-webkit-tap-highlight-color:transparent';
  b.innerHTML = '<svg viewBox="0 0 84 84" width="84" height="84" aria-hidden="true"><circle cx="42" cy="42" r="39" fill="#ff6f52" stroke="#fff" stroke-width="4"/><path d="M34 26v32l26-16z" fill="#fff"/></svg>';
  box.appendChild(b);
  function started() { v.controls = true; if (b.parentNode) b.remove(); }
  b.onclick = function () {
    started();
    var p = v.play();
    if (p && p.catch) p.catch(function () {});   // the normal controls are showing, so it can still be started there
    v.focus({ preventScroll: true });
  };
  v.addEventListener('play', started);
});
