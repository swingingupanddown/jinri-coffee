"use strict";

// The shop and the editor share a 240 × 300 stage and one set of ornaments.
const CafeChristmas = (() => {
  const trees = [["wood", "松果藤篮"], ["snow", "初雪白陶"], ["velvet", "红绒木桶"]];
  const types = [
    ["berry", "红果球"], ["bell", "金铃铛"], ["cane", "拐杖糖"], ["snow", "雪花"],
    ["cookie", "姜饼人"], ["sock", "小袜子"], ["blue", "海蓝球"], ["heart", "绒心"]
  ];
  const names = Object.fromEntries(types);
  let active = false, art;
  const ready = image => image?.naturalWidth && image.complete !== false;
  const { guestById } = typeof module !== "undefined" ? require("./people.js") : CafePeople;
  const costumeKey = id => id === -1 ? "-1" : guestById[id]?.key;
  const dressed = id => Number.isInteger(id) && Object.hasOwn(fitting, costumeKey(id));
  const branches = [[39,9], [75,33], [95,26], [119,52], [135,40], [164,72],
    [178,59], [204,87], [214,75], [237,97], [250,26]];
  function onTree(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || y < 39 || y > 250) return false;
    const i = branches.findIndex(([v]) => v >= y);
    if (!i) return Math.abs(x - 120) <= branches[0][1];
    const [v, w] = branches[i - 1], [end, edge] = branches[i];
    return Math.abs(x - 120) <= w + (edge - w) * (y - v) / (end - v);
  }

  class Collection {
    constructor(saved) {
      this.on = saved?.on === true;
      this.tree = trees.find(([key]) => key === saved?.tree)?.[0] ?? trees[0][0];
      this.items = [];
      for (const entry of Array.isArray(saved?.items) ? saved.items : []) {
        if (!Object.hasOwn(names, entry?.type) || this.items.length >= 48) continue;
        const item = { type: entry.type };
        if (this.fits(entry.x, entry.y)) Object.assign(item, { x: entry.x, y: entry.y });
        this.items.push(item);
      }
      if (!this.items.length) this.items = [{ type: "berry" }, { type: "bell" }, { type: "cane" }];
    }
    fits(x, y, except) {
      return onTree(x, y) && !this.items.some(item => item !== except && item.x != null &&
        Math.hypot(x - item.x, y - item.y) < 23);
    }
    place(item, x, y) {
      if (!this.items.includes(item) || !this.fits(x, y, item)) return false;
      Object.assign(item, { x, y });
      return true;
    }
    take(item) {
      delete item.x;
      delete item.y;
    }
    award(person, random = Math.random) {
      if (!this.on || person < 0 || !dressed(person) || this.items.length >= 48) return;
      // One independent roll per successful handoff, including the first one.
      if (random() >= .25) return;
      const unseen = types.filter(([key]) => !this.items.some(i => i.type === key));
      const pool = unseen.length ? unseen : types;
      const [type] = pool[Math.floor(random() * pool.length)];
      this.items.push({ type });
      return type;
    }
  }

  const pale = "#fff4cf";
  function tools(ctx) {
    function paint(color, stroke, weight) {
      if (color) { ctx.fillStyle = color; ctx.fill(); }
      if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(); }
    }
    function path(points, color, stroke, weight = 1.5) {
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i+1]);
      if (color) ctx.closePath();
      paint(color, stroke, weight);
    }
    function oval(x,y,w,h,color,stroke,weight=1.5) {
      ctx.beginPath();
      ctx.ellipse(x,y,w,h,0,0,2*Math.PI);
      paint(color,stroke,weight);
    }
    const line = (points,color,weight) => path(points,null,color,weight);
    return { path, oval, line };
  }
  // Each ornament includes its own loop. The anchor is the middle of the
  // full sprite. Map the original save coordinates onto the shared canopy,
  // leaving space for the taller pots and the three different toppers.
  const canopy = { sx: .9, sy: .83, left: 12, top: 26 };
  const baubles = [
    [65,7,349,408], [488,18,350,403], [962,0,274,433], [1371,8,359,409],
    [48,446,365,429], [485,444,335,443], [921,447,362,437], [1346,455,412,423]
  ];
  function ornament(ctx, type, x, y, scale = 1) {
    if (!ready(art.baubles)) return;
    const box = baubles[types.findIndex(([key]) => type === key)];
    const h = 26 * scale, w = h * box[2] / box[3];
    ctx.save();
    ctx.imageSmoothingQuality = "high";
    ctx.shadowColor = "#31160ca6";
    ctx.shadowOffsetY = 2;
    ctx.shadowBlur = 2;
    ctx.drawImage(art.baubles, ...box, x-w/2, y-h/2, w, h);
    ctx.restore();
  }

  function pine(ctx, index) {
    if (!ready(art.fir)) return;
    const { oval } = tools(ctx);
    oval(130,286,67,12,"#29130b33");
    oval(123,287,49,9,"#29130b52");
    oval(120,287,36,6,"#180d0866");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(art.fir,index*480,0,480,600,0,0,240,300);
  }

  // Outline the actual fabric on each 204 × 320 source frame. Keep the
  // pencils, cup, waist ties' shadows, and sleeve positions from the atlas.
  const idleBib = [85,110,92,108,105,123,126,123,120,108,126,111,135,130,136,143,132,155];
  const strideSkirt = [131,176,137,202,148,239,118,245,99,247,73,242,56,231,72,196,88,171];
  const lap = [115,209,119,218,124,222,148,231,150,234,124,239,114,245,102,267,
    68,262,57,253,52,241,57,224,64,214];
  const hems = {
    idle: [77,232,101,237,123,236,139,232],
    walk: [66,228,84,235,104,238,126,235,140,231],
    seat: [60,244,67,252,82,256,100,258]
  };
  const tailoring = {
    idle: {
      cloth: [...idleBib,138,180,142,208,146,238,135,242,106,246,71,240,71,222,
        81,217,81,196,85,179,91,171,92,157,98,144,98,132],
      pocket:[100,211], hem:hems.idle
    },
    served: {
      cloth: [...idleBib,140,182,146,237,138,242,107,246,72,242,67,237,68,222,
        76,216,77,196,80,181,88,169,93,155,98,144,98,132],
      pocket:[100,211], hem:hems.idle
    },
    holding: {
      cloth: [86,110,93,109,103,123,125,123,119,108,125,111,133,132,115,134,108,142,
        109,152,99,153,95,156,91,156,95,139,95,130],
      skirt: [82,169,97,168,111,171,133,169,139,193,144,238,128,244,103,246,69,239,70,208,75,185],
      pocket:[96,211], hem:hems.idle
    },
    blink: {
      cloth: [79,111,86,109,100,124,119,124,116,115,122,117,130,135,125,158,134,183,
        140,237,128,243,94,246,64,238,64,220,74,218,78,211,78,196,82,179,87,168,93,133],
      pocket:[94,211], hem:[71,232,91,236,111,237,133,232]
    },
    walk: {
      cloth: [85,113,94,110,108,128,127,128,120,111,126,114,135,137,130,161,
        ...strideSkirt,89,160,99,144,100,131],
      pocket:[105,216], hem:hems.walk
    },
    carry: {
      cloth: [88,114,96,112,109,130,125,130,122,116,127,119,132,130,127,138,
        121,142,114,150,104,151,104,137],
      skirt: [131,162,131,176,137,202,148,239,118,246,99,249,73,242,56,231,
        72,196,85,177,94,177,106,172,117,166],
      pocket:[105,216], hem:hems.walk
    },
    seat0: {
      cloth: [73,160,81,157,91,172,111,172,107,158,112,161,116,171,106,178,
        97,185,93,193,85,197,84,176],
      skirt: [118,196,...lap,75,219,84,219,99,209],
      pocket:[81,243], hem:hems.seat
    },
    seat1: {
      cloth: [74,161,81,160,94,174,98,175,89,188,85,175],
      skirt: [121,184,116,203,...lap,74,218,86,215,103,190],
      pocket:[83,243], hem:hems.seat
    },
    seat2: {
      cloth: [73,160,81,157,93,170,89,176,82,167],
      skirt: [117,166,118,181,112,198,...lap,68,202,75,206,87,207,97,199,109,171],
      pocket:[81,243], hem:hems.seat
    }
  };

  const aprons = new Map();
  function apron(pose, image, crop) {
    if (aprons.has(pose)) return aprons.get(pose);
    const canvas = document.createElement("canvas");
    canvas.width = 204;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    const original = () => ctx.drawImage(image,...crop,0,0,204,320);
    original();
    const { cloth, skirt, pocket:[x,y], hem } = tailoring[pose];
    const { line } = tools(ctx);
    ctx.save();
    ctx.beginPath();
    for (const outline of [cloth,skirt]) {
      if (!outline) continue;
      ctx.moveTo(outline[0],outline[1]);
      for (let i=2;i<outline.length;i+=2) ctx.lineTo(outline[i],outline[i+1]);
      ctx.closePath();
    }
    const sitting = pose.startsWith("seat");
    const px = x + (sitting ? 1 : pose === "walk" ? -1 : -1.5);
    const py = y - (sitting ? 9 : 13.5);
    ctx.moveTo(px-6,py);
    ctx.lineTo(px-6,py-8);
    ctx.lineTo(px-2,py-12);
    ctx.lineTo(px+3,py-12);
    ctx.lineTo(px+6,py-7);
    ctx.lineTo(px+6,py);
    ctx.closePath();
    ctx.clip("evenodd");
    // Change the hue, retaining folds and illumination. Tint before posing
    // so the moving front arm and hand always pass in front of the fabric.
    ctx.globalCompositeOperation = "color";
    ctx.fillStyle = "#96382e";
    ctx.fillRect(0,0,204,320);
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "#590d1842";
    ctx.fillRect(0,0,204,320);
    ctx.lineJoin = ctx.lineCap = "round";
    line(hem,"#681d23",4);
    line(hem,"#e4ab63",1.5);
    ctx.setLineDash([1.4,4]);
    ctx.translate(0,-3);
    line(hem,"#ffedbd",2);
    ctx.translate(0,3);
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(x,y);
    if (sitting) ctx.scale(.72,.72);
    wear(ctx,13,0,-9,23);
    ctx.restore();
    // Mask only the apron. Reapplying alpha to the whole sprite also
    // thins the original, now exposed hairline.
    ctx.globalCompositeOperation = "destination-in";
    original();
    ctx.restore();
    aprons.set(pose,canvas);
    return canvas;
  }

  // Standing head centre, collar, seated collar, scarf and optional hairpin.
  // The base sprite supplies the entire hairstyle and any everyday hat.
  const fitting = {
    "-1":[98,98,151,5], he:[101,92,147,5], lin:[101,91,145,6],
    duo:[99,86,143,7,10], pine:[102,84,140,5],
    man:[105,83,140,7,8], du:[104,89,145,6], mei:[103,90,148,7,10],
    bo:[101,87,142,5,9], tao:[99,84,140,4,8], yue:[102,99,149,13,12],
    mai:[101,93,150,6,11], qing:[103,95,151,4],
    dong:[102,91,149,7], mimi:[106,101,157,5,11],
    lina:[101,99,149,13,12], shan:[101,93,151,6], zhai:[101,94,149,13,10],
    joy:[102,93,151,5,8], ke:[101,94,150,4], tong:[101,94,151,7,11],
    bai:[102,96,149,13], shen:[100,92,148,4]
  };
  // Retain the wardrobe sheet's original cell numbers, starting with scarves.
  const wool = {
    4:[5,377,309,244], 5:[319,378,306,244], 6:[626,378,304,253], 7:[931,377,315,249],
    8:[15,684,300,215], 9:[332,693,290,168], 10:[634,670,291,232], 11:[943,700,301,192],
    12:[20,941,268,279], 13:[311,965,306,247]
  };
  const scarfPins = { duo:[-29,23,36], mai:[-26,22,34], lina:[-22,19,27] };
  function wear(ctx, item, x, y, w, h) {
    if (!ready(art?.winter)) return;
    const crop = wool[item];
    ctx.drawImage(art.winter,...crop,x-w/2,y,w,h ?? w*crop[3]/crop[2]);
  }

  // Shape the knitted front and the two hanging ends separately. The back
  // of the loop belongs behind the neck. Sample only the outward-facing
  // stitches of each fabric so no empty opening shows through the chin.
  const wraps = new Map();
  function wrappedWool(item) {
    if (wraps.has(item)) return wraps.get(item);
    const [x,y,w,h] = wool[item];
    const [edge,trim,accent] = [
      ["#55251c","#f6c57e","#3d5941"], ["#213121","#e7c38a","#a57a3e"],
      ["#581520","#f6c47a","#ad6034"], ["#956041","#ab3429","#ca6943"]
    ][item-4];
    function panel(width,height,draw) {
      const canvas = document.createElement("canvas");
      canvas.width = width * 4;
      canvas.height = height * 4;
      const c = canvas.getContext("2d");
      c.scale(4,4);
      c.imageSmoothingQuality = "high";
      draw(c);
      return canvas;
    }
    const collar = panel(54,34,c => {
      // The turn at the nape is high and narrow. The fold opens out across
      // the chest and rolls up again under the far side of the jaw.
      for (let i=0; i<208; i++) {
        const t = (i+.5)/208;
        const round = Math.sqrt(1-(2*t-1)**2);
        const top = 1 + 13*t + 5*t*(1-t) - 7*t**6 + 6*(1-round);
        const bottom = top + 3 + 17*round - 2*t;
        const u = .15 + t*.79, v = .29 + .04*round;
        c.fillStyle = edge;
        c.fillRect(1+i/4,top-1,.25,bottom-top+2);
        c.drawImage(art.winter,x+w*u,y+h*v,w*.79/208,h*.39,
          1+i/4,top,.25,bottom-top);
        c.fillStyle = "rgba(41,14,7," + (.3*(1-round)+.11*(1-t)) + ")";
        c.fillRect(1+i/4,top,.25,bottom-top);
      }
    });
    const end = panel(16,36,c => {
      // Use a vertical strip from the same knit and follow a slight fold.
      for (let i=0; i<132; i++) {
        const t = i/132, left = 1 + 1.5*Math.sin(t*4) + t, span = 10 + t*3;
        const v = t < .5 ? .72-t*.72 : .36+(t-.5)*.72;
        c.fillStyle = edge;
        c.fillRect(left-.8,i/4,span+1.6,.25);
        c.drawImage(art.winter,x+w*.48,y+h*v,w*.26,h/150,left,i/4,span,.25);
        if (i<36) {
          c.fillStyle="rgba(38,12,5,"+(.46-i*.012)+")";
          c.fillRect(left,i/4,span,.25);
        }
        if ((i>=102 && i<106) || (i>=111 && i<119)) {
          c.fillStyle = i<106 ? accent : trim;
          c.fillRect(left,i/4,span,.25);
        }
      }
      for (let i=0; i<6; i++) {
        c.fillStyle = edge;
        c.fillRect(1+2*i,32,1.6,2+i%2);
      }
    });
    const fabric = { collar, end, edge };
    wraps.set(item,fabric);
    return fabric;
  }

  function tieScarf(ctx,item,short,phase) {
    if (!ready(art?.winter)) return;
    const { collar,end,edge } = wrappedWool(item);
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    tools(ctx).oval(-3,-1,20,8,edge);
    ctx.restore();

    // Keep the fold attached to the shoulder while the loose ends follow
    // the stride. A raised arm tucks them in against the chest.
    ctx.save();
    ctx.shadowColor = "#2a130b85";
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1.6;
    for (const back of [true,false]) {
      ctx.save();
      ctx.translate(-6,7);
      ctx.rotate((back ? .31 : -.1) + phase*(back ? .09 : .14));
      ctx.drawImage(end,-7,0,back ? 13 : 16,(short ? 19 : 36)*(back ? .78 : 1));
      ctx.restore();
    }
    ctx.drawImage(collar,-27,-11,54,34);
    ctx.restore();
  }

  // Each action spans two rows of fifteen material masks.
  function knit(ctx, id, row) {
    if (!ready(art?.weave)) return;
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.drawImage(art.weave,id%15*140,(row*2+Math.floor(id/15))*184,140,184,32,86,140,184);
    ctx.restore();
  }

  // The first eleven guests have independently swinging forearms. Dye
  // their source cells once, so that the cuff moves with the sleeve.
  const painted = new WeakMap();
  function walkSheet(image, pose) {
    if (!ready(art?.weave)) return image;
    if (painted.has(image)) return painted.get(image);
    const sheet = document.createElement("canvas");
    sheet.width = 816;
    sheet.height = 960;
    const ctx = sheet.getContext("2d");
    ctx.drawImage(image,0,0);
    for (let cell = 1; cell < 12; cell++) {
      if (!dressed(cell-1)) continue;
      ctx.save();
      ctx.translate(cell%4*204,Math.floor(cell/4)*320);
      knit(ctx,cell-1,pose === "carry" ? 3 : 2);
      ctx.restore();
    }
    painted.set(image,sheet);
    return sheet;
  }

  function costume(ctx, id, options, pose, rim, height = ctx.canvas.height) {
    const { seated, walking, holding, right = true, time = 0, still } = options;
    const key = costumeKey(id);
    if (!fitting[key]) return;
    const [centre, neck, low, scarf, pin] = fitting[key];
    const lift = walking && !still ? 5*Math.sin(time*Math.PI/276)**2 : 0;
    const frame = seated ? CafePixels.sittingFrame(still ? 0 : time) : 0;
    // The second town frame is still the bench drawing, lifted two pixels.
    // Only the original cast has a separate halfway pose with the cup up.
    const lifted = frame === 1 && id < 11;
    const sipping = frame === 2;
    const barista = id === -1;
    const bowed = barista && (pose === "reading" || pose === "blink");
    const headX = barista ? (seated ? 95 : bowed ? 94 : walking ? 103 : centre)
      : centre + (walking && !still || seated ? 5 : 0);
    ctx.save();
    ctx.scale(ctx.canvas.width/204,height/320);
    if (!right) { ctx.translate(204,0); ctx.scale(-1,1); }
    ctx.imageSmoothingQuality = "high";
    ctx.translate(0,-lift);
    if (!barista && pose !== "walk" && pose !== "carry") {
      const row = seated ? 5 + frame : pose === "blink" ? 4 :
        (walking && !still ? 2 : 0) + (holding ? 1 : 0);
      knit(ctx,id,row);
    }
    ctx.translate(headX,0);

    // The fingers and wrist rise in front of the scarf at both stages.
    ctx.save();
    if (sipping || lifted) {
      const [cx,cy] = rim || [115,145];
      const edge = cx - headX - 21;
      ctx.beginPath();
      ctx.moveTo(-60,cy-32);
      ctx.lineTo(edge+7,cy-32);
      ctx.lineTo(edge+3,cy);
      ctx.lineTo(edge-21,cy+52);
      ctx.lineTo(-60,cy+52);
      ctx.clip();
    } else if (seated && rim) {
      // The cup rests lower on the chest. Leave the whole collar visible
      // above the lip, but tuck the ends behind the cup and knuckles.
      const [cx,cy] = rim;
      const edge = cx-headX;
      ctx.beginPath();
      ctx.moveTo(-60,cy-60);
      ctx.lineTo(60,cy-60);
      ctx.lineTo(60,cy-7);
      ctx.lineTo(edge-9,cy-7);
      ctx.lineTo(edge-16,cy-2);
      ctx.lineTo(edge-28,cy+6);
      ctx.lineTo(edge-39,cy+30);
      ctx.lineTo(-60,cy+30);
      ctx.clip();
    }
    const stride = (walking && !still) || (id >= 11 && holding && !seated);
    const scarfY = bowed ? 104 : neck + (stride && id<11 ? 5 : 0);
    const scarfX = barista ? 6 : id >= 11 && stride ? (walking ? 6 : 11) : key === "dong" ? -4 : 2;
    const collar = lifted && rim ? rim[1]-2 : id >= 11 ? low + (frame === 1 ? 0 : 2) : low;
    ctx.translate(seated ? (sipping ? (barista ? -7 : -14) : -7) : scarfX, seated ? collar : scarfY);
    if (seated) ctx.scale(.84,.84);
    if (scarf === 13) wear(ctx,scarf,-15,7,23);
    else tieScarf(ctx,scarf,holding || seated || pose === "reading" || key === "man",
      walking && !still ? .5+Math.sin(time*Math.PI/276-.5) : 0);
    ctx.restore();

    if (pin) {
      ctx.translate(seated && !barista ? -4 : 0,seated ? 55 : 0);
      if (seated) ctx.scale(.9,.9);
      const [pinX,pinY,size] = scarfPins[key] || [key === "tao" ? -30 : -34,pin === 9 ? 23 : 21,
        pin >= 12 ? 30 : pin === 9 ? 38 : 40];
      const shift = id < 11 ? 0 : seated ? -13 : stride && !walking ? 6 : 0;
      wear(ctx,pin,pinX+shift,pinY,size);
    }
    ctx.restore();
  }

  function create({ el, winter, sheets, save, note, change }) {
    art = sheets;
    const state = new Collection(winter);
    const panel = el("christmas-panel"), editor = el("tree-editor");
    const shop = el("shop-tree"), toggle = el("winter-switch"), hint = el("tree-hint");
    const buttons = new Map();
    const styles = trees.map(([key,name]) => {
      const b = document.createElement("button");
      const thumb = document.createElement("canvas");
      thumb.width = 96;
      thumb.height = 120;
      b.append(thumb,name);
      b.onclick = () => {
        if (key === state.tree) return;
        state.tree = key;
        drag = cursor = null;
        drawTreeArt();
        refresh();
        persist();
      };
      el("tree-styles").append(b);
      return { key, b, thumb };
    });
    const base = document.createElement("canvas");
    base.width = 480; base.height = 600;
    const ctx = base.getContext("2d");
    ctx.scale(2,2);
    const persist = () => {
      if (!save("christmas", state)) note("当前浏览器无法保存，圣诞布置仅本次有效。");
    };
    let selected, drag, cursor;
    function display(canvas, preview) {
      const ctx = canvas.getContext("2d");
      ctx.save();
      ctx.scale(canvas.width/240,canvas.height/300);
      ctx.clearRect(0,0,240,300);
      if (!ready(art.fir)) { ctx.restore(); return; }
      ctx.drawImage(base,0,0,240,300);
      ctx.translate(canopy.left,canopy.top);
      ctx.scale(canopy.sx,canopy.sy);
      for(const item of state.items) {
        if (item.x == null || item === selected && preview && cursor) continue;
        ornament(ctx,item.type,item.x,item.y,1.12);
      }
      if (preview && selected && (cursor || selected.x != null)) {
        const {x,y} = cursor || selected;
        ctx.setLineDash([3,2]);
        tools(ctx).oval(x,y,14,14,null,state.fits(x,y,selected) ? pale : "#ff9078",1.8);
        ctx.setLineDash([]);
        if (cursor) ornament(ctx,selected.type,x,y,1.12);
      }
      ctx.restore();
    }
    function refresh(message) {
      const count = state.items.filter(i => i.x != null).length;
      el("ornament-total").textContent = "已挂 " + count + " / " + state.items.length;
      for(const [type,b] of buttons) {
        const n=state.items.filter(i => i.type === type && i.x == null).length;
        b.disabled = !state.on || !n;
        b.setAttribute("aria-pressed",String(selected?.type === type && selected.x == null));
        b.setAttribute("aria-label", names[type] + "，剩余 " + n + " 件");
        b.lastChild.textContent = n || "–";
      }
      el("unstick").disabled = !state.on || selected?.x == null;
      hint.textContent = message || (!state.on ? "开启后，树会摆在吧台前的地板上。换树会保留挂件。"
        : selected ? names[selected.type] + " · 点树枝放置，或直接拖动。" : "选好挂件，点树枝挂上。可拖动或收回。");
      display(editor,true);
      display(shop.querySelector("canvas"),false);
    }
    function appearance() {
      active = state.on;
      selected = cursor = drag = null;
      document.documentElement.toggleAttribute("data-christmas",state.on);
      toggle.textContent = state.on ? "圣诞模式已开启" : "开启圣诞模式";
      toggle.setAttribute("aria-checked",String(state.on));
      shop.hidden = !state.on;
      editor.setAttribute("aria-disabled",String(!state.on));
      refresh();
    }
    function choose(type) {
      selected = state.items.find(i => i.type === type && i.x == null);
      cursor = null;
      refresh();
    }
    function point(event) {
      const b = editor.getBoundingClientRect();
      return {
        x: Math.round(((event.clientX-b.left)*240/b.width-canopy.left)/canopy.sx),
        y: Math.round(((event.clientY-b.top)*300/b.height-canopy.top)/canopy.sy)
      };
    }
    function hit({x,y}) {
      return state.items.find(i => i.x != null && Math.hypot(i.x-x,i.y-y) < 13);
    }
    function put({x,y}) {
      cursor = null;
      if (!selected) return;
      if (!state.place(selected,x,y)) return refresh(onTree(x,y) ? "这里已经挂了东西，往旁边挪一点。" : "请挂在树枝上。");
      selected = null;
      persist();
      refresh();
    }
    function start(event, type) {
      if (!state.on || event.button !== 0 || drag) return;
      const p = point(event);
      const item = !type && hit(p);
      if (type) choose(type);
      if (item) { selected = item; cursor = null; refresh(); }
      if (!selected) return;
      drag = { id: event.pointerId, type, p, item, moved: false };
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    panel.onpointermove = event => {
      if (drag?.id !== event.pointerId) return;
      const p = point(event);
      if (Math.hypot(drag.p.x-p.x, drag.p.y-p.y) > 3) drag.moved = true;
      if (!drag.moved) return;
      cursor = p;
      display(editor,true);
    };
    panel.onpointerup = event => {
      if (drag?.id !== event.pointerId) return;
      const { item, type, moved } = drag;
      drag = null;
      if (moved || (!item && !type)) put(point(event));
    };
    panel.onpointercancel = () => { cursor = drag = null; refresh(); };
    editor.onpointerdown = e => start(e);
    editor.onkeydown = e => {
      if (!state.on) return;
      if (e.key === "PageDown" || e.key === "PageUp") {
        e.preventDefault();
        const placed = state.items.filter(i => i.x != null);
        if (!placed.length) return;
        const i = placed.indexOf(selected);
        const step = e.key === "PageDown" ? 1 : -1;
        selected = placed[i < 0 ? 0 : (i + step + placed.length) % placed.length];
        cursor = null;
        refresh();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        el("unstick").click();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const pos = cursor || {x:120,y:150};
        if (selected) put(pos);
        else { selected = hit(pos); refresh(); }
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        if (!selected) {
          const placed = state.items.filter(i => i.x != null);
          if (!placed.length) return;
          selected = placed[0];
          refresh();
        }
        cursor ||= {x:selected.x ?? 120, y:selected.y ?? 150};
        cursor.x += e.key === "ArrowLeft" ? -4 : e.key === "ArrowRight" ? 4 : 0;
        cursor.y += e.key === "ArrowUp" ? -4 : e.key === "ArrowDown" ? 4 : 0;
        display(editor,true);
      }
    };
    el("unstick").onclick = () => {
      if (!selected || selected.x == null) return;
      state.take(selected);
      selected = cursor = null;
      persist();
      refresh("挂件已收回，可以重新布置。");
    };
    for (const [key,name] of types) {
      const b=document.createElement("button"), icon=document.createElement("canvas");
      icon.width=icon.height=64;
      b.append(icon,document.createElement("span"));
      b.title=name;
      b.onpointerdown=e=>start(e,key);
      b.onclick=e=>{ if (!e.detail) { choose(key); editor.focus(); } };
      el("ornaments").append(b);
      buttons.set(key,b);
    }
    for (const kind of ["matcha","strawberry"]) CafePixels.drawDrink(el(kind+"-icon").getContext("2d"),kind,false);
    toggle.onclick = () => {
      state.on = !state.on;
      appearance();
      persist();
      change(state.on);
    };
    shop.onclick = el("christmas").onclick = () => {
      drag = cursor = selected = null;
      refresh();
      panel.showModal();
    };
    // Local files and the hosted build can finish decoding in either order.
    function drawTreeArt() {
      ctx.clearRect(0,0,240,300);
      styles.forEach(({key,b,thumb},index) => {
        const chosen = state.tree === key;
        b.setAttribute("aria-pressed",String(chosen));
        if (chosen) pine(ctx,index);
        const miniature = thumb.getContext("2d");
        miniature.save();
        miniature.scale(.4,.4);
        miniature.clearRect(0,0,240,300);
        pine(miniature,index);
        miniature.restore();
      });
      for (const [key,b] of buttons) {
        const icon = b.firstChild.getContext("2d");
        icon.clearRect(0,0,64,64);
        ornament(icon,key,32,32,2.25);
      }
    }
    for (const sprite of [art.fir,art.baubles]) {
      if (!sprite.complete) sprite.addEventListener("load", () => { drawTreeArt(); refresh(); }, {once:true});
    }
    for (const sprite of [art.winter,art.weave]) {
      if (!sprite.complete) sprite.addEventListener("load", () => {
        aprons.clear();
        if (state.on) change(true);
      }, {once:true});
    }
    drawTreeArt();
    appearance();
    return {
      reward(order) {
        const type = state.award(order.person);
        if (!type) return;
        const stored = save("christmas", state);
        refresh();
        const announce = () => {
          note(order.name + "送来「" + names[type] + "」" + (stored ? "，点圣诞树挂上吧！" : "。浏览器无法保存，仅本次有效。"));
          const icon = document.createElement("canvas");
          icon.width = icon.height = 64;
          icon.className = "gift-drop";
          ornament(icon.getContext("2d"),type,32,33,2.1);
          el("note").prepend(icon);
        };
        const album = el("album-panel");
        if (album.open) album.addEventListener("close", announce, { once: true });
        else announce();
      }
    };
  }

  return { Collection, create, dressed, onTree, apron, walkSheet, costume, get active() { return active; } };
})();
if (typeof module !== "undefined") module.exports = CafeChristmas;
