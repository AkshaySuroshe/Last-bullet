import { V } from "./core";
import { perks, perkInfo, Game, stages, upgrades } from "./game";
import { View } from "./view";
import { artwork, logo } from "./art";
import {
  soundtrack,
  musicVolume,
  setMusic,
  sound,
  unlock,
  volume,
  setVolume,
} from "./audio";
const el = (s: string) => document.getElementById(s)!,
  canvas = (s: string) => el(s) as HTMLCanvasElement;
const ctx = canvas("effects").getContext("2d")!,
  poster = canvas("poster"),
  art = artwork(poster),
  panel = el("panel");
logo(canvas("logo"));
let mode = "menu",
  paused = false,
  game = new Game(),
  view: View,
  quality = 1,
  record = 0,
  hold = false,
  last = performance.now(),
  lastArt = -1;
const keys = new Set<string>(),
  mouse = new V(innerWidth * 0.65, innerHeight / 2);
try {
  record = +localStorage.lbRecord || 0;
  quality = +(localStorage.lbQuality ?? 1);
  setMusic(+(localStorage.lbMusic ?? 0.53));
  setVolume(+(localStorage.lbVolume ?? 0.48));
} catch {}
function save() {
  try {
    localStorage.lbRecord = record;
    localStorage.lbQuality = quality;
    localStorage.lbVolume = volume;
    localStorage.lbMusic = musicVolume;
  } catch {}
}
function resize() {
  poster.width = innerWidth;
  poster.height = innerHeight;
  view?.resize(quality);
  lastArt = -1;
}
resize();
window.addEventListener("resize", resize);
const button = (i: string, name: string, cls = "") =>
  '<button class="' + cls + '" data-id="' + i + '">' + name + "</button>";
const rows = (list: (string | number)[][]) =>
  list
    .map(
      ([a, b]) =>
        '<div class="row"><span>' + a + "</span><b>" + b + "</b></div>",
    )
    .join("");
const pad = (n: number) => String(n | 0).padStart(2, "0");
const timer = (n: number) => pad(n / 60) + ":" + pad(n % 60);
function show(s: string) {
  mode = s;
  keys.clear();
  hold = false;
  let play = s === "run";
  soundtrack(play, play && game.time === 0);
  document.body.style.cursor = play ? "none" : "default";
  el("overlay").hidden = play;
  el("hud").hidden = !play;
  el("home").hidden = s !== "menu";
  panel.hidden = s === "menu" || play;
  poster.hidden =
    play || s === "pause" || (paused && ["settings", "help"].includes(s));
  if (play) {
    last = performance.now();
    paused = false;
    return;
  }
  if (s === "menu") {
    paused = false;
    el("high").innerHTML =
      "Best score &nbsp; <b>" + String(record).padStart(6, "0") + "</b>";
    return;
  }
  let title = "",
    body = "",
    label = "The Last Bullet";
  let back = button(paused ? "pause" : "menu", "Back", "primary");
  if (s === "pause") {
    paused = true;
    title = "Paused";
    body =
      button("run", "Resume", "primary") +
      button("help", "How to play") +
      button("settings", "Settings") +
      button("menu", "Main menu") +
      rows([...game.abilities].map((i) => [perks[i], perkInfo[i]]));
  } else if (s === "help") {
    title = "How to play";
    body =
      rows([
        ["Move / aim", "WASD / Mouse"],
        ["Fire → recall → catch", "Left click × 3"],
        ["Steer in slow motion", "Hold right click"],
        ["Roll / dash", "Space / Shift"],
        ["Pause", "Esc"],
      ]) +
      "<p>Run through green gems. Chain three before the boost expires for seven seconds of max power. Shoot pink relays before time runs out to stun robots and unlock a skill for this run. Miss and more robots arrive.</p><p>Click again when the returning round enters the white ring. A perfect catch charges the next shot. If it drops, run to the gold marker.</p><p>Bank shots off walls and yellow panels to beat shields. Shoot red drums to explode them, blue coils to electrify the floor and purple pads to boost the round.</p>" +
      back;
  } else if (s === "settings") {
    title = "Settings";
    body =
      '<label>Graphics<select id="quality"><option>Low</option><option>Medium</option><option>High</option></select></label><label>Music volume<input type="range" min="0" max="100" id="music" value="' +
      musicVolume * 100 +
      '"></label><label>Effects volume<input type="range" min="0" max="100" id="volume" value="' +
      volume * 100 +
      '"></label>' +
      back;
  } else if (s === "upgrade") {
    title = "Evolve the round";
    label =
      "Stage 0" + (game.stage + 1) + " cleared   /   " + game.score + " pts";
    let opts = upgrades.map((_, i) => i);
    for (let j = 0; j < 3; j++) {
      let i = opts.splice(Math.floor(Math.random() * opts.length), 1)[0],
        [name, info] = upgrades[i].split("|");
      body += button("mod" + i, name + "<span>" + info + "</span>", "choice");
    }
    body +=
      "<p>Next &nbsp; / &nbsp; " +
      stages[game.stage + 1] +
      " · Full armor restored</p>";
  } else {
    let g = game,
      win = s === "win";
    if (win)
      g.score += Math.max(0, 10000 - Math.round(g.time) * 10 - g.damage * 6);
    record = Math.max(record, g.score);
    save();
    label =
      (win ? "Campaign complete" : "Signal lost") +
      "   /   " +
      g.score +
      " pts";
    title =
      win && g.best >= 10 && g.catches >= 5
        ? "One Bullet Legend"
        : win || g.banks >= 25
          ? "Ricochet Master"
          : g.kills >= 28
            ? "Marksman"
            : "Survivor";
    body =
      rows([
        ["Machines destroyed", g.kills],
        ["Gems / relays", g.collected + " / " + g.clears],
        ["Max combo", g.best],
        ["Ricochet kills", g.banks],
        ["Perfect catches", g.catches],
        ["Environmental kills", g.environment],
        ["Damage taken", g.damage],
        ["Run time", timer(g.time)],
        ["Best score", record],
      ]) +
      button("play", "Play again", "primary") +
      button("menu", "Main menu");
  }
  panel.innerHTML = "<small>" + label + "</small><h2>" + title + "</h2>" + body;
  panel.scrollTop = 0;
  if (s === "settings") {
    let select = el("quality") as HTMLSelectElement;
    select.selectedIndex = quality;
    select.onchange = () => {
      quality = select.selectedIndex;
      resize();
      save();
    };
    el("music").oninput = (e) => {
      setMusic(+(e.target as HTMLInputElement).value / 100);
      save();
    };
    el("volume").oninput = (e) => {
      setVolume(+(e.target as HTMLInputElement).value / 100);
      save();
    };
  }
}
show("menu");
el("overlay").onclick = (e) => {
  let id = (e.target as HTMLElement).closest("button")?.dataset.id;
  if (!id) return;
  unlock();
  sound("ui");
  if (id === "play") {
    if (!view) {
      try {
        view = new View(canvas("world"), ctx);
        resize();
      } catch (err) {
        panel.hidden = false;
        el("home").hidden = true;
        panel.textContent =
          "WebGL 2 could not start. Enable hardware acceleration in your browser. " +
          err;
        throw err;
      }
    }
    game = new Game();
    game.sound = sound;
    game.fx = view.fx;
    game.end = show;
    game.start(0);
    view.trail = [];
    view.draw(game, 0);
    for (let f of view.particles) f.life = 0;
    show("run");
  } else if (id.startsWith("mod")) {
    game.mods[+id.slice(3)]++;
    game.start(game.stage + 1);
    show("run");
  } else show(id);
};
const dir = () =>
  new V(
    +keys.has("KeyD") - +keys.has("KeyA"),
    +keys.has("KeyS") - +keys.has("KeyW"),
  );
