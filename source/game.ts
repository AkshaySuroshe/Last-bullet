import { Core, V, unit, swept } from "./core";
export const perks = [
  "Gem magnet",
  "Shield piercer",
  "Shock dash",
  "Interceptor jammer",
  "Boss shield bypass",
];
export const perkInfo = [
  "Pull nearby gems toward you",
  "Pierce shields from the front",
  "Dash or roll to shock nearby robots",
  "Interceptors cannot disable your round",
  "Pierce the rotating armor",
];
export const stages = [
  "The Awakening",
  "Ricochet Laboratory",
  "Machine Swarm",
  "The Interceptors",
  "The Last Stand",
];
export const upgrades = [
  "Tungsten core|+40% damage and more energy per hit",
  "Elastic shell|Reduce energy lost on rebounds",
  "Arc circuit|Chain lightning to nearby machines",
  "Blast tip|Deal splash damage on impact",
  "Vector drive|Turn faster while steering",
  "Deep focus|Extend control time by 60%",
  "Retractor|Increase recall speed by 9 m/s",
  "Hot hands|Perfect catches grant +3 extra combo",
  "Overdrive|Boost launch velocity by 25%",
];
export const gold = 0xffb324,
  red = 0xff3521,
  blue = 0x38deff,
  purple = 0xcd66ff;
