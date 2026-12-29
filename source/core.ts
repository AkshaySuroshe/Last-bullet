import { Vector2 as V, MathUtils } from "three";
export { V };
export const clamp = MathUtils.clamp,
  unit = (a: number) => new V(Math.cos(a), Math.sin(a));
export class Core {
  p = new V();
  c = new V();
  b = new V();
  v = new V();
  aim = new V(1, 0);
  dash = new V();
  state = "ready";
  energy = 100;
  focus = 100;
  combo = 0;
  dodge = 0;
  cd = 0;
  slow = 0;
  recoil = 0;
  bounce = 0;
  buff = false;
  powered = false;
  steering = false;
  age = 0;
  distance = 0;
  mods = Array(9).fill(0);
  event = (s: string) => {};
  contact = (a: V, b: V) => {};
  fire() {
    if (this.state === "ready") {
      this.b.copy(this.p);
      this.v.copy(this.aim);
      this.state = "flight";
      this.energy = 100;
      this.bounce = this.age = this.distance = 0;
      this.powered = this.buff;
      this.buff = false;
      this.recoil = 0.2;
      this.event("fire");
    } else if (this.state === "flight") {
      if (this.distance < 2) return;
      this.state = "return";
      this.event("recall");
    } else if (this.state === "return") {
      if (this.b.distanceTo(this.p) < 4.8) {
        this.state = "ready";
        this.energy = 100;
        this.combo += 2 + this.mods[7] * 3;
        this.buff = true;
        this.slow = 0.38;
        this.event("perfect");
      } else {
        this.state = "flight";
        this.energy -= 12;
        this.event("early");
      }
    }
  }
  evade(d: V, roll: boolean) {
    if (this.cd > 0) return;
    this.dash
      .copy(d.lengthSq() ? d : this.aim)
      .normalize()
      .multiplyScalar(roll ? 18 : 32);
    this.dodge = roll ? 0.32 : 0.19;
    this.cd = roll ? 0.9 : 1.2;
    this.event("dash");
  }
  hit() {
    this.combo++;
    this.energy = Math.min(100, this.energy + 9 + this.mods[0] * 4);
    this.age = 0;
  }
  reflect(n: V) {
    this.v.addScaledVector(n, -2 * this.v.dot(n));
    this.energy -= 9 / (1 + this.mods[1]);
    this.bounce++;
    this.event("bank");
  }
  step(dt: number, d: V, hold: boolean) {
    this.slow -= dt;
    this.steering = hold && this.state === "flight" && this.focus > 0;
    this.focus = clamp(
      this.focus +
        dt * (this.steering ? -28 / (1 + 0.6 * this.mods[5]) : hold ? 0 : 19),
      0,
      100,
    );
    let t = dt * (this.slow > 0 ? 0.2 : this.steering ? 0.27 : 1);
    this.cd -= t;
    this.dodge -= t;
    this.recoil -= t;
    this.p
      .addScaledVector(
        this.dodge > 0 ? this.dash : d.clone().normalize().multiplyScalar(8),
        t,
      )
      .clampScalar(-17.4, 17.4);
    if (this.state === "ground" && this.p.distanceTo(this.b) < 1.45) {
      this.state = "ready";
      this.energy = 100;
      this.event("pickup");
    }
    if (this.state === "ready") this.b.copy(this.p);
    if (["flight", "return"].includes(this.state)) {
      let back = this.state === "return";
      if (this.steering) {
        let a = this.aim.angle() - this.v.angle(),
          r = t * (10 + this.mods[4] * 6);
        this.v.copy(
          unit(
            this.v.angle() + clamp(Math.atan2(Math.sin(a), Math.cos(a)), -r, r),
          ),
        );
      }
      this.age += t;
      this.energy -= t * (back ? 3 : 11 + Math.min(15, this.age * 6));
      let len =
        t *
        (back
          ? this.b.distanceTo(this.p) < 5.3
            ? 18
            : 31 + 9 * this.mods[6]
          : (24 + this.energy * 0.09) *
            (this.powered ? 1.3 : 1) *
            (this.distance < 24 ? 1 + 0.25 * this.mods[8] : 1));
      while (
        len > 0 &&
        this.energy > 0 &&
        this.state === (back ? "return" : "flight")
      ) {
        let a = this.b.clone(),
          h = Math.min(0.14, len);
        len -= h;
        this.distance += h;
        if (back) {
          if (this.p.distanceTo(this.b) < 0.45) {
            this.state = "flight";
            this.energy -= 18;
            this.event("miss");
            break;
          }
          this.v.subVectors(this.p, this.b).normalize();
        }
        this.b.addScaledVector(this.v, h);
        for (let k of ["x", "y"] as const)
          if (Math.abs(this.b[k]) >= 18) {
            this.b[k] = Math.sign(this.b[k]) * 17.999;
            this.reflect(k === "x" ? new V(1, 0) : new V(0, 1));
          }
        this.contact(a, this.b);
      }
      if (this.energy <= 0 && this.state !== "locked") {
        this.state = "ground";
        this.energy = this.combo = 0;
        this.event("drop");
      }
    }
    this.c.lerp(this.p.clone().lerp(this.b, 0.45), 1 - Math.exp(-dt * 8));
    return t;
  }
}
export function swept(a: V, b: V, p: V, r: number) {
  let d = b.clone().sub(a);
  return (
    a
      .clone()
      .addScaledVector(
        d,
        clamp(p.clone().sub(a).dot(d) / (d.lengthSq() || 1), 0, 1),
      )
      .distanceToSquared(p) <=
    r * r
  );
}
