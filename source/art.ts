// Original lathed projectile illustration. Sample a machined relief under strip lights.
const rnd = Math.random,
  pi = Math.PI;
function layer(w: number, h: number) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}
function ramp(x: number, points: number[]) {
  for (let i = 2; i < points.length; i += 2)
    if (x <= points[i])
      return (
        points[i - 1] +
        ((points[i + 1] - points[i - 1]) * (x - points[i - 2])) /
          (points[i] - points[i - 2])
      );
  return points.at(-1)!;
}
function slug() {
  let c = layer(1140, 370),
    data = c.createImageData(1140, 370);
  const radius = (x: number) =>
    ramp(
      x,
      [
        0, 0, 6, 14, 40, 38, 100, 69, 180, 99, 260, 120, 360, 138, 470, 147,
        520, 147, 525, 142, 532, 142, 538, 148, 563, 148, 566, 138, 582, 138,
        586, 149, 614, 149, 618, 144, 930, 144, 935, 150, 966, 150, 970, 139,
        986, 139, 990, 150, 1022, 150, 1026, 132, 1055, 132, 1060, 149, 1091,
        149, 1100, 141, 1101, 0,
      ],
    );
  for (let y = -170; y < 170; y++) {
    let grain = rnd() * 9;
    for (let x = 1; x < 1101; x++) {
      let r = radius(x),
        v = y / r;
      if (Math.abs(v) >= 1) continue;
      let theta = Math.asin(v),
        z = Math.sqrt(r * r - y * y),
        u = Math.floor(x - z * 0.27 + 42);
      let i = ((y + 185) * 1140 + u) * 4;
      let rel = (theta * 4.8 + 6) % 1,
        slot =
          x > 643 &&
          x < 905 &&
          rel > 0.09 &&
          rel < 0.91 &&
          Math.abs(x - 774) + Math.max(0, Math.abs(rel - 0.5) - 0.2) * 70 < 131;
      let steel =
        (x > 614 && x < 935) || (x > 1024 && x < 1060) || (x > 520 && x < 535);
      let a = v + 0.045 * Math.sin(x * 0.008) + 0.22 * (radius(x + 1) - r);
      if (slot) a += rel < 0.16 ? -0.42 : rel > 0.84 ? 0.4 : 0;
      let b = ramp(
        a,
        [
          -5, 5, -1, 300, -0.94, 180, -0.8, 66, -0.59, 205, -0.46, 335, -0.36,
          241, -0.15, 122, 0.09, 45, 0.4, 12, 0.69, 30, 0.91, 116, 1, 300, 5,
          50,
        ],
      );
      b += (rnd() - 0.5) * 35 + grain + 5 * Math.sin(x * 2.2);
      if (slot) b *= x < 650 || x > 897 ? 1.7 : 0.48;
      if (
        (x > 420 && x < 490 && x % 9 < 2) ||
        (x > 940 && x < 960 && x % 5 < 2) ||
        (x > 995 && x < 1015 && Math.sin(theta * 115 + x * 0.45) > 0)
      )
        b *= 0.6;
      if (
        (x > 566 && x < 582) ||
        (x > 970 && x < 986) ||
        (slot && Math.abs(rel - 0.5) < 0.055 && x > 675 && x < 857)
      )
        b = 530;
      let warm = steel && b < 500;
      data.data.set(
        [
          warm ? b * 0.72 : b * 1.29,
          warm ? b * 0.77 : b * 0.77 + Math.max(0, b - 202) * 0.58,
          warm ? b * 0.83 : b * 0.29 + Math.max(0, b - 195) * 1.18,
          255,
        ],
        i,
      );
    }
  }
  // Fill single-pixel gaps near bevels.
  for (let i = 4; i < data.data.length; i += 4)
    if (!data.data[i + 3] && data.data[i - 1]) {
      for (let j = 1; j < 9; j++)
        if (data.data[i + j * 4 + 3]) {
          data.data.copyWithin(i, i - 4, i);
          break;
        }
    }
  c.putImageData(data, 0, 0);
  c.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 5200; i++) {
    c.strokeStyle = rnd() < 0.55 ? "#04000040" : "#ffdfa430";
    let x = rnd() * 1100,
      y = rnd() * 340;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rnd() * 18, y + rnd() * 6 - 3);
    c.stroke();
  }
  c.fillStyle = "#1a0b03ac";
  c.font = "bold 24px Consolas";
  c.fillText("LB  //  01", 275, 159);
  return c.canvas;
}
function glow(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  s: string,
) {
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, s);
  g.addColorStop(1, "rgba(120,40,0,0)");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
