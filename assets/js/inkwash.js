/* 水墨底纹：缓慢晕开的墨团与代码符号尘 */
(function () {
  'use strict';
  var c = document.getElementById('inkwash');
  if (!c) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ctx = c.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
  var W = 0, H = 0, blooms = [], dust = [];
  var GLYPHS = '{}[]()<>/\\*=+-;:.,01λ∑∂∆∞#%&|!?_'.split('');
  var rgb = '239,234,224';

  function syncTheme() {
    rgb = document.documentElement.getAttribute('data-theme') === 'light' ? '23,21,15' : '239,234,224';
  }
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    blooms = [];
    for (var i = 0; i < 9; i++) {
      blooms.push({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.min(W, H) * (0.18 + Math.random() * 0.28),
        vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12,
        a: 0.018 + Math.random() * 0.022
      });
    }
    dust = [];
    for (var j = 0; j < 46; j++) {
      dust.push({
        x: Math.random() * W, y: Math.random() * H,
        vy: -0.08 - Math.random() * 0.16, ch: GLYPHS[(Math.random() * GLYPHS.length) | 0],
        s: 9 + Math.random() * 9, a: 0.05 + Math.random() * 0.1
      });
    }
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < blooms.length; i++) {
      var b = blooms[i];
      b.x += b.vx; b.y += b.vy;
      if (b.x < -b.r) b.x = W + b.r; if (b.x > W + b.r) b.x = -b.r;
      if (b.y < -b.r) b.y = H + b.r; if (b.y > H + b.r) b.y = -b.r;
      var g = ctx.createRadialGradient(b.x, b.y, b.r * 0.1, b.x, b.y, b.r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + b.a + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var j = 0; j < dust.length; j++) {
      var d = dust[j];
      d.y += d.vy;
      if (d.y < -20) { d.y = H + 20; d.x = Math.random() * W; }
      ctx.font = '500 ' + d.s.toFixed(0) + 'px "DM Mono", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(' + rgb + ',' + d.a + ')';
      ctx.fillText(d.ch, d.x, d.y);
    }
    window.requestAnimationFrame(frame);
  }

  syncTheme();
  resize();
  window.addEventListener('resize', resize, { passive: true });
  new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.requestAnimationFrame(frame);
})();
