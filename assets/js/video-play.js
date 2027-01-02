/* Puts a large play button over each video's cover picture, so a tap anywhere on it starts the video.

   YouTube for phones: paste a video's YouTube ID between the quotes below. The ID is the part after
   "v=" or "youtu.be/" in its link, for example 'abc123XYZ_0'. Phones and tablets then play it from
   YouTube, and computers keep playing the file on this site. Leave it empty to use this site's file. */
var YOUTUBE = {
  'systems-biology-odyssey': '',
  'systems-biology-tech-lab': '',
  'cancer-systems-immunology': '',
  'car-t-history': ''
};

document.querySelectorAll('.tv video, .intro-video video').forEach(function (v) {
  var box = document.createElement('div'), b = document.createElement('button');
  var name = (v.getAttribute('poster') || '').split('/').pop().replace('-poster.jpg', '');
  var touch = window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches;
  var yt = touch ? YOUTUBE[name] : '';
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
    if (yt) {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(yt) + '?autoplay=1&playsinline=1&rel=0';
      f.title = v.getAttribute('aria-label') || 'Video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.style.cssText = 'display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:14px';
      box.textContent = '';
      box.appendChild(f);
      return;
    }
    started();
    if (v.readyState === 0) { v.preload = 'auto'; v.load(); }
    var p = v.play();
    if (p && p.catch) p.catch(function () {});   // the normal controls are showing, so it can still be started there
    v.focus({ preventScroll: true });
    setTimeout(function () { if (v.readyState === 0) fallback(); }, 7000);
  };
  v.addEventListener('play', started);
  // if nothing has loaded after a while, offer the file itself, which opens in the phone's own player
  function fallback() {
    if (box.nextSibling && box.nextSibling.className === 'video-direct') return;
    var l = document.createElement('a');
    l.className = 'video-direct';
    l.href = v.currentSrc || v.querySelector('source').src;
    l.textContent = 'Video not starting? Open it on its own page';
    l.style.cssText = 'display:block;text-align:center;font-weight:700;padding:12px 0;color:inherit;text-decoration:underline';
    box.parentNode.insertBefore(l, box.nextSibling);
  }
  v.addEventListener('error', fallback, true);
});
