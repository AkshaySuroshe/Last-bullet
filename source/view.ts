import * as T from "three";
import { Game, red, gold, blue, colors, purple } from "./game";
import { V, unit, clamp } from "./core";
const tau = Math.PI * 2,
  random = Math.random,
  steel = 0x617181,
  dark = 0x202932,
  ivory = 0xd7e4e6;
function vapor() {
  const c = document.createElement("canvas");
  c.width = c.height = 200;
  const p = c.getContext("2d")!;
  for (let i = 0; i < 110; i++) {
    let x = 50 + random() * 100,
      y = 50 + random() * 100,
      r = random() * 39 + 5;
    let f = p.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, "#8597ac26");
    f.addColorStop(1, "#a0b0c000");
    p.fillStyle = f;
    p.fillRect(0, 0, 200, 200);
  }
  return c;
}
function floor() {
  let c = document.createElement("canvas");
  c.width = c.height = 2048;
  let p = c.getContext("2d")!;
  p.fillStyle = "#12191e";
  p.fillRect(0, 0, 2048, 2048);
  for (let x = 0; x < 2048; x += 128)
    for (let y = 0; y < 2048; y += 128) {
      let v = 37 + random() * 9;
      p.fillStyle = "rgb(" + v + "," + (v + 9) + "," + (v + 16) + ")";
      p.fillRect(x + 2, y + 2, 125, 125);
      p.strokeStyle = "#8697a350";
      p.strokeRect(x + 4, y + 4, 121, 121);
      for (let a of [10, 118])
        for (let b of [10, 118]) {
          p.fillStyle = "#151c21";
          p.fillRect(x + a, y + b, 4, 4);
        }
      if (random() < 0.18)
        for (let j = 0; j < 8; j++) p.fillRect(x + 32, y + 32 + j * 8, 64, 4);
    }
  p.translate(1024, 1024);
  for (let r of [370, 385, 680, 950]) {
    p.lineWidth = 4;
    p.strokeStyle = "#98b7be50";
    p.beginPath();
    p.arc(0, 0, r, 0, tau);
    p.stroke();
  }
  for (let i = 0; i < 4; i++) {
    p.rotate(Math.PI / 2);
    p.fillStyle = "#141c23";
    p.fillRect(-1024, -881, 2048, 54);
    p.fillStyle = "#4b555e";
    for (let j = -1024; j < 1024; j += 13) p.fillRect(j, -877, 7, 46);
    p.fillStyle = "#df9c36a0";
    p.fillRect(-805, -805, 1610, 4);
    for (let j = -165; j <= 165; j += 26) {
      p.save();
      p.translate(j, -939);
      p.transform(1, 0, -0.6, 1, 0, 0);
      p.fillRect(0, 0, 14, 41);
      p.restore();
    }
    p.fillStyle = "#adbec64d";
    p.font = "bold 62px Arial";
    p.fillText("0" + (i + 1), -36, -707);
  }
  p.font = "900 180px Arial";
  p.fillStyle = "#82959c45";
  p.fillText("LB", -122, 62);
  for (let i = 0; i < 15000; i++) {
    p.fillStyle = random() > 0.5 ? "#080b1028" : "#ffffff11";
    p.fillRect(
      random() * 2048 - 1024,
      random() * 2048 - 1024,
      random() * 12,
      random() * 2,
    );
  }
  let map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export class View {
  smoke = vapor();
  scene = new T.Scene();
  cam = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 150);
  renderer: T.WebGLRenderer;
  dummy = new T.Object3D();
  color = new T.Color();
  batches: T.InstancedMesh[] = [];
  light = new T.PointLight(gold, 20, 6);
  particles = Array.from({ length: 450 }, () => ({
    life: 0,
    max: 0,
    p: new V(),
    q: new V(),
    v: new V(),
    type: "",
    color: 0,
    size: 0,
  }));
  index = 0;
  trail: V[] = [];
  quality = 1;
  zoom = 38;
  w = 0;
  h = 0;
  constructor(
    canvas: HTMLCanvasElement,
    public hud: CanvasRenderingContext2D,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.scene.background = new T.Color(0x080b11);
    let sun = new T.DirectionalLight(0xffebcf, 2.45);
    sun.position.set(-8, 14, 5);
    let rim = new T.DirectionalLight(0x699fff, 2);
    rim.position.set(8, 6, -12);
    this.scene.add(
      sun,
      rim,
      new T.HemisphereLight(0xc9deff, 0x4c4543, 1.28),
      this.light,
    );
    let plane = new T.Mesh(
      new T.PlaneGeometry(36, 36),
      new T.MeshStandardMaterial({
        map: floor(),
        roughness: 0.68,
        metalness: 0.32,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    this.scene.add(plane);
    let mat = new T.MeshStandardMaterial({ metalness: 0.45, roughness: 0.45 }),
      lit = new T.MeshBasicMaterial(),
      shadow = new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      });
    for (let [i, geo] of [
      new T.BoxGeometry(),
      new T.CylinderGeometry(0.5, 0.5, 1, 12),
      new T.SphereGeometry(0.5, 12, 8),
      new T.BoxGeometry(),
      new T.CylinderGeometry(0.5, 0.5, 1, 16),
      new T.CylinderGeometry(0.5, 0.5, 1, 16),
      new T.TorusGeometry(0.5, 0.012, 4, 48),
    ].entries()) {
      let batch = new T.InstancedMesh(
        geo,
        i === 5 ? shadow : i >= 3 ? lit : mat,
        i === 0 ? 2600 : 800,
      );
      batch.frustumCulled = false;
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.batches.push(batch);
      this.scene.add(batch);
    }
  }
  resize(q: number) {
    this.quality = q;
    this.w = innerWidth;
    this.h = innerHeight;
    this.renderer.setPixelRatio(
      [0.72, 1, Math.min(devicePixelRatio * 1.25, 1.6)][q],
    );
    this.renderer.setSize(this.w, this.h, false);
    this.hud.canvas.width = this.w;
    this.hud.canvas.height = this.h;
  }
  mesh(
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    a = 0,
    r = 0,
  ) {
    let b = this.batches[i],
      o = this.dummy;
    if (b.count >= b.instanceMatrix.count) return;
    o.position.set(x, y, z);
    o.rotation.set(i === 6 ? Math.PI / 2 : 0, -a, r, "YXZ");
    o.scale.set(w, h, d);
    o.updateMatrix();
    b.setMatrixAt(b.count, o.matrix);
    b.setColorAt(b.count++, this.color.setHex(c));
  }
  ring(p: V, r: number, c: number, h = 0.07) {
    this.mesh(6, p.x, h, p.y, 2 * r, 2 * r, 0.9, c);
  }
  line(p: V, q: V, c: number, w = 0.05, h = 0.15) {
    let a = q.clone().sub(p);
    this.mesh(
      3,
      (p.x + q.x) / 2,
      h,
      (p.y + q.y) / 2,
      a.length(),
      w,
      w,
      c,
      a.angle(),
    );
  }
  fx = (type: string, p: V, color: number, size: number, q?: V) => {
    for (
      let i = 0;
      i < (type === "burst" ? (7 + this.quality * 6) * size : 1);
      i++
    ) {
      let f = this.particles[this.index++ % this.particles.length];
      f.type = type;
      f.p.copy(p);
      f.q.copy(q || p);
      f.color = color;
      f.size = size;
      f.life = f.max =
        type === "line"
          ? 0.16
          : type === "ring"
            ? 0.38
            : 0.24 + random() * 0.52;
      f.v.copy(unit(random() * tau)).multiplyScalar(2 + random() * 6);
    }
  };
  screen(p: V, y = 0) {
    let v = new T.Vector3(p.x, y, p.y).project(this.cam);
    return new V(((1 + v.x) * this.w) / 2, ((1 - v.y) * this.h) / 2);
  }
  aim(mouse: V, p: V) {
    let a = mouse.clone().sub(this.screen(p, 0.86));
    a.y /= 0.832;
    return a.normalize();
  }
  draw(g: Game, dt: number) {
    let { cam, hud: ctx, w, h } = this;
    const ratio = w / h;
    let span = Math.max(
      37.8,
      42 / ratio,
      Math.abs(g.p.y - g.b.y) * 1.1 + 9,
      (Math.abs(g.p.x - g.b.x) * 1.2 + 9) / ratio,
    );
    this.zoom += (span - this.zoom) * (1 - Math.exp(-dt * 6));
    let z =
      Math.max(this.zoom, span - 2) *
      (g.finish ? 0.56 + (0.44 * g.finish) / 2.8 : 1);
    cam.top = z / 2;
    cam.bottom = -z / 2;
    cam.right = (z * ratio) / 2;
    cam.left = -cam.right;
    cam.updateProjectionMatrix();
    let c = g.finish ? g.boss!.p : g.c;
    let x = clamp(
        c.x,
        -Math.max(0, 21 - cam.right),
        Math.max(0, 21 - cam.right),
      ),
      y =
        clamp(c.y, -Math.max(0, 19.6 - z * 0.5), Math.max(0, 19.6 - z * 0.5)) -
        0.85;
    if (g.finish) {
      let m = 1 - g.finish / 2.8;
      x += (c.x - x) * m;
      y += (c.y - y) * m;
    }
    cam.position.set(
      x + g.shake * (random() - 0.5),
      60,
      y + 40 + g.shake * (random() - 0.5),
    );
    cam.lookAt(x, 0, y);
    cam.updateMatrixWorld();
    ctx.clearRect(0, 0, w, h);
    for (let b of this.batches) b.count = 0;
    const glow = (
      p: V,
      height: number,
      r: number,
      color: number,
      alpha = 0.48,
    ) => {
      let s = this.screen(p, height),
        l = (r * h) / z,
        grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, l);
      grad.addColorStop(0, "#" + color.toString(16).padStart(6, "0"));
      grad.addColorStop(1, "transparent");
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.fillRect(s.x - l, s.y - l, 2 * l, 2 * l);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };
    const parts = (p: V, a: number, scale = 1, roll = 0) => {
      let co = Math.cos(a) * scale,
        si = Math.sin(a) * scale;
      return (
        i: number,
        u: number,
        h: number,
        v: number,
        w: number,
        b: number,
        d: number,
        color: number,
        r = 0,
      ) => {
        if (roll) {
          let t = u * Math.cos(roll) - (h - 0.9) * Math.sin(roll);
          h = 0.9 + u * Math.sin(roll) + (h - 0.9) * Math.cos(roll);
          u = t;
        }
        this.mesh(
          i,
          p.x + co * u - si * v,
          h * scale,
          p.y + si * u + co * v,
          w * scale,
          b * scale,
          d * scale,
          color,
          a,
          r + roll,
        );
      };
    };
    for (let i = 0; i < 4; i++) {
      let angle = (i * tau) / 4,
        part = parts(unit(angle).multiplyScalar(18.55), angle);
      for (let j = -9; j <= 9; j++) {
        let v = j * 2,
          ht = i === 1 ? 0.65 : 1.35 + 0.3 * Math.sin(j * 16);
        part(0, 0, ht / 2, v, 1, ht, 1.92, steel);
        part(0, 0.3, ht, v, 1.26, 0.25, 1.73, dark);
        part(0, -0.59, 0.32, v, 0.24, 0.68, 1.8, dark);
        part(3, -0.62, 0.7, v, 0.09, 0.08, 1.6, j % 4 === 0 ? red : 0x896233);
        if (j % 4 === 0) {
          part(0, 0.1, 1, v, 1.8, 2, 0.82, dark);
          part(3, -0.4, 2.05, v, 0.35, 0.17, 0.66, red);
          glow(
            unit(angle)
              .multiplyScalar(18)
              .addScaledVector(unit(angle + tau / 4), v),
            1.6,
            3.9,
            red,
            0.6,
          );
        } else if (this.quality) {
          part(1, 1.3, 0.4, v, 1.1, 1, 1.1, steel);
          part(0, 2.5, 0.25, v, 1.4, 0.6, 1.85, dark);
          for (let s of [1, 2, 3])
            part(0, 1.4, 0.93, v - 0.88 + s * 0.41, 2, 0.13, 0.17, dark);
        }
      }
    }
    const accent = [0xff792d, blue, 0xff391c, purple, gold][g.stage];
    for (let i = 0; i < 4; i++) {
      let strip = parts(
        unit((i * tau) / 4).multiplyScalar(15.17),
        (i * tau) / 4,
      );
      for (let j = -2; j <= 2; j++)
        strip(3, 0, 0.034, j * 6, 0.064, 0.04, 1.7, accent);
    }
    if (g.stage === 1 || g.stage === 3) {
      for (let o of g.props) if (o.k === 11) this.ring(o.p, 2.16, accent);
    }
    if (g.stage === 4) {
      for (let j = 0; j < 32; j++) {
        let a = (j * tau) / 32,
          marker = parts(unit(a).multiplyScalar(11.6), a);
        marker(3, 0, 0.06, 0, 0.28, 0.04, 0.094, 0xb9792b);
      }
    }
    for (let s of [-1, 1]) {
      // Utility trenches, extraction fans and shielded conduits outside the deck.
      let side = parts(new V(s * 24, 0), s === 1 ? 0 : Math.PI);
      side(0, 1, -1.75, 0, 9, 0.55, 44, 0x111922);
      for (let j = -3; j <= 3; j++) {
        let p = new V(24 * s, j * 6);
        if ((j + g.stage) % 2 === 0) {
          side(1, 0, -0.8, j * 6, 5, 1, 5, steel);
          side(1, 0, -0.26, j * 6, 4.63, 0.2, 4.63, 0x090f17);
          for (let n = 0; n < 9; n++) {
            let fan = parts(p, g.clock * s * 0.91 + (n * tau) / 9);
            fan(0, 1.26, 0.09, 0, 1.68, 0.16, 0.46, 0x39444e, 0.12);
          }
          side(1, 0, 0.21, j * 6, 1.38, 0.5, 1.38, dark);
          this.ring(p, 0.79, accent, 0.48);
        } else {
          for (let n = 0; n < 6; n++) {
            side(
              0,
              -2 + n * 0.76,
              -0.62,
              j * 6,
              0.55,
              1,
              5.2,
              n === 1 ? 0x674633 : dark,
            );
            for (let a of [-1, 1])
              side(
                0,
                -2 + n * 0.76,
                -0.41,
                j * 6 + a * 1.86,
                0.64,
                0.7,
                0.32,
                steel,
              );
          }
        }
        side(3, -2.89, 0.42, j * 6, 0.1, 0.12, 2.7, accent);
        glow(new V(21 * s, j * 6), 0.5, 2.6, accent, 0.28);
      }
      for (let j = -6; j <= 6; j++) {
        let u = parts(new V(j * 3, s * 21), (s * Math.PI) / 2);
        u(0, 0, -0.45, 0, 2.6, 1, 2.87, dark);
        for (let n = 0; n < 5; n++)
          u(0, -0.92 + n * 0.46, 0.2, 0, 0.19, 0.33, 2.4, 0x424e59);
        if ((j + g.stage) % 3 === 0) u(3, -0.43, 0.44, 0, 0.09, 0.1, 2, accent);
      }
      if (this.quality)
        for (let j = 0; j < 10; j++) {
          let cycle = (g.time * 0.11 + j * 0.379) % 1;
          let screen = this.screen(
            new V(
              s * (20 + cycle * 6),
              -19 + ((j * 7) % 38) + Math.sin(j + cycle * 4) * 2,
            ),
            cycle * 2,
          );
          let size = ((7 + cycle * 8) * h) / z;
          ctx.globalAlpha = 0.44 * Math.sin(cycle * Math.PI);
          ctx.drawImage(
            this.smoke,
            screen.x - size / 2,
            screen.y - size / 2,
            size,
            size,
          );
        }
      ctx.globalAlpha = 1;
    }
    for (let o of g.props) {
      if (o.dead) continue;
      let { p, k } = o,
        part = parts(p, o.face);
      part(5, 0, 0.025, 0, 2, 0.03, 2, 0);
      if (k === 8) {
        part(1, 0, 0.7, 0, 1, 1.4, 1, 0xc6331d);
        for (let a of [0.17, 1.18, 1.42])
          part(1, 0, a, 0, 1.09, 0.13, 1.09, dark);
        part(4, 0, 1.52, 0, 0.58, 0.04, 0.58, red);
        glow(p, 1.5, 1.4, red);
      } else if (k === 9) {
        part(1, 0, 0.46, 0, 1.8, 0.9, 1.8, dark);
        for (let j = 0; j < 4; j++)
          (part(1, 0, 1 + j * 0.21, 0, 1.35, 0.2, 1.35, steel),
            part(4, 0, 1.1 + j * 0.21, 0, 1.26, 0.07, 1.26, blue));
        if (o.wind > 0) {
          for (let i = 0; i < 5; i++) {
            let a = (i * tau) / 5 + g.clock * 4;
            let start = p.clone().addScaledVector(unit(a), 0.6);
            for (let j = 1; j <= 4; j++) {
              let q = p
                .clone()
                .addScaledVector(
                  unit(a + Math.sin(j * 7 + g.time * 24) * 0.14),
                  j,
                );
              this.line(start, q, blue, 0.055, 0.45);
              start = q;
            }
          }
        }
        part(4, 0, 1.81, 0, 0.7, 0.13, 0.7, blue);
        this.ring(p, o.wind > 0 ? 4 : 1.15, blue);
        glow(p, 1.6, 2, blue);
        if (g.state === "locked")
          this.ring(p, 2 + 0.3 * Math.sin(g.time * 6), blue);
      } else if (k === 12) {
        part(0, 0, 0.72, 0, 1.65, 1.44, 1.65, 0x84653a);
        for (let s of [-1, 1])
          part(0, s * 0.55, 0.76, 0, 0.18, 1.54, 1.72, dark);
        part(0, 0, 1.46, 0, 1.76, 0.1, 0.22, dark);
      } else if (k === 13) {
        this.ring(p, 1, purple);
        part(1, 0, 0.08, 0, 1.85, 0.13, 1.85, dark);
        for (let a of [-0.4, 0, 0.4]) part(3, a, 0.2, 0, 0.19, 0.1, 1, purple);
        glow(p, 0.25, 1.3, purple);
      } else {
        part(0, 0, 0.68, 0, 0.43, 1.36, 4, steel);
        part(3, 0, 1.39, 0, 0.21, 0.09, 3.9, gold);
        part(1, 0, 0.75, 0, 0.85, 1.6, 0.85, dark);
      }
    }

    const mint = 0x39ffaf;
    if (g.power) {
      this.ring(g.p, 1.14, mint, 0.19);
      if (g.power === 3) {
        glow(g.p, 1, 2.15, mint, 0.36);
        this.ring(g.p, 1.37 + 0.14 * Math.sin(g.time * 7), mint, 0.45);
      }
    }
    for (const gem of g.gems) {
      let y = 1 + 0.2 * Math.sin(g.time * 4 + gem.x);
      this.ring(gem, 0.56, mint);
      glow(gem, y, 1.55, mint, 0.45);
      let s = this.screen(gem, y),
        d = (h / z) * 0.62;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(d, d);
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.lineTo(0.73, 0);
      ctx.lineTo(0, 1);
      ctx.lineTo(-0.73, 0);
      ctx.closePath();
      ctx.fillStyle = "#22ff9d";
      ctx.fill();
      ctx.strokeStyle = "#caffef";
      ctx.lineWidth = 0.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -0.94);
      ctx.lineTo(-0.63, 0);
      ctx.lineTo(0.16, 0);
      ctx.fillStyle = "#eaffff";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0.94);
      ctx.lineTo(0.62, 0);
      ctx.lineTo(-0.62, 0);
      ctx.fillStyle = "#058162";
      ctx.fill();
      ctx.restore();
    }
    if (g.relay && g.state !== "locked") {
      let r = g.relay,
        shade = g.deadline < 4 ? red : 0xff3599;
      let disk = parts(r, g.time);
      disk(1, 0, 0.38, 0, 2, 0.76, 2, dark);
      disk(4, 0, 0.84, 0, 1.72, 0.18, 1.72, shade);
      disk(1, 0, 0.99, 0, 1.15, 0.19, 1.15, dark);
      disk(4, 0, 1.13, 0, 0.6, 0.16, 0.6, 0xffffff);
      glow(r, 0.91, 2.3, shade, 0.52);
      let loc = this.screen(r, 0.9),
        d = (h / z) * (1.29 + 0.12 * Math.sin(g.time * 6));
      ctx.save();
      ctx.translate(loc.x, loc.y);
      ctx.strokeStyle = g.deadline < 4 ? "#ff5035" : "#ff72bc";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        ctx.rotate(tau / 4);
        ctx.moveTo(d * 0.55, d);
        ctx.lineTo(d, d);
        ctx.lineTo(d, d * 0.55);
      }
      ctx.stroke();
      ctx.fillStyle = "#0a0c14e4";
      ctx.fillRect(-31, -d - 23, 62, 19);
      ctx.textAlign = "center";
      ctx.font = "bold 14px Consolas";
      ctx.fillStyle = "#fff";
      ctx.fillText(g.deadline.toFixed(1) + "s", 0, -d - 9);
      ctx.restore();
    }
    for (let e of g.enemies) {
      if (g.stun > 0 && e.k !== 7) this.ring(e.p, e.r, blue, e.r * 2.6);
      let { p, k, r, wind, face } = e,
        color = colors[k],
        armor =
          e.hit > 0
            ? ivory
            : [
                0x946052,
                steel,
                0x48637d,
                0xaa3140,
                0xdb5424,
                0x87534a,
                0x8648a7,
                dark,
              ][k];
      let step = Math.sin(e.walk),
        part = parts(
          p,
          face,
          r / 0.7,
          e.hit > 0 ? -0.3 : k === 4 ? wind * 0.4 : k === 0 ? -0.55 * wind : 0,
        );
      if (k === 5 || k === 6 || k === 2) {
        let at = this.screen(p, r * 2.65);
        ctx.fillStyle = "#12161a";
        ctx.fillRect(at.x - 16, at.y - 6, 32, 4);
        ctx.fillStyle = "#ff6943";
        ctx.fillRect(at.x - 16, at.y - 6, (32 * e.hp) / e.max, 3);
      }
      this.mesh(5, p.x, 0.026, p.y, r * 2.4, 0.03, r * 2.4, 0);
      if (wind > 0) {
        if (k === 3 || (k === 7 && e.target.distanceTo(p) > 6))
          this.line(p, e.target, red, 0.055, 0.68);
        else this.ring(p, k === 7 ? 6 : k === 5 ? 3.7 : k === 4 ? 4 : 2.1, red);
        glow(p, r * 2, 2, red, 0.7);
      }
      if (k === 7) {
        let body = parts(p, g.angle());
        body(1, 0, 1, 0, 5, 2, 5, dark);
        body(1, 0, 2, 0, 3.9, 0.66, 3.9, steel);
        body(1, 0, 2.4, 0, 3.3, 0.58, 3.3, dark);
        body(4, 0, 2.7, 0, 1.9, 0.25, 1.9, red);
        body(1, 0, 2.9, 0, 1.23, 0.25, 1.23, dark);
        glow(p, 3, 3, red);
        for (let j = 0; j < 12; j++) {
          let a = g.angle() + (j * tau) / 12,
            b = parts(p, a);
          b(0, 1.5, 2.78, 0, 0.77, 0.44, 0.38, steel);
          if (j % 4 === 0) {
            b(4, 2.84, 2.5, 0, 0.88, 0.37, 0.88, gold);
            glow(p.clone().addScaledVector(unit(a), 2.84), 2.7, 1.2, gold);
          } else {
            b(0, 2.98, 1.43, 0, 0.63, 2, 1.49, steel);
            b(3, 3, 2.49, 0, 0.4, 0.13, 1.42, blue);
          }
          if (j % 2 === 0) {
            let leg = parts(p, (j * tau) / 12 + 0.15);
            leg(0, 2.7, 0.5, 0, 2.4, 0.79, 0.68, armor, 0.24 * step);
            leg(0, 3.74, 0.6, 0, 0.85, 1.2, 0.95, steel);
          }
        }
      } else {
        let h =
          k === 1
            ? 0.61
            : k === 6
              ? 1.42 + 0.2 * Math.sin(e.walk)
              : 1 + 0.08 * step;
        if (k === 1 || k === 4) {
          part(2, 0, h, 0, 1.48, 1.05, 1.18, armor);
          for (let s of [-1, 1])
            for (let m of [-1, 1]) {
              part(
                0,
                s * 0.45,
                h * 0.68,
                m * 0.67,
                0.34,
                h,
                0.32,
                dark,
                s * m * step * 0.63,
              );
              part(0, s * 0.49, h, m * 0.55, 0.57, 0.25, 0.6, armor);
            }
          if (k === 4) part(4, 0, h + 0.46, 0, 0.79, 0.26, 0.79, gold);
        } else {
          part(0, 0, h, 0, 0.8, 0.94, 0.92, dark);
          part(0, 0.13, h + 0.17, 0, 0.82, 0.6, 1.04, armor);
          part(0, 0.15, h + 0.66, 0, 0.69, 0.59, 0.66, steel);
          for (let s of [-1, 1]) {
            if (k !== 6)
              part(
                0,
                0,
                0.39,
                s * 0.28,
                0.39,
                0.8,
                0.36,
                steel,
                s * step * 0.6,
              );
            part(
              0,
              0.23 + wind * 0.32,
              h,
              s * 0.68,
              k === 5 ? 1.3 : 0.79,
              0.59,
              0.39,
              armor,
              -wind * 0.7,
            );
            part(0, 0.03, h + 0.27, s * 0.64, 0.68, 0.28, 0.49, dark);
            if (k === 6) part(3, 0.6, h, s * 0.88, 1.33, 0.23, 0.13, purple);
          }
          if (k === 2) {
            part(0, 0.86, 1, 0, 0.26, 1.85, 2.15, dark);
            part(3, 0.85, 1.96, 0, 0.21, 0.13, 2.19, blue);
          }
          if (k === 3) {
            part(0, 1.1, h, 0.43, 2, 0.32, 0.31, dark);
            part(3, 2, h, 0.43, 0.27, 0.29, 0.29, red);
          }
          if (k === 5) part(4, -0.46, h + 0.49, 0, 0.61, 0.24, 0.61, gold);
        }
        part(
          3,
          0.54,
          h + (k === 1 || k === 4 ? 0.28 : 0.72),
          0,
          0.29,
          0.21,
          0.63,
          color,
        );
        glow(p, r * 2, 1.45 * r, color);
      }
    }
    let { p, b } = g,
      a = g.aim.angle(),
      roll = g.dodge > 0 && g.dash.length() < 22 ? (g.dodge / 0.32) * tau : 0;
    let part = parts(p, a, 1.12, roll),
      stride = Math.sin(g.walk),
      armor = g.hurt > 0 ? 0xff6350 : ivory;
    this.mesh(5, p.x, 0.03, p.y, 1.9, 0.04, 1.9, 0);
    this.ring(p, 0.95, g.cd > 0 ? steel : blue);
    for (let s of [-1, 1]) {
      part(0, 0, 0.45, s * 0.24, 0.4, 0.83, 0.35, dark, s * stride * 0.68);
      part(0, 0.09 + s * stride * 0.19, 0.48, s * 0.24, 0.4, 0.35, 0.38, steel);
      part(0, 0.13 + s * stride * 0.38, 0.17, s * 0.24, 0.55, 0.3, 0.36, dark);
      part(0, 0.35, 1.16, s * 0.53, 0.93, 0.38, 0.32, dark, -0.2);
      part(0, 0.02, 1.39, s * 0.54, 0.58, 0.38, 0.41, armor);
      part(0, 0.64, 1.29, s * 0.45, 0.39, 0.35, 0.37, steel);
    }
    part(0, -0.04, 1, 0, 0.75, 0.87, 0.85, dark);
    part(0, 0.05, 1.3, 0, 0.78, 0.48, 0.82, armor);
    part(0, -0.48, 1.21, 0, 0.31, 0.83, 0.72, steel);
    part(3, -0.56, 1.64, 0, 0.14, 0.06, 0.55, blue);
    part(2, 0.09, 1.84, 0, 0.86, 0.87, 0.84, armor);
    part(0, 0.36, 1.86, 0, 0.38, 0.38, 0.78, dark);
    part(3, 0.53, 1.91, 0, 0.17, 0.17, 0.65, blue);
    part(
      0,
      1.05 - g.recoil * 1.6,
      1.32,
      0.26,
      1.52,
      0.32,
      0.3,
      dark,
      g.catching,
    );
    part(0, 1, 1.51, 0.26, 0.69, 0.17, 0.32, steel, g.catching);
    part(3, 1.7, 1.33, 0.26, 0.13, 0.29, 0.33, g.buff ? gold : blue);
    if (g.state === "ready")
      this.line(
        p.clone().addScaledVector(g.aim, 2),
        p.clone().addScaledVector(g.aim, 5),
        gold,
        0.035,
        1.2,
      );
    if (g.state === "return")
      this.ring(p, 4.8, b.distanceTo(p) < 4.8 ? gold : ivory, 0.3);
    if (g.state === "flight" || g.state === "return") {
      if (dt > 0) this.trail.unshift(b.clone());
      this.trail.length = Math.min(this.trail.length, 17);
      for (let j = 1; j < this.trail.length; j++) {
        let u = this.trail[j - 1],
          v = this.trail[j];
        this.line(u, v, j < 6 ? 0xffea86 : 0xff9514, 0.19 * (1 - j / 18), 0.91);
        glow(u, 0.91, 0.77, gold, 0.28);
      }
    } else this.trail.length = 0;
    this.light.position.set(b.x, 1.45, b.y);
    this.light.visible = this.quality > 0 && g.state !== "ready";
    if (g.state !== "ready" && !g.finish) {
      this.mesh(4, b.x, 1, b.y, 0.54, 0.57, 0.54, 0xfff4ad);
      glow(b, 1, g.steering ? 2.3 : 1.6, gold, 1);
      this.ring(
        b,
        (g.state === "ground" ? 1.25 : 0.72) + 0.16 * Math.sin(g.time * 11),
        gold,
        1,
      );
    }
    for (let f of this.particles) {
      if (f.life <= 0) continue;
      let k = f.life / f.max;
      f.life -= dt * (g.finish ? 0.28 : g.steering ? 0.45 : 1);
      if (f.type === "ring") this.ring(f.p, f.size * (1 - k), f.color);
      else if (f.type === "line")
        this.line(f.p, f.q, f.color, f.size * 0.23 * k, 0.86);
      else {
        f.p.addScaledVector(f.v, dt * k * (g.finish ? 0.3 : 1));
        let s = 0.08 + 0.06 * f.size;
        this.mesh(
          f.v.x > 2 ? 0 : 3,
          f.p.x,
          0.08 + 4 * k * (1 - k) * f.size,
          f.p.y,
          s * 2 * k,
          s * k,
          s * k,
          f.v.x > 2 ? steel : k > 0.6 ? gold : f.color,
          f.v.angle(),
          k * 8,
        );
        if (k > 0.8) glow(f.p, 1, 0.85, f.color, 0.15);
      }
    }
    for (let batch of this.batches) {
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.cam);
  }
}
