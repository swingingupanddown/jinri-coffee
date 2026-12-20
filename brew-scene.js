"use strict";

const brewScene = (() => {
  const { ease, pulse, ramp, mix } = typeof module === "undefined" ? demonstration : require("./demonstration.js");
  const { gradient, oval, shadow, ripples, stream } = typeof coffeeArt === "undefined" ? {} : coffeeArt;

  const sprites = {
    studio: { src: "assets/brew-studio.webp" },
    crema: { src: "assets/drink-crema.webp" },
    paper: { src: "assets/brew-paper.webp" },
    scoop: { src: "assets/brew-scoop.webp", x: -90.3, y: -27.9, width: 162.4, height: 54.5 },
    kettle: { src: "assets/brew-kettle.webp", x: -93.5, y: -69.2, width: 211.2, height: 129.2 },
    dripper: { src: "assets/brew-dripper.webp", x: -81, y: -32, width: 196, height: 132 },
    machine: { src: "assets/brew-machine.webp", x: 354, y: 58, width: 274, height: 332 },
    tamper: { src: "assets/brew-tamper.webp", x: -26.5, y: -52, width: 53, height: 81 },
    portafilter: { src: "assets/brew-portafilter.webp", x: -143, y: -23, width: 179, height: 64 }
  };

  function drawSprite(ctx, name) {
    const sprite = sprites[name];
    if (!sprite?.image?.naturalWidth) return false;
    ctx.drawImage(sprite.image, sprite.x, sprite.y, sprite.width, sprite.height);
    return true;
  }

  // Source bounds from the transparent 1254 px square equipment photograph.
  const studio = {
    tumbler: [98, 73, 458, 495],
    server: [629, 76, 594, 492],
    scale: [36, 778, 578, 323],
    grounds: [743, 740, 351, 345]
  };

  function detail(ctx, name, x, y, w, h) {
    const image = sprites.studio.image;
    if (image?.naturalWidth) ctx.drawImage(image, ...studio[name], x, y, w, h);
  }

  function scale(ctx, x, y, amount) {
    shadow(ctx, x, y + 23, 106, 14);
    detail(ctx, "scale", x - 96, y - 47, 192, 76);
    ctx.fillStyle = "#f1e6c7";
    ctx.font = "13px ui-monospace, monospace";
    ctx.textAlign = "center";
    if (amount !== null) ctx.fillText(amount + " g", x, y + 21);
  }

  // Coordinates are relative to the receiving basket. The same lip position drives
  // the tool and every grain at its release time, including after a seek.
  const release = 1.28, finish = 2.31, flight = .19;
  const scoopBowl = { x: 43.3, y: -7.6, rx: 24.1, ry: 17.1 };
  function scoopAt(time) {
    const approach = ease(time, 0, 1.23);
    const retreat = ease(time, 2.49, 3.55);
    const tip = ease(time, .97, 1.55);
    const angle = (.78 * tip + .69 * ease(time, 1.23, 2.34)) * (1 - ease(time, 2.38, 3.05));
    const x = -17 + 10 * ease(time, 1.37, 2.28);
    const y = -82 + 9 * tip - 20 * Math.sin(Math.PI * (approach + retreat));
    return {
      reach: approach * (1 - retreat), angle, x, y,
      lipX: x + scoopBowl.rx * Math.cos(angle), lipY: y + scoopBowl.rx * Math.sin(angle),
      poured: ease(time, release, finish)
    };
  }

  function doseAt(time, dose, fine) {
    const fill = ease(time - flight, release, finish);
    const settle = ease(time, 2.45, fine ? 2.98 : 3.29);
    const shake = Math.sin((time - 2.45) * 17) * pulse(time, 2.45, 3.28, .28);
    // A loose cone builds from the bottom. The last short shake spreads
    // its crest towards the walls, without adding any mass to the scale.
    const size = Math.cbrt(fill * (fine ? 1 : dose / 15));
    const width = size * (fine ? 22 + 4.2 * settle : 45 + 10 * settle);
    const base = fine ? 14 - 12.7 * size : 14 - 11 * size;
    const height = size * (fine ? 19 * (1 - settle) : 29 - 25 * settle);
    const crest = (5 - 10 * fill - 3 * shake) * size * (1 - settle);
    return { time, scoop: scoopAt(time), fill, settle, shake, width, base, height, crest };
  }

  // Stable irregular spacing avoids both a repeated lattice and flicker on paused frames.
  function noise(i) {
    const n = Math.sin(i * 127.1 + 31.7) * 43758.5453;
    return n - Math.floor(n);
  }

  const grainColors = ["#442111", "#6c381c", "#9b5527", "#36180c", "#4e2612", "#7b411f"];
  const grainCount = 2130;
  const grains = Array.from({ length: grainCount }, (_, i) => {
    // Invert the scoop's smoothstep so the stream thins out at both ends.
    const q = (i + noise(i)) / grainCount;
    const time = mix(release, finish, .5 - Math.sin(Math.asin(1 - 2 * q) / 3));
    const { lipX, lipY } = scoopAt(time);
    const spread = noise(i + 81) + noise(i + 317) - 1;
    return {
      time, x: lipX + 5 * spread, y: lipY - 1.5 * noise(i + 1),
      dx: 2 + 9 * spread + 5 * (noise(i + 9) - .5),
      size: .24 + .75 * noise(i + 12), chip: noise(i + 8)
    };
  });

  function fallingGrounds(ctx, dose, fine) {
    const { time, base, height, crest } = dose;
    if (time < release || time > finish + flight + .13) return;
    // One path per shade instead of a separate draw call for each particle.
    for (let shade = 0; shade < grainColors.length; shade++) {
      ctx.beginPath();
      for (let i = shade; i < grains.length; i += grainColors.length) {
        const g = grains[i];
        const age = (time - g.time) / flight;
        if (age < 0) break;
        if (age > 1.65) continue;
        const fall = Math.min(1, age);
        const slide = (age - fall) / .65;
        const side = g.dx > 2 ? 1 : -1;
        const x = g.x + g.dx * fall + side * slide * (fine ? 3 : 15) * g.chip;
        const slope = Math.min(1, Math.abs(x - crest) / Math.max(1, dose.width));
        const bed = base - height * (1 - slope);
        const y = mix(g.y, bed, fall * (.2 + .8 * fall)) - 2 * Math.sin(slide * Math.PI) * g.chip;
        const r = g.size * (1 - slide) * (fine ? .83 : 1);
        const tilt = 2 * g.chip - 1;
        ctx.moveTo(x - r, y - tilt * r);
        ctx.lineTo(x + tilt * r, y - r * (1 + .68 * fall));
        ctx.lineTo(x + r, y + tilt * r);
        ctx.lineTo(x - tilt * r, y + r * (1 + .9 * fall));
      }
      ctx.fillStyle = grainColors[shade];
      ctx.fill();
    }
  }

  // Profile of a cone seen over the near lip. The crest is initially much
  // higher than the back edge. As the bed settles its footprint takes over.
  function contour(ctx, bed, fine) {
    const { width, base, height, crest } = bed;
    const depth = width * (fine ? .70 : .345);
    ctx.beginPath();
    ctx.moveTo(-width, base);
    const steps = fine ? 70 : 156;
    for (let i = 0; i <= steps; i++) {
      const u = 2 * i / steps - 1, x = u * width;
      const rim = Math.sqrt(Math.max(0, 1 - u * u));
      const slope = Math.abs(x - crest) / (width - Math.sign(x - crest) * crest);
      const rise = depth * rim + Math.max(0, height - depth) * (1 - slope);
      const fleck = (1.6 * (noise(i) - .5) + .59 * Math.sin(u * 32) + .51 * Math.cos(u * 13)) * rim;
      ctx.lineTo(x, base - rise + fleck * (fine ? .33 : 1));
    }
    for (let i = steps; i >= 0; i--) {
      const u = 2 * i / steps - 1;
      ctx.lineTo(u * width, base + depth * Math.sqrt(1 - u * u) + .72 * (noise(i + 12) - .5));
    }
    ctx.closePath();
  }

  function slurry(ctx, f, bed, t) {
    const { wet, flow, impact } = f;
    const soaking = pulse(t, 6.5, 21.38, 1.25);
    const { width, base, height } = bed;
    const bloom = pulse(t, 6.65, 12, 1.5);
    // The first wet patch expands from the centre. Later pours cover the
    // grounds, and the level and highlights recede on each pause.
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, width * (.36 + wet));
    wash.addColorStop(0, "#321807ca");
    wash.addColorStop(.7, "#421e0c8c");
    wash.addColorStop(1, "#49250f00");
    ctx.fillStyle = wash;
    ctx.globalAlpha = Math.min(1, wet * 9);
    ctx.fillRect(-70, -40, 140, 70);
    ctx.globalAlpha = .38 * bed.pool;
    if (bed.pool) ctx.drawImage(sprites.crema.image, -width, base - 21, width * 2, 40);
    for (let i = 0; i < 104; i++) {
      const theta = i * 2.4;
      const r = Math.sqrt(noise(i + 11));
      const life = (t * .53 + noise(i + 9)) % 1;
      const x = Math.cos(theta) * r * width * .9;
      const y = base + Math.sin(theta) * r * width * .29 - height * (1 - r * r) * .67;
      const size = (.44 + 1.43 * noise(i) ** 3) * (.67 + .56 * bloom) * (.65 + .48 * life);
      ctx.globalAlpha = soaking * ease(wet, r * .65, r * .65 + .23) * Math.sin(Math.PI * life);
      if (ctx.globalAlpha < .015) continue;
      oval(ctx, x, y, size, size * .63, "#ba793d");
      oval(ctx, x, y - size * .09, size * .85, size * .59, "#2e1609");
      oval(ctx, x - size * .37, y - size * .32, size * .3, size * .16, "#ffe7ad");
    }
    ctx.globalAlpha = 1;
    if (flow) {
      oval(ctx, impact.x, impact.y, 5 * flow, 1.9 * flow, "#200c04bf");
      ripples(ctx, impact.x, impact.y, 21, 6.5, flow, t * 1000);
    }
  }

  // Small fragments sit above the fine grounds in the photograph. Batching
  // the flecks by shade keeps them still and avoids hundreds of draw calls.
  const gritShades = ["#290f059e", "#df94559c", "#311506ab", "#bc6a367d"];
  let gritPaths;
  function grit(ctx, wet) {
    if (!gritPaths) {
      gritPaths = gritShades.map(() => new Path2D());
      for (let i = 0; i < 880; i++) {
        const path = gritPaths[i % gritPaths.length];
        const x = 130 * (noise(i) - .5), y = 42 * noise(i + 9) - 29;
        const r = .18 + .67 * noise(i + 22) ** 2;
        path.moveTo(x - r, y + r * .58);
        path.lineTo(x - r * .35, y - r);
        path.lineTo(x + r, y - r * .33);
        path.lineTo(x + r * .6, y + r * .68);
      }
    }
    ctx.globalAlpha = 1 - .71 * wet;
    for (let i = 0; i < gritPaths.length; i++) {
      ctx.fillStyle = gritShades[i];
      ctx.fill(gritPaths[i]);
    }
    ctx.globalAlpha = 1;
  }

  function filterBed(ctx, f, t) {
    const { powder, wet } = f;
    const bed = f.bed;
    if (!powder.fill) return;
    ctx.save();
    shadow(ctx, 0, bed.base + 4, bed.width * 1.29, 23);
    contour(ctx, bed, false);
    ctx.clip();
    // A fixed-size photographic grain field is uncovered by the pile,
    // so particles keep their size as the footprint expands.
    detail(ctx, "grounds", -68, -41, 136, 77);
    ctx.globalAlpha = .17 - .1 * wet;
    ctx.drawImage(sprites.scoop.image, 313, 27, 86, 53, -68, -38, 136, 68);
    ctx.globalAlpha = 1;
    const slope = gradient(ctx, -bed.width, -12, bed.width, 4,
      ["#29180f99", "#ffd09619", "#94461808", "#32160869", "#190d088a"]);
    ctx.fillStyle = slope;
    ctx.fillRect(-70, -42, 140, 76);
    grit(ctx, wet);
    if (wet) slurry(ctx, f, bed, t);
    ctx.restore();
  }

  // Project fine grounds onto the actual inner wall. The steel lip stays visible.
  // The near edge stays behind the rim as the puck moves down under pressure.
  function grounds(ctx, cx, cy, rx, ry, depth) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
    ctx.clip();
    const y = cy + depth;
    ctx.beginPath();
    ctx.ellipse(cx, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.clip();
    detail(ctx, "grounds", cx - rx, y - ry, 2 * rx, 2 * ry);
    const shade = ctx.createRadialGradient(cx, y + 1, rx * .38, cx, y, rx);
    shade.addColorStop(0, "rgba(36,18,5,.15)");
    shade.addColorStop(1, "rgba(24,12,5,.58)");
    ctx.fillStyle = shade;
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  const opening = { x: -1, y: -.8, rx: 26.2, ry: 18.1 };
  const tampTravel = 4;

  function puck(ctx, f, projection) {
    const { x, y, rx, ry } = opening;
    const { powder, pressure } = f;
    if (!powder.fill) return;
    // The camera looks less steeply into the basket on its way up.
    // Its near wall progressively conceals the recessed coffee surface.
    const depth = (powder.base + tampTravel * pressure) / projection;
    if (depth >= ry * 2) return;
    ctx.save();
    if (powder.settle < 1) {
      ctx.translate(x, y);
      contour(ctx, powder, true);
      ctx.clip();
      ctx.translate(-x, -y);
    }
    grounds(ctx, x, y, rx, ry, depth);
    ctx.restore();
  }

  function gripPose(carry, turn) {
    // Project a horizontal swing towards the camera around the basket axis.
    // The connector and the butt follow the same rotation at different radii.
    const yaw = .99 * turn;
    const dx = Math.cos(yaw), dy = .265 * Math.sin(yaw);
    const pivot = 15 + 9 * carry;
    return { pivot, scale: Math.hypot(dx, dy), angle: -Math.atan2(dy, dx),
      endX: -141 * dx, endY: pivot + 141 * dy };
  }

  function portafilter(ctx, f) {
    const { x, y, carry, seat, turn } = f;
    const projection = 1 - .82 * carry - .04 * seat;
    const seam = 20.6 - 2.5 * seat;
    ctx.save();
    // Lower edge of the group in the machine photo. It occludes the lugs
    // and then the rim as the basket rises vertically, before the lock.
    if (seat) ctx.clip(new Path2D("M345 215 H454 Q492 225 530 215 H540 V335 H345 Z"));
    ctx.translate(x, y);
    ctx.save();
    ctx.translate(0, seam * (1 - projection));
    ctx.scale(1, projection);
    ctx.clip(new Path2D("M-38 -24 H37 V21 H-30 V4 H-38 Z"));
    drawSprite(ctx, "portafilter");
    puck(ctx, f, projection);
    ctx.restore();

    // Keep the height of the steel skirt while foreshortening its opening.
    const body = sprites.portafilter.image;
    const split = 25.2 + 8.5 * carry;
    ctx.save();
    // The straight side becomes visible as the lower, rounded edge narrows.
    const start = 101 + 6 * carry;
    ctx.drawImage(body, 265, start, 139, 113 - start, -30.05, seam - .6, 59.24, split - seam + .85);
    ctx.drawImage(body, 265, 113, 139, 37, -30.05, split, 59.24, 41 - split);
    if (seat) {
      ctx.globalAlpha = seat;
      ctx.fillStyle = gradient(ctx, 0, 20, 0, 34, ["#1d100bc7", "#321c1000"]);
      ctx.fillRect(-28, 20, 56, 15);
    }
    ctx.restore();
    const { pivot, angle, scale } = f.grip;
    ctx.translate(0, pivot);
    ctx.rotate(angle);
    ctx.scale(scale, 1);
    ctx.translate(0, -15);
    if (carry) {
      ctx.globalAlpha = carry;
      const socket = gradient(ctx, -29, 5, -29, 25,
        ["#4a3423", "#e7cfaa", "#695040", "#2c1c0f", "#8d745b", "#342216"]);
      oval(ctx, -30, 15, 4 + turn * 5, 10.1, socket);
      ctx.globalAlpha = 1;
    }
    ctx.clip(new Path2D("M-145 -2 H-44 V5 H-30 Q-27 15 -30 25.2 H-44 V36 H-145 Z"));
    drawSprite(ctx, "portafilter");
    ctx.restore();
  }

  function seatTamper(ctx, zone, tool, pressure) {
    const { x, y, rx, ry } = opening;
    ctx.save();
    ctx.translate(zone.x + x, zone.y + y);
    // The lower edge of the photographed base meets the near side of the bed.
    // Only the portion behind the near half of the steel rim is visible.
    ctx.beginPath();
    ctx.moveTo(-rx, -tool.height);
    ctx.lineTo(rx, -tool.height);
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
    ctx.closePath();
    ctx.clip();
    ctx.translate(0, ry - tool.tipY - tampTravel * (1 - pressure));
    drawSprite(ctx, "tamper");
    ctx.restore();
  }

  function coffeeInGlass(ctx, glass, width, bottom, level, flow, time, motion, crema = false) {
    if (flow.received <= 0) return;
    ctx.save();
    ctx.clip(glass);
    ctx.fillStyle = gradient(ctx, 0, level, 0, bottom, crema
      ? ["#c29154ed", "#873f20ed", "#432116f4", "#281a13f5"]
      : ["#ac6231f1", "#582914", "#281607"]);
    ctx.fillRect(-width, level, width * 2, bottom - level + 2);
    const surfaceDepth = Math.min(crema ? 5 : 6.8, .35 + (bottom - level) * .32);
    const surface = gradient(ctx, -width, level - surfaceDepth, width, level + surfaceDepth, crema
      ? ["#c79250df", "#e9bf81", "#9a5a2d", "#d99551"]
      : ["#bd8041ad", "#d7904ac8", "#704224d8", "#b97236d3"]);
    oval(ctx, 0, level, width, surfaceDepth, surface);
    if (surfaceDepth > 1 && sprites.crema.image?.naturalWidth) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, level, width, surfaceDepth, 0, 0, 2 * Math.PI);
      ctx.clip();
      ctx.globalAlpha = crema ? .75 : .25;
      ctx.drawImage(sprites.crema.image, -width, level - surfaceDepth, 2 * width, 2 * surfaceDepth);
      ctx.restore();
    }
    if (crema && surfaceDepth > 2) {
      for (let index = 0; index < 13; index++) {
        const x = Math.cos(index * 2.4) * (5 + index * 1.75);
        const y = Math.sin(index * 2.4) * surfaceDepth * .7;
        oval(ctx, x, level + y, .46 + index % 3 * .16, .32, "#f8d297ad");
      }
    }
    if (motion) ripples(ctx, 1, level, Math.min(28, width * .68), surfaceDepth * .56, flow.coffee, time);
    ctx.restore();
  }

  function brewFrame(method, t, dose = 15) {
    if (method === "espresso") {
      const powder = doseAt(t, 18, true);
      const carry = ease(t, 6.55, 7.91);
      const seat = ease(t, 7.95, 8.39);
      const turn = ease(t, 8.39, 9);
      const received = 36 * ramp(t, 10.8, 18.35);
      return {
        dose: 18, fill: powder.fill, powder, pressure: ease(t, 4.5, 5.36),
        x: mix(260, 492, carry), y: 272 - 51 * ease(t, 6.46, 7.54) - 21.5 * seat - 1.5 * turn,
        carry, seat, turn, grip: gripPose(carry, turn), fitted: turn === 1,
        weight: received, received, coffee: pulse(t, 10.35, 18.25, .57),
        caption: t < 3.25 ? "加入细粉，均匀铺满粉碗" : t < 6.4 ? "水平压实，保持粉床平整"
          : t < 9.45 ? "对准冲煮头，旋紧手柄" : t < 10.8 ? "启动萃取，等待第一滴咖啡"
          : t < 18.35 ? "观察流速与杯中重量" : "收取 36 g 浓缩，粉液比 1∶2",
        reading: t < 9.45 ? "18 g" : received.toFixed(1) + " / 36 g"
      };
    }
    const bloom = dose * 3, water = dose * 16, first = Math.round((water + bloom) / 2);
    const total = time => bloom * ramp(time, 6.5, 8.6) + (first - bloom) * ramp(time, 11.3, 15.1)
      + (water - first) * ramp(time, 16.5, 20.4);
    const weight = total(t);
    const received = Math.max(0, total(t - .86) - dose * 2);
    const flow = pulse(t, 6.5, 8.6) + pulse(t, 11.3, 15.1) + pulse(t, 16.5, 20.4);
    const wet = ease(t, 6.5, 8.6);
    const powder = doseAt(t - 2.07, dose, false);
    const pool = pulse(t, 11.3, 16.5, 1.32) + pulse(t, 16.5, 21.65, 1.2);
    const bed = {
      width: powder.width + wet * 1.8 + pool * 2.5,
      base: powder.base - wet * 2 - pool * 3,
      height: powder.height + pulse(t, 6.6, 12, 1.9) * 7, crest: powder.crest, pool
    };
    const orbit = t * 3.9;
    const radius = (11 + 18 * Math.sin(t * 1.6) ** 2) * ease(t, 6.4, 7.95) * flow;
    const impact = {
      x: 3 + radius * Math.cos(orbit),
      y: bed.base + radius * .3 * Math.sin(orbit) - bed.height * .55
    };
    const nozzle = { x: 476 + impact.x - 3, y: 89 + radius * .26 * Math.sin(orbit) - 17 * (1 - flow) };
    return {
      dose, fill: powder.fill, wet, weight, received, water, flow, powder, bed, impact, nozzle,
      coffee: pulse(t, 8.58, 9.75) * .33 + pulse(t, 12.1, 16) + pulse(t, 17.34, 21.3),
      caption: t < 2.35 ? "将滤纸贴合滤杯内壁" : t < 5.45 ? "加入咖啡粉，轻轻铺平"
        : t < 8.6 ? "从中心向外浸湿粉层" : t < 11.3 ? "静置闷蒸约 30 秒" : t < 15.1 ? "小圈注水至 " + first + " g"
        : t < 16.5 ? "暂停注水，让水位下降" : t < 20.4 ? "继续注水至 " + water + " g" : "等待余液滴完，移走滤杯",
      reading: t < 5.45 ? dose + " g" : Math.round(weight) + " / " + water + " g"
    };
  }

  function doseScoop(ctx, x, y, dose, fine) {
    const { scoop } = dose;
    if (!scoop.reach) return;
    ctx.save();
    ctx.translate(x, y);
    fallingGrounds(ctx, dose, fine);
    ctx.translate(scoop.x - (x + 70) * (1 - scoop.reach), scoop.y);
    ctx.rotate(scoop.angle);
    const { x: cx, y: cy, rx, ry } = scoopBowl;
    ctx.translate(-cx, -cy);
    drawSprite(ctx, "scoop");
    if (scoop.poured) {
      // Expose the bronze behind a receding edge of grounds. The cut stays
      // nearly level in world space as the cup turns towards the filter.
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, 2 * Math.PI);
      ctx.clip();
      ctx.rotate(-scoop.angle);
      const rim = Math.hypot(rx * Math.sin(scoop.angle), ry * Math.cos(scoop.angle));
      const edge = (rim + 1.3) * (scoop.poured * 2 - 1);
      ctx.beginPath();
      ctx.moveTo(-30, -32);
      ctx.lineTo(30, -32);
      for (let u = 30; u >= -30; u--) {
        ctx.lineTo(u, edge - .13 * u + 1.6 * (noise(u) - .5));
      }
      ctx.closePath();
      ctx.clip();
      ctx.rotate(scoop.angle);
      const metal = ctx.createRadialGradient(7, 4, 2, 1, 0, rx);
      metal.addColorStop(0, "#b58b53");
      metal.addColorStop(.47, "#916c40");
      metal.addColorStop(.82, "#5e3b20");
      metal.addColorStop(1, "#382311");
      ctx.fillStyle = metal;
      ctx.fillRect(-25, -18, 50, 36);
      // Reuse the brushed brass on the straight section of the spoon.
      ctx.globalAlpha = .22;
      ctx.drawImage(sprites.scoop.image, 32, 62, 124, 21, -25, -18, 50, 36);
      ctx.fillStyle = "#321505";
      ctx.globalAlpha = .68;
      for (let i = 1; i <= 21; i++) {
        const a = noise(i + 42) * 6.28, r = Math.sqrt(noise(i + 5));
        ctx.fillRect(Math.cos(a) * rx * r, Math.sin(a) * ry * r, .35 + noise(i) * .5, .54);
      }
    }
    ctx.restore();
  }

  function handPour(ctx, f, t) {
    const { flow, nozzle } = f;
    const display = t < 2.12 || t > 21.44 ? null : t < 5.45 ? Math.round(f.fill * f.dose) : Math.round(f.weight);
    scale(ctx, 476, 369, display);
    ctx.save();
    ctx.translate(476, 157);
    ctx.globalAlpha = .39;
    detail(ctx, "server", -70, 78, 169, 135);
    ctx.globalAlpha = 1;
    const glass = new Path2D("M-36 91 Q-33 102 -41 117 L-63 180 Q-65 201 0 201 Q65 201 63 180 L41 117 Q33 102 36 91 Z");
    const level = 199 - f.received / 280 * 72;
    coffeeInGlass(ctx, glass, 64, 201, level, f, t * 1000, true);
    stream(ctx, 0, 97, 1, level, "coffee", f.coffee, t * 1000, true, true);
    ctx.globalAlpha = .09;
    detail(ctx, "server", -70, 78, 169, 135);
    ctx.globalAlpha = 1;
    const lifted = ease(t, 21.78, 23.27);
    ctx.translate(-600 * lifted + f.powder.shake * 3.7, -62 * ease(t, 21.44, 22.09) - 27 * Math.sin(lifted * Math.PI));
    drawSprite(ctx, "dripper");
    const slide = ease(t, .05, 1.24);
    const seated = ease(t, 1.24, 2.14);
    ctx.save();
    if (seated) {
      // The same piece of paper slides behind the near edge of the glass.
      ctx.beginPath();
      ctx.ellipse(2, -7, 76.5, 20.6, 0, 0, Math.PI);
      ctx.lineTo(-81, -149);
      ctx.lineTo(85, -149);
      ctx.closePath();
      ctx.clip();
    }
    ctx.drawImage(sprites.paper.image, -75 - 188 * (1 - slide), -125 + 95.5 * seated, 154, 109 + 10 * seated);
    ctx.restore();
    if (seated) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(2, -7, 76.5, 20.6, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = seated;
      const lining = gradient(ctx, 0, -28, 0, 13, ["#6a3c1214", "#814c2569", "#5b3005d4"]);
      ctx.fillStyle = lining;
      ctx.fillRect(-76, -29, 155, 44);
      filterBed(ctx, f, t);
      ctx.restore();
    }
    ctx.restore();
    doseScoop(ctx, 476, 157, f.powder, false);

    const reach = ease(t, 5.3, 6.47) * (1 - ease(t, 20.41, 21.75));
    if (!reach) return;
    const x = mix(-20, nozzle.x, reach);
    const y = mix(158, nozzle.y, reach);
    stream(ctx, x, y, 476 + f.impact.x, 157 + f.impact.y, "water", flow, t * 1000, true, false, .77);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.23 * flow + .08 * reach);
    // Outlet centre at (494, 45) in the kettle photograph.
    ctx.translate(-110.3, 50.6);
    drawSprite(ctx, "kettle");
    ctx.restore();
  }

  function extraction(ctx, f, t, level) {
    if (!f.fitted || t < 10.35 || t >= 18.35) return;
    const outlet = f.y + 39.5 - 271;
    // The first bead hangs from the basket, detaches and reaches the glass
    // exactly when its scale begins moving. The last drop lands at 36 g.
    const end = t > 17.88;
    const bead = pulse(t, 10.35, 18.3, .2);
    oval(ctx, 0, outlet, bead * 3.6, bead * 1.65, "#673619");
    const begin = end ? 17.88 : 10.35;
    const fall = end ? 18.16 : 10.58;
    const land = end ? 18.35 : 10.8;
    if (t < land) {
      const size = 2.3 * ease(t, begin, fall);
      const y = mix(outlet + size, level, ramp(t, fall, land) ** 2);
      oval(ctx, 0, y, size * .82, size * 1.44, "#8a4319");
      oval(ctx, -.32 * size, y, size * .25, size * .58, "#ecac62");
    }
    const thread = ease(t, 10.61, 10.89);
    stream(ctx, 0, outlet, 0, mix(outlet, level, thread), "coffee",
      f.coffee * thread, t * 1000, true, false, .7);
  }

  function espresso(ctx, f, t) {
    const { x, y, pressure, carry } = f;
    shadow(ctx, 493, 378, 152, 19);
    drawSprite(ctx, "machine");
    if (t > 9.45 && t < 18.25) oval(ctx, 564, 148, 7, 7, "#90ab85", "#d8e5ce");
    if (carry < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - ease(t, 6.46, 7.31);
      shadow(ctx, x - 47, 309, 108, 10);
      ctx.restore();
    }
    portafilter(ctx, f);
    doseScoop(ctx, 259, 271.2, f.powder, true);
    const moveIn = ease(t, 2.98, 4.04);
    const moveOut = ease(t, 5.86, 6.65);
    const contact = ease(t, 4.04, 4.52) * (1 - ease(t, 5.51, 5.86));
    if (moveIn && moveOut !== 1) {
      const dx = -310 * (1 - moveIn + moveOut);
      const dy = -84 * (1 - contact);
      seatTamper(ctx, { x: x + dx, y: y + dy }, { height: 96, tipY: 29 }, pressure);
    }
    scale(ctx, 492, 339, f.weight.toFixed(1));
    ctx.save();
    ctx.translate(492, 271);
    const glass = new Path2D("M-28 0 L-20 42 Q0 48 20 42 L28 0 Z");
    ctx.globalAlpha = .33;
    detail(ctx, "tumbler", -31, -7, 62, 67);
    ctx.globalAlpha = 1;
    const level = 44 - f.received / 36 * 35;
    coffeeInGlass(ctx, glass, 28, 45, level, f, t * 1000, true, true);
    extraction(ctx, f, t, level);
    ctx.globalAlpha = .13;
    detail(ctx, "tumbler", -31, -7, 62, 67);
    ctx.restore();
  }

  function clip(method, dose) {
    return { method, dose, duration: method === "espresso" ? 21.8 : 25.5 };
  }

  function createRenderer(method, photos, still) {
    for (const name of Object.keys(sprites)) sprites[name].image = photos[name];
    return (ctx, clip, t) => {
      // Bring the point of contact into view, then pull back for the scale.
      const f = brewFrame(clip.method, t, clip.dose);
      let zoom, pivot, baseline;
      if (method === "espresso") {
        const track = ease(t, 6.24, 8.08), pull = ease(t, 9, 10.81);
        zoom = .13 + 1.06 * ease(t, 0, 1.65) - .37 * pulse(t, 5.88, 8.35, 1.2) - .47 * pull;
        pivot = mix(126, 548, track);
        baseline = 263 - 40 * track + 98 * pull;
      } else {
        const close = pulse(t, 1.58, 6.54, 1.48);
        zoom = .11 + .97 * close;
        pivot = 560;
        baseline = 229 - 164 * close;
      }
      ctx.setTransform(2 * (1 + zoom), 0, 0, 2 * (1 + zoom), -2 * zoom * pivot, -2 * zoom * baseline);
      ctx.drawImage(still, 0, 0, 720, 430);
      if (method === "espresso") espresso(ctx, f, t);
      else handPour(ctx, f, t);
      return f;
    };
  }

  async function mount(figure) {
    const method = figure.dataset.demo;
    const names = method === "espresso" ? ["scoop", "tamper", "portafilter", "machine"]
      : ["paper", "scoop", "kettle", "dripper"];
    const files = { table: "assets/brew-counter.jpg" };
    for (const name of [...names, "studio", "crema"]) files[name] = sprites[name].src;
    const photos = await demonstration.photos(files);
    const still = document.createElement("canvas");
    still.width = 1440;
    still.height = 860;
    const background = still.getContext("2d");
    const h = still.height * 1.66, w = h * photos.table.naturalWidth / photos.table.naturalHeight;
    background.drawImage(photos.table, (still.width - w) / 2, still.height - h, w, h);
    background.fillStyle = "#35261740";
    background.fillRect(0, 0, still.width, still.height);
    const film = demonstration.mount(figure, createRenderer(method, photos, still));
    const dose = document.getElementById("dose-control");
    const update = () => film.load(clip(method, Number(dose?.querySelector(":checked")?.value || 15)));
    dose?.addEventListener("change", update);
    update();
  }

  const api = { brewFrame, clip, createRenderer };
  if (typeof module !== "undefined") module.exports = api;
  if (typeof document !== "undefined") {
    const figure = document.querySelector("[data-demo]");
    if (figure) mount(figure).catch(error => console.error("制作演示未载入", error));
  }
  return api;
})();
