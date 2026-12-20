"use strict";

// Millimetres, millilitres, seconds. The cup's low rim faces -Y.
const FreePour = (() => {
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const dt = 1 / 60;
  const size = 129, mid = (size - 1) / 2;
  const radius = 47.08, capacity = 196, shot = 36, supply = 185;
  const artVolume = capacity / 2;
  // Both the moving surface and the finished drink use the same 14 tones.
  function shadeIndex(pigment, foam, distance) {
    const edge = clamp((distance-51)/10);
    const base = distance>63 ? 1 : Math.round(clamp(pigment*4.7+edge*2.1,0,7));
    return Math.round(base+(13-base)*clamp(foam*1.06-.03));
  }
  const scale = radius / 40;
  const wall = [[0, 40], [15, 36], [28, 28], [35, 14]];
  const slices = [];
  let total = 0;
  for (let i = 0; i < 140; i++) {
    const z = (i + .5) * .25;
    const k = wall.findIndex(([d]) => d > z);
    const [a, r] = wall[k - 1], [b, s] = wall[k];
    const rad = scale * (r + (s - r) * (z - a) / (b - a));
    const area = Math.PI * rad * rad;
    slices.push({ depth: z * scale, rad, area });
    total += area;
  }

  // Integrate horizontal segments of the tilted bowl. The liquid stays level
  // in world space. Intersect its plane with both sides of the vessel.
  function bowl(degrees, ml) {
    const angle = degrees * Math.PI / 180;
    const s = Math.sin(angle), c = Math.cos(angle), rim = radius * s;
    function held(level) {
      let sum = 0;
      for (const { depth, rad, area } of slices) {
        if (!s) {
          sum += area * clamp(.5 + (depth - level) * 4 / scale);
          continue;
        }
        const x = (depth * c - level) / s;
        if (x >= rad) sum += area;
        else if (x > -rad) sum += rad * rad * Math.acos(-x / rad) + x * Math.sqrt(rad * rad - x * x);
      }
      return capacity * sum / total;
    }
    const limit = held(rim);
    let level = rim, high = 60;
    if (ml < limit) {
      for (let i = 0; i < 16; i++) {
        const cut = (level + high) / 2;
        if (held(cut) > ml) level = cut;
        else high = cut;
      }
    }
    function edge(sign) {
      let prevY = sign * radius * c, prevZ = -sign * rim;
      for (let k = 1; k < wall.length; k++) {
        const [d, r] = wall[k];
        const y = scale * (sign * r * c + d * s), z = scale * (d * c - sign * r * s);
        if (z >= level) return prevY + (y - prevY) * (level - prevZ) / (z - prevZ);
        prevY = y;
        prevZ = z;
      }
      return (scale * 35 - level * c) / s;
    }
    const near = edge(-1), far = edge(1), cy = (near + far) / 2;
    const ry = (far - near) / 2;
    // Width at the central chord of the wetted surface.
    const depth = clamp((level * c + cy * s) / scale, 0, 35);
    const j = wall.findIndex(([d], k) => k && d >= depth);
    const [d0, r0] = wall[j - 1], [d1, r1] = wall[j];
    const r = scale * (r0 + (r1 - r0) * (depth - d0) / (d1 - d0));
    const rx = Math.sqrt(Math.max(1, r * r - (cy * c - level * s) ** 2));
    return { s, c, rim, limit, level, cy, rx, ry, near, far };
  }

  const indices = [];
  for (let y = -mid; y <= mid; y++) for (let x = -mid; x <= mid; x++) {
    if (x*x + y*y < mid*mid) indices.push((y + mid) * size + x + mid);
  }
  // Advect narrow folds with a limited cubic correction. Clamp the interpolation
  // to the four donor cells so thin crema channels survive without overshoot.
  function sample(data, x, y) {
    // At the last row or column, interpolate to the far end of the last cell.
    const i = Math.min(x | 0, size-2), j = Math.min(y | 0, size-2), k = i + j * size;
    const a = x - i, b = y - j;
    const c = data[k], d = data[k+1], e = data[k+size], f = data[k+size+1];
    if (c === d && e === f && c === e) return c;
    const low = c + (d-c)*a, high = e + (f-e)*a;
    const linear = low + (high-low)*b;
    if (!i || !j || i>=size-2 || j>=size-2) return linear;
    const xx = (1-b)*((1-a)*(data[k-1]-2*c+d)+a*(c-2*d+data[k+2]))
             + b*((1-a)*(data[k+size-1]-2*e+f)+a*(e-2*f+data[k+size+2]));
    const yy = (1-a)*((1-b)*(data[k-size]-2*c+e)+b*(c-2*e+data[k+size*2]))
             + a*((1-b)*(data[k-size+1]-2*d+f)+b*(d-2*f+data[k+size*2+1]));
    return clamp(linear - .5*(a*(1-a)*xx + b*(1-b)*yy),
      Math.min(c,d,e,f), Math.max(c,d,e,f));
  }

  // A thin moving sheet over a well-mixed reservoir. Concentration and
  // velocity live on the wet ellipse. There is no stroke or pattern input.
  class Surface {
    constructor() {
      this.pools = 0;
      this.floating = false;
      this.foam = new Float32Array(size*size);
      this.next = new Float32Array(size*size);
      this.u = new Float32Array(size*size);
      this.v = new Float32Array(size*size);
      this.crema = new Float32Array(size*size);
      this.tone = new Float32Array(size*size);
      for (const i of indices) {
        const x=i%size-mid, y=Math.floor(i/size)-mid;
        const r=Math.hypot(x,y);
        const t=Math.atan2(y,x)+r*.073;
        this.crema[i]=.42+.19*Math.sin(4*t+r*.18)+.12*Math.sin(3*t-r*.63+Math.sin(x*.16))
          +.17*Math.sin(2*t+r*.17)+.2*clamp((r-41)/20);
      }
      this.motion = 0;
      this.spin = 0;
      this.sweepSpeed = this.sweepTravel = 0;
      this.carryingFoam = false;
      // Passive tracers make surface movement visible before the first bloom.
      this.bubbles = Array.from({length:220}, (_,i) => {
        const r = mid * (.72 + .25 * Math.sqrt((i*.618034) % 1));
        return { x:r*Math.cos(i*2.4), y:r*Math.sin(i*2.4) };
      });
    }
    // Ramp in over a few centimetres of sideways travel under a floating jet.
    get folds() { return clamp((this.sweepTravel-12)/24); }
    step(g, jet, driftX, driftY, texture, previous) {
      const { foam, next, u, v } = this;
      const flow = jet?.rate || 0;
      const speed = jet?.down || 0;
      // Split the incoming jet. A fast fall plunges into the drink, while
      // a low, generous stream supplies buoyant microfoam to the surface.
      const float = clamp((640-speed)/315) * clamp((flow-5)/14) * texture;
      if (float > .5 && !this.floating) {
        this.pools++;
        this.floating = true;
      } else if (flow < 1) this.floating = false;
      const sink = flow * (1-Math.min(1,float));
      const decay = .75 - (texture-1)*.27;
      const plunge = sink * clamp((speed-780)/260);
      const px = jet?.x || 0, py = (jet?.y || 0) - g.cy;
      const mx = jet?.moveX || 0, my = jet?.moveY || 0;
      // A circling high stream transfers angular momentum to the coffee.
      // Brake the residual rotation when a thick foam raft covers the pool.
      this.spin = clamp(this.spin * (float>.01 ? .71 : .953) +
        dt * plunge * (px*my - py*mx) / (g.rx*g.ry), -1.4, 1.4);
      this.motion = Math.max(this.motion * decay, flow, Math.abs(this.spin)*32, Math.abs(driftX), Math.abs(driftY));
      if (this.motion < .1) return;
      const dx = g.rx / mid, dy = g.ry / mid;
      // Reduced surface model. Distances below are in mm. Coefficients
      // tune the visible spread and roll to the reference pours.
      const push = flow * float * 5.9;
      // Average over successive impacts so a fast rock between input frames
      // keeps rolling the foam even on the frame when the spout turns.
      this.sweepSpeed = .32*this.sweepSpeed + .68*Math.abs(mx)*float;
      this.sweepTravel += Math.abs(mx)*float*dt;
      const sweep = clamp(this.sweepSpeed/115);
      const forward = clamp(my/15);
      const drive = .132 + .158*sweep + .059*forward;
      const width2 = 1 + flow * .108 * texture;
      // Between impacts the stream wets the whole path. Only extend the
      // footprint when the two dense cores would no longer overlap.
      const floatingPair = previous && previous.down < 500 && previous.rate > 12 && float > .35;
      const sx = floatingPair ? previous.x-jet.x : 0, sy = floatingPair ? previous.y-jet.y : 0;
      const span2 = sx*sx + sy*sy;
      const sweeping = span2 > 2*width2;
      const along = my + (jet?.vy || 0)*.42;
      const rollRadius2 = 180;
      const roll = push * drive * rollRadius2;
      // A thin stream entering from bare crema should not tow a slit all
      // the way through the pool. Limit drag until the wake is in foam,
      // then carry it across narrow gaps between folds to form the tip.
      let wakeLimit = 1.45;
      if (!flow || float >= .1 || plunge) {
        this.carryingFoam = false;
      } else {
        const speedAlong = Math.hypot(mx, along) || 1;
        const behind = mm => sample(foam,
          clamp(mid + (px - mm*mx/speedAlong)/dx, 0, size-1),
          clamp(mid + (py - mm*along/speedAlong)/dy, 0, size-1));
        const trail = behind(7);
        if (trail > .93) this.carryingFoam = true;
        else if (trail < .15 && behind(3.5) < .15 && behind(0) < .15) this.carryingFoam = false;
        if (!this.carryingFoam) wakeLimit = .22;
      }
      // After lateral folds have formed, let the wake dissipate progressively
      // toward the far wall. The same stream still cuts through the bud.
      const reach = clamp((py/g.ry-.28)/.49);
      const folds = this.folds;
      const pull = 1 - .95*folds*reach*reach*(3-2*reach);
      // Lifting above a layered pour narrows the cross-stream wake. A
      // straight stack of deposits needs this even without lateral wiggles.
      // Preserve the broad flow under the spout during low placement.
      const layered = this.pools > 1 ? 1 : folds;
      const confinement = 2.2 + 2.5*folds + 16.5*layered*clamp((speed-420)/260);
      // A moving, foam-loaded stream returns a little microfoam in its
      // narrow core as it crosses the crema between neighbouring ripples.
      const transfer = this.carryingFoam ? (.8 + .18*folds)*clamp(my/60)*clamp((flow-3)/4)*Math.sqrt(pull) : 0;
      const core2 = 2.6; // mm²
      // A forward push or sustained rocking drives a broader return flow
      // along the cup wall, in addition to the two local rolls at the jet.
      const circulation = flow * float * (.30 + .58*forward + .51*folds);
      for (let n = 0; n < indices.length; n++) {
        const i = indices[n], ix = i % size, iy = (i / size) | 0;
        const x = ix-mid, y = iy-mid;
        const a = x * dx - px, b = y * dy - py;
        const r2 = a*a + b*b;
        const nx = x/mid, ny = y/mid, radius2 = nx*nx + ny*ny;
        const swirl = this.spin * (1 - .68*radius2);
        // The tangent (ny, -nx) curls the outer wings back around the
        // newer foam. Opposite sides turn in opposite directions.
        const turn = circulation * nx;
        const spread = 2.2 * float * nx * (1-radius2);
        // A rising return flow surrounds the plunging core. The narrow
        // wake follows the moving impact, carrying existing bands with it.
        const radial = plunge * 4.5 / (r2 + 64) + push / (r2 + 12) - pull * sink * 1.9 / (r2 + 14);
        const wake = plunge * 8 / (r2 + 95) + pull * Math.min(wakeLimit, sink * (1.7 + .05*folds) / (a*a*confinement + b*b + 18));
        // A pair of counter-rotating currents fans the jet forward and
        // curls it back on either side. This part is divergence-free.
        const curl = roll / ((rollRadius2+r2)*(rollRadius2+r2));
        let vx = decay*u[i] + (1-decay)*(radial*a + turn*ny + spread + driftX - swirl*y*dx + wake*mx + curl*2*a*b);
        let vy = decay*v[i] + (1-decay)*(radial*b - turn*nx + driftY + swirl*x*dy + wake*along + curl*(rollRadius2+b*b-a*a));
        const wallFlux = Math.max(0, x*vx + y*vy) * clamp((x*x + y*y - 2250) / 1600) / (mid*mid);
        u[i] = vx -= wallFlux*x;
        v[i] = vy -= wallFlux*y;
        let bx = x - vx*dt/dx, by = y - vy*dt/dy;
        const dist = bx*bx + by*by;
        if (dist > (mid-1)**2) {
          const k = (mid-1) / Math.sqrt(dist);
          bx *= k; by *= k;
        }
        let old = sample(foam, bx + mid, by + mid);
        const pigment = sample(this.crema, bx + mid, by + mid);
        // The return plume lightens the crema without leaving white foam.
        if (plunge && r2 < 200) {
          const eddy = clamp(1-Math.abs(r2-95)/62) * clamp(.6-(a*mx+b*my)/280);
          const hue = .42 + 1.14*eddy;
          this.tone[i] = pigment + (hue-pigment)*clamp(plunge*.025*(1-r2/200));
        } else this.tone[i] = pigment;
        let wet2 = r2;
        if (sweeping && r2 < 2*(span2+width2)) {
          const t = clamp((a*sx+b*sy)/span2);
          wet2 = (a-t*sx)**2 + (b-t*sy)**2;
        }
        if (wet2 < width2) old += (1-old)*clamp(flow*float*.09*(1-wet2/width2));
        if (r2 < 21) old *= 1 - clamp(sink*.0003*(1-r2/21));
        if (transfer && r2 < core2) old += (1-old)*transfer*(1-r2/core2);
        next[i] = clamp(old + .112*old*(1-old)*(old-.5)*clamp((vx*vx+vy*vy)/24));
      }
      for (const bubble of this.bubbles) {
        const { x, y } = bubble;
        const nx = x + sample(u,x+mid,y+mid)*dt/dx;
        const ny = y + sample(v,x+mid,y+mid)*dt/dy;
        const k = Math.min(1,(mid-1)/Math.hypot(nx,ny));
        bubble.x = nx*k;
        bubble.y = ny*k;
      }
      this.foam = next;
      this.next = foam;
      [this.crema,this.tone] = [this.tone,this.crema];
    }

  }

  const initial = () => ({ x: 0, y: -6, gap: 70, pitch: 0 });
  const lipAngle = remaining => 34 + (supply - remaining) * .21;
  // Level according to liquid actually caught, independent of the clock.
  function cupTilt(volume) {
    const f = clamp((volume-shot)/(artVolume-shot));
    return 31*(1-f)*(1-f)*(1+2*f);
  }
  class Pour {
    constructor(texture = 1) {
      this.texture = texture;
      this.pose = { ...initial(), tilt:0, cupX:0 };
      this.g = bowl(0, shot);
      this.surface = new Surface();
      this.time = this.flow = this.milk = 0;
      this.remaining = supply;
      this.packets = [];
      this.jet = null;
      this.swayX = this.swayY = this.vCup = this.vTilt = 0;
      this.height = this.pose.gap - this.g.level;
    }
    get volume() { return shot + this.milk; }
    // The café scores and saves a centred square grid sized to its cup art.
    // Sample only on submission, leaving the live simulation untouched.
    copyFoam(pixels, tones) {
      const side=Math.sqrt(pixels.length);
      const scale=(size-1)/(side-1);
      for(let y=0;y<side;y++)for(let x=0;x<side;x++) {
        const i=y*side+x, u=x*scale, v=y*scale;
        pixels[i]=sample(this.surface.foam,u,v);
        if (tones) tones[i]=shadeIndex(sample(this.surface.crema,u,v),pixels[i],Math.hypot(u-mid,v-mid));
      }
    }
    get full() { return this.volume >= capacity-1e-6; }
    get drawing() { return this.volume >= artVolume; }
    get gap() { return this.g.level + this.height; }
    get airborne() { return this.packets.reduce((sum, p) => sum + p.ml, 0); }
    inside({x,y}) {
      return ((x-this.pose.cupX)/this.g.rx)**2 + ((y-this.g.cy)/this.g.ry)**2 <= 1;
    }
    stop() {
      // Release cancels the unlanded part of a practice pour immediately.
      this.remaining += this.airborne;
      this.packets.length=0;
      this.jet=null;
      this.flow=0;
      this.pose.pitch=Math.min(this.pose.pitch,lipAngle(this.remaining));
    }
    practice(aim,action) {
      const low=action==="low";
      const folds=this.surface.folds;
      const gap=low ? 4 : this.drawing ? 27+3*folds : 60;
      const rate=low ? 27 : this.drawing ? 11-folds : 14;
      const ready=lipAngle(this.remaining);
      if(!action || this.full || !this.inside(aim)) {
        this.stop();
        this.tick({...aim,pitch:ready-5,gap:action?gap:this.pose.gap});
        return;
      }
      // Compensate for the forward jet near the centre. Keep broad strokes
      // free at the edge and steady the return through the middle of a leaf.
      if(this.drawing) {
        let {x,y}=aim;
        const band=clamp((32-Math.abs(x))/14);
        const centre=clamp((y+30)/18)*clamp((22-y)/16)*band;
        if(low) {
          x*=1-.22*clamp((Math.abs(x)-8)/10)*band;
          y-=5*centre;
        } else {
          x*=1-.86*folds*clamp(1-Math.abs(x)/32);
          y-=3*folds*centre;
        }
        aim={x,y};
      }
      // Track the lip angle as the pitcher empties. Each pour height has
      // a matching flow rate, so holding the control keeps a steady stream.
      const pitch=ready+(rate*Math.sqrt(this.texture)/.6)**(2/3);
      // A new press can be far from the previous one, especially on touch.
      // Position the dry spout first so repositioning never draws a bridge.
      if(!this.flow && !this.packets.length) {
        this.pose.x=aim.x;
        this.pose.y=aim.y;
      } else if(low) {
        // Ease across sparse mouse samples. A packet inherits half the
        // lip velocity in flight, so snapping to a new sample would make
        // the impact shoot past it and recoil on the next stationary tick.
        aim={x:this.pose.x+.45*(aim.x-this.pose.x),y:this.pose.y+.45*(aim.y-this.pose.y)};
      }
      // Let the last low packets settle into a bud while the lip rises.
      if(low || !folds) this.pose.gap=gap;
      this.pose.pitch=pitch;
      this.tick({...aim,gap,pitch});
    }
    tick(pitcher, cup) {
      const input = { ...pitcher, tilt:cup?.tilt ?? cupTilt(this.volume), cupX:cup?.cupX ?? 0 };
      this.time += dt;
      const p = this.pose;
      const ease = (key, amount) => {
        const change = clamp(input[key] - p[key], -amount*dt, amount*dt);
        p[key] += change;
        return change / dt;
      };
      const vx = ease("x", 230), vy = ease("y", 230);
      const cupV = ease("cupX", 65), turn = ease("tilt", 56);
      ease("gap", 180);
      ease("pitch", 145);
      this.swayX = .91 * this.swayX - (cupV - this.vCup) * .34;
      this.swayY = .91 * this.swayY + (turn - this.vTilt) * .34;
      this.vCup = cupV;
      this.vTilt = turn;
      const head = Math.max(0, p.pitch - lipAngle(this.remaining));
      const target = Math.min(45, .6 * head**1.5 / Math.sqrt(this.texture));
      this.flow += (target - this.flow) * (target > this.flow ? .23 : .38);
      const changed = turn || this.packets.length;
      if (turn) this.g = bowl(p.tilt, this.volume);
      // Reserve space for milk still in the air. Never draw milk outside
      // the cup, and cut the last packet to fit exactly at the rim.
      const room=this.g.limit-this.volume-this.airborne;
      if (this.flow < .035 || !this.remaining || room<1e-6 || !this.inside(pitcher) || !this.inside(p)) this.flow=0;
      const ml = Math.min(this.remaining, Math.max(0,room), dt*this.flow);
      // A tipped pitcher's projecting lip can reach below the near rim
      // inside the bowl. Keep the stream above the rising liquid surface.
      const inboard = radius - Math.hypot(p.x-p.cupX, p.y);
      const reach = 14 * clamp((p.pitch-30)/28) * clamp(inboard/20);
      this.height = Math.max(p.gap-this.g.level, 1.6-this.g.rim-reach);
      if (ml > 0) {
        this.remaining -= ml;
        this.packets.push({ ml, x:p.x, y:p.y, z:-this.height, vx:vx*.5,
          vy: 22 + this.flow*2.1 + vy*.5, down:55, moveX:vx-cupV, moveY:vy });
      }
      const previous = this.jet;
      this.jet = null;
      for (let i = this.packets.length - 1; i >= 0; i--) {
        const drop = this.packets[i];
        const t = Math.min(dt, (Math.sqrt(drop.down**2 + 19620 * Math.max(0, this.g.level-drop.z)) - drop.down) / 9810);
        drop.x += t*drop.vx; drop.y += t*drop.vy;
        drop.z += t*(drop.down + 4905*t); drop.down += t*9810;
        if (t >= dt && drop.z < this.g.level - 1e-6) continue;
        this.packets.splice(i,1);
        const x=drop.x-p.cupX;
        this.milk += drop.ml;
        // When lowering the pitcher, successive packets can arrive in
        // the same tick. Combine their momentum at the impact centroid.
        const rate = drop.ml / dt;
        if (!this.jet) this.jet = { ...drop, x, rate };
        else {
          const j = this.jet;
          j.rate += rate;
          const weight = rate / j.rate;
          j.x += (x-j.x)*weight;
          for (const key of ["y","moveX","moveY","vy","down"]) {
            j[key] += (drop[key]-j[key])*weight;
          }
        }
      }
      // Lifting the lip stretches the stream. If the next packet takes
      // multiple ticks to arrive, land a fraction of it each tick between
      // the two impacts. A release clears both the jet and the packets.
      if (ml && previous && !this.jet && this.packets.length) {
        const d = this.packets[0];
        const down = Math.sqrt(d.down**2 + 19620*Math.max(0,this.g.level-d.z));
        const t = (down-d.down)/9810;
        const portion = 1 / (1 + Math.ceil(t/dt));
        const landed = d.ml * portion;
        d.ml -= landed;
        this.milk += landed;
        const blend = (from,to) => from + (to-from)*portion;
        this.jet = { ml:landed, rate:landed/dt, z:this.g.level,
          x:blend(previous.x,d.x-p.cupX+d.vx*t), y:blend(previous.y,d.y+d.vy*t),
          moveX:blend(previous.moveX,d.moveX), moveY:blend(previous.moveY,d.moveY),
          down:blend(previous.down,down), vy:blend(previous.vy,d.vy) };
      }
      // Deflect a moving jet at the inside wall instead of losing milk.
      if (this.jet) {
        const j = this.jet;
        const inset = Math.max(1,Math.hypot(j.x/this.g.rx,(j.y-this.g.cy)/this.g.ry));
        j.x /= inset;
        j.y = this.g.cy+(j.y-this.g.cy)/inset;
      }
      // Several drops can land together. Finish leveling on the very frame
      // that crosses the mark, before computing the new liquid surface.
      if (!cup && this.drawing) p.tilt = 0;
      if (changed || this.jet) this.g = bowl(p.tilt, this.volume);
      if(this.full)this.flow=0;
      this.surface.step(this.g, this.jet, this.swayX, this.swayY, this.texture, previous);
    }
  }

  // Only the pitcher is recorded. The same automatic cup serves both modes.
  // time, pitch, spout gap, forward position, lateral position
  const mix = [
    [0,0,70,-6,0], [.8,32,70,-9,0], [1.1,42,70,-8,0],
    [2,44.6,67,-9,0], [3,47.6,64,-8,0], [4,50.6,61,-8,0],
    [5,53.5,57,-8,0], [5.45,55,31,-10,0]
  ];
  const pours = {
    heart: [...mix,
      [5.7,60,4,-20,0], [6.5,65,4,-20,0], [7.5,71,4,-20,0], [8.35,76,4,-22,0],
      [8.5,75.5,26,-24,0], [8.68,75.5,26,-24,0], [9.3,71.5,27,23,0],
      [9.45,46,28,28,0], [10,0,47,42,70]
    ],
    rosetta: [...mix,
      [5.7,58,4,-8,0], [6.4,62.5,4,-12,0], [7.5,71,4,-23,0], [8.15,74.5,4,-33,0],
      [8.4,76,4,-28,0], [8.58,73,25,-32,0], [9.26,71,26,26,0],
      [9.33,45,28,32,0], [10,0,47,42,70]
    ],
    tulip: [...mix,
      [5.7,61,4,-12,0], [6.67,69,4,-6,0], [6.8,51,23,-6,0],
      [7,52,23,-18,0], [7.15,68,4,-20,0], [7.7,73,4,-12,0], [7.8,52,22,-12,0],
      [8.02,54,22,-29,0], [8.2,74,4,-30,0], [8.57,79,4,-24,0],
      [8.79,69.45,29,-30,0], [9.43,69.8,33,31,0], [9.5,51,41,38,0], [10,0,47,42,70]
    ]
  };
  function coach(t, pattern = "heart") {
    const keys = pours[pattern];
    const end = keys.findIndex(row => row[0] > t);
    const i = end < 0 ? keys.length - 1 : Math.max(1, end);
    const a = keys[i-1], b = keys[i];
    const k = clamp((t-a[0])/(b[0]-a[0]));
    const [,pitch,gap,y,x] = a.map((v,j)=>v+(b[j]-v)*k);
    const circle = clamp((t-1)*3) * clamp((5.4-t)*3);
    let wave = 0;
    if (pattern === "rosetta") {
      // Start wide, draw smaller folds as the pitcher retreats, then pause.
      wave = clamp((t-5.6)*9)*clamp((7.9-t)*1.85)
        * (11.8-4*clamp((t-6.35)/1.8))*Math.sin((t-5.64)*Math.PI*4.06);
    } else if (pattern === "tulip") {
      // A rippled base followed by two steady pushes gives the tulip
      // a curved outer pair of leaves while keeping its centre solid.
      const base = (6.2-3*clamp((t-5.9)/.8))*clamp((t-5.64)*11)*clamp((6.76-t)*4);
      wave = base*Math.sin((t-5.64)*Math.PI*4.3 + 2.8);
    }
    return { pitch, gap, x:x + 7*circle*Math.sin(t*4) + wave, y:y + 7*circle*Math.cos(t*4) };
  }

  return { Pour, bowl, initial, coach, lipAngle, dt, size, mid, radius, capacity, milkCapacity:capacity-shot, artVolume, shot, supply, clamp, sample, shadeIndex };
})();
if (typeof module !== "undefined") module.exports = FreePour;