export const colors = [
  red,
  0xff681c,
  blue,
  0xff2855,
  0xff941a,
  0xff4422,
  purple,
  red,
];
const random = Math.random;
class Body {
  hp: number;
  max: number;
  r: number;
  face = 0;
  cd = 1 + random();
  hit = 0;
  immune = 0;
  wind = 0;
  target = new V();
  walk = 0;
  dead = false;
  constructor(
    public p: V,
    public k: number,
  ) {
    this.r = [0.63, 0.51, 0.87, 0.68, 0.64, 1.25, 0.74, 3][k] || 0.8;
    this.hp = this.max = [1, 1, 2, 1, 1, 6, 2, 68][k] || 1;
  }
}
export class Game extends Core {
  gems: V[] = [];
  power = 0;
  powerTime = 0;
  collected = 0;
  relay?: V;
  deadline = 0;
  cycle = 0;
  nextRelay = 0;
  anchor = new V();
  abilities = new Set<number>();
  clears = 0;
  stun = 0;
  get objective() {
    return [
      "Shoot relay",
      "Bank shot required",
      "Hit moving relay",
      "Steer into relay",
      "Hit orbiting relay",
    ][this.stage];
  }
  // Each alarm starts a new route. Reject routes that cross solid objects.
  route() {
    this.gems = [];
    for (let j = 0; j < 24; j++) {
      let dir = unit(
        this.anchor.clone().sub(this.p).angle() +
          (Math.ceil(j / 2) * (j % 2 ? 1 : -1) * Math.PI) / 12,
      );
      let path = [2.6, 5.3, 8].map((d) =>
        this.p.clone().addScaledVector(dir, d),
      );
      if (
        path.every(
          (p) =>
            Math.max(Math.abs(p.x), Math.abs(p.y)) < 16.8 &&
            this.props.every((o) => o.dead || o.p.distanceTo(p) > 1.7) &&
            p.distanceTo(this.anchor) > 1.7,
        )
      ) {
        this.gems = path;
        return;
      }
    }
    this.gems = [-3, 0, 3].map((x) => new V(x, 5));
  }
  startRelay() {
    let side = (this.cycle + this.stage) % 2 ? 1 : -1;
    this.anchor.set(
      side * 12,
      [this.stage === 0 ? 3 : -1, 12, 0, -12][this.cycle % 4],
    );
    if (this.anchor.distanceTo(this.p) < 7) this.anchor.negate();
    this.relay = this.anchor.clone();
    this.deadline = [14, 15, 11, 12, 10][this.stage];
    this.route();
    this.sound("alarm");
    this.cycle++;
  }
  pulse() {
    if (!this.relay) return;
    if (
      (this.stage === 1 && !this.bounce) ||
      (this.stage === 3 && !this.steering)
    ) {
      if (this.banner !== this.objective || this.notice <= 0)
        this.say(this.objective);
      return;
    }
    let first = !this.abilities.has(this.stage);
    this.abilities.add(this.stage);
    this.clears++;
    this.score += 500;
    this.fx("ring", this.relay, 0xff3599, 10);
    this.fx("burst", this.relay, 0xff3599, 2);
    this.sound("relay");
    this.stun = 2.5;
    this.energy = this.focus = 100;
    this.say(
      first
        ? "Unlocked / " + perks[this.stage]
        : "Relay down / Machines stunned",
    );
    this.notice = 2.5;
    this.relay = undefined;
    this.nextRelay = 12;
  }
  events(dt: number, t: number) {
    this.powerTime = Math.max(0, this.powerTime - dt);
    if (!this.powerTime) this.power = 0;
    this.stun = Math.max(0, this.stun - t);
    for (let i = this.gems.length - 1; i >= 0; i--) {
      let p = this.gems[i];
      if (this.abilities.has(0) && p.distanceTo(this.p) < 3.3)
        p.lerp(this.p, Math.min(1, 9 * t));
      if (p.distanceTo(this.p) > 1.23) continue;
      this.gems.splice(i, 1);
      this.collected++;
      this.score += 75;
      this.power = Math.min(3, this.power + 1);
      this.powerTime = this.power === 3 ? 7 : 5;
      this.fx("burst", p, 0x29ffac, 0.7);
      this.fx("ring", this.p, 0x29ffac, this.power + 1);
      this.sound(this.power === 3 ? "perfect" : "gem");
      this.focus = 100;
      if (this.state !== "ground") this.energy = 100;
    }
    if (this.power === 3) {
      this.focus = 100;
      if (this.state !== "ground") this.energy = 100;
    }
    if (this.state === "locked") return;
    if (!this.relay) {
      this.nextRelay -= t;
      if (this.nextRelay <= 0) this.startRelay();
      return;
    }
    if (this.stage === 2)
      this.relay.y = this.anchor.y + 3 * Math.sin(this.clock * 1.45);
    if (this.stage === 4)
      this.relay.copy(this.anchor).addScaledVector(unit(this.clock * 1.6), 2.6);
    let last = Math.ceil(this.deadline);
    this.deadline -= t;
    if (this.deadline <= 0) {
      this.relay = undefined;
      this.nextRelay = 6;
      this.say("Alarm / Reinforcements incoming");
      this.sound("hurt");
      this.remaining += 2 + Math.floor(this.stage / 2);
      this.spawn = 0;
    } else if (last <= 5 && Math.ceil(this.deadline) < last)
      this.sound("alarm");
  }
  enemies: Body[] = [];
  props: Body[] = [];
  grid = new Map<number, Body[]>();
  hp = 100;
  stage = 0;
  time = 0;
  clock = 0;
  remaining = 0;
  spawn = 0;
  inv = 0;
  hurt = 0;
  walk = 0;
  phase = 1;
  boss?: Body;
  finish = 0;
  chain = 0;
  flash = 0;
  shake = 0;
  banner = "";
  notice = 0;
  catching = 0;
  freeze = 0;
  kills = 0;
  best = 0;
  banks = 0;
  catches = 0;
  environment = 0;
  damage = 0;
  score = 0;
  fx = (type: string, p: V, color: number, size: number, q?: V) => {};
  sound = (s: string) => {};
  end = (s: string) => {};
  constructor() {
    super();
    this.event = (s) => {
      this.sound(s);
      if (s === "fire") {
        this.fx("burst", this.p, gold, 0.6);
        this.shake = 0.09;
        this.chain = 3;
      }
      if (s === "bank") this.fx("burst", this.b, gold, 0.65);
      if (s === "perfect") {
        this.catches++;
        this.score += 200;
        this.best = Math.max(this.combo, this.best);
        this.chain = 6;
        this.focus = 100;
        this.say("Perfect catch   /   charged");
        this.flash = 0.3;
        this.catching = 0.5;
        this.fx("ring", this.p, gold, 5);
      }
      if (s === "drop") this.say("Round down   /   move to retrieve");
      if (s === "early") this.say("Too early");
      if (s === "miss") this.say("Missed catch");
      if (s === "pickup") this.say("Round recovered");
      if (s === "dash") {
        this.fx("ring", this.p, blue, this.abilities.has(2) ? 4 : 2);
        if (this.abilities.has(2))
          for (let e of this.enemies)
            if (!e.dead && e.k !== 7 && e.p.distanceTo(this.p) < 4)
              this.strike(e, 1, true);
      }
    };
    this.contact = (a, b) => {
      if (this.relay && swept(a, b, this.relay, 1.15)) this.pulse();
      for (let o of this.props) {
        if (o.dead || o.immune > 0) continue;
        if (b.distanceToSquared(o.p) > 5) continue;
        let k = o.k,
          n = unit(o.face),
          delta = b.clone().sub(o.p);
        if (k === 10 || k === 11) {
          if (
            this.state === "return" ||
            Math.abs(delta.dot(n)) > 0.23 ||
            Math.abs(delta.cross(n)) > 2 ||
            this.v.dot(n) * delta.dot(n) > 0
          )
            continue;
          this.reflect(n);
          o.immune = 0.15;
          continue;
        }
        if (!swept(a, b, o.p, o.r)) continue;
        o.immune = 0.25;
        if (k === 8 || k === 12) {
          o.dead = true;
          this.fx("burst", o.p, gold, 1.4);
          if (k === 8) this.blast(o.p, 4.8);
          else if (this.state === "flight") this.reflect(delta.normalize());
        }
        if (k === 9 && o.wind <= 0) {
          o.wind = 4;
          this.sound("zap");
          this.fx("ring", o.p, blue, 4);
        }
        if (k === 13) {
          this.energy = 100;
          this.powered = true;
          this.fx("burst", o.p, blue, 1);
        }
      }
      for (let e of this.grid.get(this.key(b)) || []) {
        if (e.dead || e.immune > 0 || !swept(a, b, e.p, e.r)) continue;
        e.immune = 0.23;
        let n = b.clone().sub(e.p).normalize(),
          front = n.dot(unit(e.face)),
          k = e.k;
        if (
          k === 6 &&
          !this.abilities.has(3) &&
          this.power !== 3 &&
          this.state === "flight" &&
          !this.steering &&
          !this.bounce &&
          !this.powered
        ) {
          this.energy = 0;
          this.fx("ring", b, purple, 2);
          break;
        }
        if (
          (k === 7 &&
            !this.abilities.has(4) &&
            (Math.cos(3 * (n.angle() - this.angle())) < 0.18 ||
              (!this.bounce &&
                !this.steering &&
                !this.powered &&
                this.state !== "return"))) ||
          (k === 2 && !this.abilities.has(1) && front > 0.05 && !this.bounce)
        ) {
          if (this.state === "flight") this.reflect(n);
          this.fx("burst", b, blue, 0.6);
          continue;
        }
        this.hit();
        this.chain = 3;
        this.best = Math.max(this.best, this.combo);
        let dmg =
          (1 + 0.4 * this.mods[0] + Math.min(2, this.combo * 0.16)) *
          (this.powered ? 2 : 1) *
          (1 + this.power * 0.5) *
          (k === 5 && front < -0.3 ? 3 : 1) *
          (k === 7 ? 2 : 1);
        this.strike(e, dmg, false);
        if (this.mods[2] || this.mods[3])
          for (let j of this.enemies)
            if (
              !j.dead &&
              j !== e &&
              j.k !== 7 &&
              j.p.distanceTo(b) < (this.mods[2] ? 3.8 : 2.4)
            ) {
              this.fx("line", b, this.mods[2] ? blue : gold, 1, j.p);
              this.strike(j, this.mods[2] + this.mods[3], false);
            }
        if (this.mods[3]) this.fx("ring", b, gold, 2.4);
      }
    };
  }
  angle() {
    return this.clock * (0.56 + 0.13 * this.phase);
  }
  say(s: string) {
    this.banner = s;
    this.notice = 1.65;
  }
  start(i: number) {
    this.buff = false;
    this.hurt =
      this.dodge =
      this.cd =
      this.slow =
      this.shake =
      this.flash =
      this.catching =
        0;
    this.stage = i;
    this.power = this.powerTime = this.cycle = this.stun = 0;
    this.gems = [];
    this.relay = undefined;
    this.nextRelay = i === 0 ? 2 : 0;
    this.enemies = [];
    this.props = [];
    this.boss = undefined;
    this.clock = this.spawn = this.finish = this.combo = this.notice = 0;
    this.remaining = [28, 39, 65, 54, 12][i];
    this.p.set(0, 3);
    this.c.copy(this.p);
    this.b.copy(this.p);
    this.state = "ready";
    this.hp = this.energy = this.focus = 100;
    this.inv = 2;
    this.phase = 1;
    const add = (x: number, y: number, k: number, f = 0) => {
      let o = new Body(new V(x, y), k);
      o.face = f;
      this.props.push(o);
    };
    let sign = random() < 0.5 ? 1 : -1;
    for (let s of [-1, 1]) {
      add(s * 11, s * 5 * sign, 9);
      add(s * 6, -s * 10 * sign, 13);
      add(s * 7, 0, 12);
      add(s * 13, -s * 9 * sign, 8);
      add(s * 5, s * 7 * sign, 8);
      if (i > 0) {
        add(s * 10, -s * 4 * sign, 10, sign * 0.65);
        add(s * 4, s * 12 * sign, 11);
      }
      if (i === 2)
        for (let h = 0; h < 4; h++) add(s * (7 + h * 2), s * 9 * sign, 8);
    }
    if (i === 4) {
      this.boss = new Body(new V(0, -7), 7);
      this.enemies.push(this.boss);
    }
  }
  key(p: V) {
    return Math.floor(p.x / 4) + 32 * Math.floor(p.y / 4);
  }
  strike(e: Body, d: number, env: boolean) {
    if (e.dead || (e.k === 7 && this.state === "locked")) return;
    e.hp -= d;
    e.hit = 0.15;
    this.sound("hit");
    this.fx("burst", e.p, colors[e.k], e.r);
    this.freeze = 0.024;
    this.shake = 0.1;
    if (e.k === 7) {
      if (env && e.hp <= 0) e.hp = 1;
      if (this.phase === 1 && e.hp < 46) {
        this.phase = 2;
        this.remaining += 8;
        this.say("Phase II   /   magnetic pull");
      }
      if (this.phase === 2 && e.hp < 21) {
        e.hp = 20;
        this.phase = 3;
        this.remaining += 6;
        this.state = "locked";
        this.b.copy(e.p);
        this.say("Captured   /   reach a blue generator");
        this.sound("drop");
      }
    }
    if (e.hp > 0) return;
    e.dead = true;
    this.kills++;
    this.score += Math.round(100 + 25 * this.combo + (env ? 100 : 0));
    if (env) this.environment++;
    else if (this.bounce) this.banks++;
    this.fx("ring", e.p, colors[e.k], e.r * 2);
    if (e.k === 4) this.blast(e.p, 4);
    if (e.k === 7) {
      this.finish = 2.8;
      this.slow = 3;
      this.remaining = 0;
      this.shake = 0.7;
      this.sound("boom");
    }
  }
  blast(p: V, r: number) {
    this.fx("ring", p, gold, r);
    this.fx("burst", p, red, 3);
    this.sound("boom");
    this.shake = 0.4;
    if (this.p.distanceTo(p) < r * 0.8) this.wound(13);
    for (let o of this.props)
      if (!o.dead && o.k === 8 && p.distanceTo(o.p) < r) {
        o.dead = true;
        this.blast(o.p, r);
      }
    for (let e of this.enemies)
      if (p.distanceTo(e.p) < r + e.r) this.strike(e, 5, true);
  }
  wound(d: number) {
    if (this.inv > 0 || this.dodge > 0 || this.finish) return;
    this.hp -= d;
    this.damage += d;
    this.inv = 1;
    this.hurt = 0.4;
    this.shake = 0.32;
    this.sound("hurt");
    this.combo = 0;
  }