window.onkeydown = (e) => {
  if (e.repeat) return;
  if (e.code === "Escape") {
    if (mode === "run") show("pause");
    else if (mode === "pause") show("run");
    else if (mode === "settings" || mode === "help")
      show(paused ? "pause" : "menu");
    return;
  }
  if (mode !== "run") return;
  keys.add(e.code);
  if (e.code === "Space" || e.key === "Shift") {
    e.preventDefault();
    game.evade(dir(), e.code === "Space");
  }
};
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  if (mode === "run") show("pause");
};
window.oncontextmenu = (e) => e.preventDefault();
window.onmousemove = (e) => mouse.set(e.clientX, e.clientY);
window.onmousedown = (e) => {
  if (mode !== "run" || game.finish) return;
  mouse.set(e.clientX, e.clientY);
  if (e.button === 2) hold = true;
  if (e.button === 0) {
    aim();
    game.fire();
  }
};
window.onmouseup = (e) => {
  if (e.button === 2) hold = false;
};
function aim() {
  let d = view.aim(mouse, hold && game.state === "flight" ? game.b : game.p);
  if (d.lengthSq()) game.aim.copy(d);
}
const hints = [
  "WASD move   ·   Aim with mouse   ·   Left click fires   ·   Space rolls   ·   Shift dashes   ·   Esc pauses",
  "Bank off walls or gold panels to break shields. Evade red sniper lines.",
  "Shoot drums to chain explosions. Hit heavy mechs from behind.",
  "Violet interceptors disable direct shots. Steer or ricochet to bypass.",
  "Steer or bank through a gap to strike the gold cores.",
];
let prevHud = -100;
function hud(g: Game) {
  let s = g.state,
    inside = g.p.distanceTo(g.b) < 4.8;
  const meter = (n: string, v: number, c: string) =>
    n +
    " " +
    Math.ceil(Math.max(0, v)) +
    '<meter style="--fill:' +
    c +
    '" max="100" value="' +
    v +
    '"></meter>';
  if (performance.now() - prevHud > 50) {
    prevHud = performance.now();
    el("power").innerHTML =
      "<strong>" +
      ("◆".repeat(g.power) + "◇".repeat(3 - g.power)) +
      "</strong> " +
      (g.power === 3 ? "Max power" : "Gem power") +
      "<span>" +
      (g.power
        ? (1 + g.power * 0.5).toFixed(1) +
          "× damage · " +
          g.powerTime.toFixed(1) +
          "s"
        : "Collect 3 green gems") +
      "</span>";
    let has = g.abilities.has(g.stage);
    el("mission").style.color =
      g.relay && g.deadline < 4 ? "#ff614d" : "#ff88c9";
    el("mission").innerHTML =
      g.finish || s === "locked"
        ? ""
        : g.relay
          ? g.objective +
            " · " +
            Math.ceil(g.deadline) +
            "s<span>" +
            (has ? "Stun machines" : "Unlock " + perks[g.stage]) +
            "</span>" +
            (g.deadline < 5 ? "Alarm imminent" : "")
          : g.stun > 0
            ? "Machines stunned<span>" + perkInfo[g.stage] + "</span>"
            : has
              ? "Unlocked · " + perks[g.stage]
              : "";
    el("bars").innerHTML =
      meter("Armor", g.hp, "white") +
      meter("Momentum", g.energy, "#ffb721") +
      meter("Focus", g.focus, "#62deff");
    el("stage").innerHTML =
      "<b>0" +
      (1 + g.stage) +
      " / 05</b> &nbsp; " +
      stages[g.stage] +
      "<strong>" +
      (g.enemies.length + g.remaining) +
      " hostiles</strong>";
    el("status").innerHTML =
      timer(g.time) +
      " &nbsp; " +
      String(g.score).padStart(6, "0") +
      "<strong><b>×" +
      g.combo +
      " &nbsp; " +
      (s === "ready" && g.buff ? "charged" : s) +
      "</b></strong>" +
      (g.cd <= 0 ? "Evade ready" : "Recharging");
    el("boss").innerHTML = g.boss
      ? meter(
          "The Bullet Eater   /   " + g.phase,
          (100 * g.boss.hp) / g.boss.max,
          "#ff4933",
        )
      : "";
  }
  el("message").textContent = g.finish
    ? "The Bullet Eater destroyed"
    : s === "return" && inside
      ? "Click to catch"
      : g.notice > 0
        ? g.banner
        : "";
  el("hint").textContent = g.finish
    ? "Sector secured"
    : s === "ground"
      ? "Run to the gold marker to retrieve your round"
      : s === "locked"
        ? "Round captured   /   Move to a blue generator"
        : s === "return"
          ? "Left click inside the ring for a perfect catch"
          : s === "flight"
            ? "Hold right mouse to steer   /   Left click to recall"
            : g.stage === 0 && g.clock > 12
              ? "Left click to fire   /   Space to roll   /   Shift to dash   /   Esc to pause"
              : hints[g.stage];
  ctx.save();
  if (g.hurt > 0 || g.flash > 0 || g.steering) {
    ctx.strokeStyle =
      g.hurt > 0 ? "#ff3422" : g.steering ? "#6fdfff" : "#ffb221";
    ctx.lineWidth = 9;
    ctx.strokeRect(0, 0, innerWidth, innerHeight);
  }
  let p = view.screen(g.p, 1),
    b = view.screen(g.b, 1);
  if (s !== "ready") {
    let a = b.clone().sub(p).angle();
    ctx.translate(p.x, p.y);
    ctx.rotate(a);
    ctx.fillStyle = "#ffd43a";
    ctx.beginPath();
    ctx.moveTo(41, 0);
    ctx.lineTo(31, -5);
    ctx.lineTo(31, 5);
    ctx.fill();
    ctx.resetTransform();
    if (s === "ground") {
      ctx.fillStyle = "#ffe182";
      ctx.textAlign = "center";
      ctx.font = "bold 13px Consolas";
      ctx.fillText("PICK UP", b.x, b.y - 31);
    }
  }
  ctx.translate(mouse.x, mouse.y);
  ctx.strokeStyle = "white";
  ctx.lineWidth = 1.6;
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.moveTo(10, 0);
    ctx.lineTo(15, 0);
  }
  ctx.stroke();
  ctx.restore();
}
function loop(t: number) {
  let dt = Math.min(0.06, Math.max(0, (t - last) / 1000));
  last = t;
  if (mode === "run") {
    let d = dir();
    for (let a = dt; a > 0 && mode === "run"; a -= 1 / 90) {
      aim();
      game.update(Math.min(1 / 90, a), d, hold);
    }
    if (mode === "run") {
      view.draw(game, dt);
      hud(game);
    }
  } else if (!poster.hidden && t - lastArt > 32) {
    art(t / 1000);
    lastArt = t;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
