"use strict";

// A tapered pitcher, projected from the same high camera as the cup.
// The pouring tip is the origin: pitch changes the projected rim, handle,
// visible liquid and reflections without moving the jet off the lip.
const lattePitcher = (() => {
  const { flowAt } = typeof module === "undefined" ? lattePour : require("./latte-pour.js");
  const { ease, mix, pulse } = typeof module === "undefined" ? demonstration : require("./demonstration.js");
  const radius = 27, lip = 37, base = 33, length = 66;
  const tau = Math.PI * 2, throat = 32;
  const flare = (c, s) => c > 0 ? (lip - radius) * Math.exp(-Math.pow(Math.abs(s) / .285, 1.55)) : 0;
  // Thickness at the point of impact. The lip and the thread sample
  // this same profile at successively later arrival times.
  function rate(p, t) {
    if (!p) return flowAt(t);
    const gate = pulse(t, p.start, p.end, p.edge);
    let width = p.width;
    if (p.lower) width = mix(width, p.wide, ease(t, p.lower - .35, p.lower + .3));
    if (p.cut) width = mix(width, 1.38, ease(t, p.cut - .29, p.cut + .16));
    return gate * width;
  }

  const liquids = {
    milk: { lip: "#fff9e9", body: "#fffbed", end: "#f1e4cb", edge: "#bca98e6b" },
    coffee: { lip: "#b0692c", body: "#743811", end: "#481e09", edge: "#ffc9789c" },
    chocolate: { lip: "#48200f", body: "#351305", end: "#290d05", edge: "#d68b5c88" },
    water: { lip: "#f5eade85", body: "#d4c4ad53", end: "#fee9c782", edge: "#fff9e9dc" }
  };

  function geometry(tool) {
    const theta = tool.pitch * Math.PI / 180;
    const sn = Math.sin(theta), cs = Math.cos(theta);
    const ca = Math.cos(tool.yaw), sa = Math.sin(tool.yaw);
    // Project the two rim directions and the cylinder axis onto the table.
    const bx = ca * cs, by = .91 * sa * cs + .415 * sn;
    const ux = -sa, uy = .91 * ca;
    const ax = ca * sn, ay = .91 * sa * sn - .415 * cs;
    const point = (r, u, z) => [(r - lip) * bx + u * ux + z * ax, (r - lip) * by + u * uy + z * ay];
    const front = Math.atan2(.415 * ca, .415 * sa * cs - .91 * sn);
    const ring = (a, r = radius, z = 0) => {
      const c = Math.cos(a), s = Math.sin(a);
      // The flared spout narrows to a small rounded lip.
      const beak = z === 0 ? flare(c, s) : 0;
      return point(r * c + beak, r * s, z);
    };
    return { point, ring, front, sn, cs, ax, ay };
  }

  function gradient(ctx, p, q, stops) {
    const fill = ctx.createLinearGradient(...p, ...q);
    for (const [k, color] of stops) fill.addColorStop(k, color);
    return fill;
  }

  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // A repeatable satin grain in material space. The brushed grain runs
  // across the cylinder and is shared across playback and all seeks.
  let grain;
  function brush(ctx, g, alpha) {
    if (!grain) {
      grain = document.createElement("canvas");
      grain.width = grain.height = 512;
      const layer = grain.getContext("2d");
      const pixels = layer.createImageData(512, 512);
      let state = 1471;
      for (let i = 0, band = 0; i < pixels.data.length; i += 4) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        const noise = state >>> 24;
        band = band * .84 + noise * .16;
        const tone = Math.max(0, Math.min(255, 127 + (band - 127) * 2 + (noise - 127) * .48));
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = tone;
        pixels.data[i + 3] = 255;
      }
      layer.putImageData(pixels, 0, 0);
    }
    ctx.save();
    ctx.translate(...g.point(0, 0, -25));
    ctx.rotate(Math.atan2(g.ay, g.ax) + Math.PI / 2);
    ctx.globalAlpha = alpha;
    ctx.drawImage(grain, -61, -71, 122, 142);
    ctx.restore();
  }

  function handle(ctx, g) {
    // A bent flat strip welded to the wall opposite the spout.
    const strip = (du, shade, width) => {
      const pt = (b, z) => g.point(b, du + .21 * b, z);
      ctx.beginPath();
      ctx.moveTo(...pt(-24, -5));
      ctx.lineTo(...pt(-43, -5));
      ctx.bezierCurveTo(...pt(-50, -5), ...pt(-56, -8), ...pt(-56, -18));
      ctx.lineTo(...pt(-56, -37));
      ctx.bezierCurveTo(...pt(-56, -49), ...pt(-45, -51), ...pt(-28, -51));
      ctx.lineWidth = width;
      ctx.strokeStyle = shade;
      ctx.stroke();
    };
    const finish = gradient(ctx, g.point(-40, 0, 1), g.point(-40, 0, -53), [
      [0, "#7e705e"], [.12, "#f3e4cf"], [.28, "#ada28e"], [.46, "#746e64"], [.78, "#9e9485"], [1, "#4b4137"]
    ]);
    strip(0, "#443e37", 8.7);
    strip(0, finish, 7.7);
    strip(-3.3, "#fff8eb90", .75);
  }

  function body(ctx, g, tool) {
    const near = g.front - Math.PI / 2, far = g.front + Math.PI / 2;
    const left = g.ring(near, base, -length);
    const right = g.ring(far, base, -length);
    handle(ctx, g);
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) ctx.lineTo(...g.ring(near + i * Math.PI / 60));
    for (let i = 60; i >= 0; i--) ctx.lineTo(...g.ring(near + i * Math.PI / 60, base, -length));
    ctx.closePath();
    ctx.save();
    ctx.clip();
    const glint = .59 + .045 * Math.sin(tool.yaw * 3 + g.sn * 4);
    const copper = tool.ingredient === "coffee";
    const metal = gradient(ctx, left, right, copper ? [
      [0, "#40261a"], [.1, "#7b4126"], [.27, "#b97549"], [.37, "#e3ab7e"],
      [.5, "#925235"], [glint, "#66311c"], [.73, "#db905a"], [.82, "#ffe4bb"],
      [.93, "#b06031"], [1, "#713d26"]
    ] : [
      [0, "#352f28"], [.025, "#6e6458"], [.09, "#96897b"], [.19, "#7b6f5f"],
      [.32, "#b8b1a5"], [.38, "#c7bfb2"], [.43, "#a89d90"], [.52, "#786d61"],
      [glint, "#6a6156"], [glint + .07, "#a69887"], [.775, "#e5dbcb"],
      [.82, "#fff4e4"], [.9, "#bdb19e"], [.975, "#867866"], [1, "#decfbc"]
    ]);
    ctx.fillStyle = metal;
    ctx.fill();
    const edge = gradient(ctx, g.point(0, 0, 7), g.point(0, 0, -length - 9), [
      [0, "#45280130"], [.22, "#b99b6f04"], [.65, "#ffebbb1c"], [1, "#3b2c1952"]
    ]);
    ctx.fillStyle = edge;
    ctx.fill();
    brush(ctx, g, .096);
    ctx.restore();
    ctx.lineWidth = .28;
    ctx.strokeStyle = "#58452891";
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) ctx.lineTo(...g.ring(near + i * Math.PI / 60, base - .08, -length + .7));
    ctx.lineWidth = .8;
    ctx.strokeStyle = "#4d423365";
    ctx.stroke();
    ctx.lineWidth = .23;
    ctx.strokeStyle = "#ffe9c6b0";
    ctx.stroke();
  }

  // The liquid stays level in world space. Intersect it with the tapered
  // steel wall at each azimuth. The flared channel blends into the wall
  // partway down the jug, and no part of the pool extends past the floor.
  function wetLine(g, tool) {
    const points = [];
    const head = .32 * tool.lipWidth - 8.5 * (1 - tool.open);
    for (let j = 0; j <= 128; j++) {
      const a = j * tau / 128;
      const c = Math.cos(a), s = Math.sin(a);
      const channel = flare(c, s);
      const bank = 1.18 * tool.roll * s;
      const rise = (lip - radius * c) * g.sn - head - bank;
      const slope = g.cs + g.sn * c * (base - radius) / length;
      let depth = rise / slope;
      if (depth < throat) depth = (rise - g.sn * channel) / (slope - g.sn * channel / throat);
      if (depth > length) continue;
      depth = Math.max(0, depth);
      const r = radius + (base - radius) * depth / length;
      const reach = r * c + channel * Math.max(0, 1 - depth / throat);
      points.push(g.point(reach, r * s, -depth));
    }
    return points;
  }

  function mouth(ctx, g, tool) {
    const { ring, point } = g;
    const a = ring(g.front - Math.PI / 2), b = ring(g.front + Math.PI / 2);
    const rim = new Path2D();
    for (let i = 0; i <= 144; i++) rim.lineTo(...ring(i * tau / 144));
    rim.closePath();
    ctx.save();
    ctx.clip(rim);
    ctx.fillStyle = gradient(ctx, a, b, [
      [0, "#81735f"], [.1, "#5b5145"], [.26, "#847665"], [.39, "#c3b6a4"],
      [.56, "#8e8070"], [.73, "#645849"], [.92, "#433a31"], [1, "#867662"]
    ]);
    ctx.fill(rim);
    brush(ctx, g, .069);
    // Reflected light falls off into the back of the jug.
    const shade = gradient(ctx, point(-radius, 0, 0), [0, 0], [
      [0, "#1e181477"], [.65, "#2c1e1210"], [1, "#f7e3b727"]
    ]);
    ctx.fillStyle = shade;
    ctx.fill(rim);
    ctx.beginPath();
    for (const p of wetLine(g, tool)) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, point(-radius, 0, 0), [0, 0], tool.ingredient === "coffee" ? [
      [0, "#261007"], [.22, "#49210b"], [.46, "#873d10"], [.7, "#ad5c21"], [1, "#b0692c"]
    ] : [
      [0, "#b9ab99"], [.2, "#d8cdbb"], [.53, "#f4ebda"], [.88, "#fffbec"], [1, "#fff9e8"]
    ]);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.lineWidth = 3;
    ctx.strokeStyle = tool.ingredient === "coffee" ? "#ffd18d60" : "#8373601a";
    ctx.stroke();
    brush(ctx, g, .023);
    ctx.restore();
    ctx.strokeStyle = "#fff4dd82";
    ctx.lineWidth = .33;
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#453828";
    ctx.lineWidth = .94;
    ctx.stroke(rim);
    ctx.strokeStyle = gradient(ctx, a, b, [
      [0, "#f9ecd7"], [.21, "#c4b298"], [.34, "#fff6ed"], [.5, "#bfb6a5"],
      [.59, "#fffbe9"], [.7, "#d2b99d"], [.86, "#fffcf7"], [1, "#fff4e3"]
    ]);
    ctx.lineWidth = .63;
    ctx.stroke(rim);
  }

  // A continuous, accelerating ribbon. Its parabolic centreline leaves
  // the beak at an angle and lands at the same coordinates used by the foam.
  function jet(tool, k) {
    const { x, y, px, py, height, bendX, bendY } = tool;
    const arc = k * (1 - k);
    const gravity = .77 * height;
    const local = rate(tool.profile, tool.t + (1 - k) * tool.flight);
    const r = local * .5 * (1 + .48 * Math.exp(-6 * k)) / Math.pow(1 + height * k * .054, .24);
    return {
      x: px + k * (x - px) + bendX * arc,
      y: py + k * (y - py) + (bendY - gravity) * arc,
      vx: x - px + bendX * (1 - 2 * k),
      vy: y - py + (bendY - gravity) * (1 - 2 * k),
      r
    };
  }

  function stream(ctx, tool) {
    const { width, height, x, y, px, py } = tool;
    if (width < .015 && tool.lipWidth < .015) return;
    const ink = liquids[tool.ingredient];
    const impact = jet(tool, 1);
    if (height > 9 && width > .12 && tool.ingredient !== "chocolate") {
      const depression = ctx.createRadialGradient(x, y, .05, x, y, 2 * width);
      depression.addColorStop(0, "#632b12c4");
      depression.addColorStop(.33, "#4e280b77");
      depression.addColorStop(.52, "#fff2c949");
      depression.addColorStop(1, "#fff4cb00");
      ellipse(ctx, x, y, 2 * width, width * 1.9, depression);
    } else if (tool.ingredient === "milk") {
      // The low stream turns into a fan of foam at the contact point.
      const r = 1.42 * impact.r;
      if (r > 0) {
        const film = ctx.createRadialGradient(x, y, 0, x, y, r);
        film.addColorStop(0, "#fffcec");
        film.addColorStop(.51, "#fff6e3b2");
        film.addColorStop(1, "#fffce500");
        ellipse(ctx, x, y, r, r, film);
      }
    }
    const frames = [];
    for (let i = 0; i <= 20; i++) {
      const k = i / 20;
      const p = jet(tool, k);
      const a = Math.atan2(p.vy, p.vx);
      frames.push({ ...p, dx: Math.sin(a) * p.r, dy: -Math.cos(a) * p.r });
    }
    ctx.beginPath();
    for (const p of frames) ctx.lineTo(p.x + p.dx, p.y + p.dy);
    ctx.quadraticCurveTo(x, y + impact.r * 1.5, x - frames[20].dx, y - frames[20].dy);
    for (let i = 19; i >= 0; i--) {
      const p = frames[i];
      ctx.lineTo(p.x - p.dx, p.y - p.dy);
    }
    ctx.fillStyle = gradient(ctx, [px, py], [x, y], [[0, ink.lip], [.72, ink.body], [1, ink.end]]);
    ctx.fill();
    ctx.beginPath();
    for (const p of frames) if (p.r > .05) ctx.lineTo(p.x - p.dx * .82, p.y - p.dy * .82);
    ctx.strokeStyle = ink.edge;
    ctx.lineWidth = Math.max(.025, .21 * width);
    ctx.stroke();
    if (tool.ingredient === "water" && width > .15) {
      const glints = gradient(ctx, [px, py], [x, y], [[0, "#fff1d599"], [.62, "#a4804f40"], [1, "#fffae0bd"]]);
      ctx.beginPath();
      for (const p of frames) ctx.lineTo(p.x + p.dx * .92, p.y + p.dy * .92);
      ctx.lineWidth = .27 * width;
      ctx.strokeStyle = glints;
      ctx.stroke();
    }
  }

  function draw(ctx, tool) {
    const g = geometry(tool);
    const { px, py, height } = tool;
    const size = tool.ingredient === "coffee" ? .78 : 1.24;
    const width = tool.lipWidth / size;
    const lipColor = liquids[tool.ingredient].lip;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(size, size);
    const [sx, sy] = g.point(0, 0, -29);
    const shadowY = sy + height / size + 13;
    const shade = ctx.createRadialGradient(sx + 8, shadowY, 6, sx + 8, shadowY, 53);
    shade.addColorStop(0, "#35220e62");
    shade.addColorStop(.53, "#35220e2e");
    shade.addColorStop(1, "#2b180800");
    ellipse(ctx, sx + 8, shadowY, 54, 53, shade);
    body(ctx, g, tool);
    mouth(ctx, g, tool);
    if (width) {
      // Round the transition from the channel to the free jet at the lip.
      ellipse(ctx, 0, 0, .73 * width, .72 * width, lipColor);
      ctx.beginPath();
      ctx.moveTo(...g.point(20, -5, -6));
      ctx.quadraticCurveTo(...g.point(30, -3, -4), width * .56, -width * .44);
      ctx.lineTo(-width * .56, width * .44);
      ctx.quadraticCurveTo(...g.point(30, 3, -4), ...g.point(20, 5, -6));
      ctx.fillStyle = gradient(ctx, g.point(20, 0, -6), [0, 0], [[0, lipColor + "00"], [1, lipColor]]);
      ctx.fill();
    }
    ctx.restore();
    stream(ctx, tool);
  }

  return { geometry, wetLine, rate, jet, stream, draw };
})();

if (typeof module !== "undefined") module.exports = lattePitcher;
