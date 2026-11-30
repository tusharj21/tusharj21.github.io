// Real trait lines from MIMIC's EnemyMemory.cs, with their in-game colours.
const traits = [
  { name: "Delayed swing", desc: "Holds the swing back to eat your early roll.", counter: "Roll on the blade, not on the windup.", color: "#ff8c40" },
  { name: "Punish heal", desc: "Charges you the instant you reach for a flask.", counter: "Heal only after you stagger it, or bait the charge and parry it.", color: "#73ff8c" },
  { name: "Gap closer", desc: "Dash-thrusts the moment you back off.", counter: "It commits to the dash. Stand your ground and parry it.", color: "#66bfff" },
  { name: "Counter", desc: "Punishes you the moment your combo runs long.", counter: "Stop at two hits and roll out. The third is the trap.", color: "#ff6b59" },
  { name: "Lead aim", desc: "Swings ahead of the way you always strafe.", counter: "Break the habit: change direction, or stop circling entirely.", color: "#d98cff" },
  { name: "Late arrival", desc: "Holds the swing past your parry, then punishes the whiff.", counter: "Parry late. Tapping it the moment you see the telegraph is the trap.", color: "#ffd98c" },
  { name: "Relentless", desc: "Presses hard the second your stamina dips.", counter: "Keep a roll in reserve. Never spend your last third attacking.", color: "#ff4d4d" }
];

const buttons = document.querySelectorAll(".habits button");
const card = document.querySelector(".card");
const el = { trait: document.getElementById("trait"), desc: document.getElementById("desc"), counter: document.getElementById("counter") };

buttons.forEach(b => b.addEventListener("click", () => {
  const t = traits[+b.dataset.trait];
  buttons.forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
  el.trait.textContent = t.name;
  el.trait.style.setProperty("--trait", t.color);
  el.desc.textContent = t.desc;
  el.counter.textContent = t.counter;
  card.classList.remove("swap"); void card.offsetWidth; card.classList.add("swap");
}));

// Staggered entrance for each section's parts. Content stays visible without script.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const groups = document.querySelectorAll(".section-title, .project-head, .wide, .copy, .lesson, .strip img, .storm-media, .storm-copy, .more h3, .more dl > div, .jobs li, .edu, .offer, .tools, .foot h2, .foot-line, .links");
  groups.forEach(g => g.classList.add("rise"));
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.children].filter(c => c.classList.contains("rise"));
      e.target.style.transitionDelay = (Math.max(0, sibs.indexOf(e.target)) * 75) + "ms";
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  groups.forEach(g => io.observe(g));
}

// XP bar: fills with scroll, levels up as the visitor reaches each section.
const fill = document.getElementById("xpfill"), lvl = document.getElementById("lvl");
const levels = [["top", "Lv 1 Visitor"], ["work", "Lv 2 Playtester"], ["arcade", "Lv 3 Arcade regular"], ["experience", "Lv 4 Party member"], ["services", "Lv 5 Quest giver"], ["contact", "Lv 6 Player two"]];
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  fill.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + "%";
  let cur = levels[0][1];
  for (const [id, name] of levels) { const s = document.getElementById(id); if (s && s.getBoundingClientRect().top < innerHeight * 0.5) cur = name; }
  if (lvl.textContent !== cur) lvl.textContent = cur;
}
addEventListener("scroll", onScroll, { passive: true }); onScroll();

// Achievements: each one shows once per visit.
const toast = document.getElementById("toast"), toastT = document.getElementById("toast-t");
const got = new Set(); let hideT;
function achieve(key, text) {
  if (got.has(key)) return; got.add(key);
  toastT.textContent = text; toast.classList.add("show");
  clearTimeout(hideT); hideT = setTimeout(() => toast.classList.remove("show"), 3200);
}
buttons.forEach(b => b.addEventListener("click", () => achieve("lesson", "Learned your lesson")));
const seen = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  if (e.target.id === "services") achieve("shop", "Found the shop");
  if (e.target.id === "contact") achieve("end", "Reached the credits");
}), { threshold: 0.3 });
["services", "contact"].forEach(id => seen.observe(document.getElementById(id)));

// Konami code.
const code = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"]; let pos = 0;
addEventListener("keydown", e => {
  pos = (e.key === code[pos]) ? pos + 1 : (e.key === code[0] ? 1 : 0);
  if (pos === code.length) { pos = 0; got.delete("konami"); achieve("konami", "Cheat code accepted. 30 extra lives"); }
});


// Mount the four game cabinets.
document.querySelectorAll("[data-game]").forEach(el => { const g = Arcade.games[el.dataset.game]; if (g) Arcade.cabinet(el, g); });

// Achievements from the games.
const gameNames = { boss: "Boss Dodge", tornado: "Tornado Rush", dash: "Signal Dash", gunner: "Range Run" };
const played = new Set();
addEventListener("arcade:play", e => { played.add(e.detail.id); achieve("play", "Insert coin"); if (played.size === 4) achieve("all4", "Played every cabinet"); });
addEventListener("arcade:win", () => achieve("bosswin", "Mnemos fell. You beat the boss"));
addEventListener("arcade:best", e => achieve("best-" + e.detail.id, "New high score in " + gameNames[e.detail.id]));

// Hidden coins: eight spots across the page, remembered between visits.
const coinSpots = [
  [".hero-text", "92%", "8%"], [".project.mimic .project-head", "60%", "0%"], [".strip", "48%", "-18px"],
  [".storm-copy", "86%", "2%"], [".more", "96%", "40%"], ["#arcade .arcade-lede", "100%", "50%"],
  [".jobs li:last-child", "94%", "20%"], [".foot-line", "102%", "0%"]
];
const coinCount = document.getElementById("coins");
let coinsGot = new Set(Arcade.store.get("coins", []));
function showCoins() { coinCount.textContent = coinsGot.size + "/" + coinSpots.length; }
coinSpots.forEach(([sel, left, top], i) => {
  const host = document.querySelector(sel); if (!host || coinsGot.has(i)) return;
  host.classList.add("has-coin");
  const c = document.createElement("button");
  c.type = "button"; c.className = "coin"; c.setAttribute("aria-label", "Hidden coin " + (i + 1));
  c.style.left = "min(" + left + ", calc(100% - 22px))"; c.style.top = top;
  c.addEventListener("click", () => {
    coinsGot.add(i); Arcade.store.set("coins", [...coinsGot]); showCoins();
    c.classList.add("got"); setTimeout(() => c.remove(), 500);
    Arcade.sound.blip(988, 0.06, "square", 0.05); setTimeout(() => Arcade.sound.blip(1319, 0.12, "square", 0.05), 70);
    if (coinsGot.size === 1) achieve("coin1", "First coin. Seven more hidden");
    if (coinsGot.size === coinSpots.length) { Arcade.store.set("coins-all", true); achieve("coinall", "Treasure hunter. Golden tornado unlocked"); }
  });
  host.appendChild(c);
});
showCoins();
