"use strict";

// Paths are in the cup plane, relative to the moving liquid centre.
// The pitcher and the marks it leaves sample the same paths on a seek.
const drinkSurface = (() => {
  const { mix, ease, pulse } = typeof module === "undefined" ? demonstration : require("./demonstration.js");
  const pour = typeof module === "undefined" ? lattePour : require("./latte-pour.js");
  const tau = Math.PI * 2;

  function syrup(q, stir) {
    const radius = (3 + 14.5 * q) * (1 + .76 * stir);
    const angle = .27 + q * tau * 1.46 + tau * stir * (3.5 - q * 1.98);
    return [radius * Math.cos(angle), .91 * radius * Math.sin(angle)];
  }

  function spiral(q) {
    const r = 24.6 * (1 - q) + .55, a = 1.7 + q * tau * (1.62 + .38 * q);
    return [r * Math.cos(a), r * Math.sin(a)];
  }

  const alongWall = q => [-30 - 11 * q, -10 + 21 * q];
  const onScoop = q => [5 + 9 * Math.sin(1.65 * Math.PI * q + .3), -12 + 15 * q];

  function oval(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
  }

  function texture(ctx, image, col, row, rx, ry) {
    ctx.drawImage(image, col * 627 + 3, row * 627 + 3, 621, 621, -rx, -ry, rx * 2, ry * 2);
  }

  function glaze(ctx, x, y, r, colors) {
    if (r < .01) return;
    const paint = ctx.createRadialGradient(x, y, 0, x, y, r);
    colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
    ctx.fillStyle = paint;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Short reflected arcs travel away from the impact and die at the wall.
  function ripples(ctx, f) {
    const p = f.tool;
    if (!p?.width || p.ingredient === "chocolate" || p.height < 8) return;
    ctx.save();
    ctx.translate(p.x - f.x, p.y - f.y);
    ctx.scale(1, .86);
    for (let j = 0; j < 3; j++) {
      const progress = (f.t * 1.6 + j / 3) % 1;
      const radius = 2 + 19 * progress;
      ctx.globalAlpha = Math.sin(Math.PI * progress) * ease(p.width, 0, 2) * ease(p.height, 8, 17);
      ctx.beginPath();
      ctx.arc(0, 0, radius, .45 + j * 2, 2.97 + j * 2);
      ctx.strokeStyle = "#ffedbd62";
      ctx.lineWidth = .62 - progress * .36;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Along the wall, clear water breaks the crema into drifting islands.
  // The dark patch starts at the actual impact, then wraps around the cup.
  let dilution;
  function americano(ctx, photos, f) {
    const q = f.dark;
    if (!q) return;
    // Isolate the soft mask so it only blends the coffee and crema.
    if (!dilution) {
      dilution = document.createElement("canvas");
      dilution.width = dilution.height = 464;
    }
    const pool = dilution.getContext("2d");
    pool.setTransform(4, 0, 0, 4, 232, 232);
    pool.clearRect(-58, -58, 116, 116);
    const drift = q + .16 * ease(f.t, 7.7, 9.64);
    const radius = 151 * Math.sqrt(q);
    pool.save();
    pool.translate(...alongWall(q));
    glaze(pool, 0, 0, radius, ["#000", "#000", "#000000d9", "#00000061", "#00000000"]);
    pool.restore();
    pool.save();
    pool.globalCompositeOperation = "source-in";
    pool.scale(1, f.ry / f.rx);
    pool.rotate(-drift * 1.65);
    texture(pool, photos.surfaces, 1, 1, f.rx, f.rx);
    pool.restore();
    ctx.drawImage(dilution, -58, -58, 116, 116);

    ctx.save();
    ctx.scale(1, f.ry / f.rx);
    ctx.rotate(-drift * 2.22);
    ctx.globalAlpha = ease(q, 0, .21);
    for (let j = 0; j < 64; j++) {
      const seed = j * 2.4;
      const r = f.rx - 2.6 - 6.5 * Math.sin(seed * 1.76) ** 2;
      const a = seed + .4 * Math.sin(seed * 4) + .14 * Math.sin(seed + 5 * drift);
      const size = .22 + .67 * Math.cos(seed * 4.1) ** 4;
      oval(ctx, r * Math.cos(a), r * Math.sin(a), size, size);
      ctx.fillStyle = "#140803ac";
      ctx.fill();
      ctx.strokeStyle = "#edab5991";
      ctx.lineWidth = .22;
      ctx.stroke();
    }
    ctx.restore();
  }

  function chocolate(ctx, f) {
    if (!f.sauce || f.stir >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - ease(f.stir, .09, 1);
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= 186; i++) ctx.lineTo(...syrup(f.sauce * i / 186, f.stir));
    const width = 4.72 * ease(f.sauce, 0, .04) * (1 - .63 * f.stir);
    ctx.lineWidth = width * 1.56;
    ctx.strokeStyle = "#54240d61";
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = "#351305";
    ctx.stroke();
    ctx.translate(-.58, -.63);
    ctx.lineWidth = width * .2;
    ctx.strokeStyle = "#bb70597d";
    ctx.stroke();
    ctx.restore();
  }

  function foamTexture(ctx, photos, outline, shade, edge) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.28;
    ctx.strokeStyle = "#fbe6bd63";
    ctx.stroke(outline);
    ctx.clip(outline);
    texture(ctx, photos.surfaces, 0, 1, 58, 58);
    if (shade) {
      ctx.fillStyle = shade;
      ctx.fillRect(-58, -58, 116, 116);
    }
    ctx.lineWidth = edge;
    ctx.strokeStyle = "#af744839";
    ctx.stroke(outline);
    ctx.restore();
  }

  function cap(ctx, photos, f) {
    const radius = f.rx * Math.sqrt(f.foam);
    const settle = ease(f.t, 9.18, 10.66);
    const path = new Path2D();
    const cy = mix(-5, .65, f.finish.low);
    for (let i = 0; i < 160; i++) {
      const a = i * tau / 160;
      const wave = .026 * Math.sin(a * 3 + 2.4 * f.foam) + .019 * Math.cos(a * 5 + f.foam) + .006 * Math.sin(13 * a);
      const r = radius * (1 + (1 - settle * .57) * wave);
      path.lineTo(r * Math.cos(a), cy + r * Math.sin(a));
    }
    path.closePath();
    const light = ctx.createRadialGradient(-.21 * radius, cy - .19 * radius, 0, 0, cy, radius);
    light.addColorStop(0, "#fffaf17a");
    light.addColorStop(.81, "#fff4dd22");
    light.addColorStop(1, "#8c461850");
    foamTexture(ctx, photos, path, light, 2.2);
  }

  // A single low push forms two lobes. The lifted thread only combs
  // the foam it has already crossed, extending a narrow point at the end.
  function heart(ctx, photos, f) {
    const { low, cut, v, u } = f.finish;
    const r = 31 * Math.sqrt(low);
    const cy = -10 + 9 * low;
    function contour(scale) {
      const path = new Path2D();
      for (let j = 0; j <= 200; j++) {
        const a = tau * j / 200;
        const x = r * scale * Math.sin(a) * (1 - .185 * Math.cos(a) * low);
        const y = cy + .79 * r * scale * Math.cos(a);
        const notch = r * (.19 * low + .23 * ease(cut, 0, .39)) * Math.exp(-x * x / 138) * ease(cy - y, 0, 10);
        const dist = Math.max(0, v - y);
        const pull = 12.2 * Math.exp(-Math.abs(x) / 8) * dist / (dist + 6);
        path.lineTo(x + u * (1 - low) + .48 * Math.sin(y * .22) * low,
          y + notch + pull + .38 * Math.sin(a * 5) * low);
      }
      path.closePath();
      return path;
    }
    ctx.save();
    const inner = contour(1);
    ctx.lineWidth = .85;
    ctx.strokeStyle = "#fff2d984";
    ctx.stroke(contour(1.069));
    foamTexture(ctx, photos, inner, "#fff9e72c", .87);
    if (cut > 0) {
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(.41, v);
      ctx.lineTo(-.23, v);
      ctx.fillStyle = "#fff9e55e";
      ctx.fill();
    }
    ctx.restore();
  }

  // Each segment begins at the moving spout. Later pours push it
  // outwards and rotate it with the surrounding cocoa.
  function marble(ctx, photos, f) {
    const { low } = f.finish;
    const settle = ease(f.t, 12, 13.5);
    function ribbon(offset, width) {
      const path = new Path2D();
      for (const side of [-1, 1]) {
        for (let j = 0; j <= 160; j++) {
          const q = (side === -1 ? j : 160 - j) * low / 160;
          const age = low - q;
          const [x, y] = spiral(q);
          const a = Math.atan2(y, x) + age * (1.02 + .27 * settle);
          const bank = 1 + .13 * Math.sin(2 * a + .7) + .09 * Math.cos(3 * a + q);
          const w = bank * Math.sqrt(ease(q, 0, .125)) * ease(low, 0, .04)
            * (3.3 + 4 * Math.sqrt(age)) * (1 - .76 * ease(q, .92, 1));
          const drift = (14.5 + 1.27 * Math.sin(3 * a) + .58 * Math.cos(5 * a + q)
            + .27 * Math.sin(8 * a + q)) * age;
          const r = Math.hypot(x, y) + drift + w * (offset + side * width);
          path.lineTo(r * Math.cos(a), r * Math.sin(a));
        }
      }
      path.closePath();
      return path;
    }
    ctx.save();
    ctx.fillStyle = "#e2ac7526";
    ctx.fill(ribbon(-.06, 1.64));
    ctx.fillStyle = "#e2ac7549";
    ctx.fill(ribbon(.06, 1.39));
    ctx.fillStyle = "#ffdfb255";
    ctx.fill(ribbon(-1.43, .065));
    ctx.fill(ribbon(1.32, .09));
    ctx.fill(ribbon(.18, 1.03));
    ctx.globalAlpha = .87;
    foamTexture(ctx, photos, ribbon(0, .72), "#d28a5449", .56);
    const centre = 4.7 * ease(low, .87, 1);
    glaze(ctx, 0, 0, centre, ["#f1ce9cec", "#f2cf9cdb", "#fad39e00"]);
    ctx.restore();
  }

  function dollop(ctx, photos, x, y, size) {
    if (size < .04) return;
    ctx.drawImage(photos.finishes, 664, 90, 534, 491, x - size, y - .94 * size, 2 * size, 1.88 * size);
  }

  function base(ctx, photos, f) {
    const { id, rx, ry, t, milk, dark } = f;
    if (id === "matcha") {
      texture(ctx, photos.surfaces, 0, 0, rx, ry);
      ctx.fillStyle = "rgba(26,43,16," + (.52 - .38 * milk) + ")";
      ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
      return;
    }
    ctx.save();
    ctx.scale(1, ry / rx);
    if (!f.design) ctx.rotate(.74 * ease(t, 1.1, 4.51) + f.stir * 8.8 + 2.7 * milk);
    ctx.drawImage(photos.crema, -rx, -rx, rx * 2, rx * 2);
    if (dark && id !== "americano") {
      ctx.globalAlpha = dark;
      texture(ctx, photos.surfaces, 1, 1, rx, rx);
    }
    if (!f.design && id !== "affogato") {
      ctx.globalAlpha = (1 - milk) * (id === "americano" ? 1 - dark : 1) * (.27 + .36 * (1 - ease(t, 1.04, 3.43)));
      texture(ctx, photos.surfaces, 1, 1, rx, rx);
    }
    if (milk) {
      const mocha = id === "caffe-mocha";
      ctx.globalAlpha = milk * (mocha ? .68 : .61);
      ctx.fillStyle = mocha ? "#99582f" : "#d89b57";
      ctx.fillRect(-rx, -rx, 2 * rx, 2 * rx);
      ctx.globalAlpha = milk * .14;
      texture(ctx, photos.surfaces, 0, 1, rx, rx);
    }
    ctx.restore();
  }

  function meltPool(ctx, f) {
    // Thin irregular ribbons curl away from the warming edge.
    ctx.save();
    ctx.translate(-4, 2 + 3 * f.melt);
    ctx.scale(1, .93);
    ctx.globalAlpha = f.melt;
    glaze(ctx, 0, 0, 45, ["#f6d79254", "#ffdc9a91", "#f1c48200"]);
    for (let j = 0; j < 53; j++) {
      const seed = j * 2.39;
      const arc = .73 + .98 * Math.sin(seed * 2.7) ** 2;
      ctx.beginPath();
      for (let k = 0; k <= 84; k++) {
        const u = 1 - Math.abs(k - 42) / 42;
        const a = seed + arc * u + .61 * f.melt;
        const wave = 1.7 * Math.sin(a * 4 + .9 * f.melt) + Math.sin(9 * a + seed);
        const r = 22 + 3 * Math.cos(seed) + 17 * u + wave + (k < 42 ? 1 : -1)
          * (1.14 + .93 * Math.sin(seed)) * Math.sin(Math.PI * u);
        ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
      }
      ctx.fillStyle = j % 4 === 0 ? "#f7dc9a2c" : "#fad99c18";
      ctx.fill();
    }
    ctx.restore();
  }

  function paint(ctx, photos, f) {
    if (f.level <= .001) return;
    const { rx, ry, id } = f;
    ctx.save();
    ctx.translate(f.x, f.y);
    oval(ctx, 0, 0, rx, ry);
    ctx.clip();
    base(ctx, photos, f);
    if (f.design) {
      pour.mixWake(ctx, f.design, id === "matcha");
      pour.foam(ctx, photos.surfaces, f.design);
    } else {
      if (id === "caffe-mocha") chocolate(ctx, f);
      if (id === "americano") americano(ctx, photos, f);
      if (f.wake) pour.mixWake(ctx, f.wake, false);
      if (id === "affogato") meltPool(ctx, f);
      else ripples(ctx, f);
      if (f.foam > .0001) {
        ctx.save();
        ctx.transform(...pour.plane(1, 0), ...pour.plane(0, 1), 0, 0);
        if (id === "cappuccino") cap(ctx, photos, f);
        if (id === "flat-white") heart(ctx, photos, f);
        if (id === "caffe-mocha") marble(ctx, photos, f);
        if (id === "espresso-macchiato") {
          const r = 15.3 * Math.sqrt(f.foam);
          glaze(ctx, 0, 0, 1.36 * r, ["#f8d7a0af", "#ffe5bb70", "#ffda9700"]);
          dollop(ctx, photos, 0, 0, r);
        }
        ctx.restore();
      }
    }
    ctx.scale(1, ry / rx);
    const rim = ctx.createRadialGradient(0, 0, rx * .6, 0, 0, rx);
    rim.addColorStop(0, "transparent");
    rim.addColorStop(.76, "#56220e0c");
    rim.addColorStop(1, "#33120585");
    ctx.fillStyle = rim;
    ctx.fillRect(-rx, -rx, 2 * rx, 2 * rx);
    ctx.restore();
  }

  // Clip the glaze to the actual scoop silhouette, including the
  // irregular edge. Each run starts where the hot stream has touched.
  let scoop;
  function affogato(target, photos, cup, f) {
    if (!scoop) {
      scoop = document.createElement("canvas");
      scoop.width = scoop.height = 420;
    }
    const ctx = scoop.getContext("2d");
    ctx.setTransform(5, 0, 0, 5, 210, 210);
    ctx.clearRect(-42, -42, 84, 84);
    const r = 36 - 5.7 * f.melt;
    const cy = 2 + 4 * f.melt;
    ctx.drawImage(photos.finishes, 72, 72, 511, 522, -4 - r, cy - r, 2 * r, 2 * r);
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    const q = f.level / .68;
    for (let j = 0; j < 7; j++) {
      const start = j * .151;
      const run = ease(q + .11 * f.melt, start, start + .39);
      if (!run) continue;
      const [x, y] = onScoop(start);
      const side = j < 4 ? 1 : -1;
      ctx.globalAlpha = .49 * ease(run, 0, .16);
      ctx.beginPath();
      for (let k = 0; k <= 44; k++) {
        const u = k / 44 * run;
        ctx.lineTo(x + side * (23 * Math.sin(u * 2.07) + 2.25 * Math.sin(u * 14 + j) * u + .51 * Math.sin(35 * u + j * 4.19)),
          y + (37 - j * 1.3) * u ** 1.63 + 2.85 * Math.sin(u * 5 + j) * u + .85 * Math.sin(17 * u + j));
      }
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a04c2187";
      ctx.lineWidth = (j % 2 ? 6 : 10) * Math.sqrt(run);
      ctx.stroke();
      ctx.strokeStyle = "#672609b4";
      ctx.lineWidth *= .28;
      ctx.stroke();
    }
    for (let i = 0; i <= 25; i++) {
      const k = i / 25;
      if (q <= k) break;
      const [x, y] = onScoop(k);
      ctx.globalAlpha = ease(q - k, 0, .08);
      glaze(ctx, x, y, 8.7, ["#63250d3b", "#a25a2523", "#b7692300"]);
    }
    // Let the ice crystals and scoop ridges show through the coffee.
    ctx.globalAlpha = .26;
    ctx.drawImage(photos.finishes, 72, 72, 511, 522, -4 - r, cy - r, r * 2, r * 2);
    ctx.restore();
    target.save();
    target.translate(cup.x, cup.y);
    glaze(target, -1, cy + 4, r + 6, ["#33150593", "#381b08bd", "#2c160700"]);
    target.drawImage(scoop, -42, -42, 84, 84);
    target.restore();
  }

  return { paint, dollop, glaze, affogato, onScoop, alongWall, syrup, spiral };
})();

if (typeof module !== "undefined") module.exports = drinkSurface;
