(function () {
  var W = window;
  if (W.__speakerFX) { return; }
  W.__speakerFX = true;

  var D = document;
  var reduce = W.matchMedia &&
    W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CARDS = '.test-card,.note-card,.stat-card,.progress-strip,' +
    '.due-card,.preview-card,.tip-card,.google-fake';

  /* ---------- 1. Fundo vivo: orbes e poeira dourada ---------- */
  var cv = D.createElement('canvas');
  cv.id = 'fx-bg';
  D.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  var w = 0, h = 0, dpr = Math.min(W.devicePixelRatio || 1, 1.5);

  function resize() {
    w = W.innerWidth; h = W.innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  W.addEventListener('resize', resize);

  var orbs = [
    { x: .18, y: .22, r: .42, c: '201,162,75',  a: .20, sx: .00062, sy: .00051, p: 0 },
    { x: .84, y: .18, r: .38, c: '70,110,200',  a: .22, sx: .00054, sy: .00069, p: 2 },
    { x: .55, y: .88, r: .46, c: '90,70,170',   a: .20, sx: .00058, sy: .00046, p: 4 }
  ];
  var dust = [], N = w < 700 ? 22 : 44, i;
  for (i = 0; i < N; i++) {
    dust.push({
      x: Math.random(), y: Math.random(),
      r: Math.random() * 1.8 + .6,
      v: Math.random() * .00016 + .00006,
      t: Math.random() * 6.28
    });
  }

  function frame(t) {
    ctx.clearRect(0, 0, w, h);
    var k;
    for (k = 0; k < orbs.length; k++) {
      var o = orbs[k];
      var ox = (o.x + Math.sin(t * o.sx + o.p) * .16) * w;
      var oy = (o.y + Math.cos(t * o.sy + o.p) * .14) * h;
      var rr = o.r * Math.max(w, h);
      var g = ctx.createRadialGradient(ox, oy, 0, ox, oy, rr);
      g.addColorStop(0, 'rgba(' + o.c + ',' + o.a + ')');
      g.addColorStop(1, 'rgba(' + o.c + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    for (k = 0; k < dust.length; k++) {
      var d = dust[k];
      if (!reduce) {
        d.y -= d.v * 16;
        if (d.y < -.02) { d.y = 1.02; d.x = Math.random(); }
      }
      var tw = .5 + Math.sin(t * .002 + d.t) * .4;
      ctx.beginPath();
      ctx.arc(d.x * w, d.y * h, d.r, 0, 6.283);
      ctx.fillStyle = 'rgba(226,193,124,' + tw.toFixed(3) + ')';
      ctx.fill();
    }
    if (!reduce && !D.hidden) { W.requestAnimationFrame(frame); }
  }
  W.requestAnimationFrame(frame);
  D.addEventListener('visibilitychange', function () {
    if (!D.hidden && !reduce) { W.requestAnimationFrame(frame); }
  });

  /* ---------- 2. Brilho que segue o mouse ---------- */
  var glow = D.createElement('div');
  glow.id = 'fx-cursor';
  D.body.appendChild(glow);
  var gx = -999, gy = -999, tx = -999, ty = -999, mouseOn = false;

  function glowLoop() {
    gx += (tx - gx) * .14; gy += (ty - gy) * .14;
    glow.style.transform = 'translate(' + (gx - 260) + 'px,' + (gy - 260) + 'px)';
    if (mouseOn) { W.requestAnimationFrame(glowLoop); }
  }

  var pend = null;
  D.addEventListener('mousemove', function (e) {
    tx = e.clientX; ty = e.clientY;
    if (!mouseOn && !reduce) {
      mouseOn = true; gx = tx; gy = ty;
      glow.style.opacity = '1';
      W.requestAnimationFrame(glowLoop);
    }
    if (pend) { return; }
    pend = W.requestAnimationFrame(function () {
      pend = null;
      var el = e.target && e.target.closest ? e.target.closest(CARDS) : null;
      if (el) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }
      var tilt = e.target && e.target.closest ? e.target.closest('.preview-card') : null;
      if (tilt && !reduce) {
        var b = tilt.getBoundingClientRect();
        var px = (e.clientX - b.left) / b.width - .5;
        var py = (e.clientY - b.top) / b.height - .5;
        tilt.style.transform = 'perspective(900px) rotateX(' + (-py * 5).toFixed(2) +
          'deg) rotateY(' + (px * 6).toFixed(2) + 'deg) translateY(-2px)';
      }
    });
  }, { passive: true });

  D.addEventListener('mouseout', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('.preview-card') : null;
    if (t) { t.style.transform = ''; }
  });
  D.addEventListener('mouseleave', function () {
    mouseOn = false; glow.style.opacity = '0';
  });

  /* ---------- 3. Ondinha ao clicar nos botões ---------- */
  D.addEventListener('pointerdown', function (e) {
    if (reduce || !e.target || !e.target.closest) { return; }
    var btn = e.target.closest(
      '.stButton > button,[data-testid="stFormSubmitButton"] > button'
    );
    if (!btn) { return; }
    var r = btn.getBoundingClientRect();
    var size = Math.max(r.width, r.height) * 1.6;
    var s = D.createElement('span');
    s.className = 'fx-ripple';
    s.style.width = s.style.height = size + 'px';
    s.style.left = (e.clientX - r.left - size / 2) + 'px';
    s.style.top = (e.clientY - r.top - size / 2) + 'px';
    btn.appendChild(s);
    W.setTimeout(function () { if (s.parentNode) { s.parentNode.removeChild(s); } }, 700);
  }, { passive: true });

  /* ---------- 4. Números que sobem e confete da meta ---------- */
  function countUp(el) {
    var final = el.textContent.trim();
    var n = parseInt(final, 10);
    if (isNaN(n) || String(n) !== final || reduce || n === 0) { return; }
    var t0 = null, dur = 700;
    function step(t) {
      if (t0 === null) { t0 = t; }
      var p = Math.min((t - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(n * e));
      if (p < 1) { W.requestAnimationFrame(step); } else { el.textContent = final; }
    }
    W.requestAnimationFrame(step);
  }

  var cf = null, cfx = null, parts = [];
  function confetti() {
    if (reduce) { return; }
    if (!cf) {
      cf = D.createElement('canvas'); cf.id = 'fx-confetti';
      D.body.appendChild(cf); cfx = cf.getContext('2d');
    }
    cf.width = W.innerWidth; cf.height = W.innerHeight;
    var cols = ['#C9A24B', '#E2C17C', '#F3F4F6', '#6f8fe0', '#9b86e8'];
    var k;
    for (k = 0; k < 110; k++) {
      parts.push({
        x: W.innerWidth / 2, y: W.innerHeight * .35,
        vx: (Math.random() - .5) * 13, vy: Math.random() * -11 - 3,
        s: Math.random() * 7 + 4, r: Math.random() * 6.28,
        vr: (Math.random() - .5) * .35, c: cols[k % cols.length], life: 1
      });
    }
    function tick() {
      cfx.clearRect(0, 0, cf.width, cf.height);
      var alive = 0, q;
      for (q = 0; q < parts.length; q++) {
        var p = parts[q];
        p.vy += .3; p.vx *= .992; p.x += p.vx; p.y += p.vy;
        p.r += p.vr; p.life -= .006;
        if (p.life > 0 && p.y < cf.height + 20) {
          alive++;
          cfx.save(); cfx.translate(p.x, p.y); cfx.rotate(p.r);
          cfx.globalAlpha = Math.max(p.life, 0); cfx.fillStyle = p.c;
          cfx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6);
          cfx.restore();
        }
      }
      if (alive) { W.requestAnimationFrame(tick); }
      else { parts = []; cfx.clearRect(0, 0, cf.width, cf.height); }
    }
    W.requestAnimationFrame(tick);
  }

  function checkGoal() {
    var g = D.querySelector('.goal-text');
    if (!g || g.textContent.trim() !== 'Daily goal complete') { return; }
    var key = 'fx_goal_' + new Date().toDateString();
    try {
      if (W.localStorage.getItem(key)) { return; }
      W.localStorage.setItem(key, '1');
    } catch (e) { return; }
    confetti();
  }

  var timer = null;
  function scan() {
    timer = null;
    var nums = D.querySelectorAll('.stat-num:not([data-fx])'), k;
    for (k = 0; k < nums.length; k++) {
      nums[k].setAttribute('data-fx', '1');
      countUp(nums[k]);
    }
    checkGoal();
  }
  new MutationObserver(function () {
    if (!timer) { timer = W.setTimeout(scan, 90); }
  }).observe(D.body, { childList: true, subtree: true });
  scan();
  /* ---------- 5. Botão "Listen": voz do próprio navegador ---------- */
  var synth = W.speechSynthesis;
  var falando = null;

  function escolherVoz() {
    var vozes = synth.getVoices(), k, achada = null;
    var pref = ['en-US', 'en-GB', 'en'];
    for (var p = 0; p < pref.length && !achada; p++) {
      for (k = 0; k < vozes.length; k++) {
        if (vozes[k].lang && vozes[k].lang.indexOf(pref[p]) === 0) {
          achada = vozes[k]; break;
        }
      }
    }
    return achada;
  }

  function textoDaResposta(btn) {
    var msg = btn.closest('[data-testid="stChatMessage"]');
    if (!msg) { return ''; }
    var blocos = msg.querySelectorAll('[data-testid="stMarkdownContainer"]');
    var partes = [], k;
    for (k = 0; k < blocos.length; k++) {
      var b = blocos[k];
      if (b.querySelector('.say-btn') || b.querySelector('.tip-card')) { continue; }
      partes.push(b.innerText);
    }
    return partes.join(' ').replace(/\u258c/g, '').replace(/\s+/g, ' ').trim();
  }

  function pararVoz() {
    if (synth) { synth.cancel(); }
    if (falando) {
      falando.classList.remove('speaking');
      var rot = falando.querySelector('.say-text');
      if (rot) { rot.textContent = 'Listen'; }
      falando = null;
    }
  }

  function falar(btn) {
    if (!synth) { return; }
    if (falando === btn) { pararVoz(); return; }
    pararVoz();
    var texto = textoDaResposta(btn);
    if (!texto) { return; }
    var u = new W.SpeechSynthesisUtterance(texto);
    u.lang = 'en-US';
    u.rate = .92;
    var voz = escolherVoz();
    if (voz) { u.voice = voz; }
    u.onend = u.onerror = function () { if (falando === btn) { pararVoz(); } };
    falando = btn;
    btn.classList.add('speaking');
    var r = btn.querySelector('.say-text');
    if (r) { r.textContent = 'Stop'; }
    synth.speak(u);
  }

  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.say-btn') : null;
    if (b) { falar(b); }
  });

  D.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') { return; }
    var b = e.target && e.target.closest ? e.target.closest('.say-btn') : null;
    if (b) { e.preventDefault(); falar(b); }
  });

  W.addEventListener('pagehide', pararVoz);
})();