/* 仪器层：刻度尺游标 · 坐标读数 · 当前小节 */
(function () {
  'use strict';
  var ruler = document.querySelector('.inst-ruler');
  var vernier = document.querySelector('.inst-vernier');
  var px = document.getElementById('inst-x');
  var py = document.getElementById('inst-y');
  var pp = document.getElementById('inst-p');
  var ps = document.getElementById('inst-sec');
  if (!vernier) return;

  function pad(n, w) {
    var s = String(Math.abs(Math.round(n)));
    while (s.length < w) s = '0' + s;
    return s;
  }

  var ticking = false;
  function update() {
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    var h = ruler ? ruler.clientHeight : window.innerHeight;
    vernier.style.setProperty('--inst-scroll', (ratio * h).toFixed(1) + 'px');
    vernier.setAttribute('data-read', pad(ratio * 100, 3) + '%');
    if (pp) pp.textContent = pad(ratio * 100, 3);
    if (ps) {
      var heads = document.querySelectorAll('.post-content h2, .page-hero h1, .story-scene h2');
      var current = '§ —';
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top < window.innerHeight * 0.4) current = '§' + pad(i + 1, 2);
      }
      ps.textContent = current;
    }
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();

  if (px && py) {
    window.addEventListener('pointermove', function (e) {
      px.textContent = pad(e.clientX, 4);
      py.textContent = pad(e.clientY, 4);
    }, { passive: true });
  }
})();
