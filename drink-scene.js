"use strict";

const drinkScene = (() => {
  const { mix, ease, pulse, ramp } = typeof module === "undefined" ? demonstration : require("./demonstration.js");
  const cup = { x: 174, y: 85, rx: 58, ry: 53 };
  const assets = {
    table: "assets/drink-studio.webp",
    surfaces: "assets/drink-surfaces.webp",
    tools: "assets/drink-tools.webp",
    crema: "assets/drink-crema.webp",
    finishes: "assets/drink-finishes.webp"
  };
  // The lip of each spout, measured relative to its crop, is the pivot.
  const utensils = {
    milk: { crop: [8, 8, 471, 460], tip: [458, 123], angle: .92, width: 71, color: "#fff5df" },
    coffee: { crop: [484, 110, 383, 336], tip: [376, 92], angle: .95, width: 55, color: "#874220" },
    water: { crop: [901, 10, 635, 462], tip: [616, 133], angle: .56, width: 86, color: "#f2e6ce" },
    chocolate: { crop: [628, 704, 610, 456], tip: [590, 215], angle: .4, width: 54, color: "#492513", extra: true },
    spoon: { crop: [23, 847, 578, 153], tip: [478, 78], angle: .33, width: 88, extra: true }
  };
  const durations = {
    latte: 16, matcha: 16, cappuccino: 12.5, americano: 10.8,
    "flat-white": 11.9, "espresso-macchiato": 9.4, "caffe-mocha": 14.8, affogato: 9.8
  };
  function clip(id) { return { id, duration: durations[id] }; }

  // Milk is first mixed under the crema. Three close pours add separate
  // volumes of foam. The last one transitions directly into the pull-through.
  function tulip(t) {
    const base = ease(t, 1.28, 5.35);
    const first = ease(t, 6.17, 7.91);
    const second = ease(t, 8.48, 9.85);
    const third = ease(t, 10.39, 11.52);
    const lift = ease(t, 11.46, 11.99);
    const cut = ease(t, 11.86, 12.98);
    const circle = pulse(t, 1, 5.66, .84);
    const start = pulse(t, 1.18, 5.54, .43);
    const flow1 = pulse(t, 6.08, 7.99, .28);
    const flow2 = pulse(t, 8.39, 9.96, .26);
    const flow3 = ease(t, 10.29, 10.63) * (1 - ease(t, 12.82, 13.12));
    const high = 1 - ease(t, 5.38, 6.15);
    const pause = pulse(t, 7.81, 8.61, .38) + pulse(t, 9.76, 10.52, .35);
    const x = 9 * Math.cos(3.54 * t) * circle + Math.sin(14 * t) * flow1 * 1.1;
    // Each placement starts behind the previous deposit and nudges it forward.
    const y = 8 * Math.sin(3.54 * t) * circle - 3 * ease(t, 5.35, 6.12)
      + first * 12 - 20 * ease(t, 7.82, 8.5) + second * 10
      - 21 * ease(t, 9.75, 10.45) + third * 9 + 53 * cut;
    const height = 3.6 + 32 * high + pause * 8.4 + 25 * lift;
    const width = 1.54 * start + 4.28 * flow1 + 3.86 * flow2 + flow3 * mix(3.49, .94, lift);
    const level = .27 + .31 * base + .20 * first + .13 * second + .073 * third + .017 * cut;
    const tilt = .56 * start + .93 * flow1 + .95 * flow2 + flow3 * mix(1, .58, lift);
    return { base, first, second, third, lift, cut, level, x, y, height, width, tilt };
  }

  function motion(ingredient, t, from, to, x, y, height, width, tilt) {
    const approach = ease(t, from, from + 1.02);
    const retreat = ease(t, to, to + 1.08);
    const reach = approach * (1 - retreat);
    if (reach === 0) return null;
    const px = mix(-15, x, reach);
    const py = mix(73, y - height, reach) - Math.sin(reach * Math.PI) * 14;
    return { ingredient, x, y, px, py, height, width, tilt };
  }

  function drinkFrame(id, t) {
    const latte = id === "latte" || id === "matcha";
    const cappuccino = id === "cappuccino", flat = id === "flat-white";
    const macchiato = id === "espresso-macchiato", mocha = id === "caffe-mocha";
    const dessert = id === "affogato";
    let level, tool, caption, design, milk = 0, foam = 0, dark = 0, sauce = 0;
    let pointX = cup.x, pointY = cup.y;
    const shot = ease(t, 1.04, 3.27);
    const dose = macchiato ? .46 : flat ? .37 : .26;

    function pour(ingredient, start, end, height, width, radius = 0, speed = 3.4, dx = 0) {
      const flow = pulse(t, start, end, .32);
      pointX = cup.x + dx + radius * Math.cos(speed * t);
      pointY = cup.y + 16 * (1 - level) + radius * .78 * Math.sin(speed * t);
      return motion(ingredient, t, start - 1.02, end, pointX, pointY, height, width * flow, .88 * flow);
    }

    if (latte) {
      const d = design = tulip(t);
      level = d.level;
      milk = d.base;
      pointX = cup.x + d.x;
      pointY = cup.y + 16 * (1 - level) + d.y;
      tool = motion("milk", t, .08, 13.13, pointX, pointY, d.height, d.width, d.tilt);
      caption = t < 1.15 ? (id === "matcha" ? "备好抹茶液与细奶泡" : "备好浓缩与细奶泡")
        : t < 5.55 ? "高位细流，绕圈融合" : t < 8.12 ? "放低缸嘴，推出第一层"
        : t < 10.09 ? "短暂停流，再向前推" : t < 11.52 ? "靠近液面，叠出花心"
        : t < 13.24 ? "提缸收细，穿过花心" : "三层郁金香";
    } else if (dessert) {
      const coffee = ease(t, 1.35, 5.95);
      level = .68 * coffee;
      dark = 1;
      pointX = cup.x + 10 + 9 * Math.sin(t * .91);
      pointY = cup.y - 7 + 4 * Math.cos(t * 1.6);
      const flow = pulse(t, 1.32, 5.91, .36);
      tool = motion("coffee", t, .21, 5.95, pointX, pointY, 31, 2.95 * flow, flow);
      caption = t < 1.32 ? "杯中放一球香草冰淇淋" : t < 5.91 ? "沿冰淇淋一侧淋入热浓缩" : "趁中心还冰凉时品尝";
    } else if (mocha) {
      sauce = ease(t, 1.12, 3.04);
      const stir = ease(t, 4.29, 6.82);
      milk = ease(t, 8.32, 11.15);
      foam = ease(t, 10.36, 11.38) * .61;
      level = .23 + .07 * sauce + .65 * milk + .05 * foam;
      tool = pour("chocolate", 1.12, 3.04, 26, 3.6, 8)
        || pour("spoon", 5.18, 7.03, 0, 0, 13, 5.4)
        || pour("milk", 8.32, 11.36, 30 - 25 * ease(t, 9.9, 10.6), 3.1);
      dark = stir * .79;
      caption = t < 3.82 ? "趁浓缩温热，加入巧克力酱" : t < 7.6 ? "搅匀杯底的巧克力" : t < 11.36 ? "注入打出细泡的热牛奶" : "可可与奶香融合";
    } else {
      if (macchiato) {
        foam = ease(t, 6, 6.77);
        level = dose * shot + foam * .03;
        caption = t < 4 ? "小杯盛一份浓缩" : t < 6.8 ? "在中央点一勺奶泡" : "保留周围的咖啡油脂";
      } else if (cappuccino || flat) {
        milk = ease(t, 5.61, 8.39);
        foam = ease(t, 7.6, 9.15) * (flat ? .27 : .94);
        level = dose * shot + (.95 - dose - (flat ? .04 : .15)) * milk + (flat ? .04 : .15) * ease(t, 7.6, 9.15);
        caption = t < 4.6 ? (flat ? "小杯盛双份浓缩" : "准备一份浓缩") : t < 7.6 ? "注入热牛奶，与浓缩融合"
          : flat ? "贴近杯面，留薄薄一层细泡" : "降低缸嘴，铺一层绵密奶泡";
      } else {
        dark = ease(t, 5.53, 7.95);
        level = dose * shot + .71 * dark;
        caption = t < 4.55 ? "先倒入浓缩咖啡" : t < 8.12 ? "沿杯内侧加入热水" : "水量决定口感的浓淡";
      }
      tool = pour("coffee", 1.04, 3.27, 31, 2.7);
      if (!tool && macchiato) tool = motion("spoon", t, 4.53, 6.72, cup.x, cup.y + 6, 5 + 17 * (1 - ease(t, 5.43, 6)), 0, foam);
      if (!tool && (flat || cappuccino)) tool = pour("milk", 5.57, 9.16, 32 - 28 * ease(t, 7.15, 8.3), 2.8 + foam, 3);
      if (!tool && id === "americano") tool = pour("water", 5.52, 7.96, 33, 3.2, 3, 2, -15);
    }
    const spread = Math.pow(level, .34);
    return { id, t, tool, design, level, milk, foam, dark, sauce, pointX, pointY,
      x: cup.x, y: cup.y + 16 * (1 - level), rx: cup.rx * spread, ry: cup.ry * spread,
      caption, reading: String(Math.floor(t)).padStart(2, "0") + " / " + Math.round(durations[id]) + " s" };
  }

  // A deposited disk spreads as the square root of the milk volume. Later
  // pours push its centre forward and wrap the outer edges around the new drop.
  function petals(d) {
    const { first: a, second: b, third: c } = d;
    return [
      { amount: a, width: 23, depth: 16, center: -3 + 11 * a + 7 * b + 7 * c,
        radius: 25 + 7 * c, sweep: 1.48 + .08 * c, curl: a * .1 + .55 * b + .35 * c, thickness: 7.3 },
      { amount: b, width: 19, depth: 13, center: -11 + 10 * b + 5.5 * c,
        radius: 19, sweep: 1.55, curl: b * .16 + c * .84, thickness: 7 },
      { amount: c, width: 11.4, depth: 10.3, center: -22 + 4 * c, radius: 0, sweep: 0, curl: 0, thickness: 0 }
    ];
  }

  function edgePoint(layer, angle, cut) {
    const u = Math.cos(angle), v = Math.sin(angle);
    const r = Math.sqrt(layer.amount);
    // As the next deposit displaces foam, each disk bends into an arc.
    // Follow both banks around the turn so the wings have rounded ends.
    const theta = layer.sweep * u;
    const distance = layer.radius + v * layer.thickness;
    const x = r * mix(u * layer.width, Math.sin(theta) * distance, layer.curl);
    const y = layer.center + r * mix(v * layer.depth, Math.cos(theta) * distance - layer.radius, layer.curl);
    const trail = ease(-13 + 53 * cut, y - 9, y + 7) * ease(cut, 0, .16);
    const middle = Math.exp(-Math.abs(x) / (layer.curl ? 5.5 : 4.75));
    const pull = (v > 0 ? 10.6 : 8.6) * middle - (layer.curl ? 0 : 1.2);
    return [x + r * (.44 * Math.sin(.19 * y) + .18 * Math.sin(11 * angle)),
      y + trail * pull + r * (.17 * Math.cos(13 * angle) + .13 * Math.sin(7 * angle))];
  }

  function oval(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  }

  function texture(ctx, image, col, row, x, y, rx, ry) {
    ctx.drawImage(image, col * 627 + 3, row * 627 + 3, 621, 621, x - rx, y - ry, rx * 2, ry * 2);
  }

  // Draw at a separate resolution so that the edge diffuses into the crema.
  // Only the foam is softened. The rim, liquid and spout retain their detail.
  let foamCanvas;
  function tulipFoam(target, photos, d) {
    if (!foamCanvas) {
      foamCanvas = document.createElement("canvas");
      foamCanvas.width = foamCanvas.height = 176;
    }
    const ctx = foamCanvas.getContext("2d");
    ctx.setTransform(1.6, 0, 0, 1.6, 88, 88);
    ctx.clearRect(-55, -55, 110, 110);
    if (!d.first) return;
    ctx.save();
    ctx.rotate(-.015);
    // Fine crema wakes spread outward with the first push.
    ctx.save();
    ctx.globalAlpha = d.first * (.32 + .45 * d.second);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * Math.sqrt(d.first), Math.sqrt(d.first));
      for (let i = 0; i < 4; i++) {
        const w = 29 + 9 * d.second + 2.2 * i;
        const h = 18 + 12 * d.third + 1.87 * i;
        ctx.beginPath();
        ctx.moveTo(2, h);
        ctx.bezierCurveTo(w * .84, h - 3, w * 1.19, 1, w * .81 + i * 1.35, -14 - i * 1.51);
        ctx.bezierCurveTo(w * 1.07, 1, w * .86, h - 6, 2, h);
        ctx.fillStyle = i % 2 ? "#fff1c580" : "#fff4dbab";
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    for (const layer of petals(d)) {
      if (!layer.amount) continue;
      ctx.beginPath();
      for (let i = 0; i < 144; i++) {
        const [x, y] = edgePoint(layer, i * Math.PI / 72, d.cut);
        if (!i) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.lineJoin = "round";
      ctx.lineWidth = 3.75;
      ctx.strokeStyle = "#fff3da28";
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#fff3d962";
      ctx.stroke();
      ctx.fillStyle = "#fffbee";
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.globalAlpha = .38;
      texture(ctx, photos.surfaces, 0, 1, 0, 0, 48, 48);
      ctx.restore();
    }
    if (d.cut > 0) {
      const end = -13 + 53 * d.cut;
      ctx.beginPath();
      ctx.moveTo(-.8, -13);
      ctx.quadraticCurveTo(-1.45, (end - 13) * .5, 0, end);
      ctx.quadraticCurveTo(1.5, (end - 13) * .5, .89, -13);
      ctx.fillStyle = "#fff1dbbc";
      ctx.fill();
    }
    ctx.restore();
    target.drawImage(foamCanvas, -55, -55, 110, 110);
  }

  function drawSurface(ctx, photos, f) {
    if (f.level <= .001) return;
    const { id, rx, ry, t, milk, foam, dark, design } = f;
    const matcha = id === "matcha";
    ctx.save();
    ctx.translate(f.x, f.y);
    oval(ctx, 0, 0, rx, ry);
    ctx.clip();
    if (matcha) {
      texture(ctx, photos.surfaces, 0, 0, 0, 0, rx, ry);
      ctx.fillStyle = "rgba(26,43,16," + (.52 - .38 * milk) + ")";
      ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
    } else {
      ctx.drawImage(photos.crema, -rx, -ry, 2 * rx, 2 * ry);
      if (dark) {
        ctx.globalAlpha = dark;
        texture(ctx, photos.surfaces, 1, 1, 0, 0, rx, ry);
      }
      if (milk) {
        ctx.globalAlpha = milk * (id === "caffe-mocha" ? .49 : .61);
        ctx.fillStyle = id === "caffe-mocha" ? "#99603c" : "#d89b57";
        ctx.fillRect(-rx, -ry, 2 * rx, 2 * ry);
        ctx.globalAlpha = milk * .14;
        texture(ctx, photos.surfaces, 0, 1, 0, 0, rx, ry);
      }
      ctx.globalAlpha = 1;
    }
    if (id === "caffe-mocha" && t < 6.82 && f.sauce) {
      ctx.save();
      ctx.globalAlpha = 1 - ease(t, 4.36, 6.82);
      ctx.strokeStyle = "#4a2616";
      ctx.lineCap = "round";
      ctx.lineWidth = 5 + 4 * f.sauce;
      ctx.beginPath();
      ctx.arc(0, 0, 8 + 7 * dark, 1.12 * 3.4, Math.min(t, 3.04) * 3.4 + 5 * dark);
      ctx.stroke();
      ctx.restore();
    }
    if (design) tulipFoam(ctx, photos, design);
    else if (foam && id !== "espresso-macchiato") {
      const radius = Math.sqrt(foam) * rx;
      ctx.save();
      ctx.beginPath();
      for (let n = 0; n < 100; n++) {
        const a = n * Math.PI / 50;
        const r = radius * (1 + .012 * Math.sin(4 * a) + .008 * Math.cos(11 * a));
        ctx.lineTo(r * Math.cos(a), .91 * r * Math.sin(a));
      }
      ctx.closePath();
      ctx.strokeStyle = "#fff1db73";
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.clip();
      texture(ctx, photos.surfaces, 0, 1, 0, 0, rx, ry);
      ctx.restore();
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

  function dollop(ctx, image, x, y, size) {
    if (size <= 0) return;
    ctx.drawImage(image, 664, 90, 534, 491, x - size, y - .84 * size, 2 * size, 1.68 * size);
  }

  function dessert(ctx, photos, f) {
    const melt = ease(f.t, 1.32, 6.69);
    const radius = 35 - 3 * melt;
    ctx.save();
    ctx.translate(cup.x - 4, cup.y + 4 + melt * 3);
    oval(ctx, 2, 4, radius + 6, radius + 6);
    const shadow = ctx.createRadialGradient(2, 4, radius * .7, 2, 4, radius + 6);
    shadow.addColorStop(0, "#482209aa");
    shadow.addColorStop(1, "#38190400");
    ctx.fillStyle = shadow;
    ctx.fill();
    ctx.drawImage(photos.finishes, 72, 72, 511, 522, -radius, -radius, 2 * radius, 2 * radius);
    if (melt) {
      oval(ctx, 0, 0, radius - 1.8, radius - 1);
      ctx.clip();
      const glaze = ctx.createRadialGradient(19, 1, 4, 21, 0, 25);
      glaze.addColorStop(0, "#632f0a9c");
      glaze.addColorStop(1, "#903f0600");
      ctx.globalAlpha = melt;
      ctx.fillStyle = glaze;
      ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
    }
    ctx.restore();
  }

  // Model the meniscus reaching the spout when the jug tips. Coordinates
  // here are relative to the spout in the original equipment photograph.
  function spout(ctx, ingredient, strength) {
    if (ingredient !== "milk" && ingredient !== "coffee") return;
    const milk = ingredient === "milk";
    ctx.save();
    ctx.globalAlpha = Math.min(1, strength * 2);
    const fill = ctx.createLinearGradient(-124, 50, 0, 0);
    fill.addColorStop(0, milk ? "#f9edd900" : "#b9743100");
    fill.addColorStop(.6, milk ? "#f8efdf" : "#b97834");
    fill.addColorStop(1, milk ? "#fff4df" : "#965023");
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (milk) {
      ctx.moveTo(-165, 12);
      ctx.bezierCurveTo(-112, -15, -57, -25, 0, -6);
      ctx.lineTo(1, 6);
      ctx.bezierCurveTo(-76, 34, -67, 76, -171, 73);
    } else {
      ctx.moveTo(-170, 36);
      ctx.bezierCurveTo(-112, 20, -53, -12, -1, -4);
      ctx.lineTo(0, 5);
      ctx.bezierCurveTo(-54, 18, -54, 58, -154, 61);
    }
    ctx.fill();
    ctx.restore();
  }

  function drawPour(ctx, photos, f) {
    const tool = f.tool;
    if (!tool) return;
    const { x, y, px, py, width, ingredient, tilt } = tool;
    const sprite = utensils[ingredient];
    if (width > .025) {
      ctx.save();
      const swirl = Math.sin(f.t * 6.4) * .55;
      if (tool.height > 9 && f.id !== "affogato") {
        oval(ctx, x, y, width * 1.68, width * 1.1);
        ctx.lineWidth = .59;
        ctx.strokeStyle = "#fff0ce77";
        ctx.stroke();
      }
      const color = ctx.createLinearGradient(px - width * .6, py, px + width * .6, py);
      color.addColorStop(0, "#56261364");
      color.addColorStop(.24, sprite.color);
      color.addColorStop(.65, ingredient === "coffee" ? "#c17739" : sprite.color);
      color.addColorStop(1, sprite.color + "ad");
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo((px + x) / 2 + swirl, (py + y) / 2, x, y);
      ctx.stroke();
      ctx.restore();
    }
    const size = sprite.width / sprite.crop[2];
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(sprite.angle * tilt);
    ctx.scale(size, size);
    ctx.drawImage(sprite.extra ? photos.finishes : photos.tools, ...sprite.crop,
      -sprite.tip[0], -sprite.tip[1], sprite.crop[2], sprite.crop[3]);
    if (width) spout(ctx, ingredient, width);
    ctx.restore();
    if (f.id === "espresso-macchiato" && ingredient === "spoon") {
      dollop(ctx, photos.finishes, px, py, 10.8 * (1 - f.foam));
    }
  }

  function paint(ctx, photos, recipe, t) {
    const f = drinkFrame(recipe.id, t);
    const zoom = .055 + .124 * ease(t, recipe.duration - 4.15, recipe.duration - 2.45);
    ctx.setTransform(5 * (1 + zoom), 0, 0, 5 * (1 + zoom), -1435 * zoom, -431 * zoom);
    ctx.drawImage(photos.table, 0, -8, 288, 192);
    drawSurface(ctx, photos, f);
    if (f.id === "affogato") dessert(ctx, photos, f);
    if (f.id === "espresso-macchiato") dollop(ctx, photos.finishes, f.x, f.y, 13 * Math.sqrt(f.foam));
    drawPour(ctx, photos, f);
    return f;
  }

  const api = { clip, assets, paint, drinkFrame, petals, edgePoint };
  if (typeof module !== "undefined") module.exports = api;
  return api;
})();
