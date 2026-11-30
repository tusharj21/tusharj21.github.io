// Range Run: a Contra-style run-and-gun on a training range. Move, jump, shoot the drones and targets.
(function () {
  const SOLDIER = [
    "...gggg...",
    "..gggggg..",
    "...ssss...",
    "...sese...",
    "..cccccc..",
    ".cccccccmm",
    ".cc.cccc..",
    "....cccc..",
    "...ll.ll..",
    "...ll.ll..",
    "..bb..bb.."
  ];
  const SPAL = { g: "#3a5a3a", s: "#e8c9a0", e: "#1a1414", c: "#4d6b3d", m: "#9aa7b4", l: "#2f3a26", b: "#151210" };
  const g = {
    id: "gunner", title: "Range Run", w: 320, h: 180,
    hint: "Run, jump and shoot through the training range.",
    keys: "Arrows move · Z jump · X fire",
    actions: { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], up: ["ArrowUp", "KeyW"], jump: ["KeyZ", "Space", "KeyK"], fire: ["KeyX", "KeyJ", "Enter"] },
    pad: [{ label: "◀", action: "left", side: "l" }, { label: "▶", action: "right", side: "l" }, { label: "Jump", action: "jump", side: "r" }, { label: "Fire", action: "fire", side: "r" }],
    reset(a) {
      this.p = { x: 40, y: 0, vy: 0, ground: true, face: 1, cd: 0, lives: 3, inv: 1 };
      this.bullets = []; this.foes = []; this.eb = []; this.fx = [];
      this.scroll = 0; this.score = 0; this.wave = 1; this.spawnT = 1; this.over = false; this.overT = 0; this.kills = 0;
    },
    update(a, dt) {
      const p = this.p, inp = a.input, GROUND = 150;
      if (this.over) { this.overT += dt; if (this.overT > 0.6 && (inp.pressed("fire") || inp.pressed("jump"))) a.end(); return; }
      let dx = (inp.down("right") ? 1 : 0) - (inp.down("left") ? 1 : 0);
      if (dx) p.face = dx;
      p.x += dx * 90 * dt;
      if (p.x > 170) { this.scroll += (p.x - 170); this.foes.forEach(f => f.x -= (p.x - 170)); p.x = 170; }
      p.x = Math.max(8, p.x);
      if (inp.pressed("jump") && p.ground) { p.vy = -250; p.ground = false; a.sound.blip(400, 0.06, "triangle", 0.04, 200); }
      p.vy += 700 * dt; p.y += p.vy * dt; if (p.y >= 0) { p.y = 0; p.vy = 0; p.ground = true; }
      p.cd -= dt; p.inv = Math.max(0, p.inv - dt);
      if (inp.down("fire") && p.cd <= 0) {
        p.cd = 0.16; const up = inp.down("up");
        this.bullets.push({ x: p.x + (p.face > 0 ? 18 : 0), y: GROUND - 22 + p.y + (up ? -8 : 8), vx: up ? 0 : p.face * 260, vy: up ? -260 : 0 });
        a.sound.blip(980, 0.03, "square", 0.025, -400);
      }
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const r = Math.random();
        if (r < 0.45) this.foes.push({ k: "walker", x: 330, y: GROUND - 22, hp: 2, t: 0, w: 14, h: 22 });
        else if (r < 0.8) this.foes.push({ k: "drone", x: 330, y: 40 + Math.random() * 50, hp: 1, t: Math.random() * 6, w: 16, h: 10 });
        else this.foes.push({ k: "turret", x: 330, y: GROUND - 16, hp: 4, t: 1, w: 18, h: 16 });
        this.spawnT = Math.max(0.45, 1.6 - this.wave * 0.12) * (0.6 + Math.random() * 0.8);
      }
      for (const f of this.foes) {
        f.t += dt;
        if (f.k === "walker") f.x -= 40 * dt;
        if (f.k === "drone") { f.x -= 55 * dt; f.y += Math.sin(f.t * 3) * 30 * dt; if (Math.random() < dt * 0.5) this.eb.push({ x: f.x, y: f.y + 8, vx: -60, vy: 70 }); }
        if (f.k === "turret") { f.x -= 0; if (f.t > 1.4) { f.t = 0; const ang = Math.atan2((GROUND - 16 + p.y) - f.y, p.x - f.x); this.eb.push({ x: f.x, y: f.y + 4, vx: Math.cos(ang) * 110, vy: Math.sin(ang) * 110 }); } }
      }
      for (const b of this.bullets) { b.x += b.vx * dt; b.y += b.vy * dt;
        for (const f of this.foes) if (!f.dead && b.x > f.x && b.x < f.x + f.w && b.y > f.y && b.y < f.y + f.h) {
          b.dead = true; f.hp--; f.hit = 0.08; a.sound.blip(200, 0.04, "square", 0.03);
          if (f.hp <= 0) { f.dead = true; this.kills++; this.score += f.k === "turret" ? 300 : f.k === "drone" ? 150 : 100;
            for (let i = 0; i < 8; i++) this.fx.push({ x: f.x + f.w / 2, y: f.y + f.h / 2, vx: (Math.random() - .5) * 140, vy: (Math.random() - .7) * 140, t: 0.45 });
            a.sound.blip(90, 0.18, "sawtooth", 0.05, -40);
            if (this.kills % 12 === 0) this.wave++; }
        } }
      const px0 = p.x + 2, py0 = GROUND - 22 + p.y;
      const hurt = () => { if (p.inv > 0) return; p.lives--; p.inv = 1.5; a.sound.blip(70, 0.3, "square", 0.08);
        if (p.lives <= 0) { this.over = true; this.overT = 0; a.score(this.score); } };
      for (const e of this.eb) { e.x += e.vx * dt; e.y += e.vy * dt; if (e.x > px0 && e.x < px0 + 16 && e.y > py0 && e.y < py0 + 22) { e.dead = true; hurt(); } }
      for (const f of this.foes) if (!f.dead && f.x < px0 + 16 && f.x + f.w > px0 && f.y < py0 + 22 && f.y + f.h > py0) hurt();
      this.foes.forEach(f => f.hit = Math.max(0, (f.hit || 0) - dt));
      this.fx.forEach(f => { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 300 * dt; f.t -= dt; });
      this.bullets = this.bullets.filter(b => !b.dead && b.x > -10 && b.x < 330 && b.y > -10);
      this.eb = this.eb.filter(b => !b.dead && b.x > -10 && b.x < 330 && b.y < 190);
      this.foes = this.foes.filter(f => !f.dead && f.x > -40);
      this.fx = this.fx.filter(f => f.t > 0);
    },
    draw(a) {
      const c = a.ctx, W = a.W, H = a.H, p = this.p, GROUND = 150, s = this.scroll;
      c.fillStyle = "#3d5f7a"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#e8b26a"; c.fillRect(250, 22, 22, 22);
      for (let i = 0; i < 9; i++) { const x = ((i * 60 - s * 0.2) % 540 + 540) % 540 - 60; c.fillStyle = "#2f4a5f"; c.fillRect(x, 90 - (i * 13) % 30, 60, 80); }
      for (let i = 0; i < 12; i++) { const x = ((i * 40 - s * 0.6) % 480 + 480) % 480 - 40; c.fillStyle = "#24402a"; c.fillRect(x, 118, 24, 32); c.fillStyle = "#2f5a34"; c.fillRect(x + 4, 104, 16, 16); }
      c.fillStyle = "#5b4a32"; c.fillRect(0, GROUND, W, H - GROUND);
      c.fillStyle = "#7a6440"; for (let x = -(s % 20); x < W; x += 20) c.fillRect(x, GROUND, 10, 3);
      for (const f of this.foes) {
        const col = f.hit ? "#fff" : null;
        if (f.k === "walker") { c.fillStyle = col || "#8a2a20"; c.fillRect(f.x + 2, f.y, 10, 8); c.fillStyle = col || "#5a1a14"; c.fillRect(f.x, f.y + 8, 14, 9); c.fillStyle = col || "#2a1a14"; c.fillRect(f.x + 2, f.y + 17, 4, 5); c.fillRect(f.x + 8, f.y + 17, 4, 5); }
        if (f.k === "drone") { c.fillStyle = col || "#c9ccd4"; c.fillRect(f.x, f.y + 3, 16, 5); c.fillStyle = "#ff3b2f"; c.fillRect(f.x + 6, f.y + 4, 3, 3); c.fillStyle = "#6c7a88"; c.fillRect(f.x - 2, f.y, 6, 2); c.fillRect(f.x + 12, f.y, 6, 2); }
        if (f.k === "turret") { c.fillStyle = col || "#4d5560"; c.fillRect(f.x, f.y + 6, 18, 10); c.fillStyle = col || "#2b2f36"; c.fillRect(f.x - 6, f.y + 8, 10, 3); c.fillStyle = "#ffd24a"; c.fillRect(f.x + 7, f.y + 8, 4, 3); }
      }
      c.fillStyle = "#fff6a8"; this.bullets.forEach(b => c.fillRect(b.x - 2, b.y - 1, 4, 2));
      c.fillStyle = "#ff5bb0"; this.eb.forEach(b => c.fillRect(b.x - 2, b.y - 2, 4, 4));
      this.fx.forEach(f => { c.fillStyle = f.t > 0.25 ? "#ffd24a" : "#ff5b2e"; c.fillRect(f.x, f.y, 3, 3); });
      if (!(p.inv > 0 && Math.floor(performance.now() / 70) % 2)) a.sprite(SOLDIER, SPAL, p.x, GROUND - 22 + p.y, 2, p.face < 0);
      for (let i = 0; i < 3; i++) { c.fillStyle = i < p.lives ? "#ff5b2e" : "#2a3a46"; c.fillRect(8 + i * 10, 8, 7, 10); }
      a.text(String(this.score).padStart(6, "0"), W - 6, 8, "#fff", 7, "right");
      a.text("WAVE " + this.wave, 160, 8, "#ffd24a", 7, "center");
      if (this.over) {
        c.fillStyle = "rgba(14,20,26,.82)"; c.fillRect(0, 0, W, H);
        a.text("MISSION OVER", 160, 58, "#ffd24a", 13, "center");
        a.text("SCORE " + this.score + "  ·  " + this.kills + " TARGETS", 160, 86, "#fff", 7, "center");
        if (this.overT > 0.6) a.text("Fire to retry", 160, 116, "#cfd9e6", 7, "center");
      }
    }
  };
  Arcade.games.gunner = g;
})();
