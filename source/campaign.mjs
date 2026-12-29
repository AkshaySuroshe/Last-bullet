import { build } from "esbuild";
import assert from "node:assert/strict";
const result = await build({
  entryPoints: ["game.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
let seed = 75223;
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const { Game } = await import(
  "data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].contents).toString("base64")
);
const game = new Game();
let final = "",
  captured = false,
  released = false;
game.end = (s) => (final = s);
for (let level = 0; level < 5; level++) {
  final = "";
  game.start(level);
  for (let tick = 0; tick < 60 * 270 && !final; tick++) {
    let g = game;
    let target = g.enemies
      .slice()
      .sort((a, b) => a.p.distanceTo(g.p) - b.p.distanceTo(g.p))[0];
    let dir = g.p
      .clone()
      .set(-Math.sin(g.clock * 0.58), Math.cos(g.clock * 0.58))
      .multiplyScalar(10)
      .sub(g.p);
    let steer = false;
    if (g.state === "locked") {
      captured = true;
      dir
        .copy(
          g.props
            .filter((o) => o.k === 9)
            .sort((a, b) => a.p.distanceTo(g.p) - b.p.distanceTo(g.p))[0].p,
        )
        .sub(g.p);
    } else if (g.state === "ground") {
      dir.copy(g.b).sub(g.p);
      if (captured) released = true;
    } else if (g.state === "return") {
      if (g.p.distanceTo(g.b) < 3.7) g.fire();
    } else if (target && !g.finish) {
      if (g.state === "ready") {
        g.aim.copy(target.p).sub(g.p).normalize();
        if (target.k === 2) g.aim.copy(g.p).normalize();
        g.fire();
      } else {
        g.aim.copy(target.p).sub(g.b).normalize();
        steer =
          g.focus > 20 &&
          g.b.distanceTo(target.p) < 3.9 &&
          [6, 7].includes(target.k);
        if (target.k === 2 && g.bounce && g.focus > 0) steer = true;
        if (g.distance > (target.k === 2 ? 43 : 24) || g.energy < 25) g.fire();
      }
    } else if (g.state === "flight") g.fire();
    if (
      target &&
      target.wind > 0 &&
      target.wind < 0.21 &&
      target.p.distanceTo(g.p) < 3
    )
      g.evade(dir, true);
    g.update(1 / 60, dir, steer);
    assert(Number.isFinite(g.p.x + g.p.y + g.b.x + g.b.y));
  }
  console.log(
    level + 1,
    final,
    "hp",
    game.hp,
    "kills",
    game.kills,
    "duration",
    Math.round(game.time),
    "phase",
    game.phase,
  );
  if (!final)
    console.log(
      game.state,
      game.p,
      game.b,
      game.enemies.map((e) => [e.k, e.p.x, e.p.y]),
    );
  assert.equal(final, level === 4 ? "win" : "upgrade");
  game.mods[[2, 0, 3, 0, 5][level]]++;
}
assert(captured && released);
console.log("Boss capture, recovery and campaign passed");
const x = new Game();
for (let i = 0; i < 5; i++) {
  x.start(i);
  x.startRelay();
  assert.equal(x.gems.length, 3);
  for (let p of [...x.gems]) {
    x.p.copy(p);
    x.events(0.016, 0.016);
  }
  assert.equal(x.power, 3);
  assert.equal(x.powerTime, 7);
  x.events(7.1, 0.01);
  assert.equal(x.power, 0);
  x.bounce = 0;
  x.steering = false;
  if (i === 1 || i === 3) {
    x.contact(x.relay.clone(), x.relay.clone());
    assert(!x.abilities.has(i));
  }
  x.bounce = i === 1 ? 1 : 0;
  x.steering = i === 3;
  x.contact(x.relay.clone(), x.relay.clone());
  assert(x.abilities.has(i) && !x.relay && x.stun > 0);
  x.startRelay();
  const left = x.remaining;
  x.events(0.01, 16);
  assert(x.remaining > left && !x.relay);
}
assert.equal(x.abilities.size, 5);
assert.equal(new Game().abilities.size, 0);
console.log(
  "Gem stacks, expiration, five objectives, unlocks and penalties passed",
);
