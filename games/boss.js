// MIMIC: Boss Dodge. Roll through the boss's swing, punish its recovery. It learns your habits.
(function () {
  const KNIGHT = [
    "....hhhh....",
    "...hhhhhh...",
    "...hssssh...",
    "...hseeeh...",
    "....ssss....",
    "..aaaaaaaa..",
    ".aaaccccaaa.",
    ".a.acccca.a.",
    ".s.acccca.s.",
    "...aaaaaa...",
    "...ll..ll...",
    "...ll..ll...",
    "..bbb..bbb.."
  ];
  const KPAL = { h: "#c9b48a", s: "#e8c9a0", e: "#1a1414", a: "#3b4a6b", c: "#24304a", l: "#2a2622", b: "#151210" };
  const BOSS = [
    "......rrrr......",
    ".....rwwwwr.....",
    "....rwkwwkwr....",
    "....rwwwwwwr....",
    ".....rwwwwr.....",
    "...gggggggggg...",
    "..gggddddddggg..",
    ".ggg.dddddd.ggg.",
    ".gg..dddddd..gg.",
    ".gg..dggggd..gg.",
    "..r..dddddd..r..",
    ".....dd..dd.....",
    ".....dd..dd.....",
    ".....dd..dd.....",
    "....ggg..ggg...."
  ];
  const BPAL = { r: "#7a1d18", w: "#efe6dc", k: "#160a0a", g: "#5c1a14", d: "#2b0f0d" };

  const TRAITS = {
    delay: { name: "DELAYED SWING", tip: "Roll on the blade, not the windup" },
    counter: { name: "COUNTER", tip: "Only strike while it recovers" }
  };

  const g = {
    id: "boss", title: "MIMIC: Boss Dodge", w: 320, h: 180,
    hint: "Roll through the swing. Strike while it recovers.",
    keys: "Space roll · J strike",
    actions: { roll: ["Space", "KeyK", "ArrowDown"], hit: ["KeyJ", "KeyF", "Enter"] },
    pad: [{ label: "Roll", action: "roll", side: "l" }, { label: "Strike", action: "hit", side: "r" }],
    reset(a) {
      this.p = { x: 92, hp: 3, roll: 0, rollCd: 0, atk: 0, hurt: 0 };
      this.b = { x: 196, hp: 14, st: "idle", t: 1.2, wind: 0.75, flash: 0, parried: 0 };
      this.learned = {}; this.early = 0; this.spam = 0; this.banner = null; this.score = 0; this.over = null; this.overT = 0;
      this.shake = 0; this.sparks = [];
    },
    learn(k) {
      if (this.learned[k]) return; this.learned[k] = true;
      this.banner = { trait: TRAITS[k], t: 3 }; this.sound.blip(180, 0.4, "sawtooth", 0.05, -80);
    },
    update(a, dt) {
      this.sound = a.sound;
      const p = this.p, b = this.b, inp = a.input;
      if (this.over) { this.overT += dt; if (this.overT > 0.4 && (inp.pressed("roll") || inp.pressed("hit"))) { a.end(); } return; }
      if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
      p.roll = Math.max(0, p.roll - dt); p.rollCd = Math.max(0, p.rollCd - dt); p.atk = Math.max(0, p.atk - dt); p.hurt = Math.max(0, p.hurt - dt);
      this.shake = Math.max(0, this.shake - dt * 30);

      if (inp.pressed("roll") && p.rollCd <= 0) {
        p.roll = 0.34; p.rollCd = 0.55; a.sound.blip(300, 0.06, "triangle");
        // Rolling well before the blade comes down is a habit the boss can read.
        if (b.st === "wind" && b.t > 0.28) { this.early++; if (this.early >= 2) this.learn("delay"); }
      }
      if (inp.pressed("hit") && p.atk <= 0 && p.roll <= 0) {
        p.atk = 0.28;
        if (b.st === "recover") {
          b.hp--; b.flash = 0.12; this.score += 100; this.shake = 3; a.sound.blip(140, 0.09, "square", 0.08);
          for (let i = 0; i < 6; i++) this.sparks.push({ x: b.x + 8, y: 112 + Math.random() * 20, vx: (Math.random() - .3) * 90, vy: -Math.random() * 80, t: 0.4 });
          if (b.hp <= 0) { this.score += 500 + p.hp * 250; this.over = "win"; this.overT = 0; a.score(this.score); window.dispatchEvent(new CustomEvent("arcade:win", { detail: { id: "boss" } })); a.sound.blip(523, 0.5, "square", 0.06, 500); }
        } else {
          this.spam++; if (this.spam >= 3) this.learn("counter");
          if (this.learned.counter && b.st === "idle") { b.st = "wind"; b.t = 0.32; b.parried = 0.4; a.sound.blip(900, 0.05); }
          else a.sound.blip(90, 0.05, "square", 0.04);
        }
      }

      b.t -= dt; b.flash = Math.max(0, b.flash - dt); b.parried = Math.max(0, b.parried - dt);
      if (b.t <= 0) {
        if (b.st === "idle") {
          b.st = "wind";
          b.t = this.learned.delay && Math.random() < 0.6 ? b.wind + 0.45 + Math.random() * 0.25 : b.wind;
          a.sound.blip(520, 0.05, "square", 0.03);
        } else if (b.st === "wind") {
          b.st = "swing"; b.t = 0.16; this.shake = 4; a.sound.blip(110, 0.15, "sawtooth", 0.07, -60);
          if (p.roll <= 0) { p.hp--; p.hurt = 0.4; a.sound.blip(70, 0.25, "square", 0.08);
            if (p.hp <= 0) { this.over = "lose"; this.overT = 0; a.score(this.score); } }
          else { this.score += 25; }
        } else if (b.st === "swing") { b.st = "recover"; b.t = 0.85; }
        else { b.st = "idle"; b.t = 0.5 + Math.random() * 0.7; b.wind = Math.max(0.5, b.wind - 0.015); }
      }
      this.sparks.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; s.t -= dt; });
      this.sparks = this.sparks.filter(s => s.t > 0);
    },
    draw(a) {
      const c = a.ctx, p = this.p, b = this.b, W = a.W, H = a.H;
      c.save();
      if (this.shake) c.translate((Math.random() - .5) * this.shake, (Math.random() - .5) * this.shake);
      c.fillStyle = "#120f0f"; c.fillRect(-4, -4, W + 8, H + 8);
      // arena wall, rope, lanterns, floor
      c.fillStyle = "#1d1817"; c.fillRect(0, 40, W, 70);
      for (let x = 0; x < W; x += 16) { c.fillStyle = (x / 16) % 2 ? "#221c1a" : "#1a1514"; c.fillRect(x, 52, 15, 10); c.fillRect(x + 8, 64, 15, 10); }
      c.fillStyle = "#6b5a3a"; for (let x = 0; x < W; x += 2) c.fillRect(x, 46 + Math.round(Math.sin(x / 26) * 3), 2, 1);
      [40, 140, 240].forEach((x, i) => { const fl = Math.sin(performance.now() / 180 + i) > 0 ? "#ff7a3c" : "#ff5b2e"; c.fillStyle = "#3a1a12"; c.fillRect(x + 6, 34, 2, 6); c.fillStyle = fl; c.fillRect(x + 3, 40, 8, 10); });
      c.fillStyle = "#2a2321"; c.fillRect(0, 110, W, 70);
      for (let x = -16; x < W; x += 32) { c.fillStyle = "#312927"; c.fillRect(x + ((Math.floor(x / 32)) % 2 ? 16 : 0), 126, 30, 2); }

      // boss
      const bx = b.x, by = 92, s = 2;
      const lift = b.st === "wind" ? -2 : 0;
      a.sprite(BOSS, b.flash > 0 ? { r: "#fff", w: "#fff", k: "#fff", g: "#fff", d: "#fff" } : BPAL, bx, by + lift - 12, s);
      // greatsword
      c.fillStyle = "#c8c8d0";
      if (b.st === "wind") { c.fillRect(bx - 6, by - 34, 3, 30); c.fillStyle = "#ff3b2f"; if (Math.floor(performance.now() / 90) % 2) a.text("!", bx + 12, by - 46, "#ff3b2f", 10); }
      else if (b.st === "swing") { c.fillRect(bx - 50, by + 8, 50, 3); c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(bx - 56, by + 2, 54, 14); }
      else c.fillRect(bx - 4, by + 4, 3, 26);
      if (b.parried > 0) a.text("PARRY", bx - 6, by - 30, "#ffd98c", 7);

      // player
      const px = p.x - (p.roll > 0 ? 10 : 0), py = 98;
      if (p.roll > 0) { c.fillStyle = "#3b4a6b"; c.fillRect(px + 4, py + 14, 16, 10); c.fillStyle = "#c9b48a"; c.fillRect(px + 8, py + 10, 8, 6); }
      else if (!(p.hurt > 0 && Math.floor(performance.now() / 60) % 2)) {
        a.sprite(KNIGHT, KPAL, px, py, 2);
        c.fillStyle = "#d8d8e0";
        if (p.atk > 0.12) c.fillRect(px + 24, py + 12, 26, 2); else c.fillRect(px + 22, py + 2, 2, 16);
      }
      this.sparks.forEach(s => { c.fillStyle = "#ffd98c"; c.fillRect(s.x, s.y, 2, 2); });
      c.restore();

      // HUD
      for (let i = 0; i < 3; i++) { c.fillStyle = i < p.hp ? "#ff3b2f" : "#3a2a28"; c.fillRect(10 + i * 12, 10, 9, 8); c.fillRect(11 + i * 12, 18, 7, 2); }
      a.text("MNEMOS", 160, 8, "#efe6dc", 7);
      c.fillStyle = "#3a2a28"; c.fillRect(160, 18, 150, 5); c.fillStyle = "#c22a20"; c.fillRect(160, 18, 150 * (b.hp / 14), 5);
      a.text(String(this.score).padStart(5, "0"), 10, 24, "#ffd98c", 7);
      const learnedNames = Object.keys(this.learned).map(k => TRAITS[k].name);
      if (learnedNames.length) a.text("KNOWS: " + learnedNames.join(", "), 160, 28, "#d9b54a", 6);

      if (this.banner) {
        c.fillStyle = "rgba(10,8,8,.86)"; c.fillRect(20, 140, 280, 34);
        a.text("IT LEARNED  " + this.banner.trait.name, 160, 146, "#ff8c40", 8, "center");
        a.text(this.banner.trait.tip, 160, 160, "#8fe19b", 6, "center");
      }
      if (this.over) {
        c.fillStyle = "rgba(8,6,6,.82)"; c.fillRect(0, 0, W, H);
        if (this.over === "win") { a.text("MNEMOS FELL", 160, 56, "#ffd98c", 14, "center"); }
        else { a.text("YOU DIED", 160, 56, "#d0241c", 16, "center"); a.text("It studied you. Try a different rhythm.", 160, 84, "#efe6dc", 6, "center"); }
        a.text("SCORE " + this.score, 160, 104, "#f3ede6", 8, "center");
        if (this.overT > 0.4) a.text("Press any key", 160, 130, "#b9aea6", 7, "center");
      }
    }
  };
  Arcade.games.boss = g;
})();
