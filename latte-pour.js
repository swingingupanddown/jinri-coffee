"use strict";

// Coordinates are in the cup plane. +v points down the stem and u follows
// the rocking wrist. Timing follows the retained 24 fps matcha pour study.
const lattePour = (() => {
  const { ease, mix, pulse, clamp } = typeof module === "undefined" ? demonstration : require("./demonstration.js");
  const duration = 24;
  // The spout pushes along +v. Project both the wrist and the pattern
  // through the same camera so a forward push can't turn into a side cut.
  const heading = 1.05;
  const angle = heading - Math.PI / 2;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const plane = (u, v) => [u * cos - v * sin, .91 * (v * cos + u * sin)];

  // Integral of a smooth opening / closing valve. The surface can only
  // rise while milk is arriving, including the short tails on the lifts.
  function volume(t, a, b, edge) {
    const total = b - a - edge;
    const s = Math.min(t - a, b - t);
    const k = clamp(s / edge);
    const amount = s < edge ? edge * k ** 3 * (1 - k / 2) : s - edge / 2;
    return t < (a + b) / 2 ? amount / total : 1 - amount / total;
  }

  // Two rippled pushes, then three small placements on the same axis.
  // Last placement narrows straight into the cut instead of stopping.
  const pours = [
    { start: 6.48, end: 10.22, edge: .31, from: -11, to: 3.5, rocks: 8.6, swing: 4.62, dose: .224, width: 5.2 },
    { start: 11.22, end: 13.29, edge: .21, from: -17, to: -9.4, rocks: 4.9, swing: 3.1, dose: .114, width: 4.8 },
    { start: 14.21, end: 15.31, edge: .21, from: -23.7, to: -20.2, rocks: 0, swing: 0, dose: .049, width: 4.1 },
    { start: 16.08, end: 16.96, edge: .17, from: -31.6, to: -27.3, rocks: 0, swing: 0, dose: .037, width: 3.8 },
    { start: 17.46, end: 19.16, edge: .32, from: -38.3, to: -34.8, rocks: 0, swing: 0, dose: .048, width: 3.6 }
  ];
  const lastPour = pours[pours.length - 1];
  const cutStart = lastPour.to;
  const cutLength = 44 - cutStart;
  const cutX = q => -.73 * Math.sin(Math.PI * q);
  const sweep = (p, t) => {
    const time = clamp((t - p.start) / (p.end - p.start));
    // The first turns are wider and slightly slower than the last turns.
    return p.rocks * time * (.72 + .42 * time - .14 * time * time);
  };
  const fall = (t, a, b) => 1 - ease(t, a, b);
  const turnAt = t => 4.95 * t - .24 * Math.sin(4.95 * t);
  function lowRate(p, t) {
    const q = volume(t, p.start, p.end, p.edge);
    return p.width * pulse(t, p.start, p.end, p.edge)
      * (1 - .08 * q + .046 * Math.sin(sweep(p, t) * Math.PI * 2));
  }

  function flowAt(t) {
    const turn = turnAt(t);
    let rate = pulse(t, .57, 4.98, .39) * (2.57 + .2 * Math.sin(turn - .3));
    for (const p of pours) {
      if (t <= p.start || t >= p.end) continue;
      rate += lowRate(p, t);
    }
    return rate + 1.57 * ease(t, 18.84, 19.16) * fall(t, 20.82, 21.08);
  }

  function sample(t) {
    const base = volume(t, .57, 4.98, .39);
    const circle = pulse(t, .36, 5.21, .62);
    const turn = turnAt(t);
    const lift = ease(t, 18.72, 19.36);
    const cut = volume(t, 19.08, 20.99, .39);
    const width = flowAt(t);
    let height = 29 + 4.4 * Math.sin(turn + .24) * circle + 7 * ease(t, 4.1, 5.06)
      - 32.15 * ease(t, 5.12, 6.54);
    let level = .215 + .283 * base + .03 * volume(t, 18.95, 21.08, .3);
    let v = 9.2 * circle * Math.sin(turn) + pours[0].from * ease(t, 4.94, 6.42);
    let u = (13.8 - 4 * base) * circle * Math.cos(turn);
    let roll = 0, open = pulse(t, .09, 5.15, .41);
    const amounts = [];
    for (const [i, p] of pours.entries()) {
      const q = volume(t, p.start, p.end, p.edge);
      const valve = pulse(t, p.start, p.end, p.edge);
      const rocking = Math.sin(sweep(p, t) * Math.PI * 2);
      amounts.push(q);
      level += p.dose * q;
      if (i) {
        const prev = pours[i - 1];
        // Lift clear, draw back towards the near rim, then come down
        // moving forward. The second placement has the longest reset.
        const rest = prev.end + .62 * (p.start - prev.end);
        const back = [0, 16, 9, 5, 3][i];
        v += (p.from - back - prev.to) * ease(t, prev.end - .05, rest)
          + back * ease(t, rest, p.start + .035);
        height += [0, 21, 14, 10, 8][i] * pulse(t, prev.end - .19, p.start + .02, (p.start - prev.end + .21) * .46);
      }
      v += (p.to - p.from) * q;
      // Ease into the first swing while a pool collects under the spout.
      const sweepSize = (1 - .48 * q) * (.64 + .36 * ease(q, 0, .1));
      u += p.swing * sweepSize * rocking * valve;
      roll += rocking * valve * (1 - .53 * q);
      open += pulse(t, p.start - .19, p.end + .01, p.edge + .07);
    }
    // Decanting gradually requires more wrist rotation. At each break the
    // barista rocks back only enough for the meniscus to retreat from the lip.
    const pitch = 25 + 10 * ease(t, 0, .46) + 33 * (level - .215) + 9.6 * open + .39 * roll
      + 5.1 * lift - 18 * ease(t, 20.89, 21.72);
    height += 16 * lift + 12 * ease(t, 20.85, 21.45) - 1.36 * ease(t, 7, 15) + .19 * roll;
    v += cutLength * cut;
    u += .45 * Math.sin(t * 2.7) * pulse(t, 5.4, 19.1, 1) + cutX(cut);
    const [x, y] = plane(u, v);
    return { t, level, x, y, u, v, base, lift, cut, pitch, height, width, roll, open, amounts };
  }

  function pitcher(d, x, y) {
    const { t, pitch, height, width, roll } = d;
    const reach = ease(t, -.32, .48) * fall(t, 21.08, 22.22);
    if (reach === 0) return null;
    const flight = .022 * Math.sqrt(height);
    const ahead = sample(t + flight);
    // Rotate about the wrist behind the spout. Most of the lateral
    // movement is at the lip, with a smaller motion at the base.
    const lead = .56;
    const sway = mix(d.u, ahead.u, lead);
    const yaw = heading - .45 * fall(t, 4.95, 6.78) - .011 * sway
      + .039 * Math.sin(t * 1.27) - .23 * d.lift;
    const travel = 1.36 + 1.73 * Math.sqrt(height);
    // The centre of a falling filament lags a reversing spout.
    // Sample halfway through its flight instead of bending it by a
    // constant amount on both halves of the wrist movement.
    const mid = sample(t + .5 * flight);
    const bendX = lead * 4 * (mid.x - .5 * (d.x + ahead.x));
    const bendY = lead * 4 * (mid.y - .5 * (d.y + ahead.y));
    const tipX = x + lead * (ahead.x - d.x) - travel * Math.cos(yaw);
    const tipY = y + lead * (ahead.y - d.y) - height - .91 * travel * Math.sin(yaw);
    const px = mix(62, tipX, reach);
    const py = mix(-48, tipY, reach) - (18 + 42 * d.cut) * Math.sin(Math.PI * reach);
    // Sample the lip ahead of impact. At shut-off the last thread
    // keeps falling after the milk has already left the beak.
    const lipWidth = ahead.width;
    // The meniscus reaches the lip before the first thread and only
    // recedes once the thread has separated, even on the shortest lift.
    const atLip = t + flight;
    const wet = (a, b) => ease(atLip, a - .24, a) * fall(atLip, b, b + .23);
    let open = wet(.57, 4.98);
    for (const p of pours) open = Math.max(open, wet(p.start, p === lastPour ? 21.08 : p.end));
    return { ingredient: "milk", t, x, y, px, py, height, width, lipWidth, flight, bendX, bendY, pitch, yaw, roll, open };
  }

  // Track the boundaries between foam and crema as material lines.
  // A turn releases a pale ribbon, then a narrow fold of crema. Both are
  // carried by all later pours. No outline of the finished flower is stored.
  const hz = 48;
  const start = pours[0].start;
  const coast = .32;
  const lastTick = Math.ceil((lastPour.end + coast - start) * hz);
  const timeAt = tick => start + tick / hz;
  const turns = [];
  for (const [layer, p] of pours.entries()) {
    const count = Math.round(p.rocks) || 1;
    for (let i = 0; i < 2 * count - 1; i++) {
      const inside = i % 2 === 1;
      // Shorter wrist passes leave finer seams of crema as the swing settles.
      const seam = .658 + .045 * Math.sin(i) + .187 * (i / (2 * count)) ** 2;
      const beat = Math.floor(i / 2) + (inside ? seam : 0);
      let tick = Math.ceil((p.start - start) * hz);
      while (tick <= lastTick && sweep(p, timeAt(tick)) < beat) tick++;
      turns.push({ tick, layer, inside });
    }
  }

  // Effective spread, forward speed and reach for the two rocked pours
  // and the three diminishing heart placements, in cup coordinates.
  const currents = [
    { spread: 87, speed: 3.72, reach: 1 },
    { spread: 40, speed: 3.35, reach: .855 },
    { spread: 39, speed: 2.32, reach: .46 },
    { spread: 23, speed: 1.71, reach: .39 },
    { spread: 10, speed: 1.68, reach: .31 }
  ];

  // Only milk arriving now adds area. The broader return current lags
  // the wrist and carries existing foam briefly after each shut-off.
  function current(t) {
    const layer = pours.findIndex(p => t >= p.start && t < p.end + coast);
    if (layer < 0) return null;
    const p = pours[layer];
    const rate = s => p.width * pulse(s, p.start, p.end, p.edge) / hz;
    const now = rate(t);
    const tail = .54 * now + .29 * rate(t - .13) + .17 * rate(t - coast);
    const q = volume(t, p.start, p.end, p.edge);
    const phase = 2 * Math.PI * sweep(p, t);
    const model = currents[layer];
    return {
      t, layer, v: mix(p.from, p.to, q),
      roll: p.rocks ? Math.cos(phase + .05) : 0,
      area: lowRate(p, t) * model.spread / hz,
      speed: tail * model.speed,
      reach: model.reach,
      curl: layer >= 2 ? .00445 : .0038,
      drift: .055 * Math.sin(phase) * now
    };
  }

  // Release a little arc at the impact point. Sampling more densely on
  // the inside of the bend keeps the returning tips rounded as they stretch.
  function seed(layer, v) {
    const steps = 80;
    const points = new Float32Array(2 * (2 * steps + 1));
    for (let j = -steps; j <= steps; j++) {
      const u = j / steps;
      const a = Math.PI * (layer < 2 ? .98 : 1) * u * (1.24 - .24 * u * u);
      points[2 * (j + steps)] = .36 * Math.sin(a);
      points[2 * (j + steps) + 1] = v + .31 * Math.cos(a);
    }
    return points;
  }

  function advect(points, flow, age) {
    const { area, speed, v, layer, reach, curl, drift, roll } = flow;
    for (let j = 0; j < points.length; j += 2) {
      let x = points[j], y = points[j + 1];
      // Radial expansion adds area, not a fixed radius. The surface
      // slows close to the cup wall. Depth here is in the tilted cup plane.
      const edge = 55 * 55 - x * x - y * y;
      const r2 = x * x + (y - v) ** 2 / (layer === 0 ? .61 : .65);
      // As the wrist changes direction, milk reaches the near bank
      // first. Delay the far end of each new fold by part of a swing.
      const sideWave = x / Math.sqrt(r2 + .1);
      const lag = layer < 2 ? ease(age + .059, 0, .16 * (1 - .67 * sideWave)) : 1;
      const bank = lag * (1 + .33 * roll * sideWave);
      const spread = Math.sqrt(1 + area * bank * clamp(edge / 1100) / Math.max(.02, r2));
      x *= spread;
      y = v + (y - v) * spread;

      // Two counter-rotating currents carry the front forward through
      // the centre and curl the milk back at either side of the spout.
      const u = x / reach, w = (y - v) / reach;
      const falloff = 1 + .003 * w * w + .001 * u * u;
      const g = lag * speed * clamp(edge / 1350) / (falloff * falloff);
      x += g * u * w * .00315 + drift / falloff;
      y += g * (1 - curl * u * u);
      const side = Math.sign(x), r = Math.abs(x);
      if (layer < 2) {
        const draw = speed * .265 * ease(-w, 0, 6) * ease(15 - Math.abs(u), 0, 15);
        y += draw;
        x -= .09 * u * draw;
        y += .057 * speed * roll * u / falloff;
      } else {
        y += speed * .37 * ease(-w, 0, 7) * ease(11 - Math.abs(u), 0, 11);
      }
      if (layer === 1) {
        // The second push opens the first cup of foam into two wings.
        const turn = speed * .0098 * ease(r, 3, 18) * ease(Math.sqrt(x * x + y * y), 12, 34) * side;
        x += turn * (y + 2);
        y += speed * .63 * clamp(1 - y / 48) * ease(y, -4, 13) / (1 + .004 * x * x);
        y -= turn * (x - 10 * side) + speed * .28 * ease(r, 12, 25) * ease(-y, -18, 9) * clamp((y + 44) / 20);
      } else if (layer === 2) {
        y -= speed * .35 * ease(r, 3, 12) * ease(29 - r, 0, 14) * ease(-y, -3, 13) * ease(y, -27, -8);
      }
      points[j] = x;
      points[j + 1] = y;
    }
  }

  // Integrate in cup time, independent of display fps. Sparse snapshots
  // keep scrubbing, looping and the reduced-motion still deterministic.
  const interval = hz / 2;
  const snapshots = new Map([[0, []]]);
  let tick = 0, lines = [];
  function step(state, index) {
    const flow = current(timeAt(index));
    if (!flow) return;
    while (turns[state.length]?.tick <= index) state.push(seed(flow.layer, flow.v));
    for (const [n, points] of state.entries()) advect(points, flow, flow.t - timeAt(turns[n].tick));
  }

  const copy = list => list.map(points => points.slice());
  function advance(to) {
    const anchor = to - to % interval;
    if (to < tick || (anchor > tick && snapshots.has(anchor))) {
      tick = anchor;
      lines = copy(snapshots.get(tick));
    }
    while (tick < to) {
      step(lines, ++tick);
      if (tick % interval === 0 && !snapshots.has(tick)) snapshots.set(tick, copy(lines));
    }
    return lines;
  }

  // Lift and draw through the pool. A point behind the jet is pulled a
  // fraction of the distance travelled since contact, never past the jet.
  function pull(x, y, d) {
    const distance = d.v - y;
    if (!d.cut || distance <= 0) return [x, y];
    const centre = cutX(clamp((y - cutStart) / cutLength));
    const offset = x - centre;
    const strength = (11.5 + .016 * y) * Math.exp(-Math.abs(offset) / (4.24 + .071 * y));
    const notch = 5.75 * Math.exp(-offset * offset / 17) * ease(-y, 32, 41);
    const draw = fall(Math.abs(offset), 15, 30) * ease(d.cut, 0, .15) * (strength * ease(y, -38, -26) + notch);
    const wake = draw * distance / Math.sqrt(distance * distance + draw * draw);
    return [x - .017 * offset * wake, y + wake];
  }

  function surface(d) {
    if (d.t <= start) return [];
    const clock = Math.min(lastTick, (d.t - start) * hz);
    const frame = Math.floor(clock), fraction = clock - frame;
    const ink = copy(advance(frame));
    // Interpolate the same material points, even between two solver
    // ticks. A new fold first becomes visible at its own release tick.
    if (fraction) {
      const flow = current(timeAt(frame + 1));
      if (flow) {
        for (const [n, points] of ink.entries()) {
          advect(points, flow, flow.t - timeAt(turns[n].tick));
          for (let j = 0; j < points.length; j++) points[j] = mix(lines[n][j], points[j], fraction);
        }
      }
    }
    // The crest follows the stream. Its short wake moves laterally
    // with a delay, while the older folds remain on the surface.
    const trail = sample(d.t - .094);
    const fresh = fall(d.t, 18.84, 19.13) * ease(d.width, 0, 2.3);
    const swirl = .29 * fresh * fall(d.t, 13, 13.5);
    for (const points of ink) {
      for (let j = 0; j < points.length; j += 2) {
        let x = points[j], y = points[j + 1];
        const r2 = x * x + (y - d.v) ** 2;
        const ripple = ease(r2, 2, 140);
        const twist = swirl * Math.exp(-r2 / 176);
        x -= twist * (y - d.v);
        y += twist * x;
        x += (d.u * Math.exp(-r2 / 171) + .3 * trail.u * ripple * Math.exp(-r2 / 280)) * fresh;
        // Shear in the crema carries adjacent lines together.
        x += .98 * Math.sin(.1 * y + .04 * x) + .31 * Math.sin(.19 * y + .09 * x) + .19 * Math.cos(.33 * y - .2 * x);
        y += .032 * x + .4 * Math.cos(.2 * x + .18 * y) + .1 * Math.sin(.6 * x - .48 * y);
        if (d.cut) [x, y] = pull(x, y, d);
        points[j] = x;
        points[j + 1] = y;
      }
    }
    return ink;
  }

  function trace(ctx, points, reverse = false) {
    const end = points.length - 2;
    for (let i = 0; i <= end; i += 2) {
      const j = reverse ? end - i : i;
      ctx.lineTo(points[j], points[j + 1]);
    }
  }

  // A little crema is swept ahead of the white front. Thin, translucent
  // strands stay attached to the same moving edge as it rolls over.
  function fringe(ctx, points, amount) {
    ctx.save();
    ctx.globalAlpha *= .25 * ease(amount, 0, .36);
    ctx.strokeStyle = "#fff4d7";
    for (const scale of [1.035, 1.065, 1.105]) {
      ctx.save();
      ctx.scale(scale, 1 + (scale - 1) * .82);
      ctx.lineWidth = scale > 1.08 ? .48 : .91;
      ctx.beginPath();
      trace(ctx, points);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function deposits(ctx, d) {
    const ink = surface(d);
    ctx.lineJoin = ctx.lineCap = "round";
    for (const [i, front] of ink.entries()) {
      const { inside, layer, tick } = turns[i];
      if (inside) continue;
      const leading = !i || turns[i - 1].layer !== layer;
      ctx.globalAlpha = ease(d.t, timeAt(tick), timeAt(tick) + (leading ? .21 : .067));
      if (leading && layer < 2) fringe(ctx, front, d.amounts[layer]);
      ctx.beginPath();
      trace(ctx, front);
      const back = turns[i + 1]?.inside && ink[i + 1];
      if (back) trace(ctx, back, true);
      ctx.closePath();
      if (layer < 2) {
        ctx.strokeStyle = "#fff3d321";
        ctx.lineWidth = 2.9;
        ctx.stroke();
      }
      ctx.strokeStyle = "#fff2d148";
      ctx.lineWidth = layer < 2 ? .96 : .45;
      ctx.stroke();
      ctx.fillStyle = layer ? "#fffbed" : "#fffaea";
      if (layer < 2) {
        const age = d.t - timeAt(tick);
        ctx.globalAlpha *= .45 + .55 * ease(age, .1, .87);
      }
      ctx.fill();
    }
    // A fine film of entrained milk softens the seam left by the
    // narrowing last swing. It drifts forward with the following push.
    for (let i = 0; i < 2; i++) {
      const p = pours[i];
      const fade = ease(d.t, p.end - .5, p.end + .05) * (1 - d.amounts[i + 1]);
      if (!fade) continue;
      const y = p.to + 4 + 17 * d.amounts[i + 1];
      const wash = ctx.createRadialGradient(0, y, 2, 0, y, 16);
      wash.addColorStop(0, "#fff8df9e");
      wash.addColorStop(.44, "#ffecc281");
      wash.addColorStop(1, "#ffebc300");
      ctx.globalAlpha = fade;
      ctx.fillStyle = wash;
      ctx.fillRect(-16, y - 16, 32, 32);
    }
    ctx.globalAlpha = 1;
    if (d.width && d.lift < 1) {
      // The newest milk bridges the gap between changes of direction.
      // Keep a tapering wake over the last fraction of a wrist swing.
      const last = sample(d.t - .215), mid = sample(d.t - .117);
      const bloom = d.width * 1.49;
      const x = .5 * (mid.u + d.u), y = d.v + .38 * bloom;
      const milk = ctx.createRadialGradient(x, y, .18 * bloom, x, y, bloom);
      milk.addColorStop(0, "#fffcebfa");
      milk.addColorStop(.45, "#fff6dfae");
      milk.addColorStop(1, "#fff2d300");
      ctx.globalAlpha = (1 - d.lift) * ease(d.width, .6, 2.4);
      ctx.fillStyle = milk;
      ctx.fillRect(x - bloom, y - bloom, 2 * bloom, 2 * bloom);
      ctx.beginPath();
      ctx.moveTo(d.u, d.v);
      ctx.quadraticCurveTo(mid.u, mid.v + .53 * bloom, last.u, last.v + .8 * bloom);
      ctx.lineWidth = d.width * .86;
      ctx.strokeStyle = "#fffcebd1";
      ctx.globalAlpha = ease(last.width, .4, 2.3) * (1 - d.lift);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (d.cut) {
      // A narrow thread joins the pulled tips. It thins toward the exit
      // and stays on the exact curved path followed by the stream.
      ctx.beginPath();
      for (const side of [-1, 1]) {
        for (let j = 0; j <= 48; j++) {
          const t = d.cut * (side < 0 ? j : 48 - j) / 48;
          const width = (.75 - .47 * t) * ease(t, 0, .08) * ease(d.cut - t, 0, .08);
          ctx.lineTo(cutX(t) + side * width, cutStart + cutLength * t);
        }
      }
      ctx.fillStyle = "#fff8e4ca";
      ctx.fill();
    }
  }

  let foamCanvas;
  function foam(target, texture, d) {
    if (!d.amounts[0]) return;
    if (!foamCanvas) {
      foamCanvas = document.createElement("canvas");
      foamCanvas.width = foamCanvas.height = 348;
    }
    const ctx = foamCanvas.getContext("2d");
    ctx.setTransform(3, 0, 0, 3, 174, 174);
    ctx.clearRect(-58, -58, 116, 116);
    deposits(ctx, d);
    ctx.globalCompositeOperation = "source-atop";
    ctx.globalAlpha = .51;
    ctx.drawImage(texture, 3, 630, 621, 621, -55, -55, 110, 110);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    target.save();
    target.scale(1, .91);
    target.rotate(angle);
    target.globalAlpha = .93;
    target.drawImage(foamCanvas, -58, -58, 116, 116);
    target.restore();
  }

  // Trace the high pour back through two currents. The impact disturbs
  // the local crema while the rest of the cup rotates more slowly. Dye is
  // sampled in material coordinates, so scrubbing needs no stored frames.
  const dyeSize = 160;
  // Only the dye shader uses a lookup table. Keep the geometry, contact
  // points and flow integration at full precision.
  const quarter = Math.PI / 2;
  const period = 8192;
  const samples = new Float32Array(period);
  const wave = a => samples[(a * (period / (2 * Math.PI))) & (period - 1)];
  let dye;
  function mixture(d, matcha, pixels) {
    const coast = Math.max(0, d.t - 4.78);
    const time = Math.min(d.t, 4.78) + 1.06 * (1 - Math.exp(-coast / 1.06));
    const rotation = (time - .58) * 2.06;
    const pour = pulse(d.t, .55, 5.2, .49);
    const light = matcha ? [235, 241, 176] : [255, 238, 199];
    const dark = matcha ? [26, 54, 6] : [75, 27, 8];
    const cx = .105 * pour * d.u, cy = .105 * pour * d.v;
    const strength = ease(d.t, .56, 1.64) * fall(d.t, 4.1, 9.6) * (1 - .47 * d.base);
    const unit = 108 / dyeSize, wobble = time * .9;
    for (let i = 0, k = 0; i < dyeSize; i++) {
      const y = (i + .5) * unit - 54;
      for (let j = 0; j < dyeSize; j++, k += 4) {
        const x = (j + .5) * unit - 54;
        const fade = clamp((2750 - x * x - y * y) / 1140);
        if (!fade) { pixels[k + 3] = 0; continue; }
        const dx = x - d.u, dy = y - d.v;
        const eddy = pour / (1 + (dx * dx + dy * dy) / 76);
        const u = x - cx + .86 * eddy * dy, v = y - cy - .86 * eddy * dx;
        // An off-axis return current stretches and folds the wake.
        const p = u + 3.22 * wave(.122 * v + wobble) + 1.24 * wave(.18 * u - .209 * v - wobble);
        const q = v + 3.65 * wave(.132 * u - wobble + quarter) + 1.27 * wave(.27 * v + .16 * u + wobble + quarter);
        const phase = rotation / (1 + .00146 * (p * p + 1.14 * q * q));
        const s = wave(phase), c = wave(phase + quarter);
        const a = p * c + q * s, b = q * c - p * s;
        const waves = .17 * a + 1.65 * wave(.18 * b + .06 * a) + .46 * wave(.49 * a + .17 * b + quarter);
        const concentration = .46 * wave(waves) + .29 * wave(waves * 2.17 - .13 * b)
          + .19 * wave(3.7 * waves + .3 * b + quarter) + .16 * wave(.49 * b - .21 * a) + .39 * eddy;
        const color = concentration > 0 ? light : dark;
        pixels[k] = color[0];
        pixels[k + 1] = color[1];
        pixels[k + 2] = color[2];
        pixels[k + 3] = 127 * strength * fade * Math.abs(concentration);
      }
    }
  }

  function mixWake(ctx, d, matcha) {
    if (d.t <= .56 || d.t >= 9.6) return;
    if (!dye) {
      for (let j = 0; j < period; j++) samples[j] = Math.sin(j * 2 * Math.PI / period);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = dyeSize;
      const layer = canvas.getContext("2d");
      dye = { layer, frame: layer.createImageData(dyeSize, dyeSize) };
    }
    mixture(d, matcha, dye.frame.data);
    dye.layer.putImageData(dye.frame, 0, 0);
    ctx.save();
    ctx.scale(1, .91);
    ctx.rotate(angle);
    ctx.drawImage(dye.layer.canvas, -54, -54, 108, 108);
    ctx.restore();
  }

  return { duration, sample, pitcher, flowAt, plane, volume, mixWake, foam, surface, turns, pull, pours };
})();

if (typeof module !== "undefined") module.exports = lattePour;