  update(dt: number, dir: V, hold: boolean) {
    this.time += dt;
    this.notice -= dt;
    this.flash -= dt;
    this.shake = Math.max(0, this.shake - dt * 2);
    this.freeze -= dt;
    if (this.finish > 0) {
      this.finish -= dt;
      if (random() < 0.3)
        this.fx(
          "burst",
          this.boss!.p.clone().addScaledVector(unit(random() * 7), 2),
          gold,
          2,
        );
      if (this.finish <= 0) this.end("win");
      return;
    }
    if (this.freeze > 0) return;
    this.grid.clear();
    for (let e of this.enemies)
      for (let x = -1; x <= 1; x++)
        for (let y = -1; y <= 1; y++) {
          let k = this.key(e.p) + x + 32 * y;
          if (!this.grid.has(k)) this.grid.set(k, []);
          this.grid.get(k)!.push(e);
        }
    let t = this.step(dt, dir, hold);
    if (this.finish) return;
    this.walk += dir.lengthSq() ? t * 14 : 0;
    this.clock += t;
    this.events(dt, t);
    if (this.power >= 2) this.cd -= 0.6 * t;
    this.spawn -= t;
    this.inv -= t;
    this.hurt -= t;
    this.chain -= t;
    this.catching -= t;
    if (this.chain < 0) this.combo = 0;
    if (this.spawn <= 0 && this.remaining > 0 && this.enemies.length < 28) {
      let count = Math.min(
          this.remaining,
          this.clock < 1 ? 3 : [2, 3, 6, 4, 2][this.stage],
        ),
        ang = random() * 6.28;
      this.spawn =
        [4.2, 4.5, 4.6, 4.5, 6][this.stage] +
        (this.stage === 0 && this.clock < 1 ? 4 : 0);
      for (let i = 0; i < count; i++) {
        let v = unit(ang + i * 0.19);
        v.multiplyScalar(17 / Math.max(Math.abs(v.x), Math.abs(v.y)));
        if (v.distanceTo(this.p) < 9) v.negate();
        let pool = [
          [0, 0, 1],
          [0, 2, 2, 3, 0],
          [1, 1, 1, 4, 0, 5],
          [6, 6, 0, 1, 3, 5, 4],
          [0, 1, 4],
        ][this.stage];
        this.enemies.push(
          new Body(v, pool[Math.floor(random() * pool.length)]),
        );
        this.remaining--;
      }
    }
    for (let o of this.props) {
      if (o.dead) continue;
      o.immune -= t;
      o.wind -= t;
      if (o.k === 11) o.face += t * 1.2;
      if (o.k === 10)
        o.p.x = Math.sign(o.p.x) * (10 + 2 * Math.sin(this.clock));
      if (o.k === 9) {
        if (this.state === "locked" && o.p.distanceTo(this.p) < 2.3) {
          this.state = "ground";
          this.b.copy(o.p);
          o.wind = 4;
          this.say("Containment broken   /   retrieve round");
        }
        if (o.wind > 0)
          for (let e of this.enemies)
            if (!e.dead && e.p.distanceTo(o.p) < 4 && e.hit <= 0) {
              this.fx("line", o.p, blue, 1, e.p);
              this.strike(e, 1, true);
            }
      }
      if (o.k === 12 || o.k === 8) this.push(this.p, o.p, 1.35);
    }
    for (let e of this.enemies) {
      if (e.dead) continue;
      e.hit -= t;
      e.immune -= t;
      if (this.stun > 0 && e.k !== 7) continue;
      e.cd -= t;
      let k = e.k,
        boss = k === 7,
        dist = e.p.distanceTo(this.p),
        aim = this.p.clone().sub(e.p).normalize();
      if (k === 6 && this.state === "flight" && e.p.distanceTo(this.b) < 10)
        aim.subVectors(this.b, e.p).normalize();
      if (boss && this.state === "locked") this.b.copy(e.p);
      if (
        boss &&
        this.phase === 2 &&
        this.state === "flight" &&
        this.b.distanceTo(e.p) < 10 &&
        !this.steering
      )
        this.v.lerp(e.p.clone().sub(this.b).normalize(), t * 2).normalize();
      if (e.wind > 0) {
        e.wind -= t;
        if (e.wind <= 0) {
          if (k === 3 || (boss && e.target.distanceTo(e.p) > 6)) {
            this.fx("line", e.p, red, 2, e.target);
            this.sound("zap");
            if (swept(e.p, e.target, this.p, boss ? 1.15 : 0.75))
              this.wound(boss ? 20 : 14);
          } else if (k === 4) {
            e.dead = true;
            this.blast(e.p, 4);
          } else {
            let r = boss ? 6 : k === 5 ? 3.7 : 2.1;
            this.fx("ring", e.p, red, r);
            if (dist < r) this.wound(boss ? 22 : k === 5 ? 18 : 9);
          }
          e.cd = boss ? 1.65 - 0.35 * this.phase : k === 3 ? 3 : 1.1;
        }
      } else {
        e.face = aim.angle();
        if (
          e.cd <= 0 &&
          (boss || dist < (k === 3 ? 18 : k === 5 ? 3 : k === 4 ? 2.5 : 1.6))
        ) {
          e.wind =
            k === 3
              ? 1.3
              : boss
                ? 0.95
                : k === 5
                  ? 0.85
                  : k === 4
                    ? 0.65
                    : 0.32;
          e.target.copy(this.p);
        } else if (dist > (boss ? 4 : k === 3 ? 10 : 1)) {
          let speed = [3.25, 4.7, 2, 2, 3.7, 1.55, 3.5, 1.4][k];
          e.walk += t * speed * 3;
          e.p.addScaledVector(
            aim,
            t *
              speed *
              (e.hit > 0 ? -0.6 : k === 1 ? 1 + 0.28 * Math.sin(e.walk) : 1),
          );
        }
      }
      if (!boss) {
        for (let j of this.grid.get(this.key(e.p)) || [])
          if (e !== j) this.push(e.p, j.p, e.r + j.r, 0.28);
        for (let o of this.props)
          if (!o.dead && o.k === 12) this.push(e.p, o.p, e.r + 0.75);
      }
      e.p.clampScalar(boss ? -14 : -17.5, boss ? 14 : 17.5);
      this.push(this.p, e.p, e.r + 0.45, 0.45);
    }
    this.p.clampScalar(-17.4, 17.4);
    this.enemies = this.enemies.filter((e) => !e.dead);
    if (this.hp <= 0 && !this.finish) this.end("loss");
    else if (!this.enemies.length && !this.remaining && !this.finish)
      this.end("upgrade");
  }
  push(p: V, q: V, r: number, f = 1) {
    let d = p.distanceTo(q);
    if (d < r && d > 0) p.addScaledVector(p.clone().sub(q), ((r - d) * f) / d);
  }
}
