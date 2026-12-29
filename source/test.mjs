import { Core, V, swept } from "./core.ts";
import assert from "node:assert/strict";
let g = new Core(),
  zero = new V(),
  run = (n, h = false) => {
    while (n--) g.step(1 / 120, zero, h);
  };
g.step(0.1, new V(1, 0), false);
assert(g.c.x > 0);
let targets = [4, 10, 15].map((x) => new V(x, 0));
g.contact = (a, b) =>
  (targets = targets.filter((p) => {
    if (swept(a, b, p, 0.4)) {
      g.hit();
      return false;
    }
    return true;
  }));
g.fire();
run(75);
assert.equal(g.combo, 3);
assert(g.v.x < 0);
g.aim.set(0, 1);
run(30, true);
assert(g.v.y > 0.3 && g.focus < 100);
g.fire();
while (g.b.distanceTo(g.p) > 4) run(1);
g.fire();
assert(g.buff && g.state === "ready");
g.fire();
run(800);
assert.equal(g.state, "ground");
g.p.copy(g.b);
run(1);
assert.equal(g.state, "ready");
g.aim.set(1, 0);
g.fire();
run(22);
g.fire();
run(36);
assert.equal(g.state, "flight");
assert(g.energy < 90);
assert.equal(swept(new V(-90, 1), new V(90, 1), new V(0, 1), 0.05), true);
assert.equal(swept(new V(-90, 1), new V(90, 1), new V(0, 0), 0.05), false);
console.log("Core tests passed");
