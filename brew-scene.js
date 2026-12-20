"use strict";

const brewScene = (() => {
  const { ease, pulse, ramp, mix } = typeof module === "undefined" ? demonstration : require("./demonstration.js");
  const { gradient, oval, shadow, ripples, stream } = typeof coffeeArt === "undefined" ? {} : coffeeArt;

  const sprites = {
    studio: { src: "assets/brew-studio.webp" },
    crema: { src: "assets/drink-crema.webp" },
    paper: { src: "assets/brew-paper.webp", x: -65.6, y: -69.5, width: 131.7, height: 124.1 },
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

  // Project fine grounds onto the actual inner wall. The steel lip stays visible.
  // The near edge stays behind the rim as the puck moves down under pressure.
  function grounds(ctx, cx, cy, rx, ry, depth, wet = 0) {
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
    shade.addColorStop(0, "rgba(36,18,5," + (.15 + .37 * wet) + ")");
    shade.addColorStop(1, "rgba(24,12,5," + (.58 + .17 * wet) + ")");
    ctx.fillStyle = shade;
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.restore();
  }

  const opening = { x: -1, y: -.8, rx: 26.2, ry: 18.1 };
  const tampTravel = 4;
  function portafilter(ctx, x, y, compression, installed, fill) {
    ctx.save();
    ctx.translate(x, y);
    if (installed) {
      // Seat the basket under the group, retaining the wooden grip on the left.
      const visible = new Path2D();
      visible.rect(-144, -24, 113, 67);
      visible.rect(-32, 19, 68, 24);
      ctx.clip(visible);
    }
    drawSprite(ctx, "portafilter");
    if (!installed && fill) {
      const { x, y, rx, ry } = opening;
      grounds(ctx, x, y, rx * Math.sqrt(fill), ry * Math.sqrt(fill), 1.3 + tampTravel * compression);
    }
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
      const lock = ease(t, 6.5, 8.6);
      const received = 36 * ramp(t, 10.8, 18.35);
      return {
        dose: 18, fill: ease(t, 1.45, 2.55), pressure: ease(t, 4.5, 5.36),
        x: mix(260, 492, lock), y: 272 - 58 * lock - 38 * Math.sin(lock * Math.PI) - 16 * ease(t, 8.5, 9),
        fitted: t >= 8.75, weight: received, received, coffee: pulse(t, 10.35, 18.25, .57),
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
    const orbit = t * 3.9, radius = (11 + 18 * Math.sin(t * 1.6) ** 2) * ease(t, 6.2, 7.95);
    return {
      dose, fill: ease(t, 3.55, 4.48), wet, weight, received, water, flow,
      coffee: pulse(t, 8.58, 9.75) * .33 + pulse(t, 12.1, 16) + pulse(t, 17.34, 21.3),
      nozzle: { x: 476 + radius * Math.cos(orbit), y: 89 + radius * .3 * Math.sin(orbit) - 19 * (1 - flow) },
      caption: t < 2.35 ? "将滤纸贴合滤杯内壁" : t < 5.45 ? "加入咖啡粉，轻轻铺平"
        : t < 8.6 ? "从中心向外浸湿粉层" : t < 11.3 ? "静置闷蒸约 30 秒" : t < 15.1 ? "小圈注水至 " + first + " g"
        : t < 16.5 ? "暂停注水，让水位下降" : t < 20.4 ? "继续注水至 " + water + " g" : "等待余液滴完，移走滤杯",
      reading: t < 5.45 ? dose + " g" : Math.round(weight) + " / " + water + " g"
    };
  }

  function doseScoop(ctx, targetX, targetY, t, start) {
    const approach = ease(t, start, start + 1.27);
    const retreat = ease(t, start + 2.48, start + 3.57);
    if (approach === 0 || retreat === 1) return;
    const angle = pulse(t, start + 1.18, start + 2.93, .53) * 1.21;
    const x = mix(-40, targetX - 8, approach * (1 - retreat));
    const y = targetY - 68 - 44 * Math.sin(Math.PI * (approach + retreat));
    ctx.save();
    ctx.translate(x, y);
    // The grains leave the leading rim and fall faster as they approach the bed.
    if (t > start + 1.25 && t < start + 2.59) {
      for (let i = 0; i < 135; i++) {
        const age = (t * 3.5 + i * .619) % 1;
        if (t - age / 3.5 < start + 1.25 || t - age / 3.5 > start + 2.31) continue;
        const spread = 5 + age * 12;
        ctx.fillStyle = i % 4 ? "#4f2816" : "#874321";
        ctx.fillRect(9 + Math.sin(i * 84) * spread, 15 + age * age * 51, 1.9, 2.4);
      }
    }
    ctx.rotate(angle);
    ctx.translate(-43, 6);
    drawSprite(ctx, "scoop");
    const empty = ease(t, start + 1.36, start + 2.42);
    if (empty > 0) {
      ctx.globalAlpha = empty;
      const bowl = ctx.createRadialGradient(40, -3, 3, 43, -7, 24);
      bowl.addColorStop(0, "#b29260");
      bowl.addColorStop(.63, "#88643d");
      bowl.addColorStop(1, "#49321d");
      oval(ctx, 43, -7, 24, 17.7, bowl);
    }
    ctx.restore();
  }

  function handPour(ctx, f, t) {
    const { wet, flow, nozzle } = f;
    const display = t < 2.12 || t > 21.44 ? null : t < 5.09 ? Math.round(f.fill * f.dose) : Math.round(f.weight);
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
    const lifted = ease(t, 21.44, 23.06);
    ctx.translate(-600 * lifted, -94 * Math.sin(lifted * Math.PI * .77));
    drawSprite(ctx, "dripper");
    const seated = ease(t, 1.32, 2.14);
    if (seated) {
      ctx.save();
      ctx.globalAlpha *= seated;
      ctx.beginPath();
      ctx.ellipse(0, -1, 73, 25, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(sprites.paper.image, 0, 0, 352, 124, -74, -26, 148, 51);
      ctx.restore();
    }
    if (t < 2.14) {
      ctx.save();
      const slide = ease(t, .08, 1.54);
      ctx.translate(-340 * (1 - slide), -84 - 25 * Math.sin(slide * Math.PI) + 87 * seated);
      ctx.globalAlpha = 1 - seated;
      drawSprite(ctx, "paper");
      ctx.restore();
    }
    if (f.fill) {
      const r = Math.sqrt(f.fill);
      grounds(ctx, 0, -2, 56 * r, 19 * r, 5 - 2 * wet, wet);
      if (wet) {
        const soaking = pulse(t, 6.5, 21.38, 1.25);
        ctx.save();
        ctx.globalAlpha *= soaking;
        for (let i = 1; i < 40; i++) {
          const x = Math.cos(i * 2.4) * 6.8 * Math.sqrt(i);
          const y = Math.sin(i * 2.4) * 2.3 * Math.sqrt(i);
          const size = (.8 + (i % 4) * .49) * (.82 + .18 * Math.sin(i + t * 3));
          oval(ctx, x, y, size, size * .6, "#39221182", "#b897725c");
        }
        ripples(ctx, nozzle.x - 476, 0, 18, 6, flow, t * 1000);
        ctx.restore();
      }
    }
    ctx.restore();
    doseScoop(ctx, 476, 157, t, 2.07);

    const reach = ease(t, 5.3, 6.56) * (1 - ease(t, 20.41, 21.75));
    if (!reach) return;
    const x = mix(-20, nozzle.x, reach);
    const y = mix(158, nozzle.y, reach);
    stream(ctx, x, y, x + 3, 157 + (nozzle.y - 89) * .42, "water", flow, t * 1000, true);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.23 * flow + .08 * reach);
    ctx.translate(-116, 50);
    drawSprite(ctx, "kettle");
    ctx.restore();
  }

  function espresso(ctx, f, t) {
    const { x, y, pressure } = f;
    shadow(ctx, 493, 378, 152, 19);
    drawSprite(ctx, "machine");
    if (t > 9.45 && t < 18.25) oval(ctx, 564, 148, 7, 7, "#90ab85", "#d8e5ce");
    if (t < 8.6) shadow(ctx, x - 47, 309, 108, 10);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.075 * pulse(t, 6.3, 9.06, .65));
    portafilter(ctx, 0, 0, pressure, f.fitted, f.fill);
    ctx.restore();
    doseScoop(ctx, 260, 272, t, 0);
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
    stream(ctx, 0, -33, 0, level, "coffee", f.coffee, t * 1000, true, t < 10.8 || t > 17.86);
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
      // Follow the basket into the machine, then frame the stream and scale.
      const close = method === "espresso" ? ease(t, 6.6, 10.85) : ease(t, 2.2, 6.28);
      const zoom = method === "espresso" ? .06 + .47 * close : .04 + .15 * close;
      const pivot = method === "espresso" ? 685 : 666;
      const baseline = method === "espresso" ? 315 : 244;
      ctx.setTransform(2 * (1 + zoom), 0, 0, 2 * (1 + zoom), -2 * zoom * pivot, -2 * zoom * baseline);
      ctx.drawImage(still, 0, 0, 720, 430);
      const f = brewFrame(clip.method, t, clip.dose);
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
