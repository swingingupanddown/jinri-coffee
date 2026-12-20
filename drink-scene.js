"use strict";

const drinkScene = (() => {
  const { mix, ease, pulse } = typeof module === "undefined" ? demonstration : require("./demonstration.js");
  const pourStudy = typeof module === "undefined" ? lattePour : require("./latte-pour.js");
  const pitcher = typeof module === "undefined" ? lattePitcher : require("./latte-pitcher.js");
  const finish = typeof module === "undefined" ? drinkSurface : require("./drink-surface.js");
  const { volume, plane } = pourStudy;
  const cup = { x: 174, y: 85, rx: 58, ry: 53 };
  const assets = {
    table: "assets/drink-studio.webp",
    surfaces: "assets/drink-surfaces.webp",
    tools: "assets/drink-tools.webp",
    crema: "assets/drink-crema.webp",
    finishes: "assets/drink-finishes.webp"
  };
  const durations = {
    latte: pourStudy.duration, matcha: pourStudy.duration, cappuccino: 12.5, americano: 10.8,
    "flat-white": 11.9, "espresso-macchiato": 9.4, "caffe-mocha": 14.8, affogato: 9.8
  };
  function clip(id) { return { id, duration: durations[id] }; }

  const shot = { ingredient: "coffee", start: 1.04, end: 3.27, edge: .35, width: 3.05 };
  const dessert = { ingredient: "coffee", start: 1.32, end: 5.91, edge: .48, width: 2.71 };
  const sauce = { ingredient: "chocolate", start: 1.12, end: 3.16, edge: .26, width: 3.18 };
  const kettle = { ingredient: "water", start: 5.52, end: 8.23, edge: .42, width: 3.77 };
  const milk = {
    cappuccino: { ingredient: "milk", start: 5.57, lower: 7.54, end: 9.46, edge: .36, width: 2.6, wide: 5.45 },
    "flat-white": { ingredient: "milk", start: 5.57, lower: 7.38, cut: 8.53, end: 9.68, edge: .27, width: 2.7, wide: 4.6 },
    "caffe-mocha": { ingredient: "milk", start: 8.46, lower: 10.22, end: 12.43, edge: .33, width: 2.54, wide: 4.26 }
  };

  const amount = (p, t) => volume(t, p.start, p.end, p.edge);
  // A shallow bed covers the bottom first. As the cup fills the sides
  // hide less of the liquid, and the visible centre rises towards the rim.
  const depth = level => 18 * (1 - level) / (1 + 2.1 * level);
  function pour(p, t, f, motion) {
    const reach = ease(t, p.start - 1.04, p.start - .16) * (1 - ease(t, p.end, p.end + 1.02));
    if (!reach) return null;
    const { ingredient } = p;
    const coffee = ingredient === "coffee", dairy = ingredient === "milk";
    const [dx, dy, height] = motion(t);
    const x = f.x + dx, y = f.y + dy;
    const flight = .022 * Math.sqrt(height);
    const atLip = t + flight;
    const open = pulse(atLip, p.start - .23, p.end + .23, .23);
    const q = amount(p, t);
    const tilt = pulse(t, p.start - .46, p.end + .32, .49) * (coffee || dairy ? 1 : .76 + .31 * q);
    const pitch = 24 + (coffee ? 25 : 20) * tilt + 23 * q;
    const yaw = dairy ? .77 + .24 * ease(t, p.lower - .6, p.lower + .32) - .009 * dx
      : coffee ? .66 + .145 * q - .006 * dx : ingredient === "water" ? .33 : .59;
    const travel = (dairy ? 2.08 : coffee ? 1.58 : 1.26) * Math.sqrt(height);
    const [mx, my] = motion(t + flight / 2);
    const [ax, ay] = motion(atLip);
    const lead = .5 - .13 * (1 - ease(height, 4, 12));
    const px = mix(-16, x - travel * Math.cos(yaw) + lead * (ax - dx), reach);
    const py = mix(54, y - height - .91 * travel * Math.sin(yaw) + lead * (ay - dy), reach)
      - 23 * Math.sin(Math.PI * reach);
    return {
      ingredient, t, x, y, px, py, height, yaw, pitch, tilt, open, flight, profile: p,
      roll: dairy ? .44 * Math.sin(4.3 * t) : .12 * Math.cos(2.6 * t),
      bendX: 4 * lead * (mx - .5 * (dx + ax)), bendY: 4 * lead * (my - .5 * (dy + ay)),
      width: pitcher.rate(p, t), lipWidth: pitcher.rate(p, atLip)
    };
  }

  function spoon(f, stir) {
    const { t } = f;
    const enter = stir ? 4.22 : 4.55, leave = stir ? 6.49 : 6.81;
    const reach = ease(t, enter, enter + .92) * (1 - ease(t, leave, leave + .95));
    if (!reach) return null;
    const turn = f.stir * 4.8 * Math.PI - Math.PI * .76;
    const radius = 15 * pulse(t, 4.94, 6.76, .37);
    const dip = stir ? pulse(t, 5, 6.78, .3) : ease(t, 5.36, 6.02) * (1 - ease(t, 6.64, 7.17));
    const dx = stir ? radius * Math.cos(turn) : 6 - 16 * f.foam;
    const dy = stir ? .91 * radius * Math.sin(turn) : -4 + 6 * f.foam;
    const height = (1 - dip) * 22;
    const px = mix(-16, f.x + dx, reach);
    const py = mix(65, f.y + dy - height, reach) - 18 * Math.sin(Math.PI * reach);
    return { ingredient: "spoon", px, py, x: px, y: py + height, height, width: 0,
      dip, angle: .32 + (stir ? .013 * dy : .24 * f.foam), load: stir ? 0 : 1 - f.foam };
  }

  function milkMotion(id, p, t) {
    const flat = id === "flat-white";
    const high = 1 - ease(t, p.lower - .78, p.lower + .05);
    const run = volume(t, p.lower, p.end, .24);
    const cut = flat ? volume(t, p.cut, p.end - .09, .23) : 0;
    const low = flat ? volume(t, p.lower, p.cut, .19) : run;
    const a = (t - p.start) * 5.32;
    const r = high * (10.5 - 3.4 * amount(p, t));
    let u = r * Math.cos(a), v = r * .74 * Math.sin(a);
    if (flat) {
      u += 1.34 * Math.sin(4.7 * Math.PI * low) * pulse(t, p.lower, p.cut, .18);
      v += (-10 + 6 * low + 38 * cut) * (1 - high);
    } else if (id === "caffe-mocha") {
      const [x, y] = finish.spiral(run);
      u += x * (1 - high);
      v += y * (1 - high);
    } else {
      u += (1 - high) * 2.4 * Math.sin(6.2 * low);
      v += (1 - high) * mix(-5, 2, low);
    }
    const lift = flat ? ease(t, p.cut - .32, p.cut + .12) : ease(t, p.end - .32, p.end + .05);
    const height = 3.28 + (25 + 2.4 * Math.sin(a)) * high + 16 * lift;
    return { u, v, low, cut, height };
  }

  function drinkFrame(id, t) {
    const f = { id, t, x: cup.x, level: 0, milk: 0, foam: 0, dark: 0, sauce: 0, stir: 0, tool: null };
    let caption;
    const flat = id === "flat-white", mac = id === "espresso-macchiato", mocha = id === "caffe-mocha";
    if (id === "latte" || id === "matcha") {
      const d = f.design = pourStudy.sample(t);
      f.level = d.level;
      f.milk = d.base;
      f.y = cup.y + 12 * (1 - d.level);
      f.tool = pourStudy.pitcher(d, f.x + d.x, f.y + d.y);
      caption = t < .57 ? (id === "matcha" ? "备好抹茶液与细奶泡" : "备好浓缩与细奶泡")
        : t < 5 ? "高位细流，绕圈融合" : t < 6.48 ? "停流，放低缸嘴"
        : t < 10.22 ? "贴近液面，左右轻摆铺开双翼" : t < 11.22 ? "收住奶流，退回双翼之间"
        : t < 13.29 ? "缩小摆幅，向前推入第二层" : t < 17.46 ? "两次短注，叠出花心"
        : t < 18.85 ? "靠近液面，注入最后一层" : t < 21.08 ? "提缸收细，穿过花心" : "展翼郁金香";
    } else if (id === "affogato") {
      const dose = amount(dessert, t);
      f.level = .68 * dose;
      f.dark = 1;
      f.y = cup.y + depth(f.level);
      f.melt = .76 * dose + .24 * ease(t, dessert.start, 8.14);
      f.tool = pour(dessert, t, f, s => {
        const [x, y] = finish.onScoop(amount(dessert, s));
        return [x, y - depth(f.level), 27 + 6 * Math.cos(1.37 * s)];
      });
      caption = t < dessert.start ? "杯中放一球香草冰淇淋" : t < dessert.end ? "沿冰淇淋表面淋入热浓缩" : "表面融化，中心依然冰凉";
    } else {
      const p = milk[id];
      f.level = mocha ? .23 : (mac ? .46 : flat ? .37 : .26) * amount(shot, t);
      if (mocha) {
        f.sauce = amount(sauce, t);
        f.stir = volume(t, 5.04, 6.51, .27);
        f.dark = .67 * f.stir;
        f.level += .07 * f.sauce;
        caption = t < 3.9 ? "趁浓缩温热，加入巧克力酱" : t < 7.6 ? "搅匀杯底的巧克力"
          : t < p.lower ? "倒入热牛奶，和巧克力融合" : t < p.end ? "贴近杯面，绕圈注入奶泡" : "牛奶与可可融合";
      } else if (mac) {
        f.foam = volume(t, 6.03, 6.69, .19);
        f.level += .03 * f.foam;
        caption = t < 4.38 ? "小杯盛一份浓缩" : t < 6.83 ? "在中央轻放一勺奶泡" : "保留周围的咖啡油脂";
      } else if (p) {
        if (t < 4.6) caption = flat ? "小杯盛双份浓缩" : "准备一份浓缩";
        else if (t < p.lower) caption = "注入热牛奶，与浓缩融合";
        else if (flat) caption = t < p.cut ? "贴近杯面，轻推奶泡" : t < p.end ? "提缸收细，穿过中心" : "薄薄一层细泡";
        else caption = t < p.end ? "放低缸嘴，铺开绵密奶泡" : "厚奶泡，保留一圈咖啡油脂";
      } else {
        f.dark = amount(kettle, t);
        f.level += .71 * f.dark;
        caption = t < 4.55 ? "先倒入浓缩咖啡" : t < kettle.end ? "沿杯内侧缓慢注入热水" : "水量决定口感的浓淡";
      }

      if (p) {
        const motion = milkMotion(id, p, t);
        const base = amount(p, t);
        f.milk = base;
        f.level = mix(f.level, .96, base);
        f.foam = motion.low * (flat ? .27 : mocha ? .46 : .8);
        f.finish = motion;
        // Match the mixing wake to this recipe's shorter high pour.
        const elapsed = t - p.start;
        f.wake = { u: motion.u, v: motion.v, base, t: .57 + elapsed * 4.4 / (p.lower - p.start) };
      }
      f.y = cup.y + depth(f.level);
      if (!mocha) {
        f.tool = pour(shot, t, f, s => [0, 0, 27 + 4 * Math.sin(s * 1.88)]);
      } else {
        f.tool = pour(sauce, t, f, s => [...finish.syrup(amount(sauce, s), 0), 18]) || spoon(f, true);
      }
      if (!f.tool && p) {
        f.tool = pour(p, t, f, s => {
          const { u, v, height } = milkMotion(id, p, s);
          return [...plane(u, v), height];
        });
      }
      if (!f.tool && mac) f.tool = spoon(f, false);
      if (id === "americano" && !f.tool) {
        f.tool = pour(kettle, t, f, s => {
          const q = amount(kettle, s);
          return [...finish.alongWall(q), 29 - 5 * q];
        });
      }
    }
    const spread = f.design ? f.level ** .156 : Math.sqrt(f.level / (.25 + .75 * f.level));
    return { ...f, rx: cup.rx * spread, ry: cup.ry * spread, caption,
      pointX: f.tool?.x ?? f.x, pointY: f.tool?.y ?? f.y,
      reading: String(Math.floor(t)).padStart(2, "0") + " / " + Math.round(durations[id]) + " s" };
  }

  function drawTool(ctx, photos, f) {
    const p = f.tool;
    if (!p) return;
    if (p.ingredient === "milk" || p.ingredient === "coffee") return pitcher.draw(ctx, p);
    const { px, py } = p;
    ctx.save();
    ctx.translate(px, py);
    if (p.ingredient === "spoon") {
      const stirring = f.id === "caffe-mocha";
      ctx.rotate(p.angle);
      finish.glaze(ctx, 3, p.height + 3, 18, ["#3018068f", "#3518045a", "#28120300"]);
      ctx.scale(.158, .158 * (1 - .33 * (stirring ? p.dip : f.foam)));
      ctx.drawImage(photos.finishes, 23, 847, 578, 153, -478, -78, 578, 153);
      if (stirring && p.dip) {
        ctx.globalAlpha = p.dip;
        finish.glaze(ctx, 5, 0, 101, ["#391503fa", "#401907cc", "#56230a00"]);
      }
      if (p.load) finish.dollop(ctx, photos, 0, 14 * f.foam, 85 * Math.sqrt(p.load));
    } else {
      const water = p.ingredient === "water";
      finish.glaze(ctx, water ? -62 : -22, p.height + 8, water ? 49 : 31, ["#34190983", "#35190444", "#301a0600"]);
      ctx.rotate((water ? .53 : .37) * p.tilt);
      if (water) {
        ctx.scale(.168, .168);
        ctx.drawImage(photos.tools, 901, 10, 635, 462, -609, -146, 635, 462);
      } else {
        ctx.scale(.11, .11);
        ctx.drawImage(photos.finishes, 628, 704, 610, 456, -587, -220, 610, 456);
        if (p.lipWidth > 0) {
          ctx.lineCap = "round";
          ctx.lineWidth = 11 * p.lipWidth;
          ctx.strokeStyle = "#441c0b";
          ctx.beginPath();
          ctx.moveTo(-118, 0);
          ctx.quadraticCurveTo(-57, -6, 0, 0);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
    if (p.ingredient !== "spoon") pitcher.stream(ctx, p);
  }

  function paint(ctx, photos, recipe, t) {
    const f = drinkFrame(recipe.id, t);
    const zoom = f.design ? .085 + .087 * ease(t, 5, 10.8) + .081 * ease(t, 20.65, 22.52)
      : .055 + .124 * ease(t, recipe.duration - 4.15, recipe.duration - 2.45);
    ctx.setTransform(5 * (1 + zoom), 0, 0, 5 * (1 + zoom), -1435 * zoom, -431 * zoom);
    ctx.drawImage(photos.table, 0, -8, 288, 192);
    finish.paint(ctx, photos, f);
    if (f.id === "affogato") finish.affogato(ctx, photos, cup, f);
    drawTool(ctx, photos, f);
    return f;
  }

  const api = { clip, assets, paint, drinkFrame };
  if (typeof module !== "undefined") module.exports = api;
  return api;
})();