export function artwork(canvas: HTMLCanvasElement) {
  let ctx = canvas.getContext("2d")!,
    bullet = slug(),
    bg = layer(1800, 1080);
  bg.fillStyle = "#060709";
  bg.fillRect(0, 0, 1800, 1080);
  for (let i = 0; i < 260; i++) {
    let x = rnd() * 1800,
      y = rnd() * 1080;
    glow(
      bg,
      x,
      y,
      80 + rnd() * 380,
      x > 800 && Math.abs(y - 1420 + x * 0.72) < 340
        ? "#bf5d1723"
        : "#4760780a",
    );
  }
  bg.save();
  bg.translate(910, 765);
  bg.rotate(-0.62);
  bg.globalCompositeOperation = "lighter";
  glow(bg, 730, 0, 480, "#ea6c144d");
  for (let i = 0; i < 600; i++) {
    let x = rnd() * 1220 - 160,
      y = (rnd() - 0.5) * 880;
    bg.fillStyle = "rgba(240,123,26," + rnd() * 0.24 + ")";
    bg.fillRect(x, y, rnd() ** 5 * 400 + 1, rnd() * 2);
  }
  for (let i = 0; i < 120; i++) {
    let y = (rnd() - 0.5) * 240;
    bg.strokeStyle = "rgba(255,146,33," + rnd() * 0.65 + ")";
    bg.lineWidth = rnd() * 3;
    bg.beginPath();
    bg.moveTo(616, y);
    bg.quadraticCurveTo(950, y * 1.4, 1440, y * 1.8 + rnd() * 90);
    bg.stroke();
  }
  bg.scale(1, 0.19);
  glow(bg, 1020, 0, 500, "#ffab42");
  bg.restore();
  let pixels = bg.getImageData(0, 0, 1800, 1080);
  for (let i = 0; i < pixels.data.length; i += 4) {
    let v = rnd() * 9 - 4;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += v;
  }
  bg.putImageData(pixels, 0, 0);
  const sparks = Array.from({ length: 190 }, () => [rnd(), rnd(), rnd()]);
  return (t: number) => {
    let w = canvas.width,
      h = canvas.height;
    ctx.setTransform(w / 1800, 0, 0, h / 1080, 0, 0);
    ctx.drawImage(bg.canvas, 0, 0);
    let scale = Math.min(w / 1800, h / 940);
    ctx.setTransform(
      scale,
      0,
      0,
      scale,
      w * 0.505,
      h * 0.705 + Math.sin(t) * 6,
    );
    ctx.rotate(-0.62);
    ctx.shadowBlur = 40;
    ctx.shadowColor = "#ff790077";
    ctx.drawImage(bullet, -30, -132, 800, 264);
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, 673, -100, 107 + Math.sin(4 * t) * 9, "#ff972686");
    glow(ctx, 372, 93, 72, "#ff89185f");
    for (let [a, b, c] of sparks) {
      let x = ((a * 2600 + t * (24 + c * 115)) % 2600) - 1400,
        y = b * 1400 - 680;
      ctx.fillStyle = "rgba(255,159,53," + c + ")";
      ctx.fillRect(x, y, c * c * 12, c * 2);
      if (c > 0.85) glow(ctx, x, y, 12, "#ff640978");
    }
    ctx.globalCompositeOperation = "source-over";
  };
}
export function logo(c: HTMLCanvasElement) {
  c.width = 1100;
  c.height = 710;
  let x = c.getContext("2d")!;
  x.fillStyle = "#ffb729";
  x.fillRect(366, 51, 681, 7);
  x.font = "900 70px Arial";
  x.fillText("T H E", 105, 78);
  x.transform(1, 0, -0.135, 1, 96, 0);
  x.font = '1000 409px "Arial Black",Impact,Arial';
  x.lineWidth = 9;
  for (let [s, y, w, color] of [
    ["LAST", 389, 966, "#f4f1e9"],
    ["BULLET", 695, 1050, "#ffb41e"],
  ] as const) {
    x.save();
    x.scale(w / x.measureText(s).width, 1);
    x.strokeStyle = x.fillStyle = color;
    x.strokeText(s, 0, y);
    x.fillText(s, 0, y);
    x.restore();
  }
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 13000; i++) {
    x.globalAlpha = rnd() * 0.72;
    x.fillRect(rnd() * 1100, rnd() * 710, rnd() ** 6 * 9 + 1, rnd() * 3);
  }
}
