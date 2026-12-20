"use strict";

// Free pouring on a cup-sized grid. Coordinates are relative to the liquid surface.
// Height is in cm, flow in ml/s. See pour.md for sources and simplifications.
const Latte = (() => {
  const radius = 72;
  const side = radius * 2 + 1;
  const inside = (x, y) => x * x + y * y <= radius * radius;
  const clamp = n => Math.max(0, Math.min(1, n));
  const presets = {
    blend: { height: 6, flow: 16 },
    spread: { height: .5, flow: 26 },
    cut: { height: 4, flow: 9 }
  };

  function sample(field, x, y) {
    if (Math.abs(x) >= radius || Math.abs(y) >= radius) return 0;
    const a = Math.floor(x), b = Math.floor(y);
    const i = (a + radius) + (b + radius) * side;
    const u = x - a, v = y - b;
    return ((1 - u) * field[i] + u * field[i + 1]) * (1 - v)
      + ((1 - u) * field[i + side] + u * field[i + side + 1]) * v;
  }

  // Backtrace the old surface around the impact point. The area of the new
  // milk displaces the same area of older foam, even with a motionless spout.
  function spread(field, out, cx, cy, area, rim, rippled) {
    const strength = area / Math.PI;
    for (let i = 0, y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++, i++) {
        if (!inside(x, y)) continue;
        const dx = x - cx, dy = y - cy;
        const r2 = dx * dx + dy * dy / .76;
        if (r2 <= strength) out[i] = 1;
        else {
          const scale = Math.sqrt(1 - strength / r2);
          let old = sample(field, cx + dx * scale, cy + dy * scale);
          // Limit numerical diffusion between closely spaced ripples.
          old = clamp((old - .5) * (rippled ? 1.06 : 1.03) + .5);
          // A new pulse entrains a little crema between the two layers.
          out[i] = rim && r2 < strength * rim ? old * .08 : old;
        }
      }
    }
  }

  // A thin raised stream pulls the existing surface in its direction of travel.
  // Resample from the start of this continuous pull to avoid frame-rate blur.
  // An empty surface stays empty. No shape or stroke is drawn onto it.
  function pull(field, out, start, end, strength) {
    const dx = end.x - start.x, dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    if (!length || !strength) { out.set(field); return; }
    const ux = dx / length, uy = dy / length;
    const travel = Math.min(78, length) * strength;
    for (let i = 0, y = -radius; y <= radius; y++) {
      for (let x = -radius; x <= radius; x++, i++) {
        if (!inside(x, y)) continue;
        const across = Math.abs((x - start.x) * uy - (y - start.y) * ux);
        const along = (x - start.x) * ux + (y - start.y) * uy;
        const reach = clamp((along + 54) / 30) * clamp((length - along + 28) / 30);
        const t = clamp(along / length);
        // As the pitcher lifts, progressively less of the adjacent foam is
        // entrained. Keep the axial drag so the stem reaches the outer rim.
        const drag = travel * reach * (.44 - t * .14) * Math.exp(-across / (8 - t * 4.8));
        const sx = x - ux * drag, sy = y - uy * drag;
        let foam = sample(field, sx, sy);
        // The thread carries foam a short distance across crema between
        // two deposits. It cannot create a line on bare coffee or past the tip.
        if (across < 1.6 && along >= 0 && along <= length && foam < .99) {
          let before = foam, after = foam;
          for (let d = 1; d <= Math.min(8, drag); d++) {
            before = Math.max(before, sample(field, sx - d*ux, sy - d*uy));
            after = Math.max(after, sample(field, sx + d*ux, sy + d*uy));
          }
          foam = Math.max(foam, Math.min(before, after) * (1 - (across/1.6)**2));
        }
        out[i] = foam;
      }
    }
  }

  class Pour {
    constructor(cup) {
      this.pixels = new Float32Array(side * side);
      this.buffer = new Float32Array(side * side);
      this.clear(cup);
    }
    clear(cup = {}) {
      this.tones = null;
      this.foam = cup.foam || 35;
      this.shot = cup.shot || 36;
      this.capacity = this.foam >= 50 ? 100 : 160;
      this.waves = this.milk = this.mixed = this.white = this.cut = this.layers = 0;
      this.pixels.fill(0);
      this.buffer.fill(0);
      this.setMode("blend");
    }
    setMode(mode) {
      this.lift();
      Object.assign(this, presets[mode]);
    }
    lift() {
      this.origin = null;
      this.last = this.start = this.source = null;
      this.distance = this.duration = 0;
      this.floating = this.hasLayer = false;
    }
    begin(point) {
      this.lift();
      this.origin = point;
    }
    get fraction() { return this.milk / this.capacity; }
    get tilt() { return 32 * (1 - this.fraction); }
    get phase() {
      if (this.height <= 1.5 && this.flow >= 14) return "spread";
      return this.height >= 2 && this.flow <= 13 ? "cut" : "blend";
    }
    get full() { return this.milk >= this.capacity; }
    get volume() { return this.milk > 0 ? Math.max(1, Math.round(this.milk)) : 0; }
    get checkpoint() {
      if (this.milk < this.capacity * .44) return .44;
      return this.milk < this.capacity * .87 ? .87 : 1;
    }
    // Holding at a point matters. Mouse events only supply a position.
    pour(x, y, ms, limit = 1) {
      if (!inside(x, y)) { this.lift(); return false; }
      if (!(ms > 0) || !Number.isFinite(ms) || this.milk >= this.capacity * limit || this.full) return false;
      const to = { x, y };
      const from = this.last || this.origin || to;
      const old = this.milk;
      this.milk = Math.min(this.capacity * limit, old + this.flow * ms / 1000);
      const added = this.milk - old;
      const near = this.phase === "spread";
      // A reversal starts a new pull on the displaced surface.
      const turnedBack = this.source && ((from.x - this.start.x) * (x - from.x)
        + (from.y - this.start.y) * (y - from.y) < -18);
      if (!this.last || near !== this.floating || turnedBack) {
        this.lift();
        this.start = from;
        this.floating = near;
        if (!near && this.white) this.source = this.pixels.slice();
      }
      this.duration += added / this.flow;
      this.distance += Math.hypot(x - from.x, y - from.y);
      // Fixed-volume packets yield the same surface at 30 and 120 fps.
      if (near) {
        const unit = this.capacity / 200;
        const lastPacket = Math.floor(this.milk / unit + 1e-7);
        for (let n = Math.floor(old / unit + 1e-7) + 1; n <= lastPacket; n++) {
          const f = clamp((n * unit - old) / added);
          const px = from.x + (x - from.x) * f, py = from.y + (y - from.y) * f;
          const depth = (this.shot + n * unit) / (this.capacity + this.shot);
          const buoyancy = clamp((depth - .28) / .22) * clamp((2 - this.height) / 1.45)
            * clamp((this.flow - 11) / 13) * (.84 + Math.min(this.foam, 55) / 210);
          if (buoyancy <= 0) continue;
          const fresh = !this.hasLayer;
          if (fresh) {
            this.layers++;
            this.hasLayer = true;
            this.extreme = px;
            this.direction = 0;
            this.cut = 0;
          }
          // Reversing a side-to-side pour folds in a smaller band of crema
          // than stopping and restarting. Ignore sub-pixel hand tremor.
          const lateral = px - this.extreme;
          const reversal = lateral * this.direction < -6;
          if (reversal) this.waves++;
          if (reversal || (!this.direction && Math.abs(lateral) > 2)) this.direction = Math.sign(lateral);
          if (lateral * this.direction > 0) this.extreme = px;
          const rim = fresh && this.layers > 1 ? 13 : reversal ? 6 : 0;
          spread(this.pixels, this.buffer, px, py, 89 * buoyancy, rim, this.waves > 0);
          [this.pixels, this.buffer] = [this.buffer, this.pixels];
          this.white += unit * buoyancy;
        }
      } else if (!this.source) {
        this.mixed += added * clamp(this.height / 4) * clamp(22 / this.flow);
      } else {
        const length = Math.hypot(x - this.start.x, y - this.start.y);
        const speed = length / this.duration;
        const strength = clamp((this.height - 1) / 2) * clamp((24 - this.flow) / 12)
          * clamp(330 / Math.max(1, speed));
        pull(this.source, this.pixels, this.start, to, strength);
        const straight = clamp(length / Math.max(1, this.distance));
        const center = Math.abs(x * this.start.y - y * this.start.x) / Math.max(length, 1);
        const through = -(x * this.start.x + y * this.start.y) / Math.max(1, Math.hypot(x, y));
        this.cut = strength * straight * clamp(length / 60)
          * clamp((through + 8) / 19) * clamp((27 - center) / 20);
      }
      this.last = to;
      return true;
    }
  }

  // Keep each kind of critique on its own rotation. A detour to another
  // recipe shouldn't burn through the next joke about the same mistake.
  const remarks = {
    blank: [
      "还没出白。壶嘴再低一点。",
      "这回奶都融进去了。",
      "还看不见白色。再贴近点试试。",
      "壶嘴快碰到咖啡时，再多倒一点。",
      "先别挪，等白点浮上来。",
      "刚才离杯面有点远。",
      "底色匀了，接下来把壶放低。",
      "奶泡还没浮起来，再靠近一点。"
    ],
    scattered: [
      "刚才谁在杯子上头抖了抖伞？",
      "我数到一半，忘了哪颗数过了。",
      "你这杯得配把小扫帚。",
      "点到为止。你这是点到明天了。",
      "我打个喷嚏也差不多。还省奶。",
      "这几粒归谁管？都跑散了。",
      "先别收。我连连看还剩两对。",
      "看见了，满天星。把那颗粘我胡子上的摘了。",
      "你是拿漏勺倒的？",
      "给我支笔。兴许连起来是只猫。"
    ],
    lopsided: [
      "这边有点挤。往{空侧}挪一点。",
      "{空侧}还空着呢。",
      "花心有点偏，{空侧}能再放一层。",
      "你看，{空侧}留得宽了些。",
      "两边比一比，{空侧}还能再挪点。",
      "这朵快挨到杯沿了，往{空侧}收一点。",
      "下回从偏{空侧}一点的地方开始。",
      "往{空侧}来一点，花心就正了。"
    ],
    flooded: [
      "咖啡呢？我记得刚才还有的。",
      "牛奶赢了。咖啡只剩了一圈领地。",
      "这场大雪之后，我们再找找那杯浓缩。",
      "往里捞一捞，也许还能捞出点咖啡。",
      "浓缩刚才冒了个头。你又给按回去了。",
      "看见那点棕色没？那是咖啡最后的倔强。",
      "奶缸空了吧？我听着都替它松了口气。",
      "这床被子够厚了，给咖啡留个鼻孔吧。",
      "客人问咖啡在哪儿。我说在下面。",
      "铺得真严实。明年开春再挖吧。"
    ],
    tiny: [
      "哟，一粒米。还有菜吗？",
      "别动，吹口气它就找不着了。",
      "我凑近了。你再放大点。",
      "刚才眨了下眼。就倒完了？",
      "省下来的奶卖了，够给我加个罐头吗？",
      "这么大个杯子，你就签了个名？",
      "我伸爪比了一下。嗯，比我的肉垫小。",
      "这个句号我看懂了。正文呢？",
      "有了有了。再长大一点就能看清了。",
      "这粒留着吧。来年种一杯大的。"
    ],
    round: [
      "汤圆挺圆。给我也盛一碗。",
      "月饼压得不错。馅儿呢？",
      "这圈比我睡觉时蜷得还圆。",
      "这枚满月我收了。晚上挂门口。",
      "白团铺好了。然后呢？你怎么开始擦壶了？",
      "再搁四个小圆点，算我按的。",
      "碗里这颗归我。锅里还有吗？",
      "滚得挺圆。差根签子。",
      "拿走拿走。看见毛线球我爪子痒。",
      "谁把我的坐垫扔咖啡里了？",
      "煎蛋还差个黄。你去问问烘焙柜。",
      "嗯，一整块。切开分还是各点一份？"
    ],
    rings: [
      "你在原地续杯呢？",
      "我还以为是杯垫，差点把杯子往上搁。",
      "这棵树几岁？等我数数。",
      "救生圈有了。刚才那杯溺水的咖啡呢？",
      "挺圆。银翎看了又得惦记我脖子。",
      "套圈摊子开张啦？我能套那个布丁吗？",
      "这块地圈好了。打算盖点什么？",
      "把奶缸挪挪。它没长在那儿。"
    ],
    pair: [
      "两颗汤圆。吵架了？",
      "一人一团，倒是分得挺公平。",
      "它俩对视多久了？谁先眨眼谁洗杯子。",
      "你看像不像我半夜蹲在窗外的那双眼睛？",
      "这两位是拼桌，还是各喝各的？",
      "都到这儿了，让它俩打个招呼吧。",
      "再补根绳，我能玩一下午。",
      "挺好。客人问起来，就说今天买一送一。"
    ],
    unfinished: [
      "两边都展开了。中间还差一笔。",
      "花苞和底下几层还分着呢。",
      "从花心往下带一笔就好了。",
      "花瓣都铺开了，别忘了收尾。",
      "还差一条细线，把花心连起来。",
      "花苞还单独浮在上头。",
      "顺着中间再走一趟，试试？",
      "这两边挺齐的，就差把中间连起来。"
    ],
    middle: [
      "这儿停早了点，底下还没连上。",
      "上头连好了，最外一层还差一点。",
      "顺着刚才那一笔再走一小段。",
      "你看，下面还留着道缝。",
      "快到底了，再晚一点松手。",
      "花心连上了，外面那圈还分着。",
      "差一点点。把细线带过最后一层。",
      "中间这笔再长一点就够了。"
    ],
    busy: [
      "等一下，我的视线在里头迷路了。",
      "这一团还没站稳，下一团就踩上来了。",
      "你先把奶缸放下。让它们自己理一理。",
      "我拆过的毛线团里，这个排前三。",
      "都别挤，杯子又不开走。",
      "本来想顺着这条线看。到这儿，路没了。",
      "好家伙，比我睡醒那撮背毛还难梳。",
      "我看了半天，愣是没找到从哪儿进去。",
      "你先说哪一笔是主角。我把别的挡上。",
      "要不挑两道留下？其余的先去门外排队。"
    ],
    uneven: [
      "这边有点挤。给我的胡子腾条缝。",
      "你把杯子转半圈，再看一眼。嗯，发现了吧？",
      "刚才我歪着头看，倒是刚刚好。",
      "你看我的头歪了多少，下次就往回挪多少。",
      "差一点就坐正了。跟我上班似的。",
      "往中间收收。杯沿没点单。",
      "这边再让半步，两边都舒坦。",
      "这杯得从这头看。哎，别转。"
    ],
    rough: [
      "杯子没事吧？我想单独跟它聊聊。",
      "标题想好了，叫《事发突然》。",
      "你去招呼客人，我负责挡住这杯。",
      "我刚才踩到你鼠标了？没有？那就奇怪了。",
      "我去调暗点灯。别问为什么。",
      "你刚才是把奶缸掉进去了吗？",
      "我先转个身。眼不见，心不烦。",
      "这杯咱俩就当没见过。尤其是我。"
    ],
    plain: [
      "很有表现力，主要表现了你的慌张。",
      "我眯起眼看了看。建议客人也这样喝。",
      "这杯很上镜。镜头再往后退十米。",
      "端稳点，剩下的就交给灯光吧。",
      "我想夸点什么。嗯，杯子挑得不错。",
      "我问你这是啥，你可别反过来问我。",
      "客人要问，我就说端来的路上颠了一下。",
      "先别告诉我画的什么。我还有两次机会。"
    ],
    fair: [
      "有两下子。第三下可以再练练。",
      "值得鼓掌。我先伸出一只爪子。",
      "看着还行。我两只眼睛都睁开了。",
      "前半段挺稳。后半段谁叫你名字了？",
      "能端出去。我跟你保持两步距离。",
      "差一点。你再来一杯，我把午觉往后挪挪。",
      "有点意思。我尾巴刚才动了一下。",
      "行，今天先不扣你的小饼干。"
    ],
    good: [
      "这杯可以正着端了。不用拿勺子挡。",
      "差一点就让我自愿加班了。",
      "挺顺眼。别笑，手一抖就没了。",
      "不错。我本来只打算睁半只眼。",
      "行啊。我刚掏出来的红笔又盖上了。",
      "这杯我愿意坐旁边。合影再商量。",
      "差这么一指甲。看见没，就这么点。",
      "可以了。再好一点我就得当面夸你了。"
    ],
    lovely: [
      "我写了三页损你的话。算了，撕了。",
      "这杯可以当招牌。记得署上指导老师的名字。",
      "我允许它占用我的窗边专座拍照。三分钟。",
      "给我也做一杯。我要端着去巡店。",
      "往旁边让让，我要和这杯合个影。",
      "给我留张照片。我拿去跟隔壁炫耀。",
      "好看。只说一遍。你刚才听见了吧？",
      "这一笔挺漂亮的。你等会儿，别让我尾巴扫着。",
      "别动，我把旁边那盘饼干摆正一点。",
      "客人还没来？正好，我多看两眼。"
    ],
    finished: [
      "嗯，这一笔收得干净。",
      "最后这一笔正好。",
      "从花心到底下，一气呵成。",
      "这几层都连上了。",
      "收得好，边上的弧还在。",
      "看，最外面那层也带到了。",
      "我喜欢这杯，中间这一笔很稳。",
      "这回连到底了。记住刚才的手感。"
    ],
    creative: [
      "这杯的层次一眼就看得清。",
      "这杯给我留着。我要拿去气气隔壁那只猫。",
      "我刚想偷学，低头一看，我没拇指。",
      "签个名吧。对，趁我还没说是我做的。",
      "这几道弯拐得好。我尾巴试了两回，打了个结。",
      "这杯我得拍下来。上回夸你，你说我没证据。",
      "咦，转过来又像别的了。再转一下。",
      "这小道缝留得真好。刚够我的眼睛溜过去。",
      "这个我没教过啊。你背着我去哪家店了？",
      "给它起个名。明天有人点「昨天那个」我可不认。",
      "谁说我要喝了？我想把这几层拆开看看。",
      "手账翻开。快点，趁我还记得怎么夸。"
    ],
    excellent: [
      "烦死了，今天又得夸你。",
      "把店门锁上。隔壁来挖人了。",
      "我刚想挑刺，胡须先替我鼓掌了。",
      "我都把扣分的笔叼来了。白跑一趟。",
      "等会儿。刚才那下手腕，慢点，给我再看一遍。",
      "这杯端出去，客人该嫌自己喝得太快了。",
      "给我往旁边挪挪，我得看着客人第一眼的表情。",
      "这杯摆窗边吧。我今天就不去抢镜了。",
      "我准你把照片贴在店门口。跟我的贴一样高。",
      "小声点夸你。外头还有排队应聘的呢。"
    ],
    masterpiece: [
      "围裙给你。我去门口负责招财。",
      "谁准你做得比我好了？再来一杯，我留作证据。",
      "我把爪子按在杯垫上了。拿去当推荐信吧。",
      "啧。这个月的优秀员工得重新投票了。",
      "店长的椅子借你坐。先说好，垫子是我的。",
      "这杯算我的。钱从我下个月的罐头里扣。",
      "你教教我吧。别录音，我只求这一次。",
      "我宣布今天提前打烊。我要带这杯去巡街。"
    ]
  };

  // An open arc wrapping a central pool distinguishes stacked foam from
  // separate petals. Look for a round bud in the opening, at any rotation.
  function unfinishedStack(parts, sectors) {
    if (parts.length < 2) return null;
    const core = parts.find(p => p.near < .2 && p.arc.size > sectors * .6);
    for (const wing of parts) {
      if (wing.arc.size < sectors / 2 || wing.arc.size > sectors * .94) continue;
      // The second pour grows across the centre before the third one lands.
      // Require folded wings and a substantial pool, so a crescent with a
      // separate dot can still stand on its own.
      if (parts.length === 2 && wing.detail > 2) {
        const inner = parts.find(p => p !== wing);
        if (inner.arc.size >= sectors / 4 && inner.detail < 1.25) return "bud";
        if (inner === core && wing.near > .24 && inner.detail > 1.6) return "middle";
      }
      if (!core || wing.near < .24) continue;
      for (const bud of parts) {
        if (bud.detail > 1.25 || bud.arc.size >= sectors / 2) continue;
        for (const s of bud.arc) {
          if (!wing.arc.has(s) && wing.arc.has((s + sectors / 2) % sectors)) return "bud";
        }
      }
    }
    return null;
  }

  // Inspect visible foam, including disconnected motifs. A broad, smooth island
  // and a deliberate group of petals both count. Isolated spray does not.
  function composition(pixels) {
    const mask = new Uint8Array(pixels.length);
    let area = 0, sx = 0, sy = 0, edge = 0, moment = 0, blur = 0;
    for (let i = 0; i < pixels.length; i++) {
      const x = i % side - radius, y = Math.floor(i / side) - radius;
      if (!inside(x, y)) continue;
      blur += Math.min(pixels[i], 1 - pixels[i]);
      if (pixels[i] < .5) continue;
      mask[i] = 1;
      area++;
      sx += x;
      sy += y;
      moment += x * x + y * y;
      if (x * x + y * y > 64 * 64) edge++;
    }
    if (!area) return null;
    const sectors = 32;
    const outline = new Float64Array(sectors);
    const ink = new Uint16Array(sectors);
    const queue = new Int32Array(area);
    const parts = [];
    const foamRadius = Math.sqrt(area / Math.PI);
    let perimeter = 0, dust = 0;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i] !== 1) continue;
      const before = perimeter;
      let n = 1;
      mask[i] = 2;
      queue[0] = i;
      for (let j = 0; j < n; j++) {
        const p = queue[j];
        for (const k of [p - 1, p + 1, p - side, p + side]) {
          if (!mask[k] || Math.abs(k % side - p % side) > 1) perimeter++;
          else if (mask[k] === 1) {
            queue[n++] = k;
            mask[k] = 2;
          }
        }
      }
      if (n < Math.max(16, area * .008)) {
        dust += n;
        continue;
      }
      const arc = new Set();
      let nearest = Infinity;
      for (let j = 0; j < n; j++) {
        const x = queue[j] % side - radius - sx / area;
        const y = Math.floor(queue[j] / side) - radius - sy / area;
        const sector = (Math.round(Math.atan2(y, x) * sectors / (2 * Math.PI)) + sectors) % sectors;
        const r = Math.hypot(x, y);
        nearest = Math.min(nearest, r);
        arc.add(sector);
        outline[sector] = Math.max(outline[sector], r);
        ink[sector]++;
      }
      if (n > area * .045) {
        parts.push({ arc, near: nearest / foamRadius, detail: (perimeter - before) / (4.51 * Math.sqrt(n)) });
      }
    }
    const offset = Math.hypot(sx, sy) / area;
    const fill = area / (Math.PI * radius * radius);
    // Unit circle has moment ratio 1 and digital perimeter ~4.51 sqrt(area).
    const spread = 2 * Math.PI * (moment / area - offset * offset) / area;
    const detail = perimeter / (4.51 * Math.sqrt(area));
    const haze = blur / area;
    const clean = clamp(1 - 4 * dust / area - Math.max(0, perimeter / area - .49) * 1.4
      - Math.max(0, haze - .16) * 4 - Math.max(0, spread - 2.4) * .45);
    const placement = clamp(1 - offset / 58 - Math.max(0, offset - 16) / 34 - edge / area * 2.5);
    const space = clamp(1 - Math.abs(fill - .30) * 1.15 - Math.max(0, .16 - fill, fill - .43) * 2.8);

    // Measure bends in the outer silhouette around the foam's own centre.
    // Extra rings add perimeter, but barely change the outline.
    let bends = 0, total = 0;
    for (let i = 0; i < outline.length; i++) {
      const r = outline[i];
      total += r;
      bends += Math.abs(r - (outline[(i + sectors - 2) % sectors] + outline[(i + 2) % sectors]) / 2);
    }
    // In a busy, soft-edged design, check whether the layers follow one
    // another across any axis. A crisp asymmetrical shape needs no mirror.
    let mismatch = Infinity;
    for (let axis = 0; axis < sectors; axis++) {
      let mass = 0, shape = 0;
      for (let i = 0; i < sectors; i++) {
        const j = (axis + sectors - i) % sectors;
        mass += Math.abs(ink[i] - ink[j]);
        shape += Math.abs(outline[i] - outline[j]);
      }
      mismatch = Math.min(mismatch, mass / area + shape / Math.max(1, total));
    }
    const clutter = clamp((mismatch - .16) / .26) * clamp((haze - .045) / .045);
    const balance = placement * (1 - .4 * clutter);
    const curve = clamp((bends / Math.max(1, total) - .018) / .085);
    const relief = clamp((detail - 1.04) / .19);
    const layers = clamp((detail - 1.9) / 1.1);
    const petals = parts.length;
    const pair = petals === 2 && parts.every(p => p.detail < 1.08);
    const unfinished = unfinishedStack(parts, sectors);
    // Disconnected arcs inflate perimeter. Count their bends only in part
    // until the centre joins them. Joined folds can have a smooth outline.
    const finish = unfinished === "bud" ? .12 : unfinished === "middle" ? .4 : 1;
    const folds = petals === 1 ? layers * curve * (1 - curve) : 0;
    const variety = clamp(curve * (.14 + .68 * relief + .38 * layers) * finish + .18 * relief + folds)
      * (pair ? .42 : 1) * (1 - .75 * clutter);
    const round = spread < 1.025 && petals === 1 && Math.abs(detail - 1) < .06;
    return { fill, offset, sx, sy, clean, balance, space, variety, petals, detail, round, pair, curve, haze, clutter, unfinished };
  }

  function judge(art, turn = 0) {
    function pick(key) {
      const lines = remarks[key];
      const index = typeof turn === "function" ? turn(key, lines.length) : turn;
      return lines[index % lines.length];
    }
    const c = composition(art.pixels);
    if (!c) return {
      score: 0, points: { balance: 0, space: 0, clarity: 0, creativity: 0 }, reaction: "peek",
      line: pick("blank"),
      tip: "融合到半杯后，按住左键和 Shift 贴面倒。"
    };
    const { fill, offset, sx, sy, clean, balance, space, variety, petals, detail } = c;
    const visible = clamp(fill / .14) * clamp((.77 - fill) / .25) * (.18 + .82 * clean);
    const form = clamp(variety / .85);
    const points = {
      balance: Math.round(25 * balance * (.60 + .40 * form) * visible),
      space: Math.round(25 * space * (.54 + .46 * form) * visible),
      clarity: Math.round(25 * clean * (1 - .5 * Math.sqrt(clamp(c.haze))) * visible),
      creativity: Math.round(25 * variety * clean * Math.min(balance + .14, space + .14, 1) * visible)
    };
    const score = Object.values(points).reduce((sum, x) => sum + x, 0);
    const creative = points.creativity >= 20 && score >= 82;
    const reaction = score >= 94 ? "stamp" : creative ? "admire" : score >= 65 ? "nod" : "peek";
    let key, tip, empty = "";
    if (clean < .58) {
      key = "scattered";
      tip = "白点散开了。稳住低位奶流，等每一团成形再移动。";
    } else if (offset > 24) {
      empty = Math.abs(sy) > Math.abs(sx) ? (sy < 0 ? "下边" : "上边") : (sx < 0 ? "右边" : "左边");
      key = "lopsided";
      tip = "下一团往" + empty + "放一点，让两边都留出咖啡色的边。";
    } else if (fill > .56) {
      key = "flooded";
      tip = "出白的时间短一点，留出咖啡色衬托轮廓。";
    } else if (fill < .13) {
      key = "tiny";
      tip = "壶嘴再低些，在同一处多停一会儿，让白团推开。";
    } else if (c.round) {
      key = "round";
      tip = "白团铺好了。试试提壶收细奶流，从上往下带出一道弧。";
    } else if (c.unfinished) {
      key = c.unfinished === "bud" ? "unfinished" : "middle";
      tip = c.unfinished === "bud"
        ? "从花苞上方开始，只按左键，沿中线穿过最外层。"
        : "细流穿过最外层白边以后再松手。";
    } else if (c.curve < .23 && detail > 1.6 && c.clutter < .3) {
      key = "rings";
      tip = "下一层往后退一点再落奶，轻推前一层，让圆圈弯成弧。";
    } else if (c.pair) {
      key = "pair";
      tip = "第二团靠近第一团落下，轻轻往前推，让两团搭上边。";
    } else if (c.clutter > .35 || clean < .85) {
      key = "busy";
      tip = "先留出一道清楚的咖啡色间隔，再落下一层。少来回晃几次。";
    } else if (balance < .75 && score < 82) {
      key = "uneven";
      tip = "边上有点挤，起点往杯心挪一点再试。";
    } else if (creative && petals === 1 && detail > 3 && c.clutter < .15) {
      key = "finished";
      tip = "花心连到了底，两边的弧线也分得清。";
    } else if (score >= 95) {
      key = "masterpiece";
      tip = "轮廓和留白都漂亮。趁还记得手感，把这杯收进手账吧。";
    } else if (creative && (detail > 1.45 || petals > 1)) {
      key = "creative";
      tip = petals > 1 ? "几块白色之间还留着清楚的空隙，分开放也很协调。" : "弧线间还看得见咖啡色，层次分得很清楚。";
    } else {
      key = score >= 90 ? "excellent" : score >= 84 ? "lovely" : score >= 76 ? "good"
        : score >= 65 ? "fair" : score >= 50 ? "plain" : "rough";
      tip = space < .82 ? "下次稍微调整贴面停留的时间，让咖啡色衬出白边。"
        : variety < .6 ? "外轮廓变化还小。试试把壶提高些，细流带出白边再停。"
        : "白边很清楚。下次试试偏一点落奶，在另一侧补一团小的。";
    }
    return { score, points, reaction, line: pick(key).replace("{空侧}", empty), tip };
  }

  // Each step describes a hand motion, never a template for the foam.
  function lesson(shape, capacity = 160) {
    const k = capacity / 160;
    const steps = [
      ["blend", "倾杯融合", 4400 * k, 0, 0, "倾斜杯子。高处落细流，绕小圈，让牛奶沉进浓缩里。"],
      ...(shape === "leaf" ? [
        ["spread", "摆动后退", 2650 * k, 14, -36, "降到液面，先铺底。稳住流量，手腕左右小摆，同时往上退。"]
      ] : shape === "tulip" ? [
        ["spread", "贴面铺底", 1150 * k, 12, 10, "壶嘴压低，流量放大。停在杯心稍下方，让第一层白团自己铺开。"],
        ["spread", "断流叠层", 820 * k, -18, -9, "收住奶流，往上退。重新贴面注奶，往下轻推，让底层弯成弧。"],
        ["spread", "再叠一层", 560 * k, -32, -27, "再断一次，往上退得少一点。轻推一小团，给最后的细流留点奶。"]
      ] : [["spread", "贴面铺圆", 2650 * k, -6, -6, "壶嘴快碰到液面时加大流量。手腕稳住，让白团自己铺圆。"]]),
      ["cut", "提缸穿过", 1100 * k, shape === "heart" ? -23 : shape === "leaf" ? -38 : -34, 57,
        "杯子回正。提起奶缸，收细奶流，匀速向下穿过图案，出了白边再停。"]
    ];
    let milk = 0;
    return steps.map(([mode, name, duration, start, end, message], index) => {
      const next = steps[index + 1];
      const reset = mode === "spread" && steps[index - 1][0] === "spread";
      const pause = index === 0 ? 550 : reset ? 650 : 0;
      const landing = mode === "blend" || next?.[0] === "cut" ? next[3] : end;
      const wiggle = shape === "leaf" && mode === "spread";
      const toCut = next?.[0] === "cut";
      // Allow time for opening and closing the stream. Keep the guided stops
      // at the same volume for both a latte and a smaller cappuccino.
      const ramp = 170 * k;
      const lost = mode === "spread" ? ((reset ? 0 : 10) + (toCut ? 12 : 0)) * ramp / 2 : 0;
      const ms = duration + lost / presets[mode].flow;
      milk += presets[mode].flow * duration / 1000;
      return { mode, name, ms, start, end, landing, wiggle, message, pause, ramp, toCut,
        limit: mode === "cut" ? 1 : milk / capacity };
    });
  }

  function hand(step, t) {
    const { mode, start, end, landing, wiggle, ms, ramp, toCut } = step;
    const opening = clamp(t * ms / ramp);
    const finish = clamp(1 - (1 - t) * ms / ramp);
    if (mode === "blend") {
      const a = t * Math.PI * 4, r = 8 * Math.sin(t * Math.PI);
      const lower = clamp((t - .84) / .16);
      return { x: Math.sin(a) * r, y: Math.cos(a) * r + landing * lower,
        height: 6 - 4.45 * lower, flow: 16 };
    }
    if (mode === "cut") {
      return { x: 0, y: start + (end - start) * t, height: 2 + 2 * opening, flow: 12 - 3 * opening };
    }
    const enter = step.pause ? 0 : 1 - opening, exit = toCut ? finish : 0;
    const along = wiggle ? clamp((t - .11) / .79) : t;
    return { x: wiggle ? (7 - along) * Math.sin(along * Math.PI * 6) : 0,
      y: start + (end - start) * along + (landing - end) * exit,
      height: .5 + enter + .92 * exit, flow: 26 - 10 * enter - 12 * exit };
  }

  function demonstration(shape, cup) {
    const art = new Pour(cup);
    const steps = lesson(shape, art.capacity);
    let index = 0, elapsed = -steps[0].pause;
    function position() {
      const step = steps[index];
      const pos = hand(step, clamp(elapsed / step.ms));
      // Only the gap between two petals actually breaks the stream.
      if (index && elapsed < 0) {
        const prior = hand(steps[index - 1], 1);
        const t = 1 + elapsed / step.pause;
        pos.x = prior.x + (pos.x - prior.x) * t;
        pos.y = prior.y + (pos.y - prior.y) * t;
        pos.height += Math.sin(t * Math.PI) * 2;
      }
      return { ...pos, pouring: elapsed >= 0 };
    }
    function adjust(pos) {
      art.height = pos.height;
      art.flow = pos.flow;
    }
    return {
      art, steps, paused: false, speed: 1,
      get index() { return index; },
      get done() { return index >= steps.length; },
      get message() { return this.done ? "到你啦。点任意一步可以重看，也可以自己试试。" : steps[index].message; },
      get mode() { return steps[index]?.mode; },
      get tip() { return this.done ? null : position(); },
      replay(n) {
        if (!Number.isInteger(n) || !steps[n]) return;
        art.clear(cup);
        elapsed = -steps[0].pause;
        index = 0;
        this.paused = false;
        // Rebuild the actual preceding surface so the second push has a base.
        while (index < n) this.advance((steps[index].ms - elapsed) / this.speed);
      },
      advance(dt) {
        if (this.paused) return;
        dt *= this.speed;
        while (dt > 0 && !this.done) {
          const ms = steps[index].ms;
          const prev = elapsed;
          const step = Math.min(dt, 16, ms - elapsed);
          elapsed += step;
          dt -= step;
          const pos = position();
          adjust(pos);
          if (elapsed > 0) {
            if (prev <= 0) art.begin(hand(steps[index], 0));
            art.pour(pos.x, pos.y, elapsed - Math.max(0, prev), steps[index].limit);
          }
          if (elapsed >= ms - 1e-7) {
            art.lift();
            index++;
            if (!this.done) {
              elapsed = -steps[index].pause;
              adjust(position());
            }
          }
        }
      }
    };
  }

  return { radius, side, inside, makeArt: cup => new Pour(cup), judge, demonstration, lesson, presets };
})();

if (typeof module !== "undefined") module.exports = Latte;
