// Menu and plumbing, copied as is into Squish, Fold and Ten!: menu, level list, saves, undo, end cards, canvas loop, particles.
// A game passes a config to Kit.run and draws its own board.
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), sfx = window.Sfx;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const UNDOS = 3, OPEN_AHEAD = 3; // up to 3 unfinished levels stay open, so one wall never ends the game
  let cfg, save, screen = 'menu', level = null, undosUsed = 0, hintsUsed = 0, history = [], ended = true;
  let paid = new Set(); // boards of this level whose hint is already paid for
  let timers = [], parts = [], floats = [], ctx, W = 0, H = 0, last = 0;

  const key = () => 'puzzlepack.' + cfg.id;
  function load() {
    const base = { stars: {}, best: 0, hints: 3, muted: false, seenHelp: false };
    try {
      const raw = JSON.parse(localStorage.getItem(key())) || {};
      return Object.assign(base, raw, { stars: Object.assign({}, raw.stars) });
    } catch (e) { return base; }
  }
  function persist() { try { localStorage.setItem(key(), JSON.stringify(save)); } catch (e) { /* private mode: play on without saving */ } }

  const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  function isOpen(n) {
    let gaps = 0;
    for (let i = 1; i < n; i++) if (!save.stars[i]) gaps++;
    return !!save.stars[n] || gaps < OPEN_AHEAD;
  }
  const doneCount = () => Object.keys(save.stars).length;

  function show(name) {
    screen = name;
    for (const n of ['menu', 'levels', 'game']) $(n).classList.toggle('hidden', n !== name);
    if (name === 'menu') {
      $('m-levels').innerHTML = 'Levels<small>' + doneCount() + ' of ' + cfg.levels.length + ' beaten</small>';
      $('m-extra').classList.toggle('hidden', !cfg.extra);
      $('m-extra').innerHTML = cfg.extra + '<small>Best ' + save.best + '</small>';
    }
    if (name === 'levels') {
      $('l-count').textContent = doneCount() + ' / ' + cfg.levels.length;
      $('grid').innerHTML = '';
      cfg.levels.forEach((_, i) => {
        const n = i + 1, b = document.createElement('button'), st = save.stars[n];
        b.className = 'lv' + (st ? ' done' : '');
        b.disabled = !isOpen(n);
        b.setAttribute('aria-label', 'Level ' + n + (b.disabled ? ', locked' : st ? ', ' + st + ' stars' : ''));
        b.innerHTML = n + '<i>' + (st ? starText(st) : '') + '</i>';
        b.onclick = () => { sfx.click(); start(n); };
        $('grid').append(b);
      });
    }
  }
  function card(html, buttons) {
    $('card').innerHTML = html + '<div class="stack"></div>';
    // Escape and Android's Back button press the last button
    buttons.forEach(([label, fn], i) => {
      const b = document.createElement('button');
      b.className = 'btn' + (i ? '' : ' primary');
      b.textContent = label;
      if (i === buttons.length - 1) b.dataset.esc = '';
      b.onclick = () => { sfx.click(); $('overlay').classList.add('hidden'); fn(); };
      $('card').lastChild.append(b);
    });
    $('overlay').classList.remove('hidden');
    $('card').querySelector('.btn').focus();
  }
  const covered = () => !$('overlay').classList.contains('hidden');
  const help = (then) => card('<h2>How to play</h2><ul>' + cfg.help.map((t) => '<li>' + t + '</li>').join('') + '</ul>', [['Got it', then || (() => {})]]);

  // n = level number, or null for the endless / rush mode (cfg.extra; leave it out if the game has none)
  function start(n) {
    if (!save.seenHelp) { save.seenHelp = true; persist(); return help(() => start(n)); }
    if (n !== level) paid = new Set();
    window.countPlay();
    level = n; undosUsed = hintsUsed = 0; history = []; ended = false; timers = []; parts = []; floats = [];
    $('overlay').classList.add('hidden');
    show('game');
    $('h-title').textContent = n ? 'Level ' + n : cfg.extra;
    $('g-undo').classList.toggle('hidden', !n); $('g-hint').classList.toggle('hidden', !n);
    $('tip').textContent = (n ? cfg.tips[n] : cfg.extraTip) || '';
    resize();
    cfg.start(n ? cfg.levels[n - 1] : null);
    refresh();
  }
  function refresh() {
    const h = cfg.hud();
    $('h-sub').textContent = h.sub || '';
    $('h-num').textContent = h.num;
    $('h-label').textContent = h.label;
    $('h-pill').classList.toggle('low', !!h.low);
    $('g-undo').innerHTML = 'Undo <b>' + (UNDOS - undosUsed) + '</b>';
    $('g-hint').innerHTML = 'Hint <b>' + save.hints + '</b>';
    $('g-undo').disabled = !history.length || undosUsed >= UNDOS;
  }
  function undo() {
    if (!history.length || undosUsed >= UNDOS || screen !== 'game' || timers.length) return;
    undosUsed++; ended = false; timers = []; floats = [];
    cfg.restore(history.pop());
    sfx.swap();
    refresh();
  }
  function hint() {
    if (!level || !canPlay()) return;
    const board = JSON.stringify(window.Game.state), tip = (t) => { $('tip').textContent = t; };
    if (!save.hints && !paid.has(board)) return tip('No hints left. Earn one by solving a level with 3 stars.');
    const r = cfg.hint(cfg.levels[level - 1]); // 'move', 'dead' (cannot be won) or 'off' (no answer, so no charge)
    if (r === 'off') return tip('No hint for this board. Undo or restart, then try again.');
    if (!paid.has(board)) { paid.add(board); save.hints--; persist(); }
    hintsUsed++;
    sfx.select();
    tip(r === 'move' ? cfg.hintText : 'This board cannot be won any more. Undo or restart.');
    refresh();
  }
  // An endless or rush run cannot be resumed, so ask before throwing it away.
  function leave(fn) {
    if (level || ended) return fn();
    card('<h2>End this run?</h2><p>Your score so far will be lost.</p>', [['End run', fn], ['Keep playing', () => {}]]);
  }
  function back() {
    if (screen === 'levels') show('menu');
    else if (screen === 'game') leave(() => { ended = true; show(level ? 'levels' : 'menu'); });
  }
  function end(won, score) {
    if (ended) return;
    ended = true;
    Kit.after(0.7, () => {
      if (level) {
        const n = level;
        if (won) {
          const st = Math.max(1, 3 - undosUsed - hintsUsed), earned = st === 3 && save.stars[n] !== 3;
          if (earned) save.hints++;
          save.stars[n] = Math.max(save.stars[n] || 0, st);
          persist(); sfx.win(); confetti();
          const more = n < cfg.levels.length;
          card('<h2>Solved!</h2><p class="big stars">' + starText(st) + '</p><p>' + (earned ? 'Perfect! You earned a hint.' : st === 3 ? 'Perfect!' : 'Solve it without undo or hints for 3 stars.') + '</p>',
            [...(more ? [['Next level', () => start(n + 1)]] : []), ['Play again', () => start(n)], ['Levels', () => show('levels')]]);
        } else {
          sfx.lose();
          const left = UNDOS - undosUsed, b = [['Try again', () => start(n)], ['Levels', () => show('levels')]];
          if (left && history.length) b.unshift(['Undo last move (' + left + ')', undo]);
          card('<h2>Stuck!</h2><p>' + cfg.lostText + '</p>', b);
        }
      } else {
        const best = score > save.best;
        if (best) { save.best = score; persist(); }
        (best ? sfx.win : sfx.lose)();
        card('<h2>' + cfg.overText + '</h2><p class="big">' + score + '</p><p>' + (best ? 'New best!' : 'Best ' + save.best) + '</p>', [['Play again', () => start(null)], ['Menu', () => show('menu')]]);
      }
    });
  }
  function confetti() {
    const cols = cfg.confetti;
    for (let i = 0; i < (reduceMotion ? 0 : 90); i++) parts.push({ x: Math.random() * W, y: -Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 80, vy: 90 + Math.random() * 160, g: 120, r: 3 + Math.random() * 4, t: 0, max: 2.6, c: cols[i % cols.length] });
  }

  function resize() {
    const r = $('wrap').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 3), c = $('board');
    if (!r.width) return;
    W = r.width; H = r.height;
    c.width = Math.round(W * d); c.height = Math.round(H * d);
    c.style.width = W + 'px'; c.style.height = H + 'px';
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (screen === 'game') {
      const due = timers.filter((t) => (t.t -= dt) <= 0);
      timers = timers.filter((t) => t.t > 0);
      due.forEach((t) => t.fn());
      ctx.clearRect(0, 0, W, H);
      cfg.draw(ctx, W, H, covered() ? 0 : dt); // a card pauses the rush clock
      parts = parts.filter((p) => (p.t += dt) < p.max);
      for (const p of parts) {
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = 1 - p.t / p.max; ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
      floats = floats.filter((f) => (f.t += dt) < 1.1);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const f of floats) {
        ctx.globalAlpha = Math.min(1, (1.1 - f.t) * 3);
        ctx.font = '900 ' + f.size + 'px ' + getComputedStyle(document.body).fontFamily;
        ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.fillStyle = f.c;
        const x = Math.max(60, Math.min(W - 60, f.x)), y = Math.max(24, f.y - f.t * 36);
        ctx.strokeText(f.text, x, y); ctx.fillText(f.text, x, y);
      }
      ctx.globalAlpha = 1;
    }
    if (screen === 'menu') {
      const c = $('art'), a = c.getContext('2d');
      a.setTransform(3, 0, 0, 3, 0, 0); a.clearRect(0, 0, 300, 120);
      cfg.art(a, 300, 120, reduceMotion ? 0 : now / 1000);
    }
    requestAnimationFrame(frame);
  }

  const canPlay = () => screen === 'game' && !ended && !covered() && !timers.length;
  const Kit = {
    reduceMotion, refresh, end,
    after(s, fn) { timers.push({ t: s, fn }); },
    canPlay,
    remember(state) { if (level) history.push(state); },
    clearTip() { $('tip').textContent = ''; },
    burst(x, y, c, r = 6, n = 10) {
      for (let i = 0; i < (reduceMotion ? 3 : n); i++) {
        const a = Math.random() * 6.3, v = 60 + Math.random() * 190;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 380, r: r * (0.4 + Math.random() * 0.6), t: 0, max: 0.45 + Math.random() * 0.3, c });
      }
    },
    float(text, x, y, c, size = 28) { floats.push({ text, x, y, c, size, t: 0 }); },
    run(config) {
      cfg = config; save = load(); sfx.setMuted(save.muted);
      $('app').innerHTML = `
        <section id="menu" class="screen"><h1 aria-label="${cfg.title}">${[...cfg.title].map((l) => '<span aria-hidden="true">' + l + '</span>').join('')}</h1>
          <canvas id="art" width="900" height="360" aria-hidden="true"></canvas><p>${cfg.tagline}</p>
          <div class="stack"><button id="m-levels" class="btn primary"></button><button id="m-extra" class="btn"></button></div>
          <div class="row"><button id="m-help" class="btn">How to play</button><button class="btn sound"></button></div></section>
        <section id="levels" class="screen hidden"><header class="bar"><button id="l-back" class="btn">Back</button><h2>Levels</h2><span id="l-count"></span></header><div id="grid"></div></section>
        <section id="game" class="screen hidden"><header class="hud"><button id="g-back" class="btn">Back</button>
          <div class="mid"><div id="h-title"></div><div id="h-sub"></div></div><div id="h-pill" class="pill"><b id="h-num"></b><span id="h-label"></span></div></header>
          <div id="wrap"><canvas id="board" tabindex="0" aria-label="${cfg.boardLabel}"></canvas></div><div id="tip" role="status"></div>
          <footer class="tools"><button id="g-hint" class="btn"></button><button id="g-undo" class="btn"></button><button id="g-restart" class="btn">Restart</button><button class="btn sound note" aria-label="Sound">♪</button></footer></section>
        <div id="overlay" class="hidden" role="dialog" aria-modal="true"><div id="card" class="card"></div></div>`;
      const c = $('board');
      ctx = c.getContext('2d');
      const click = (id, fn) => { $(id).onclick = () => { sfx.click(); fn(); }; };
      click('m-levels', () => show('levels')); click('m-extra', () => start(null)); click('m-help', () => help());
      click('l-back', back); click('g-back', back);
      click('g-restart', () => leave(() => start(level))); $('g-undo').onclick = undo; $('g-hint').onclick = hint;
      const sounds = document.querySelectorAll('.sound');
      const label = () => sounds.forEach((b) => {
        if (b.classList.contains('note')) b.setAttribute('aria-pressed', !save.muted);
        else b.textContent = save.muted ? 'Sound off' : 'Sound on';
      });
      sounds.forEach((b) => { b.onclick = () => { save.muted = !save.muted; sfx.setMuted(save.muted); persist(); label(); sfx.click(); }; });
      label();
      const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      let finger = null; // only the first finger plays
      c.onpointerdown = (e) => { sfx.unlock(); if (finger !== null || !canPlay()) return; finger = e.pointerId; c.setPointerCapture(finger); cfg.down(...pos(e)); };
      c.onpointermove = (e) => { if (e.pointerId === finger) cfg.move(...pos(e)); };
      c.onpointerup = (e) => { if (e.pointerId !== finger) return; finger = null; if (canPlay()) cfg.up(...pos(e)); else cfg.cancel(); };
      c.onpointercancel = (e) => { if (e.pointerId === finger) { finger = null; cfg.cancel(); } };
      // on document, because the Android app sends its Back button there as Escape
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') return covered() ? $('card').querySelector('[data-esc]').click() : back();
        if (screen !== 'game' || covered()) return;
        if (e.key === 'u' && level) return undo();
        if (e.key === 'h') return hint();
        if (e.key === 'r') return leave(() => start(level));
        if (document.activeElement.tagName === 'BUTTON' && !e.key.startsWith('Arrow')) return;
        if (!e.key.startsWith('Arrow') && e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault(); c.focus();
        if (canPlay()) cfg.key(e.key === ' ' ? 'Enter' : e.key);
      });
      addEventListener('resize', resize);
      show('menu');
      requestAnimationFrame((t) => { last = t; frame(t); });
    },
  };
  window.Kit = Kit;
})();
