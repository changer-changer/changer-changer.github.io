/* 卷轴：程序落墨 · 代码符号为墨粒 · 点击落墨并发出五声音阶 */
(function () {
  'use strict';
  var canvas = document.getElementById('ink-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var stage = document.querySelector('.ink-scroll');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  var W = 0, H = 0;
  var INK = '24,21,16';
  var BEAT = 833;

  var STROKES = [
    { a: [0.10, 0.74], c: [0.30, 0.16], b: [0.52, 0.60], w: 1.00 },
    { a: [0.42, 0.24], c: [0.64, 0.32], b: [0.88, 0.74], w: 0.86 },
    { a: [0.22, 0.80], c: [0.50, 0.86], b: [0.80, 0.78], w: 0.58 }
  ];
  var SAMPLES = 260;
  var GLYPHS = '{}[]()<>/\\*=+-;:.,01λ∑∂∆∞#%&|!?_'.split('');
  var total = STROKES.length * SAMPLES;
  var painted = 0;

  function resize() {
    var r = canvas.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width));
    H = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    painted = 0;
    paperTexture();
  }

  function paperTexture() {
    ctx.fillStyle = '#EDE9DC';
    ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < 320; i++) {
      var x = Math.random() * W, y = Math.random() * H;
      var len = 8 + Math.random() * 46, ang = Math.random() * 6.283;
      ctx.strokeStyle = 'rgba(120,110,90,' + (0.03 + Math.random() * 0.05) + ')';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * Math.cos(ang), y + len * Math.sin(ang));
      ctx.stroke();
    }
  }

  function pointOn(s, t) {
    var u = 1 - t;
    return [
      (u * u * s.a[0] + 2 * u * t * s.c[0] + t * t * s.b[0]) * W,
      (u * u * s.a[1] + 2 * u * t * s.c[1] + t * t * s.b[1]) * H
    ];
  }
  function pressure(t) {
    return 0.35 + 0.65 * Math.abs(Math.sin(t * Math.PI * 1.15)) * (1 - 0.45 * t);
  }
  function blob(x, y, r, a) {
    var g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    g.addColorStop(0, 'rgba(' + INK + ',' + a + ')');
    g.addColorStop(0.55, 'rgba(' + INK + ',' + a * 0.5 + ')');
    g.addColorStop(1, 'rgba(' + INK + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
  }
  function glyph(x, y, size, rot, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.font = '600 ' + size.toFixed(1) + 'px "DM Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(' + INK + ',' + a + ')';
    ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], 0, 0);
    ctx.restore();
  }
  function dryBrush(x, y, ang, len, a) {
    ctx.strokeStyle = 'rgba(237,233,220,' + a + ')';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  function deposit(i) {
    var si = Math.min(STROKES.length - 1, Math.floor(i / SAMPLES));
    var t = (i % SAMPLES) / SAMPLES;
    var s = STROKES[si];
    var p = pointOn(s, t);
    var pr = pressure(t) * s.w;
    var base = Math.min(W, H) * 0.055;
    var r = base * (0.45 + pr * 0.9);
    var jitter = base * 0.16;
    var x = p[0] + (Math.random() - 0.5) * jitter;
    var y = p[1] + (Math.random() - 0.5) * jitter;
    blob(x, y, r, 0.06 + pr * 0.07);
    if (i % 3 === 0) blob(x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r, r * 0.5, 0.08);
    if (i % 5 === 0) {
      glyph(x + (Math.random() - 0.5) * r * 1.2, y + (Math.random() - 0.5) * r * 1.2,
        Math.max(9, base * (0.22 + pr * 0.42)), (Math.random() - 0.5) * 0.9, 0.42 + pr * 0.3);
    }
    if (i % 6 === 0 && t > 0.12) {
      var ang = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]);
      dryBrush(x, y, ang, r * 1.1, 0.5);
    }
  }

  function step(n) {
    var target = Math.min(total, painted + n);
    for (var i = painted; i < target; i++) deposit(i);
    painted = target;
  }

  function dropAt(cx, cy) {
    var r = canvas.getBoundingClientRect();
    var x = cx - r.left, y = cy - r.top;
    var rad = Math.min(W, H) * (0.07 + Math.random() * 0.05);
    for (var k = 0; k < 26; k++) {
      blob(x + (Math.random() - 0.5) * rad * 1.6, y + (Math.random() - 0.5) * rad * 1.6,
        rad * (0.25 + Math.random() * 0.55), 0.035 + Math.random() * 0.05);
    }
    for (var g = 0; g < 7; g++) {
      glyph(x + (Math.random() - 0.5) * rad * 1.8, y + (Math.random() - 0.5) * rad * 1.8,
        rad * 0.34, (Math.random() - 0.5) * 1.2, 0.55);
    }
  }

  var SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
  var actx = null;
  function pluck(freq) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.16, actx.currentTime + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 1.5);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + 1.6);
    } catch (e) {}
  }

  resize();
  window.addEventListener('resize', resize);

  if (reduce) {
    step(total);
  } else {
    step(Math.round(total * 0.18));
    var timer = setInterval(function () {
      if (painted >= total) { clearInterval(timer); return; }
      step(Math.round(total * 0.055));
    }, BEAT);
  }

  canvas.addEventListener('pointerdown', function (e) {
    dropAt(e.clientX, e.clientY);
    var r = canvas.getBoundingClientRect();
    var k = Math.min(SCALE.length - 1, Math.max(0, Math.floor((1 - (e.clientY - r.top) / r.height) * SCALE.length)));
    pluck(SCALE[k]);
  });

  if (stage && !reduce && window.matchMedia('(pointer: fine)').matches) {
    stage.addEventListener('pointermove', function (e) {
      var r = stage.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      stage.style.setProperty('--ry', (px * 9).toFixed(2) + 'deg');
      stage.style.setProperty('--rx', (-py * 6).toFixed(2) + 'deg');
    }, { passive: true });
    stage.addEventListener('pointerleave', function () {
      stage.style.setProperty('--ry', '0deg');
      stage.style.setProperty('--rx', '0deg');
    });
  }
})();
