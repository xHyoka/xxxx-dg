(function () {
  'use strict';

  var C = window.CONFIG || {};
  var PAGES = window.PAGES || [];
  var DEV = new URLSearchParams(location.search).get('dev') === '1';

  function $(s, el) { return (el || document).querySelector(s); }
  function save(k, v) { try { localStorage.setItem('dg_' + k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem('dg_' + k); } catch (e) { return null; } }

  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1600);
  }

  /* ---------- ekranlar ---------- */
  var SCREENS = ['intro', 'page', 'gallery', 'final'];
  var curPage = 0;

  function show(name) {
    SCREENS.forEach(function (s) { $('#' + s).classList.toggle('active', s === name); });
    window.scrollTo(0, 0);
    save('screen', name);
    if (name === 'final') startFinale();
    else stopFx();
  }

  /* ---------- açılış ---------- */
  $('#introTitle').textContent = C.introTitle + ', ' + (C.name || '') + '!';
  $('#introText').textContent = C.introText || '';
  var started = load('started') === '1';
  if (started) $('#startBtn').textContent = 'Kaldığın yerden devam et';

  if (C.unlockDate && !DEV) {
    var t = new Date(C.unlockDate).getTime();
    if (Date.now() < t) {
      $('#startBtn').hidden = true;
      var m = $('#lockMsg');
      m.hidden = false;
      var days = Math.ceil((t - Date.now()) / 86400000);
      m.textContent = 'Bu sürpriz doğum gününde açılacak 🎁 (' + days + ' gün kaldı)';
    }
  }

  $('#startBtn').addEventListener('click', function () {
    save('started', '1');
    startMusic();
    curPage = parseInt(load('page') || '0', 10) || 0;
    if (curPage >= PAGES.length) curPage = 0;
    var last = load('screen');
    if (started && (last === 'gallery' || last === 'final')) { show(last); buildGallery(); return; }
    openPage(curPage);
  });

  /* ---------- müzik ---------- */
  var audio = $('#audio'), mi = 0;
  var PL = C.playlist || [];
  function setTrack(i) {
    mi = (i + PL.length) % PL.length;
    audio.src = PL[mi].src;
    $('#musicTitle').textContent = '♪ ' + (PL[mi].title || ('Şarkı ' + (mi + 1)));
  }
  function startMusic() {
    if (!PL.length) return;
    $('#musicbar').hidden = false;
    if (!audio.src) setTrack(0);
    audio.play().then(function () { $('#musicToggle').textContent = '⏸'; })
      .catch(function () { $('#musicToggle').textContent = '▶'; });
  }
  audio.addEventListener('ended', function () { setTrack(mi + 1); audio.play(); });
  $('#musicToggle').addEventListener('click', function () {
    if (audio.paused) { audio.play(); this.textContent = '⏸'; } else { audio.pause(); this.textContent = '▶'; }
  });
  $('#musicNext').addEventListener('click', function () { setTrack(mi + 1); audio.play(); $('#musicToggle').textContent = '⏸'; });

  /* ---------- boyama ---------- */
  var board = $('#board'), ctx = board.getContext('2d');
  var viewport = $('#viewport'), palEl = $('#palette');
  var S = null; // aktif sayfa durumu

  function lum(hex) {
    var n = parseInt(hex.slice(1), 16);
    return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  }

  function openPage(i) {
    curPage = i;
    save('page', String(i));
    var d = PAGES[i];
    if (!d) { show('gallery'); buildGallery(); return; }

    var w = d.w, h = d.h, N = w * h;
    var idx = new Uint8Array(N);
    for (var k = 0; k < N; k++) idx[k] = parseInt(d.cells[k], 36);
    var done = new Uint8Array(N);
    var saved = load('cells' + i);
    if (saved && saved.length === N) for (var j = 0; j < N; j++) done[j] = saved.charCodeAt(j) === 49 ? 1 : 0;

    var left = new Array(d.palette.length).fill(0);
    var doneCount = 0;
    for (var q = 0; q < N; q++) { if (done[q]) doneCount++; else left[idx[q]]++; }

    S = {
      d: d, i: i, w: w, h: h, N: N, idx: idx, done: done, left: left, doneCount: doneCount,
      sel: 0, cp: 16, fill: load('fill') !== '0'
    };
    nextSelect();

    $('#pageNo').textContent = 'Sayfa ' + (i + 1) + '/' + PAGES.length;
    $('#pageTitle').textContent = d.title || ('Anı ' + (i + 1));
    $('#reveal').hidden = true;
    $('#nextFloat').hidden = true;
    $('#devBtn').hidden = !DEV;
    $('#modeBtn').textContent = 'Alan doldur: ' + (S.fill ? 'açık' : 'kapalı');

    buildPalette();
    sizeCanvas();
    drawAll();
    updateProgress();
    show('page');
    if (S.doneCount === S.N) finishPage(true);
  }

  function nextSelect() {
    var n = S.left.length;
    for (var s = 0; s < n; s++) {
      var c = (S.sel + s) % n;
      if (S.left[c] > 0) { S.sel = c; return; }
    }
  }

  function sizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    board.width = S.w * S.cp * dpr;
    board.height = S.h * S.cp * dpr;
    board.style.width = (S.w * S.cp) + 'px';
    board.style.height = (S.h * S.cp) + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawCell(i) {
    var cp = S.cp, x = (i % S.w) * cp, y = Math.floor(i / S.w) * cp;
    if (S.done[i]) {
      ctx.fillStyle = S.d.palette[S.idx[i]];
      ctx.fillRect(x, y, cp, cp);
      return;
    }
    ctx.fillStyle = S.idx[i] === S.sel ? '#ffe49a' : '#f6f1e7';
    ctx.fillRect(x, y, cp, cp);
    ctx.strokeStyle = 'rgba(120,100,70,.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + .5, y + .5, cp - 1, cp - 1);
    if (cp >= 12) {
      ctx.fillStyle = '#7a6c5a';
      ctx.font = Math.round(cp * 0.52) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(S.idx[i] + 1), x + cp / 2, y + cp / 2 + 0.5);
    }
  }
  function drawAll() { for (var i = 0; i < S.N; i++) drawCell(i); }

  function buildPalette() {
    palEl.innerHTML = '';
    S.d.palette.forEach(function (hex, ci) {
      var b = document.createElement('button');
      b.className = 'sw';
      b.style.setProperty('--c', hex);
      b.style.setProperty('--t', lum(hex) > 150 ? '#231f20' : '#ffffff');
      b.innerHTML = (ci + 1) + '<span class="left"></span>';
      b.addEventListener('click', function () {
        if (S.left[ci] === 0) return;
        S.sel = ci; refreshPalette(); drawAll();
      });
      palEl.appendChild(b);
    });
    refreshPalette();
  }
  function refreshPalette() {
    var sws = palEl.children;
    for (var c = 0; c < sws.length; c++) {
      var sw = sws[c];
      sw.classList.toggle('sel', c === S.sel);
      sw.classList.toggle('done', S.left[c] === 0);
      sw.querySelector('.left').textContent = S.left[c] === 0 ? '✓' : S.left[c];
    }
    var cur = sws[S.sel];
    if (cur && cur.scrollIntoView) { try { cur.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) {} }
  }
  function updateProgress() {
    $('#progFill').style.width = (S.doneCount / S.N * 100) + '%';
  }
  function persist() {
    var s = '';
    for (var i = 0; i < S.N; i++) s += S.done[i] ? '1' : '0';
    save('cells' + S.i, s);
  }

  function paint(i) {
    if (S.done[i]) return 0;
    S.done[i] = 1; S.left[S.idx[i]]--; S.doneCount++;
    drawCell(i);
    return 1;
  }

  board.addEventListener('click', function (e) {
    if (!S) return;
    var r = board.getBoundingClientRect();
    var cx = Math.floor((e.clientX - r.left) / r.width * S.w);
    var cy = Math.floor((e.clientY - r.top) / r.height * S.h);
    if (cx < 0 || cy < 0 || cx >= S.w || cy >= S.h) return;
    var i = cy * S.w + cx;
    if (S.done[i]) return;
    var c = S.idx[i];
    if (c !== S.sel) {
      toast('Bu kare ' + (c + 1) + ' numara');
      var sw = palEl.children[c];
      if (sw) { sw.classList.remove('pulse'); void sw.offsetWidth; sw.classList.add('pulse'); }
      return;
    }
    if (S.fill) {
      var stack = [i];
      while (stack.length) {
        var p = stack.pop();
        if (S.done[p] || S.idx[p] !== c) continue;
        paint(p);
        var px = p % S.w, py = (p - px) / S.w;
        if (px > 0) stack.push(p - 1);
        if (px < S.w - 1) stack.push(p + 1);
        if (py > 0) stack.push(p - S.w);
        if (py < S.h - 1) stack.push(p + S.w);
      }
    } else {
      paint(i);
    }
    afterPaint();
  });

  function afterPaint() {
    var changedSel = false;
    if (S.left[S.sel] === 0) { nextSelect(); changedSel = true; }
    refreshPalette();
    if (changedSel) drawAll();
    updateProgress();
    persist();
    if (S.doneCount === S.N) finishPage(false);
  }

  function finishPage(silent) {
    var d = S.d, last = S.i >= PAGES.length - 1;
    $('#revealTitle').textContent = 'Sayfa tamam! 🎉';
    $('#note').textContent = d.note || '';
    $('#nextBtn').textContent = last ? 'Anılarımıza bak →' : 'Sonraki sayfa →';
    $('#nextFloat').textContent = $('#nextBtn').textContent;
    $('#reveal').hidden = silent;
    $('#nextFloat').hidden = !silent;
    if (!silent) { confetti(innerWidth / 2, innerHeight / 3, 90); }
  }

  function goNext() {
    if (S.i >= PAGES.length - 1) { show('gallery'); buildGallery(); }
    else openPage(S.i + 1);
  }
  $('#nextBtn').addEventListener('click', goNext);
  $('#nextFloat').addEventListener('click', goNext);
  $('#revealClose').addEventListener('click', function () {
    $('#reveal').hidden = true; $('#nextFloat').hidden = false;
  });

  $('#zoomIn').addEventListener('click', function () { zoom(4); });
  $('#zoomOut').addEventListener('click', function () { zoom(-4); });
  function zoom(dv) {
    var ncp = Math.max(8, Math.min(40, S.cp + dv));
    if (ncp === S.cp) return;
    var cx = (viewport.scrollLeft + viewport.clientWidth / 2) / S.cp;
    var cy = (viewport.scrollTop + viewport.clientHeight / 2) / S.cp;
    S.cp = ncp; sizeCanvas(); drawAll();
    viewport.scrollLeft = cx * S.cp - viewport.clientWidth / 2;
    viewport.scrollTop = cy * S.cp - viewport.clientHeight / 2;
  }
  $('#modeBtn').addEventListener('click', function () {
    S.fill = !S.fill; save('fill', S.fill ? '1' : '0');
    this.textContent = 'Alan doldur: ' + (S.fill ? 'açık' : 'kapalı');
  });
  $('#devBtn').addEventListener('click', function () {
    for (var i = 0; i < S.N; i++) paint(i);
    afterPaint();
  });

  /* ---------- galeri ---------- */
  var galleryBuilt = false;
  function buildGallery() {
    $('#galleryTitle').textContent = C.galleryTitle || '';
    $('#galleryText').textContent = C.galleryText || '';
    if (galleryBuilt) return;
    galleryBuilt = true;
    var grid = $('#galleryGrid');
    var items = (C.gallery && C.gallery.length) ? C.gallery
      : Array.apply(null, Array(8)).map(function (_, i) { return { placeholder: true, n: i + 1 }; });
    items.forEach(function (it, i) {
      var f = document.createElement('figure');
      f.className = 'frame';
      f.style.setProperty('--r', ((i % 2 ? 1 : -1) * (0.6 + (i * 37 % 15) / 10)) + 'deg');
      if (it.placeholder) {
        f.innerHTML = '<div class="ph">Fotoğraf ' + it.n + '<br>buraya gelecek</div><figcaption></figcaption>';
      } else {
        var img = document.createElement('img');
        img.loading = 'lazy'; img.alt = it.caption || ''; img.src = it.src;
        var cap = document.createElement('figcaption');
        cap.textContent = it.caption || '';
        f.appendChild(img); f.appendChild(cap);
        f.addEventListener('click', function () { openLightbox(it); });
      }
      grid.appendChild(f);
    });
  }
  function openLightbox(it) {
    var lb = $('#lightbox');
    $('img', lb).src = it.src;
    $('p', lb).textContent = it.caption || '';
    lb.hidden = false;
  }
  $('#lightbox').addEventListener('click', function () { this.hidden = true; });
  $('#toFinal').addEventListener('click', function () { show('final'); });

  /* ---------- final ---------- */
  $('#finalTitle').textContent = C.finalTitle || '';
  $('#finalNote').textContent = C.finalNote || '';
  if (C.blendLink) { var a = $('#blendBtn'); a.href = C.blendLink; a.hidden = false; }
  $('#replayBtn').addEventListener('click', function () { startFinale(); });

  /* ---------- konfeti + havai fişek ---------- */
  var fx = $('#fx'), fc = fx.getContext('2d'), parts = [], raf = null, W = 0, H = 0, fwTimer = null;
  var COLORS = ['#8a4fff', '#ff9f1c', '#ffb3c7', '#ffd93d', '#4cc9f0', '#ff595e', '#6bd968'];
  function resizeFx() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    fx.width = W * dpr; fx.height = H * dpr;
    fc.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeFx);
  resizeFx();

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function confetti(x, y, n) {
    for (var i = 0; i < n; i++) {
      parts.push({
        k: 'c', x: x, y: y, vx: rnd(-6, 6), vy: rnd(-13, -3), g: 0.3, r: rnd(0, 6.28), vr: rnd(-0.3, 0.3),
        w: rnd(6, 11), h: rnd(8, 14), col: COLORS[(Math.random() * COLORS.length) | 0], life: rnd(110, 190)
      });
    }
    loop();
  }
  function burst(x, y) {
    var col = COLORS[(Math.random() * COLORS.length) | 0], n = 80;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.283 + rnd(-0.05, 0.05), sp = rnd(1.5, 6.2);
      parts.push({ k: 's', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.045, col: col, life: rnd(60, 95), max: 95 });
    }
    loop();
  }
  function loop() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick() {
    raf = null;
    fc.clearRect(0, 0, W, H);
    var alive = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--;
      if (p.k === 'c') {
        p.vx *= 0.99; p.r += p.vr;
        fc.save(); fc.translate(p.x, p.y); fc.rotate(p.r);
        fc.fillStyle = p.col; fc.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fc.restore();
      } else {
        p.vx *= 0.985; p.vy *= 0.985;
        fc.globalAlpha = Math.max(0, p.life / p.max);
        fc.strokeStyle = p.col; fc.lineWidth = 2.6; fc.lineCap = 'round';
        fc.beginPath(); fc.moveTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); fc.lineTo(p.x, p.y); fc.stroke();
        fc.globalAlpha = 1;
      }
      if (p.life > 0 && p.y < H + 40) alive.push(p);
    }
    parts = alive;
    if (parts.length) raf = requestAnimationFrame(tick);
    else fc.clearRect(0, 0, W, H);
  }
  function stopFx() {
    clearInterval(fwTimer); fwTimer = null;
    parts = [];
    fc.clearRect(0, 0, W, H);
  }
  function startFinale() {
    stopFx();
    confetti(W * 0.2, H * 0.6, 70); confetti(W * 0.8, H * 0.6, 70);
    var n = 0;
    burst(rnd(W * 0.2, W * 0.8), rnd(H * 0.12, H * 0.4));
    fwTimer = setInterval(function () {
      burst(rnd(W * 0.12, W * 0.88), rnd(H * 0.1, H * 0.45));
      if (n % 3 === 0) confetti(rnd(W * 0.2, W * 0.8), H * 0.55, 30);
      if (++n > 14) { clearInterval(fwTimer); fwTimer = null; }
    }, 650);
  }

  /* ---------- test için ---------- */
  if (DEV) window.__dg = { show: show, openPage: openPage, buildGallery: buildGallery };
})();
