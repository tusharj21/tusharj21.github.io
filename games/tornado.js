// Stormmorph: Tornado Rush. Steer the storm, swallow anything smaller than you, grow before the timer runs out.
(function () {
  const KINDS = [
    { r: 2, pts: 1, col: "#f3c26b", name: "person" },
    { r: 3, pts: 2, col: "#6fe08a", name: "bush" },
    { r: 4, pts: 4, col: "#3a8f4a", name: "tree" },
    { r: 5, pts: 6, col: "#ff5b2e", name: "car" },
    { r: 7, pts: 10, col: "#4aa3ff", name: "van" },
    { r: 9, pts: 18, col: "#d9d2c8", name: "hut" },
    { r: 12, pts: 30, col: "#9aa7b4", name: "house" },
    { r: 16, pts: 60, col: "#6c7a88", name: "tower" }
  ];
  function spawn(g, W, H, k) {
    const kind = KINDS[k ?? Math.floor(Math.random() ** 1.6 * KINDS.length)];
    let x, y, tries = 0;
    do { x = 10 + Math.random() * (W - 20); y = 24 + Math.random() * (H - 34); tries++; }
    while (tries < 20 && Math.hypot(x - g.t.x, y - g.t.y) < g.t.r + kind.r + 12);
    g.objs.push({ ...kind, x, y, wob: 0, sucked: 0 });
  }
  const g = {
    id: "tornado", title: "Stormmorph: Tornado Rush", w: 320, h: 180,
    hint: "Swallow smaller things to grow. 30 seconds.",
    keys: "Mouse, touch or arrows to steer",
    actions: { up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"], left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"] },
    reset(a) {
      this.t = { x: a.W / 2, y: a.H / 2, r: 7, spin: 0 };
      this.objs = []; for (let i = 0; i < 70; i++) spawn(this, a.W, a.H);
      this.time = 30; this.score = 0; this.parts = []; this.over = false; this.overT = 0; this.pops = [];
      this.gold = a.store.get("coins-all", false);
    },
    update(a, dt) {
      const t = this.t, inp = a.input;
      if (this.over) { this.overT += dt; if (this.overT > 0.6 && (inp.pointer.down || inp.pressed("up") || inp.pressed("left"))) a.end(); return; }
      this.time -= dt;
      if (this.time <= 0) { this.time = 0; this.over = true; a.score(this.score); a.sound.blip(330, 0.4, "triangle", 0.06, -200); return; }
      let dx = (inp.down("right") ? 1 : 0) - (inp.down("left") ? 1 : 0), dy = (inp.down("down") ? 1 : 0) - (inp.down("up") ? 1 : 0);
      const sp = 78 + t.r * 1.2;
      if (!dx && !dy && inp.pointer.active) {
        const ex = inp.pointer.x - t.x, ey = inp.pointer.y - t.y, d = Math.hypot(ex, ey);
        if (d > 3) { dx = ex / d; dy = ey / d; }
      }
      const m = Math.hypot(dx, dy) || 1;
      t.x = Math.max(t.r, Math.min(a.W - t.r, t.x + dx / m * sp * dt));
      t.y = Math.max(22 + t.r, Math.min(a.H - t.r, t.y + dy / m * sp * dt));
      t.spin += dt * 12;
      for (const o of this.objs) {
        const d = Math.hypot(o.x - t.x, o.y - t.y);
        if (o.sucked) continue;
        if (d < t.r + o.r * 0.6) {
          if (o.r < t.r * 0.95) {
            o.sucked = 1; this.score += o.pts; t.r = Math.min(34, t.r + o.r * 0.09);
            this.pops.push({ x: o.x, y: o.y, txt: "+" + o.pts, t: 0.6 });
            for (let i = 0; i < 5; i++) this.parts.push({ a: Math.random() * 6.28, d: t.r + 4, col: o.col, t: 0.5 });
            a.sound.blip(300 + o.r * 30, 0.05, "square", 0.03);
          } else { o.wob = 0.3; }
        } else if (d < t.r * 2.4 && o.r < t.r * 0.95) { o.x += (t.x - o.x) * dt * 1.4; o.y += (t.y - o.y) * dt * 1.4; }
      }
      this.objs = this.objs.filter(o => !o.sucked);
      while (this.objs.length < 60) spawn(this, a.W, a.H);
      this.objs.forEach(o => o.wob = Math.max(0, o.wob - dt));
      this.parts.forEach(p => { p.a += dt * 9; p.d = Math.max(0, p.d - dt * 30); p.t -= dt; });
      this.parts = this.parts.filter(p => p.t > 0);
      this.pops.forEach(p => { p.y -= dt * 20; p.t -= dt; }); this.pops = this.pops.filter(p => p.t > 0);
    },
    draw(a) {
      const c = a.ctx, W = a.W, H = a.H, t = this.t;
      c.fillStyle = "#7cc96b"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#2b2f36"; for (let x = 40; x < W; x += 80) c.fillRect(x, 20, 12, H); for (let y = 60; y < H; y += 60) c.fillRect(0, y, W, 10);
      c.fillStyle = "#e9eef2"; for (let x = 45; x < W; x += 80) for (let y = 24; y < H; y += 10) c.fillRect(x, y, 2, 4);
      const sorted = [...this.objs].sort((p, q) => p.y - q.y);
      for (const o of sorted) {
        const wx = o.wob ? (Math.random() - .5) * 2 : 0;
        c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(o.x - o.r + 1 + wx, o.y - o.r + 2, o.r * 2, o.r * 2);
        c.fillStyle = o.col; c.fillRect(Math.round(o.x - o.r + wx), Math.round(o.y - o.r), o.r * 2, o.r * 2);
        if (o.r >= 9) { c.fillStyle = "#4d5560"; c.fillRect(Math.round(o.x - o.r + wx), Math.round(o.y - o.r), o.r * 2, 3); c.fillStyle = "#ffe9a8"; c.fillRect(Math.round(o.x - 2 + wx), Math.round(o.y - 1), 2, 2); }
      }
      c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(t.x, t.y + t.r * 0.75, t.r * 0.9, t.r * 0.35, 0, 0, 6.29); c.fill();
      // tornado: stacked spinning rings, wider at the top
      const rings = 7, cols = this.gold ? ["#ffd24a", "#ffb300", "#fff1b0"] : ["#ff8c40", "#ff5b2e", "#ffd2a8"];
      for (let i = 0; i < rings; i++) {
        const f = i / (rings - 1), rr = t.r * (0.35 + f * 0.75), yy = t.y + t.r * 0.6 - f * t.r * 1.6;
        const off = Math.sin(t.spin + i) * t.r * 0.15;
        const hh = Math.max(3, Math.round(t.r * 0.26));
        c.fillStyle = "#1a0d08"; c.fillRect(Math.round(t.x - rr + off) - 1, Math.round(yy) - 1, Math.round(rr * 2) + 2, hh + 2);
        c.fillStyle = cols[i % 3]; c.fillRect(Math.round(t.x - rr + off), Math.round(yy), Math.round(rr * 2), hh);
      }
      this.parts.forEach(p => { c.fillStyle = p.col; c.fillRect(t.x + Math.cos(p.a) * p.d, t.y + Math.sin(p.a) * p.d * 0.5, 2, 2); });
      this.pops.forEach(p => a.text(p.txt, p.x, p.y, "#fff", 6, "center"));
      c.fillStyle = "rgba(16,24,32,.75)"; c.fillRect(0, 0, W, 16);
      a.text("SCORE " + this.score, 6, 4, "#fff", 7);
      a.text("SIZE " + Math.round(t.r), 160, 4, "#ffd2a8", 7, "center");
      a.text(Math.ceil(this.time) + "s", W - 6, 4, this.time < 6 ? "#ff5b2e" : "#fff", 7, "right");
      if (this.over) {
        c.fillStyle = "rgba(16,24,32,.8)"; c.fillRect(0, 0, W, H);
        a.text("CITY FLATTENED", 160, 60, "#ffd2a8", 12, "center");
        a.text("SCORE " + this.score, 160, 88, "#fff", 9, "center");
        if (this.overT > 0.6) a.text("Tap or press a key", 160, 120, "#cfd9e6", 7, "center");
      }
    }
  };
  Arcade.games.tornado = g;
})();
