// Tiny shared engine for the site's retro cabinets: fixed pixel canvas, loop, input, touch pad, sound, high scores.
(function () {
  const store = {
    get(k, d) { try { const v = localStorage.getItem("tj-" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("tj-" + k, JSON.stringify(v)); } catch (e) {} }
  };

  // Sound: short square-wave blips, off until the visitor turns it on.
  let actx = null;
  const sound = {
    on: store.get("sound", false),
    toggle() { this.on = !this.on; store.set("sound", this.on); document.querySelectorAll("[data-sound]").forEach(b => b.setAttribute("aria-pressed", this.on)); return this.on; },
    blip(freq = 440, dur = 0.08, type = "square", vol = 0.06, slide = 0) {
      if (!this.on) return;
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
        o.type = type; o.frequency.setValueAtTime(freq, t);
        if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
      } catch (e) {}
    }
  };

  // Pixel sprite from rows of characters; each character maps to a palette colour, "." is empty.
  function sprite(ctx, rows, pal, x, y, s = 1, flip = false) {
    const w = rows[0].length;
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < w; c++) {
      const ch = rows[r][c]; if (ch === "." || !pal[ch]) continue;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(Math.round(x + (flip ? (w - 1 - c) : c) * s), Math.round(y + r * s), s, s);
    }
  }
  function text(ctx, str, x, y, color = "#f3ede6", size = 8, align = "left") {
    ctx.font = size + 'px "Press Start 2P", monospace';
    ctx.textAlign = align; ctx.textBaseline = "top";
    ctx.fillStyle = "#000"; ctx.fillText(str, x + 1, y + 1);
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  }

  const coarse = matchMedia("(pointer: coarse)").matches;

  // A cabinet wraps one game: <div class="cab" data-game="..."> gets a canvas, a start screen and touch buttons.
  function cabinet(root, game) {
    const W = game.w || 320, H = game.h || 180;
    root.classList.add("cab");
    root.innerHTML = `
      <div class="cab-screen">
        <canvas width="${W}" height="${H}" tabindex="0" aria-label="${game.title} game screen"></canvas>
        <button class="cab-start" type="button"><span class="cab-title">${game.title}</span><span class="cab-press">Press start</span><span class="cab-hint">${game.hint}</span></button>
      </div>
      <div class="cab-bar">
        <span class="cab-score">Best <b>0</b></span>
        <span class="cab-keys">${game.keys}</span>
        <button class="cab-sound" type="button" data-sound aria-pressed="${sound.on}" title="Sound">Sound</button>
      </div>
      <div class="cab-pad" ${coarse ? "" : "hidden"}></div>`;
    const canvas = root.querySelector("canvas"), ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const startBtn = root.querySelector(".cab-start"), bestEl = root.querySelector(".cab-score b"), pad = root.querySelector(".cab-pad");
    root.querySelector(".cab-sound").addEventListener("click", () => sound.toggle());

    const bestKey = "best-" + game.id;
    let best = store.get(bestKey, 0); bestEl.textContent = best;

    // Input: keyboard (only while this cabinet is active), pointer, touch buttons.
    const held = new Set(), hit = new Set();
    const keyToAction = {};
    for (const [act, keys] of Object.entries(game.actions || {})) keys.forEach(k => keyToAction[k] = act);
    const input = {
      down: a => held.has(a), pressed: a => hit.has(a),
      pointer: { x: W / 2, y: H / 2, active: false, down: false }
    };
    let active = false, running = false, visible = false, last = 0, raf = 0;

    addEventListener("keydown", e => {
      if (!active) return;
      const a = keyToAction[e.code]; if (!a) { if (e.code === "Escape") stop(); return; }
      e.preventDefault(); if (!held.has(a)) hit.add(a); held.add(a);
    });
    addEventListener("keyup", e => { const a = keyToAction[e.code]; if (a) held.delete(a); });

    function toCanvas(e) {
      const r = canvas.getBoundingClientRect();
      input.pointer.x = (e.clientX - r.left) / r.width * W; input.pointer.y = (e.clientY - r.top) / r.height * H;
    }
    canvas.addEventListener("pointermove", e => { toCanvas(e); input.pointer.active = true; });
    canvas.addEventListener("pointerdown", e => { toCanvas(e); input.pointer.active = true; input.pointer.down = true; if (game.tapAction) { hit.add(game.tapAction); held.add(game.tapAction); } });
    addEventListener("pointerup", () => { input.pointer.down = false; if (game.tapAction) held.delete(game.tapAction); });

    for (const b of (game.pad || [])) {
      const el = document.createElement("button"); el.type = "button"; el.textContent = b.label; el.className = "pad-" + (b.side || "r");
      const on = e => { e.preventDefault(); if (!held.has(b.action)) hit.add(b.action); held.add(b.action); };
      const off = e => { e.preventDefault(); held.delete(b.action); };
      el.addEventListener("pointerdown", on); el.addEventListener("pointerup", off); el.addEventListener("pointerleave", off); el.addEventListener("pointercancel", off);
      pad.appendChild(el);
    }

    const api = {
      W, H, ctx, input, sound, sprite: (rows, pal, x, y, s, f) => sprite(ctx, rows, pal, x, y, s, f), text: (...a) => text(ctx, ...a),
      score(n) {
        if (n > best) { best = n; store.set(bestKey, best); bestEl.textContent = best; window.dispatchEvent(new CustomEvent("arcade:best", { detail: { id: game.id, score: n } })); }
      },
      store
    };

    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) { last = t; return; }
      const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
      if (running) game.update(api, dt);
      game.draw(api);
      hit.clear();
    }
    function start() {
      game.reset(api); running = true; active = true; root.classList.add("playing");
      canvas.focus({ preventScroll: true });
      window.dispatchEvent(new CustomEvent("arcade:play", { detail: { id: game.id } }));
      sound.blip(660, 0.08); setTimeout(() => sound.blip(990, 0.1), 80);
    }
    function stop() { active = false; held.clear(); }
    api.end = () => { running = false; active = false; root.classList.remove("playing"); startBtn.querySelector(".cab-press").textContent = "Play again"; };
    startBtn.addEventListener("click", start);
    canvas.addEventListener("focus", () => { if (running) active = true; });
    canvas.addEventListener("blur", () => stop());
    document.addEventListener("pointerdown", e => { if (!root.contains(e.target)) stop(); else if (running) active = true; });

    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (!visible) stop(); }), { threshold: 0.05 }).observe(root);
    game.reset(api); game.idle = true;
    raf = requestAnimationFrame(frame);
  }

  window.Arcade = { cabinet, sound, store, sprite, text, games: {} };
})();
