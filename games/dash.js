// Signal Dash: Stray Signal's courier bike as an endless runner. Jump the junk, grab the parcels.
(function () {
  const BIKE = [
    "......pp....",
    ".....pppp...",
    "......hh....",
    "....jjjj....",
    "...jjjjjj...",
    "..jj.jj.....",
    "..ffffffff..",
    ".w.ff..ff.w.",
    "www......www",
    ".w........w."
  ];
  const BPAL = { p: "#ffd24a", h: "#e8c9a0", j: "#ff5b2e", f: "#9aa7b4", w: "#16181d" };
  const g = {
    id: "dash", title: "Stray Signal: Signal Dash", w: 320, h: 180,
    hint: "Jump the junk, grab parcels. Hold to jump higher.",
    keys: "Space or tap to jump",
    actions: { jump: ["Space", "ArrowUp", "KeyW"] },
    tapAction: "jump",
    pad: [{ label: "Jump", action: "jump", side: "r" }],
    reset(a) {
      this.b = { y: 0, vy: 0, ground: true, hold: 0 };
      this.speed = 130; this.dist = 0; this.parcels = 0; this.obs = []; this.items = []; this.next = 1; this.nextItem = 0.6;
      this.over = false; this.overT = 0; this.sky = 0; this.flash = 0;
    },
    update(a, dt) {
      const b = this.b, inp = a.input, GROUND = 146;
      if (this.over) { this.overT += dt; if (this.overT > 0.6 && inp.pressed("jump")) a.end(); return; }
      this.speed = Math.min(300, this.speed + dt * 5);
      this.dist += this.speed * dt / 10; this.sky += this.speed * dt;
      if (inp.pressed("jump") && b.ground) { b.vy = -210; b.ground = false; b.hold = 0.18; a.sound.blip(520, 0.07, "square", 0.04, 200); }
      if (b.hold > 0 && inp.down("jump")) { b.vy -= 520 * dt; b.hold -= dt; } else b.hold = 0;
      b.vy += 760 * dt; b.y += b.vy * dt;
      if (b.y >= 0) { b.y = 0; b.vy = 0; b.ground = true; }
      this.next -= dt; this.nextItem -= dt;
      if (this.next <= 0) {
        const kinds = [{ w: 10, h: 12, col: "#ff8c40", n: "cone" }, { w: 18, h: 16, col: "#d9d2c8", n: "barrier" }, { w: 12, h: 24, col: "#6c7a88", n: "box" }, { w: 26, h: 10, col: "#3a2a28", n: "crate" }];
        const k = kinds[Math.floor(Math.random() * kinds.length)];
        this.obs.push({ ...k, x: 340, y: GROUND - k.h });
        this.next = Math.max(0.55, 1.3 - this.speed / 400) + Math.random() * 0.7;
      }
      if (this.nextItem <= 0) { this.items.push({ x: 340, y: GROUND - 20 - Math.random() * 50 }); this.nextItem = 0.8 + Math.random() * 1.2; }
      const bx = 50, by = GROUND - 20 + b.y;
      for (const o of this.obs) {
        o.x -= this.speed * dt;
        if (bx + 20 > o.x + 2 && bx + 4 < o.x + o.w - 2 && by + 20 > o.y + 2) {
          this.over = true; this.overT = 0; this.flash = 0.3;
          const s = Math.floor(this.dist) + this.parcels * 25; this.final = s; a.score(s);
          a.sound.blip(120, 0.35, "sawtooth", 0.07, -80);
        }
      }
      for (const it of this.items) {
        it.x -= this.speed * dt;
        if (!it.got && Math.abs(it.x - (bx + 12)) < 12 && Math.abs(it.y - (by + 10)) < 14) { it.got = true; this.parcels++; a.sound.blip(880, 0.06, "square", 0.04); }
      }
      this.obs = this.obs.filter(o => o.x > -40); this.items = this.items.filter(i => i.x > -20 && !i.got);
      this.flash = Math.max(0, this.flash - dt);
    },
    draw(a) {
      const c = a.ctx, W = a.W, H = a.H, b = this.b, GROUND = 146;
      c.fillStyle = "#1a1030"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#2b1a4a"; c.fillRect(0, 70, W, 80);
      // far skyline with neon windows
      for (let i = 0; i < 12; i++) {
        const x = ((i * 46 - this.sky * 0.15) % 552 + 552) % 552 - 40, h = 40 + (i * 37) % 50;
        c.fillStyle = "#2a2350"; c.fillRect(x, 120 - h, 36, h + 30);
        c.fillStyle = i % 3 ? "#ff5bb0" : "#5be3ff";
        for (let y = 128 - h; y < 140; y += 9) for (let wx = 4; wx < 32; wx += 9) if ((y + wx + i) % 3) c.fillRect(x + wx, y, 3, 3);
      }
      // near buildings
      for (let i = 0; i < 8; i++) {
        const x = ((i * 70 - this.sky * 0.45) % 560 + 560) % 560 - 60, h = 30 + (i * 23) % 30;
        c.fillStyle = "#151021"; c.fillRect(x, GROUND - h, 56, h);
        c.fillStyle = "#ffd24a"; if (i % 2) a.text("24H", x + 10, GROUND - h + 6, "#ff5b2e", 6);
      }
      c.fillStyle = "#22202a"; c.fillRect(0, GROUND, W, H - GROUND);
      c.fillStyle = "#ffd24a"; for (let x = -((this.sky) % 30); x < W; x += 30) c.fillRect(x, GROUND + 14, 14, 2);
      this.items.forEach(it => { c.fillStyle = "#c98a3a"; c.fillRect(it.x - 5, it.y - 5, 10, 10); c.fillStyle = "#ffd24a"; c.fillRect(it.x - 1, it.y - 5, 2, 10); });
      this.obs.forEach(o => { c.fillStyle = o.col; c.fillRect(o.x, o.y, o.w, o.h); c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(o.x, o.y, o.w, 2); if (o.n === "cone") { c.fillStyle = "#fff"; c.fillRect(o.x + 2, o.y + 5, o.w - 4, 2); } });
      a.sprite(BIKE, BPAL, 50, GROUND - 20 + b.y, 2);
      if (b.ground && !this.over) { c.fillStyle = "#5be3ff"; c.fillRect(44 - (this.sky % 6), GROUND - 4, 4, 1); }
      a.text(String(Math.floor(this.dist)).padStart(5, "0") + "m", 6, 6, "#fff", 7);
      a.text("PARCELS " + this.parcels, W - 6, 6, "#ffd24a", 7, "right");
      if (this.flash) { c.fillStyle = "rgba(255,255,255," + this.flash + ")"; c.fillRect(0, 0, W, H); }
      if (this.over) {
        c.fillStyle = "rgba(14,8,26,.8)"; c.fillRect(0, 0, W, H);
        a.text("DELIVERY FAILED", 160, 58, "#ff5bb0", 12, "center");
        a.text("SCORE " + this.final, 160, 86, "#fff", 9, "center");
        if (this.overT > 0.6) a.text("Jump to ride again", 160, 118, "#cfd9e6", 7, "center");
      }
    }
  };
  Arcade.games.dash = g;
})();
