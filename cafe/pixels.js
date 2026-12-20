"use strict";

// All coordinates are integer pixels in a local sprite or the 360 × 220 work surface.
const CafePixels = (() => {
  const ink = "#41251e", cream = "#fff6db", white = "#fffcf0", steel = "#839398";
  const { cups } = Coffee;
  const silver = ["#494244", "#838383", "#c5c6b9", "#fff6d9"];
  const center = [180, 110];
  // A PNG header can expose dimensions long before drawImage has any pixels.
  // Never build an outfit or a reusable pose from such a partial sprite.
  const ready = image => image?.naturalWidth && image.complete !== false;

  function brush(ctx, pose) {
    function box(c, x, y, w, h) {
      ctx.fillStyle = c;
      if (!pose) return ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      // Snap shared edges together. Fractional canvas scaling leaves faint seams
      // between adjacent rows when tilting the cup.
      const left = (Math.round(x) - center[0]) * pose.sx;
      const top = (Math.round(y) - center[1]) * pose.sy + pose.y;
      ctx.fillRect(center[0] + (pose.x || 0) + Math.round(left), center[1] + Math.round(top),
        Math.round(left + w * pose.sx) - Math.round(left),
        Math.round(top + h * pose.sy) - Math.round(top));
    }
    function oval(c, x, y, rx, ry = rx) {
      for (let j = -ry; j <= ry; j++) {
        const dx = Math.round(rx * Math.sqrt(1 - (j / (ry + .45)) ** 2));
        box(c, x - dx, y + j, dx * 2 + 1, 1);
      }
    }
    function line(c, x, y, u, v, w = 1) {
      const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1);
      for (let i = 0; i <= n; i++) box(c, x + (u - x) * i / n, y + (v - y) * i / n, w, w);
    }
    function slab(c, x, y, w, h, cut = 2) {
      box(c, x + cut, y, w - 2 * cut, h);
      box(c, x, y + cut, w, h - 2 * cut);
      if (cut > 1) box(c, x + 1, y + 1, w - 2, h - 2);
    }
    return { box, oval, line, slab };
  }

  // Each entry anchors a pose at the feet, with the crop measured on the
  // original 1536 x 1024 sheet. First two columns are the barista with and
  // without a cup, followed by the six original guests in order.
  const poses = {
    idle: [[215, 10, 498], [570, 10, 498], [934, 18, 498], [1298, 12, 498],
      [206, 516, 1015], [570, 521, 1015], [928, 517, 1015], [1298, 530, 1015]],
    served: [[215, 10, 498], [553, 11, 494], [910, 16, 498], [1279, 15, 498],
      [208, 515, 1013], [555, 519, 1013], [911, 515, 1013], [1273, 527, 1014]]
  };
  // Four more visitors share one sheet. Keep the horizontal anchor on
  // the body so a raised cup or an outstretched arm doesn't shift the face.
  const neighbors = {
    idle: [[209, 4, 505], [580, 22, 505], [945, 8, 505], [1316, 22, 505]],
    served: [[209, 516, 1017], [580, 534, 1017], [945, 520, 1017], [1316, 534, 1017]]
  };
  // The new four-frame strip is taller than either of the two-row atlases.
  const yue = {
    idle: [[282, 18, 706]], served: [[1908, 18, 706]]
  };
  function actors(frames, sources = {}, headHeight = 225) {
    return frames.idle.map((_, cell) => ({ frames, cell, sources, headHeight }));
  }
  const cast = [
    ...actors(poses),
    ...actors(neighbors, { idle: "neighbors", served: "neighbors" }),
    ...actors(yue, { idle: "yue", served: "yue" }, 316)
  ];
  // Cup anchors in the original drawings: center of the rim, half width and depth.
  const guestCups = [
    [946, 200, 19, 27], [1307, 181, 19, 27], [259, 678, 19, 27], [610, 683, 18, 26],
    [960, 673, 19, 26], [1320, 690, 19, 26], [283, 695, 20, 22], [648, 700, 20, 26],
    [1019, 692, 20, 25], [1389, 693, 20, 25], [2001, 252, 23, 26]
  ];
  // Each motion sheet contains three blocks of twelve 204 × 320 cells.
  // Keep the selected glaze attached to the moving cup, including mid-sip.
  const rims = {
    carry: [[143,135],[145,135],[136,126],[134,127],[147,123],[134,125],[135,124],[140,127],[145,130],[143,126],[146,125],[141,125]],
    seat: [
      [[125,176],[129,173],[120,170],[122,170],[135,166],[119,166],[125,165],[122,172],[132,169],[122,174],[128,170],[127,170]],
      [[122,163],[121,156],[114,154],[113,154],[129,150],[112,148],[122,149],[116,154],[127,155],[118,153],[123,149],[122,150]],
      [[123,142],[123,137],[114,134],[112,132],[132,132],[113,130],[125,132],[118,136],[129,138],[118,135],[125,132],[122,135]]
    ]
  };
  function sittingFrame(time) {
    const elapsed = time % 5600;
    return elapsed < 1000 || elapsed >= 2500 ? 0 : elapsed < 1200 || elapsed >= 2300 ? 1 : 2;
  }
  function motion(id, { time = 0, walking, holding, seated, idling, still }) {
    if (seated) return ["seat", sittingFrame(still ? 0 : time)];
    if (still) return [];
    if (walking) return [holding ? "carry" : "walk", 0];
    if (idling && !holding && (time + (id + 1) * 850) % 4500 >= 4200) return ["walk", 2];
    return [];
  }

  // Reuse the barista's two-handed grip for the order book. The page edge
  // travels across the spine while both thumbs stay planted.
  function orderBook(ctx, elapsed) {
    const { box, line, slab } = brush(ctx);
    slab("#422a22", 101, 132, 48, 33, 3);
    slab("#87472b", 102, 133, 46, 30);
    for (let i = 0; i <= 20; i++) {
      const rise = Math.round((i / 20) ** 2 * 3);
      box("#f8e6bd", 104 + i, 135 + rise, 1, 24);
      box("#e7cd9c", 125 + i, 135 + rise, 1, 24);
      box("#fff5d5", 125 + i, 135 + Math.round(((20 - i) / 20) ** 2 * 3), 1, 23);
    }
    box("#b99161", 124, 138, 2, 24);
    for (let i = 0; i < 4; i++) {
      line("#ae8864", 107, 140 + i * 4, 119 - (i % 2) * 5, 141 + i * 4);
      line("#c4a480", 130, 141 + i * 4, 141 - (i % 3) * 3, 140 + i * 4);
    }
    box("#9b493a", 126, 156, 3, 11);
    const turn = Math.floor((elapsed - 2600) / 100);
    if (turn >= 0 && turn < 6) {
      const dx = [16, 10, 3, -3, -10, -16][turn];
      for (let i = 0; i <= Math.abs(dx); i++) {
        box(dx > 0 ? "#fff7e0" : "#ecd1a1", 125 + Math.sign(dx) * i, 138 - Math.min(i, 5), 1, 23);
      }
    }
    // Fingers in front of the binding.
    line("#814626", 106, 156, 114, 160, 3);
    line("#fac896", 104, 154, 113, 159, 3);
    line("#8b4b2c", 149, 156, 140, 162, 3);
    line("#f6c291", 150, 154, 140, 160, 3);
  }

  function wave(ctx, draw, elapsed) {
    // Keep the lock of hair beside the thumb still when pivoting at the wrist.
    const phase = Math.floor((elapsed - 8200) / 138);
    const angle = [0, .13, .27, .13, 0, .13, .27, .13, 0][phase];
    if (!angle) return draw();
    function arm() {
      ctx.moveTo(138, 99);
      for (const [x,y] of [[142,98],[146,92],[146,80],[176,80],[176,117],[145,117]]) ctx.lineTo(x,y);
      ctx.closePath();
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 204, 320);
    arm();
    ctx.clip("evenodd");
    draw();
    ctx.restore();
    ctx.save();
    ctx.translate(153, 117);
    ctx.rotate(angle);
    ctx.translate(-153, -117);
    ctx.beginPath();
    arm();
    ctx.clip();
    draw();
    ctx.restore();
  }

  // Atlas rectangles, then a hip offset (town) or left edge in the 204 px
  // actor canvas (stride). Poses with a cup end in absolute rim coordinates.
  const townFrames = {
    town: [
      [63,21,127,323,3], [277,11,137,333,2], [502,21,124,323,6], [718,25,140,319,2], [941,11,143,333,9],
      [59,356,127,333,2], [268,356,147,333,16], [496,356,135,333,4], [734,367,120,322,3], [954,355,123,334,4],
      [52,702,140,326,7], [289,699,120,331,0], [499,704,131,325,10], [727,699,130,332,5], [943,707,142,324,10],
      [63,1041,116,329,3], [286,1046,123,324,3], [500,1039,128,331,2], [720,1041,135,329,12]
    ],
    stride: [
      [41,20,174,315,32,189,129], [264,13,165,322,39,410,128], [482,23,174,312,30,630,132], [701,28,176,308,25,853,133], [934,14,175,322,34,1087,134],
      [35,356,176,324,34,185,465], [256,359,187,322,23,416,466], [480,359,182,323,28,631,466], [705,371,176,311,27,859,469], [934,359,183,323,28,1082,467],
      [32,701,178,319,27,193,815], [261,697,174,324,36,412,814], [480,703,177,317,26,635,817], [704,700,181,320,27,858,817], [934,706,183,317,24,1093,818],
      [33,1040,178,323,32,184,1150], [259,1046,170,317,28,407,1151], [474,1039,185,325,26,630,1153], [703,1040,181,323,20,861,1156]
    ],
    bench: [
      [74,22,178,276,195,137], [349,18,163,280,465,136], [614,24,164,274,726,139], [885,27,163,271,990,134], [1143,15,179,284,1270,138],
      [78,306,173,270,193,421], [333,307,192,269,476,425], [616,306,173,270,728,424], [885,315,171,262,1000,424], [1156,308,177,269,1268,422],
      [70,585,185,271,197,701], [360,583,164,272,464,700], [610,591,174,264,732,699], [881,589,175,266,996,701], [1135,590,195,266,1275,700],
      [80,867,174,254,189,973], [349,871,166,251,458,977], [610,867,182,254,725,971], [864,869,196,252,1002,978]
    ],
    sip: [
      [70,19,182,280,193,116], [341,14,171,284,458,111], [609,20,169,279,725,116], [885,26,165,273,986,111], [1142,15,182,284,1268,115],
      [76,305,174,272,185,402], [328,307,197,270,470,405], [617,308,172,269,726,396], [885,314,171,264,994,400], [1157,306,176,272,1266,397],
      [68,583,187,275,188,682], [357,582,169,275,460,677], [606,590,179,268,727,678], [879,587,178,270,993,679], [1134,586,198,273,1269,680],
      [79,867,175,254,183,954], [348,870,168,252,456,957], [609,868,184,253,723,956], [864,870,197,250,995,957]
    ]
  };

  // Masks use the same 204 × 320 space as the original cast. Keep a single
  // torso throughout the step. Each arm entry traces the far shoulder down to
  // the waist and offsets the relaxed sleeve. Trousers separate at the inseam.
  // Longer garments cover the legs down to the two visible ankles.
  // Soles give hip-to-floor distances at the five angles, near shoe then far.
  const strides = [
    { arm: [146,138,142,0], hem: [0,254, 52,258, 77,267, 94,271, 115,271, 137,267, 155,256, 204,256],
      ankles: [[50,257, 79,267], [132,267, 156,257]], soles: [[108,116,120,124,123], [105,112,113,107,99]] }, // 麦麦
    { arm: [148,145,149,0], seam: [74,220, 107,253], edge: [135,215, 140,223, 204,223],
      soles: [[107,114,116,117,116], [105,108,105,100,91]] }, // unused sprite slot
    { arm: [144,139,141,0], seam: [84,208, 112,245], soles: [[108,116,119,123,122], [105,112,113,106,100]] }, // 蓝青
    { arm: [143,146,148,-5], seam: [73,215, 104,251], soles: [[107,113,115,119,119], [102,110,112,107,99]] }, // 董伯
    { arm: [148,145,144,0], seam: [82,216, 109,253], soles: [[108,115,122,126,125], [103,109,110,104,95]] }, // 桃米
    { arm: [146,143,147,-2], seam: [82,216, 111,252], soles: [[107,115,119,122,122], [101,108,109,102,93]] }, // unused sprite slot
    { arm: [144,146,149,2], seam: [81,213, 111,245], soles: [[107,115,121,124,124], [101,109,109,104,97]] }, // unused sprite slot
    { arm: [141,139,140,-4], seam: [76,213, 104,243], soles: [[107,114,119,123,122], [100,109,111,106,97]] }, // unused sprite slot
    { arm: [146,144,147,0], hem: [0,259, 36,260, 55,275, 77,286, 102,293, 123,295, 148,290, 169,277, 204,275],
      ankles: [[34,260, 68,283], [141,290, 169,277]], soles: [[108,115,120,124,123], [101,110,111,106,100]] }, // 莉娜
    { arm: [141,142,144,1], seam: [77,216, 109,249], soles: [[107,115,120,124,124], [100,108,111,106,98]] }, // 山竹
    { arm: [152,150,151,4], hem: [0,253, 53,255, 71,270, 94,282, 116,285, 133,280, 158,267, 204,262],
      ankles: [[50,257, 72,271], [134,280, 155,267]], soles: [[108,116,118,121,120], [101,109,112,108,98]] }, // 翟姨
    { arm: [143,139,139,-2], seam: [86,212, 110,248], soles: [[107,114,117,120,121], [100,106,106,100,91]] }, // unused sprite slot
    { arm: [141,140,140,0], hem: [0,257, 47,257, 64,266, 81,273, 104,279, 118,277, 142,272, 164,262, 204,261],
      ankles: [[46,257, 69,268], [127,276, 150,269]], soles: [[107,115,117,120,119], [101,110,113,108,100]] }, // 乔伊
    { arm: [142,142,144,0], seam: [79,214, 107,248], brim: [204,74, 156,64, 159,56, 204,55],
      soles: [[108,115,119,122,121], [98,107,110,105,100]] }, // 小柯
    { arm: [145,141,140,-1], seam: [81,206, 105,248], cuff: 221, edge: [136,222, 142,211, 144,200, 204,193],
      hair: 112, soles: [[108,115,118,123,122], [99,108,112,108,100]] }, // 阿桐
    { arm: [146,144,143,0], seam: [84,215, 109,248], soles: [[107,115,118,122,121], [100,106,109,103,95]] }, // 白礼
    { arm: [141,139,141,0], hem: [0,256, 53,257, 74,267, 93,271, 125,276, 151,268, 169,262, 204,262],
      ankles: [[49,257, 76,268], [128,274, 148,267]], soles: [[107,113,117,119,117], [103,111,113,109,102]] }, // unused sprite slot
    { arm: [145,144,146,-2], hem: [0,241, 46,241, 57,248, 78,256, 99,259, 111,240, 130,236, 139,226, 142,220, 146,226, 204,226],
      ankles: [[47,248, 95,260], [109,211, 140,216]], coat: true,
      soles: [[107,114,117,120,121], [101,110,113,108,100]] }, // 沈工
    { arm: [146,135,132,-5], hem: [0,257, 38,259, 59,270, 76,276, 110,280, 134,276, 152,267, 204,263],
      ankles: [[38,262, 61,270], [130,277, 145,272]], hair: 112, soles: [[107,114,117,119,117], [103,112,115,113,107]] } // unused sprite slot
  ].map(({ arm, seam, hem, ankles, cuff = 232, edge, brim = [], hair = 99, soles, coat }) => {
    const [chest, elbow, waist, sleeve] = arm;
    const empty = [204,180, waist,172, elbow,151, chest,125, chest + 9,hair, 204,hair];
    const crown = [...brim, 204,0, 0,0];
    let near, far;
    if (hem) {
      const [[a,b,c,d], [u,v,w,h]] = ankles;
      far = [0,b - 1, a,b - 1, c,d - 1, 95,320, 0,320];
      near = [u,v - 1, w - 1,h - 1, 167,279, 204,274, 204,320, 112,320];
    } else {
      const [hip, join, split, crotch] = seam;
      const pocket = edge || [135,221, 138,215, 140,208, 141,201, 204,201];
      hem = [0,cuff, hip - 22,cuff, hip - 8,join - 8, hip + 4,join + 1, hip + 9,join + 7,
        104,231, 120,230, 129,225, ...pocket];
      near = [hip,join - 8, 126,199, 135,205, 141,216, 151,230, 166,240, 204,240,
        204,320, split,320, split,crotch, hip,join - 2];
      far = [0,cuff, hip - 17,cuff, hip + 4,join, 108,204, split + 13,crotch - 17, split + 5,crotch - 6,
        split,crotch, split,320, 0,320];
    }
    return { near, far, sleeve, coat, soles, carrying: [...hem, ...crown], walking: [...hem, ...empty, ...crown] };
  });

  // The original walk and carry cells share a stride. Trace the hem over
  // the two legs and keep satchels, books and flowers with the torso.
  // Sole heights are measured from the hip at five angles on both sheets.
  // The two sets of sprites need slightly different ranges for the far leg.
  const castBack = [-3,-17,-31,-45,-59], townBack = [-3,-18,-34,-50,-66];
  const castStrides = [
    { hem: [0,229, 57,231, 73,243, 98,250, 130,248, 151,243, 204,241], ankles: [68,243, 99,251, 110,250, 142,244],
      sleeve: [62,169, 77,176, 60,198, 60,220], reach: [139,176,155,161], soles: [[109,114,114,113,107], [105,112,112,107,97]] }, // 咖啡师
    { hem: [0,251, 44,251, 57,264, 81,275, 103,279, 133,275, 163,265, 204,265], ankles: [58,268, 76,275, 119,277, 143,271],
      reach: [156,184,168,169], soles: [[109,113,113,112,106], [105,111,111,105,95]] }, // 小禾
    { hip: 70, split: 90, fork: 245, sleeve: [48,161, 61,170, 51,191, 51,219],
      reach: [139,173,155,158], soles: [[108,110,108,106,100], [105,112,115,112,106]] }, // 林叔
    { hip: 68, split: 89, fork: 244, sleeve: [44,161, 61,170, 48,190, 48,219],
      reach: [140,174,156,159], soles: [[108,110,110,107,100], [105,114,117,115,111]] }, // unused sprite slot
    { hem: [0,259, 40,259, 56,272, 78,281, 99,285, 121,283, 164,267, 204,267], ankles: [50,272, 69,280, 126,280, 149,272],
      sleeve: [63,159, 78,166, 55,199, 55,214], soles: [[109,115,117,117,114], [105,112,114,109,102]] }, // 一朵
    { hip: 69, split: 86, fork: 239, pocket: [0,206, 53,206, 68,212, 81,208], reach: [138,166,152,153], soles: [[108,111,109,107,101], [101,112,117,116,114]] }, // 松果
    { hem: [0,261, 29,261, 53,277, 76,289, 95,289, 131,282, 165,276, 204,276], ankles: [37,268, 55,278, 117,284, 142,281],
      reach: [148,174,161,161], soles: [[109,113,115,115,111], [107,117,122,120,115]] }, // 小满
    { hip: 73, split: 95, fork: 237, pocket: [0,222, 50,222, 66,230, 90,234, 100,226], sleeve: [42,164, 54,172, 44,193, 44,217],
      reach: [148,173,161,161], soles: [[109,114,115,116,112], [103,112,116,115,110]] }, // 阿渡
    { hem: [0,256, 39,256, 55,270, 76,280, 102,285, 135,280, 165,272, 204,272], ankles: [42,262, 59,274, 124,282, 146,276],
      reach: [161,181,175,168], soles: [[109,114,115,116,112], [101,111,115,113,107]] }, // 梅婆婆
    { hip: 70, split: 92, fork: 242, pocket: [0,216, 58,216, 67,221, 82,220], reach: [150,172,166,160], soles: [[109,112,111,110,105], [102,112,117,115,108]] }, // 阿博
    { hem: [0,248, 42,248, 58,262, 78,275, 99,281, 122,278, 157,270, 204,270], ankles: [44,257, 61,270, 116,279, 139,274],
      sleeve: [62,156, 78,164, 53,191, 53,209], reach: [140,170,156,157], soles: [[109,112,111,110,105], [102,111,114,112,109]] }, // 陶陶
    { hip: 75, split: 90, fork: 250, pocket: [0,219, 46,219, 60,224, 81,221], reach: [159,176,175,158], soles: [[109,112,116,115,110], [103,114,119,117,111]] } // 银翎
  ].map(({ hem, ankles, hip, split, fork, pocket, soles, sleeve, reach }, index) => {
    let near, far, calf, edge = hem;
    if (ankles) {
      // Keep even the tiny slivers of apron or dress out of the moving shoes.
      const [a,b,c,d, e,f,g,h] = ankles;
      far = [0,b + 3, a - 3,b + 3, a,b, c,d, c,Math.max(d, 282), 91,296, 91,320, 0,320];
      if (b > 250) calf = [a,b + 1, c - 1,d + 1, c - 7,d + 11, a - 4,b + 11];
      near = [e,f, g,h, g + 6,h + 6, 204,283, 204,320, 105,320, 105,292];
    } else {
      edge = [...(pocket || [0,222, hip - 14,222, hip - 5,205]), 92,214, 108,216, 119,213, 125,206, 145,205, 204,205];
      far = [0,241, hip - 13,227, hip,217, hip + 6,211, 90,207, 104,212, 108,224, split,fork, split,320, 0,320];
      near = [hip,205, 86,199, 111,198, 121,208, 127,218, 147,238, 204,243, 204,320, split,320, split,fork, hip,211];
    }
    const body = [...edge, 204,0, 0,0];
    const walking = [...edge];
    const rig = { body, walking, near, far, calf, soles, backAngles: castBack };
    if (reach) {
      const [x,y,u,v] = reach;
      walking.push(204,203, x + 7,203, x,y, u,v, 204,v);
      rig.backArm = { x: (x + u) / 2, y: (y + v) / 2,
        points: [x,y - 3, u - 3,v - 1, 204,v, 204,203, x + 7,203] };
    }
    walking.push(204,0, 0,0);
    if (sleeve) {
      const [x,y,a,b,c,d,e,f] = sleeve;
      walking.push(0,y, a,b, c,d, e,f, 0,f);
      rig.frontArm = { x, y, points: [0,y - 8, a,b - 6, c,d, e,f, 0,f] };
    }
    if (index === 0) {
      // Keep both rolled cuffs on the shirt. Only the forearms swing.
      rig.frontArm.points = [0,170, 55,165, 73,173, 60,198, 60,220, 0,220];
      rig.backArm.points = [139,174, 151,162, 158,167, 180,174, 180,203, 146,203];
    }
    return rig;
  });

  // Use distance along the walk cycle, interpolating both the joint angle
  // and the projected sole height. One foot stays down through each pass.
  function stride(ctx, rig, time, moving, layer) {
    const tick = moving ? (time / 69) % 8 : 1;
    const phase = Math.min(tick, 8 - tick);
    const step = phase - .18 * Math.sin(phase * Math.PI / 2);
    const i = Math.min(3, Math.floor(step));
    const interpolate = values => values[i] + (values[i + 1] - values[i]) * (step - i);
    const wave = moving ? Math.sin(phase * Math.PI / 4) ** 2 : 0;
    const dy = 5 * wave;
    if (rig === castStrides[0]) {
      // Continue the upper trousers behind the moving legs. The hidden
      // section narrows as the feet pass, following the torso's lift.
      ctx.save();
      ctx.translate(104, 239 - dy);
      ctx.scale(1.65 - .44 * wave, 1);
      ctx.translate(-127, -252);
      layer([117,252, 137,252, 137,270, 133,269, 129,268, 125,268, 121,269, 117,270]);
      ctx.restore();
    }
    function leg(near) {
      const airborne = moving && (near ? tick > 4 : tick < 4);
      const floor = (near ? 315 : 310) - (airborne ? 13 * wave : 0);
      const length = interpolate(rig.soles[near ? 0 : 1]);
      const angle = near ? 3 + 13 * step : interpolate(rig.backAngles ?? townBack);
      ctx.save();
      // Draw the knees back under the hips at full extension. Keep the shoe
      // and the measured height of the planted sole unchanged.
      const tuck = (step - 2) * (rig === castStrides[0] ? 2.5 + step/4 :
        rig === castStrides[1] ? 1 + step/4 : 2);
      ctx.translate(106 + (near ? tuck : -tuck), 210 - dy);
      ctx.scale(1, (floor - 210 + dy) / length);
      ctx.rotate(angle * Math.PI / 180);
      ctx.translate(-106, -210);
      if (rig === castStrides[0]) {
        // The source drawing ends at the apron. Extend both trouser legs
        // along their own grain, before painting the cuffs and the hem.
        ctx.save();
        ctx.translate(near ? -4 : 9, -13);
        layer(near ? [108,251, 142,245, 146,263, 114,269]
          : [72,243, 102,251, 91,266, 60,258]);
        ctx.restore();
      }
      if (!near && rig.calf) {
        // The long skirts hide the upper sock in the source drawing.
        // Continue the ankle underneath the skirt as that foot swings out.
        ctx.save();
        ctx.translate(5, -10);
        layer(rig.calf);
        ctx.restore();
      }
      if (rig.coat && !near) {
        // Shen's coat hides the back thigh in the atlas. Continue the same
        // trouser fabric behind the hem when that knee comes forward.
        ctx.save();
        ctx.translate(218, 0);
        ctx.scale(-1, 1);
        layer([111,211, 136,216, 155,246, 157,250, 138,265, 113,257, 107,243]);
        ctx.restore();
      }
      layer(near ? rig.near : rig.far);
      ctx.restore();
    }
    leg(false);
    leg(true);
    ctx.translate(0, -dy);
    return step;
  }

  function clippedSprite(ctx, points, image, box, left, top, width, height) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let j = 2; j < points.length; j += 2) ctx.lineTo(points[j], points[j + 1]);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(image, box[0], box[1], box[2], box[3], left, top, width, height);
    ctx.restore();
  }

  function castStep(ctx, image, index, { time = 0, holding, color, iced, parcel }) {
    const rig = castStrides[index];
    const box = [index % 4 * 204, Math.floor(index / 4) * 320, 204, 320];
    const layer = points => clippedSprite(ctx, points, image, box, 0, 0, 204, 320);
    const step = stride(ctx, rig, time, true, layer);
    function swing({ x, y, points }, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.translate(-x, -y);
      layer(points);
      ctx.restore();
    }
    if (!holding && rig.backArm) swing(rig.backArm, step * .15);
    layer(holding ? rig.body : rig.walking);
    if (!holding && rig.frontArm) swing(rig.frontArm, -step * .14);
    if (holding && cups[color]) {
      const [x, y] = rims.carry[index];
      inHand(ctx, cups[color], x, y, 12, 19.2, iced, parcel);
    }
  }

  function townStep(ctx, sheets, index, time, moving, holding, cup, iced, parcel) {
    const sprite = townFrames.stride[index];
    const [x, y, w, h, left, cx, cy] = sprite;
    const width = Math.round(307 * w / h);
    const rig = strides[index];
    function layer(points, image = sheets.stride, box = sprite, dx = left, span = width) {
      clippedSprite(ctx, points, image, box, dx, 9, span, 307);
    }
    const step = stride(ctx, rig, time, moving, layer);
    if (!holding && ready(sheets.town)) {
      // Only borrow the lowered sleeve for empty-handed visits.
      const row = townFrames.town[index];
      const span = Math.round(row[2] * 307 / row[3]);
      const dx = Math.round(102 - span / 2 - row[4] * 307 / row[3]);
      ctx.save();
      ctx.translate(133 + rig.sleeve, 129);
      ctx.rotate(step * Math.PI / 164);
      ctx.translate(-133, -129);
      layer([127,113, 133,113, 164,162, 170,212, 149,223, 142,221, 139,205, 132,165], sheets.town, row, dx, span);
      ctx.restore();
    }
    layer(holding ? rig.carrying : rig.walking);
    if (holding && cup) {
      inHand(ctx, cup, left + (cx - x) * width / w, 9 + (cy - y) * 307 / h, 10 * 307 / h, 18 * 307 / h, iced, parcel);
    }
  }

  function townPerson(ctx, sheets, index, options, height) {
    const { time = 0, right = true, holding, seated, portrait, still, color, iced } = options;
    const { width } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    const walking = !still && options.walking;
    let rim, rest = false;
    ctx.save();
    if (!right) { ctx.translate(width, 0); ctx.scale(-1, 1); }
    ctx.imageSmoothingQuality = "high";
    if (!seated && !portrait && (holding || walking) && ready(sheets.stride)) {
      townStep(ctx, sheets, index, time, walking, holding, cups[color], iced, options.parcel);
    } else {
      const frame = seated && sittingFrame(still ? 0 : time);
      const pose = seated ? frame === 2 ? "sip" : "bench"
        : holding && ready(sheets.stride) ? "stride" : "town";
      const image = sheets[pose];
      if (!ready(image)) {
        ctx.restore();
        return false;
      }
      const [x, y, w, h, hip] = townFrames[pose][index];
      rest = !still && options.idling && (time + index * 380) % 4900 > 4080;
      const body = portrait ? Math.round(height / .465) : (seated ? 257 : 307) + (rest || frame === 1 ? 2 : 0);
      const scale = body / h;
      const left = Math.round(width / 2 - (w / 2 + (seated || portrait ? 0 : hip)) * scale);
      const top = portrait ? 3 : height - 4 - body;
      ctx.drawImage(image, x, y, w, h, left, top, Math.round(w * scale), body);
      if (pose !== "town") {
        const [cx, cy] = townFrames[pose][index].slice(-2);
        rim = [left + (cx - x) * scale, top + (cy - y) * scale];
        if (cups[color]) inHand(ctx, cups[color], ...rim,
          (seated ? 11 : 10) * scale, (pose === "sip" ? 16 : 18) * scale, iced);
      }
    }
    ctx.restore();
    return seated ? { rim } : rest ? "rest" : true;
  }

  let portraitSource;
  function person(ctx, sheets, id, options = {}) {
    const festive = typeof CafeChristmas !== "undefined" && CafeChristmas.active && CafeChristmas.dressed(id);
    if (festive && options.portrait) {
      if (!portraitSource) {
        portraitSource = document.createElement("canvas");
        portraitSource.width = 204;
        portraitSource.height = 320;
      }
      person(portraitSource.getContext("2d"), sheets, id, { ...options, portrait: false });
      const { width, height } = ctx.canvas;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(portraitSource, 29, 0, 146, 146, 0, 0, width, height);
      return;
    }
    const height = ctx.canvas.height;
    const pose = drawPerson(ctx, sheets, id, options, festive, height);
    if (festive && pose) {
      const rim = pose.rim || (options.seated && rims.seat[sittingFrame(options.still ? 0 : options.time || 0)][id + 1]);
      CafeChristmas.costume(ctx, id, options, pose, rim, height);
    }
  }
  function drawPerson(ctx, sheets, id, options, festive, height) {
    if (id >= 11) return townPerson(ctx, sheets, id - 11, options, height);
    const { right = true, holding, waving, portrait, color, iced } = options;
    const barista = id === -1;
    const apron = festive && barista ? CafeChristmas.apron : null;
    const rest = barista && options.idling && !options.walking && !options.seated &&
      !portrait && !holding && !waving && !options.still ? options.time % 13500 : 0;
    const reading = rest >= 1800 && rest < 3900 && ready(sheets.walk);
    const greeting = rest >= 8200 && rest < 9400 && ready(sheets.served);
    const { frames, cell, sources, headHeight } = cast[barista ? (holding || reading ? 1 : 0) : id + 2];
    const { width } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    const [sheet, frame] = portrait || reading || greeting ? [] : motion(id, options);
    ctx.save();
    if (!right) { ctx.translate(width, 0); ctx.scale(-1, 1); }
    if (sheet && ready(sheets[sheet])) {
      const index = id + 1;
      const row = frame * 3 + Math.floor(index / 4);
      const cellBox = [index % 4 * 204, row * 320, 204, 320];
      const pose = sheet === "seat" ? "seat" + frame : options.walking ? sheet : "blink";
      const sprite = apron ? apron(pose, sheets[sheet], cellBox) : sheets[sheet];
      if (options.walking && !options.seated) {
        const clothed = festive && !barista ? CafeChristmas.walkSheet(sprite,pose) : sprite;
        castStep(ctx, clothed, index, options);
        ctx.restore();
        return pose;
      }
      if (apron) ctx.drawImage(sprite, 0, 0, width, height);
      else ctx.drawImage(sprite, ...cellBox, 0, 0, width, height);
      if (cups[color] && sheet === "seat") {
        const [x, y] = rims.seat[frame][index];
        seatedCup(ctx, cups[color], x, y, frame, iced);
      }
      ctx.restore();
      return pose;
    }
    let pose = (barista ? (waving || greeting) && !holding : holding) ? "served" : "idle";
    if (!ready(sheets[sources[pose] ?? pose])) pose = "idle";
    const img = sheets[sources[pose] ?? pose];
    if (!ready(img)) {
      ctx.restore();
      return false;
    }
    const [centerX, top, bottom] = frames[pose][cell];
    const h = portrait ? headHeight : bottom - top;
    const w = Math.round(h * width / height);
    const x = centerX - Math.floor(w / 2);
    ctx.imageSmoothingQuality = "high";
    const outfit = barista && (holding || reading) ? "holding" : pose;
    const ratio = img.dataset?.originalWidth ? img.naturalWidth / Number(img.dataset.originalWidth) : 1;
    const crop = [x * ratio, top * ratio, w * ratio, h * ratio];
    const sprite = apron && apron(outfit, img, crop);
    const draw = () => sprite ? ctx.drawImage(sprite, 0, 0, width, height)
      : ctx.drawImage(img, ...crop, 0, 0, width, height);
    if (reading) {
      // Keep both shoulders from the book-holding body. Overlap the neck
      // under the lowered chin instead of splicing across the shirt.
      const neck = 102, chin = 109;
      const cut = Math.round(neck * h / 320);
      if (sprite) ctx.drawImage(sprite, 0, neck, 204, 320 - neck, 0, neck, width, height - neck);
      else ctx.drawImage(img, crop[0], (top + cut) * ratio, crop[2], (h - cut) * ratio, 0, neck, width, height - neck);
      ctx.drawImage(sheets.walk, 0, 6 * 320, 204, chin, 0, 0, width, chin);
      orderBook(ctx, rest);
    } else if (greeting) wave(ctx, draw, rest);
    else draw();
    if (holding && cups[color] && (barista || pose === "served")) {
      const [cx, cy, r, depth] = barista ? [610, 225, 23, 30] : guestCups[id];
      const scale = height / h;
      inHand(ctx, cups[color], (cx - x) * width / w, (cy - top) * scale, r * scale, depth * scale, iced, options.parcel);
    }
    ctx.restore();
    return reading ? "reading" : outfit;
  }

  // Draw a jointed, striped tail behind the fixed paws. The wardrobe sprites
  // share a silhouette, but the original green bandana has a different crop.
  function manager(ctx, sheets, outfit, time, still) {
    const santa = outfit === "santa";
    const image = santa ? sheets.santa : outfit ? sheets.costumes : sheets.manager;
    if (!ready(image) || (santa && !ready(sheets.manager))) return false;
    const { oval, box, line } = brush(ctx);
    const tick = still ? 0 : Math.floor(time / 100);
    const phase = tick % 56;
    const flick = phase < 24 ? Math.sin(phase * Math.PI / 12) ** 2 : 0;
    const blink = !still && (tick % 45 >= 42 || tick % 135 >= 86 && tick % 135 < 94);
    ctx.clearRect(0, 0, 160, 128);
    ctx.save();
    ctx.translate(16, 0);
    if (santa) {
      // Pivot just the striped tail, behind the cuff and stationary paws.
      ctx.save();
      ctx.translate(92,116);
      ctx.rotate(.27 * flick);
      ctx.translate(-92,-116);
      ctx.beginPath();
      ctx.moveTo(94,69);
      for (const [x,y] of [[127,69],[127,127],[84,127],[93,109],[98,104]]) ctx.lineTo(x,y);
      ctx.clip();
      ctx.drawImage(image,0,0,128,128);
      ctx.restore();
    } else {
      const tail = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, u = 1 - t;
        const x = 85*u**3 + 3*113*t*u*u + 3*124*t*t*u + (104 + 22*flick)*t**3;
        const y = 114*u**3 + 3*116*t*u*u + 3*(80 + 9*flick)*t*t*u + (82 + 15*flick)*t**3;
        tail.push([Math.round(x), Math.round(y) - (outfit ? 4 : 0)]);
      }
      for (const [x,y] of tail) oval("#461909", x, y, 11);
      tail.forEach(([x,y], i) => oval(i % 8 < 3 ? "#c25113" : "#f38930", x, y, 9));
      const [tx, ty] = tail[24];
      oval("#ffa142", tx, ty, 9);
      line("#ffcd76", tx - 6, ty - 3, tx - 3, ty - 6, 3);
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const contour = santa ? [[128,0],[128,69],[94,69],[94,95],[98,105],[94,111],[92,128],[0,128]]
      : [[128,0],[128,68],[94,68],[94,86],[98,98],[97,110],[88,123],[87,128],[0,128]];
    for (const [x,y] of contour) ctx.lineTo(x,y);
    ctx.clip();
    if (outfit && !santa) ctx.drawImage(image, (outfit - 1) % 3 * 512, Math.floor((outfit - 1) / 3) * 512,
      512, 512, 0, 0, 128, 128);
    else if (santa) {
      // Both sprites share the same cheek outline at row 59 of 128.
      // Draw the original ears and face above the festive fur collar.
      const split = Math.round(image.naturalHeight * 59/128);
      ctx.drawImage(sheets.manager,0,0,image.naturalWidth,split,0,0,128,59);
      ctx.drawImage(image,0,split,image.naturalWidth,image.naturalHeight-split,0,59,128,69);
    } else ctx.drawImage(image, 0, 0, 128, 128);
    ctx.restore();
    if (blink) {
      for (const side of [0,1]) {
        if (outfit === 2 && side) continue; // Keep the detective's monocle intact.
        const x = outfit && !santa ? (side ? 65 : 38) : (side ? 54 : 24);
        const y = outfit && !santa ? 40 + side : 34 + side * 2;
        box("#fc8b33", x - 1, y, 19, 6);
        box("#ffebdb", x + 2, y + 6, 14, 5);
        box("#4d1d0d", x + 1, y + 5, 15, 2);
        box("#4d1d0d", x + 4, y + 6, 9, 2);
      }
    }
    ctx.restore();
    return true;
  }

  function noise(n) {
    const value = Math.sin(n * 7.71 + 1.5) * 4177;
    return value - Math.floor(value);
  }

  // Each transfer is painted twice as large on the body as on the saucer.
  const enamel = {
    w: "#f7e9cb", y: "#e8bf76", o: "#c97737", r: "#b64041", p: "#efa58c",
    l: "#c2cf96", g: "#466248", b: "#365768", t: "#b4d4c6", c: "#824031"
  };
  const transfers = {
    leaf: ["......wwww", ".....wwwww", ".....ww.ll", "wwww.w.ll.", "lw.wwww...", "lll.w.w...", "...ww.w...", ".....ww...", "......w..."],
    sun: ["....ww....", ".w......w.", "...yyyy...", "..yyyyyy..", "w.yywwyy.w", "w.yywwyy.w", "..yyyyyy..", "...yyyy...", ".w......w.", "....ww...."],
    cloud: ["...wwww...", "..wwtwww..", ".wwtwwww..", "wwwwwwwwww", "wwwwwwwwww", ".tttttttt.", "..........", "..w..w..w."],
    cherry: ["....ww....", "...wpww...", "ww.wwww.ww", "wpwwwwwwpw", ".wwwrrwww.", "..wwryww..", "..wwwwww..", ".wpwwwwpw.", ".www..www."],
    moon: ["...yyyy...", "..yyy.....", ".yyy....w.", ".yy....www", "yyy.....w.", "yyy.......", ".yyy.....y", ".yyyy...yy", "..yyyyyyy.", "....yyy..."],
    daisy: ["....ww....", ".ww.ww.ww.", ".wwwwwwww.", "..wwooww..", "wwwooyowww", "wwwoooowww", "..wwooww..", ".wwwwwwww.", ".ww.ww.ww.", "....ww...."],
    wave: ["...wwww...", "..ww..tw..", ".ww...ww..", ".w...ww...", "ww.t...ww.", "w.ttt.wwww", "bttttww..w", "bbttw...tt", "..bbbbbb.."],
    berry: ["....g.....", ".gg.g..gg.", "..gggggg..", ".rrrggrrr.", "rprrrrrrrc", "rryrrryrrc", ".rrryrrrc.", ".ryrrryrc.", "..rryrrc..", "...rrrc...", "....cc...."],
    paw: ["..ww..ww..", "..ww..ww..", "w........w", "ww..ww..ww", "ww.wwww.ww", "...wwww...", "..wwppww..", ".wwwwwwww.", ".www..www."]
  };
  function print(box, x, y, motif, size) {
    const rows = transfers[motif];
    const left = Math.round(x - rows[0].length * size / 2);
    const top = Math.round(y - rows.length * size / 2);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== ".") box(enamel[row[i]], left + i * size, top + j * size, size, size);
      }
    });
  }

  // A miniature glass painted only in the existing grip. The original
  // fingers still occlude the sides while the guest lifts the drink.
  function heldGlass(box, x, y, w, t) {
    box(t < .09 || t > .88 ? "#cadacfa8" : t < .46 ? "#754126df" : "#cf9060de", x, y, w, 1);
    box("#fffae5c4", x + 2, y, 1, 1);
    box("#ecfaf585", x + w - 2, y, 1, 1);
    if (t > .14 && t < .38) box("#ffedd694", x + Math.floor(w * .4 + t * 3), y, 3, 1);
  }

  function inHand(ctx, cup, x, y, radius, depth, iced, parcel) {
    // The paper sleeve sits inside the same grip as the glazed cups.
    const { box } = brush(ctx);
    if (iced) {
      const height = Math.round(depth * .7);
      for (let i = 0; i < height; i++) {
        const t = i / height, half = Math.round(radius * (.85 - .27 * t ** 3));
        heldGlass(box, x - half, y + depth * .22 + i, half * 2, t);
      }
      return;
    }
    ctx.globalCompositeOperation = "multiply";
    for (let col = -Math.floor(radius); col <= radius; col++) {
      const curve = Math.sqrt(1 - (col / radius) ** 2);
      const lip = Math.round(curve * depth * .22);
      const h = Math.round(depth * (.21 + curve * .79) - lip);
      if (cup.shape === "paper") {
        const a = Math.round(h * .16), b = Math.round(h * .82);
        box("#ffe8be", x + col, y + lip, 1, a);
        box(cup.glaze[1], x + col, y + lip + a, 1, b - a);
        box("#ffe8be", x + col, y + lip + b, 1, h - b);
      } else box(cup.glaze[2], x + col, y + lip, 1, h);
    }
    ctx.globalCompositeOperation = "source-over";
    print(box, x, y + depth * .57, cup.motif, 1);
    if (parcel?.lid) {
      const { slab, oval } = brush(ctx);
      const r = Math.round(radius);
      slab("#553628", x - r - 2, y - 6, 2 * r + 5, 10, 3);
      slab("#ddc6a1", x - r, y - 5, 2 * r + 1, 8);
      oval("#fff2d5", x, y - 4, r - 2, 3);
      box("#795947", x + r - 7, y - 5, 4, 2);
      box("#ffebc6", x - r - 1, y, 2 * r + 3, 2);
    }
    if (parcel?.bag) {
      // Attach both handles to the hand on the near side of the cup.
      const { line, slab, oval } = brush(ctx);
      const u = Math.round(x - radius), v = Math.round(y + depth);
      line("#653720", u, v, u - 10, v + 17, 2);
      line("#653720", u + 2, v, u + 11, v + 17, 2);
      slab("#58321f", u - 18, v + 16, 38, 37);
      box("#b77b49", u - 16, v + 18, 34, 33);
      box("#e6af70", u - 16, v + 20, 28, 28);
      box("#f6cd92", u - 16, v + 18, 34, 3);
      line("#89502e", u + 17, v + 42, u + 12, v + 48);
      oval("#754326", u - 2, v + 35, 8);
      print(box, u - 2, v + 35, "paw", 1);
    }
  }

  // Visible ceramic between the fingers, in horizontal runs below the rim.
  // Tipping the cup moves the bottom to the right and hides the near edge.
  const cupFaces = [
    { top: 4, left: [-9,-8,-8,-8,-8,-7,-7,-7,-7,-7,-6,-5], right: [9,9,8,8,8,7,7,7,7,6,5,4] },
    { top: 3, left: [-10,-10,-9,-8,-8,-8,-7,-6,-6,-6,-5,-5,-4], right: [10,10,10,9,9,9,8,8,8,7,7,6,5] },
    { top: 2, left: [-8,-8,-7,-6,-6,-5,-5,-4,-4,-4,-3,-3], right: [9,9,9,9,9,9,8,8,8,8,7,6] }
  ];
  function seatedCup(ctx, cup, x, y, frame, iced) {
    const { box } = brush(ctx);
    const { top, left, right } = cupFaces[frame];
    if (iced) {
      for (let i = 0; i < left.length; i++) {
        heldGlass(box, x + left[i], y + top + i, right[i] - left[i] + 1, i / left.length);
      }
      return;
    }
    ctx.globalCompositeOperation = "multiply";
    for (let i = 0; i < left.length; i++) {
      const sleeve = i < 2 || i >= left.length - 2 ? "#ffe8be" : cup.glaze[1];
      box(cup.shape === "paper" ? sleeve : cup.glaze[2], x + left[i], y + top + i, right[i] - left[i] + 1, 1);
    }
    ctx.globalCompositeOperation = "source-over";
    const tipped = frame === 2;
    print((color, u, v) => {
      const row = v - y - top;
      if (tipped) u += Math.round((row - 5) * .28);
      if (u >= x + left[row] && u <= x + right[row]) box(color, u, v, 1, 1);
    }, x + (tipped ? 2 : 0), y + (tipped ? 8 : 10), cup.motif, 1);
  }

  // Bounds and inner lip (cx, cy, rx, ry) on the 1448 × 1086 pottery sheet.
  // Each rim is measured independently so the drink never paints over the glaze.
  const pottery = [
    [20,67,361,276, 189,108,106,24], [388,63,350,281, 548,105,103,23],
    [753,64,363,280, 921,105,112,23], [19,402,357,291, 184,443,106,24],
    [386,403,357,290, 554,443,102,23], [751,401,355,290, 912,442,103,24],
    [21,751,365,291, 186,796,106,23], [388,752,355,289, 549,794,107,24],
    [752,745,367,297, 916,801,100,21], [1153,28,244,317, 1275,71,99,23],
    [1152,370,245,324, 1275,415,100,22], [1151,720,249,328, 1274,764,101,22]
  ];

  function hotCup(ctx, sheet, id, x, bottom, maxWidth, maxHeight) {
    const [sx,sy,sw,sh,cx,cy,rx,ry] = pottery[id];
    const scale = Math.min(maxWidth / sw, maxHeight / sh);
    const w = Math.round(sw * scale), h = Math.round(sh * scale);
    const left = x - Math.round(w / 2), top = bottom - h;
    const u = left + Math.round((cx - sx) * w / sw), v = top + Math.round((cy - sy) * h / sh);
    const r = Math.round(rx * w / sw), lip = Math.round(ry * h / sh);
    const { oval, box } = brush(ctx);
    const paper = cups[id].shape === "paper";
    oval("#33180e60", x + 3, bottom - Math.round(h * .14), Math.round(w * (paper ? .43 : .47)), Math.round(h * .17));
    if (ready(sheet)) {
      // The embedded and high-resolution editions share the same measured
      // pottery. Only the source crop changes, never the rim or drink level.
      const mx = sheet.naturalWidth / 1448, my = sheet.naturalHeight / 1086;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(sheet, sx * mx, sy * my, sw * mx, sh * my, left, top, w, h);
    } else {
      // Keep the cup usable while the local sheet is still decoding.
      const [dark,mid,light,shine] = cups[id].glaze;
      const foot = bottom - (paper ? lip : lip * 2);
      if (!paper) {
        oval(dark, u, foot, Math.round(w * .46), lip * 2);
        oval(shine, u, foot - 2, Math.round(w * .46) - 1, lip * 2 - 1);
        oval(mid, u, foot - 2, Math.round(w * .39), lip + 1);
        const cx = u + r + 3, cy = v + Math.round(h * .31);
        for (let j = 0; j < 4; j++) {
          for (let i = 0; i <= 30; i++) {
            const angle = (i / 30 - .5) * 4.3;
            box([dark, mid, light, shine][j], cx + (r * .53 - j) * Math.cos(angle),
              cy + (h * .21 - j) * Math.sin(angle), 2, 2);
          }
        }
      }
      oval(dark, u, foot - lip, Math.round(r * .72), lip);
      for (let j = v; j < foot - lip; j++) {
        const t = (j - v) / (foot - lip - v);
        const a = Math.round(r * (1.12 - (paper ? .23 * t : .42 * t ** 3)));
        box(dark, u - a, j, a * 2 + 1, 1);
        box(mid, u - a + 1, j, a * 1.86, 1);
        box(light, u - a + 2, j, a * 1.45, 1);
        box(shine, u - a * .78, j, Math.max(1, a * .12), 1);
      }
      print(box, u, v + Math.round(h * .34), cups[id].motif, Math.max(1, Math.floor(h / 28)));
      oval(dark, u, v, r + 3, lip + 3);
      oval(cream, u, v, r + 2, lip + 2);
      oval("#e5c69e", u, v, r, lip);
    }
    return { x: u, y: v, r, h: lip };
  }

  function drawCup(ctx, id, iced = false, sheet) {
    ctx.clearRect(0, 0, 104, 76);
    if (iced) glass(ctx, { color: id }, 52, 65, .43);
    else hotCup(ctx, sheet, id, 52, 72, 96, 70);
  }

  // A cutaway glass for each entry on the little chalkboard.
  // Shared miniature fruit and tea leaves on the menu and bottle labels.
  const garnishes = {
    strawberry: [
      "      g    g   ",
      "   gg gh  gg   ",
      "    hggghgg    ",
      "  rrgggggggrr  ",
      " rsshggrghssdr ",
      "rspprrrgssrsddr",
      "rsprrrsrrrsrddr",
      "rsrsrrrrrrrdddr",
      " rsrrrsrrsrddr ",
      " rrrsrrrrrdddr ",
      "  rrrrrsrdddr  ",
      "   rrsrrdddr   ",
      "    rrrdddr    ",
      "     rrddr     ",
      "       d       "
    ],
    matcha: [
      "           gggg",
      "          ghhgg",
      "gggg     ghhagg",
      "ghhhgg  ghhaagg",
      " ghhahg ghhaag ",
      " ghaagh ghaag  ",
      "  ggahgggaag   ",
      "    ggggggg    ",
      "       g       ",
      "       g       ",
      "      g        "
    ]
  };
  function garnish(box, kind, x, y, scale) {
    const colors = {g:"#434e24", h:"#a2b951", a:"#748c37", r:"#dc4045",
      d:"#922c35", s:"#ffaf78", p:"#fff2ca"};
    garnishes[kind].forEach((row,j) => {
      for (let i=0;i<row.length;i++) {
        const col = colors[row[i]];
        if (col) box(col,x+(i-7)*scale,y+j*scale,scale,scale);
      }
    });
  }

  // Tea concentrate is olive rather than blue-green. Espresso darkens the
  // base, then poured milk lightens it before the foam floats on the surface.
  const winterMilk = {
    matcha: ["#555129","#666437","#777e42","#87934d","#9da85d","#acb970","#c0c784",
      "#d2d598","#dfdfae","#eae8c1","#f4efd2","#fbf4db","#fff8e6","#fffdf2"],
    strawberry: ["#803937","#994741","#b65550","#c96560","#da7b70","#e88e7e","#f0a491",
      "#f4b4a3","#f7c6b1","#fbd3bd","#fee4cc","#ffedd7","#fff6e7","#fffdf2"]
  };
  function latteShades(kind, blend) {
    const shades = winterMilk[kind];
    if (!shades || blend >= 1) return shades;
    const strength = 1 - Math.max(0,blend);
    return shades.map((hex,i) => {
      if (i >= 8) return hex;
      const n = parseInt(hex.slice(1),16);
      const red = (n >> 16) - Math.round(25*strength);
      const green = (n >> 8 & 255) - Math.round(43*strength);
      const blue = (n & 255) - Math.round(26*strength);
      return "rgb("+red+","+green+","+blue+")";
    });
  }

  function drawDrink(ctx, kind, iced, color = 0) {
    const { oval, line, box } = brush(ctx);
    const { base, tone } = Coffee.menu[kind];
    ctx.clearRect(0, 0, 80, 64);
    if (iced) {
      const brew = { color, iced, milk: base === "milk" ? 130 : 0, water: base === "water" ? 130 : 0,
        flavor: kind, syrup: tone ? 15 : 0, foam: kind === "cappuccino" ? 75 : 0 };
      glass(ctx, brew, 39, 54, .3);
      return;
    }
    const foam = kind === "cappuccino", short = base === "shot";
    const x = 39, y = short ? 35 : foam ? 26 : 21;
    const r = short ? 12 : foam ? 22 : 18;
    const clay = "#ce9866";
    oval("#192e27", 41, 56, r + 9, 4);
    oval(ink, x, 54, r + 8, 4);
    oval(clay, x, 53, r + 7, 4);
    oval(cream, x, 52, r + 7, 3);
    for (const dx of [-6, 3]) {
      for (let i = 0; i < 10; i++) box("#f3e5c5bb", x + dx + 2 * Math.sin(i * .58), y - 8 - i, 2, 1);
    }
    oval(ink, x + r, y + 9, 9, 9);
    oval(cream, x + r, y + 9, 7, 7);
    oval("#354a40", x + r, y + 9, 4, 4);
    for (let j = 0; j < 54 - y; j++) {
      const f = j / (54 - y);
      const width = r - Math.floor(f * f * (foam ? 9 : 4));
      box(ink, x - width, y + j, width * 2 + 1, 1);
      if (j >= 53 - y) continue;
      box(clay, x - width + 1, y + j, width * 2 - 1, 1);
      const layer = f < (foam ? .35 : .16) ? cream :
        f > .73 && tone ? tone : f > .48 ? "#e2bc8c" : "#ad7047";
      box(f > .87 ? cream : base === "milk" ? layer : short ? "#582d20" : "#854023",
        x - width + 3, y + j, width * 2 - 5, 1);
      if (f < .73) box(white, x - width + 3, y + j, 2, 1);
    }
    oval(ink, x, y, r, 4);
    oval(cream, x, y, r - 1, 3);
    oval(base === "milk" ? white : "#bc6c2f", x, y, r - 3, 2);
    if (foam) {
      oval(white, 37, y - 2, r - 7, 5);
      for (let i = 1; i < 15; i++) box("#b87e51", 27 + noise(i) * 21, y - 6 + noise(2 * i) * 7, 1, 1);
    }
    if (tone) {
      for (let i = -8; i <= 7; i += 5) line(tone, x + i, y - 3, x + i + 3, y + 2, 2);
    } else if (kind === "latte") oval("#d49a5c", 39, y, 6, 1);
    if (winterMilk[kind]) {
      const shades = winterMilk[kind];
      // Three soft milk layers, a tiny snowflake and a folded cap of foam.
      for (let i=-15; i<=15; i++) {
        const d = Math.abs(i);
        const col = i < -11 ? 1 : i > 11 ? -1 : 0;
        const y0 = 26 - Math.round((i/10)**2);
        const end = 48 - (d>12 ? 2*(d-12) : 0);
        box(shades[6+col], x+i, y0, 1, end-y0);
        const seam = 37 + Math.round(1.5*Math.sin(i/5));
        box(shades[4+col], x+i, seam, 1, end-seam);
        box(shades[2+col], x+i, end-3, 1, 3);
      }
      for (const d of [-1,1]) {
        line(cream,35,36+4*d,43,36-4*d);
        box(cream,39,36+d*5,1,1);
      }
      box(cream,39,30,1,13);
      box(cream,33,36,13,1);
      oval(shades[4],39,21,16,3);
      oval(white,37,20,13,3);
      oval(white,35,18,9,3);
      for(let i=0;i<13;i++) box(shades[i%4+2],27+noise(i)*14,17+noise(i+1)*5,1,1);
      garnish(box,kind,48,kind === "matcha" ? 10 : 6,1);
    } else if (kind === "ginger" || kind === "mint") {
      const band = kind === "ginger" ? "#a8332b" : "#226148";
      box(band, 25, 31, 29, 13);
      for (const dx of [-9,0,9]) {
        line(cream, x+dx-2, 35, x+dx+2, 39, 1);
        line(cream, x+dx+2, 35, x+dx-2, 39, 1);
        box(white, x+dx, 34, 1, 7);
      }
      if (kind === "ginger") {
        oval(ink, 48, 14, 6); oval("#d99047", 48, 14, 5);
        box(ink, 45, 13, 2, 2); box(ink, 49, 13, 2, 2); box(cream, 47, 16, 3, 1);
      } else {
        line("#fbebcc", 50, 20, 57, 6, 4);
        for (let i = 0; i < 3; i++) line("#c2322a", 50+i*2, 15-i*4, 54+i*2, 17-i*4, 2);
        oval("#53924c", 47, 18, 4, 2);
      }
    }
  }

  function espressoSurface({ oval, box }, water) {
    const [x, y] = center;
    oval("#63311e", x, y, 72);
    oval("#d59654", x, y, 70);
    oval("#b56934", x, y, 68);
    oval("#96512d", x - 1, y, 65);
    oval("#824323", x + 1, y + 1, 62);
    oval(water ? "#713c24" : "#71351e", x + 1, y + 2, 58);
    for (let i = 0; i < 180; i++) {
      const a = i * 2.38;
      const d = 68 - noise(i) * (9 + 6 * Math.sin(a * 3));
      const u = x + Math.cos(a) * d, v = y + Math.sin(a) * d;
      if (i % 7 === 0) oval("#78401f9a", u, v, 2);
      box(i % 4 ? "#ffdd977d" : "#753a23a8", u, v - 1, i % 3 ? 1 : 2, 1);
    }
    for (const [start, width] of [[2.07, 6], [3.46, 4], [4.11, 3], [5.7, 4]]) {
      for (let i = 0; i < 58; i++) {
        const a = start + i / 62, d = 63 - i * .23;
        const w = Math.round(width * Math.sin(i * .054) * (1 - i / 58));
        oval("#b86f3a90", x + Math.cos(a) * d, y + Math.sin(a) * d, w);
      }
    }
  }

  function teacup(ctx, id, drink = null, pose) {
    const { oval, box } = brush(ctx, pose);
    const [x, y] = center;
    const { glaze, motif } = cups[id];
    const [dark, mid, light, shine] = glaze;
    const ring = (color, size, offset = 0) => oval(color, x, y + offset, size);
    if (drink?.iced) {
      // A glass viewed from above, with the coaster showing
      // through the gap between the inner wall and the rolled rim.
      oval("#28150f72", x + 4, y + 7, 94, 94);
      ring(dark, 94);
      ring(mid, 92);
      ring(light, 89);
      ring("#3c291f92", 87);
      ring("#c3e0de83", 85);
      ring("#30281ea9", 83);
      ring("#bcd4d573", 81);
      ring("#f5ecdba9", 76);
      for (const [start, length] of [[2.6,.98],[3.75,.39],[4.38,.25],[5.48,.9],[.42,.56],[1.47,.31]]) {
        for (let a = start; a < start + length; a += .01) {
          box("#fff8eacf", x + 83 * Math.cos(a), y + 83 * Math.sin(a), 2, 2);
          box("#dee4d9a8", x + 77 * Math.cos(a), y + 77 * Math.sin(a), 1, 1);
        }
      }
      espressoSurface({ oval, box }, false);
      return;
    }
    if (cups[id].shape === "paper") {
      oval("#56281352", x + 5, y + 9, 86, 85);
      ring(ink, 85);
      ring(mid, 83);
      ring(shine, 81);
      ring("#dfb884", 79);
      ring(white, 78);
      ring("#cfa07c", 74);
      if (drink) espressoSurface({ oval, box }, drink.water);
      return;
    }
    oval("#56281352", x + 5, y + 9, 100, 97);
    ring("#552c1e", 98, 2);
    ring(mid, 96, 1);
    ring(light, 96, -1);
    ring(shine, 93, -1);
    ring(["berry","cherry"].includes(motif) ? "#efdec1" : mid, 92);
    const trim = ["moon","cherry","sun"].includes(motif) ? "#edc786" : shine;
    ring(trim, 86);
    for (let i = 0; i < 130; i++) {
      const a = i * 2.4, d = 87 + 5 * noise(i);
      box(i % 3 ? shine + "8a" : dark + "6b", x + Math.cos(a) * d, y + Math.sin(a) * d, i % 2 + 1, 1);
    }
    for (const a of [2.35, 4.56, 5.16]) {
      print(box, x + Math.cos(a) * 88, y + Math.sin(a) * 88, motif, 1);
    }
    ring(dark, 81, 2);
    const handle = (color, a, b, dy) => oval(color, x + 92, y + dy, a, b);
    handle(ink, 23, 25, 2);
    handle(mid, 21, 23, 2);
    handle(shine, 21, 22, -1);
    handle(mid, 15, 16, 0);
    handle(dark, 12, 13, 1);
    handle("#6e402b", 11, 11, 2);
    ring(dark, 83, 3);
    ring(mid, 82, 0);
    ring(trim, 80);
    ring("#f4e4ce", 78);
    ring("#dbba94", 75);
    ring(dark, 73);
    if (!drink) {
      ring("#d9b38c", 72);
      ring("#efd9b8", 67, 4);
      ring(cream, 58, 6);
      ring(white, 47, 9);
      return;
    }
    espressoSurface({ oval, box }, drink.water);
  }

  function projection(art) {
    const tilt = Math.cos(art.tilt * Math.PI / 180);
    const size = .82 + .18 * art.fraction;
    return { tilt, sx: size, sy: size * tilt, y: -10 * (1 - art.fraction) };
  }

  function liquidPoint(point, art) {
    const p = projection(art);
    return { x: point.x / p.sx, y: (point.y - p.y) / p.sy };
  }

  function surface(ctx, art, time, tip, p, kind) {
    const { box, oval } = brush(ctx, p);
    const { radius, side } = Coffee;
    const [cx, cy] = center;
    const mix = Math.min(1, art.milk / (art.capacity * .52));
    const tone = (r, g, b) => "rgb(" + [r + 68 * mix, g + 51 * mix, b + 31 * mix].map(Math.round) + ")";
    oval("#69321c", cx, cy, 72);
    oval("#bf753f", cx, cy, 71);
    oval(tone(140, 74, 34), cx, cy, 69);
    oval(tone(119, 58, 26), cx, cy, 66);
    oval(tone(100, 49, 24), cx, cy + 1, 61);
    const shades = latteShades(kind,mix);
    const flavor = Coffee.menu[kind]?.tone;
    if (shades) {
      oval(shades[1],cx,cy,70);
      oval(shades[6],cx,cy,69);
      oval(shades[4],cx,cy,66);
      oval(shades[3],cx,cy,63);
    } else if (flavor) oval(flavor + "60", cx, cy, 65);
    for (let i = 0; i < 185; i++) {
      const a = i * 2.38 + mix * .7, dist = 59 + noise(i) * 10;
      box(i % 4 ? "#ffe5a561" : "#6624116e", cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, i % 3 ? 1 : 2, 1);
    }
    if (shades && art.tones) {
      for (let y = -radius+2; y <= radius-2; y++) {
        const half = Math.floor(Math.sqrt((radius-2)**2-y*y));
        const row = (y+radius)*side+radius;
        for (let x = -half; x <= half;) {
          const start = x, index = art.tones[row+x++];
          while (x <= half && art.tones[row+x] === index) x++;
          box(shades[index],cx+start,cy+y,x-start,1);
        }
      }
    } else if (art.white) {
      // Draw horizontal runs in a short ramp of crema and microfoam.
      const colors = shades ? ["",shades[5],shades[7],shades[9],shades[10],shades[11],shades[13]] :
        ["", "#d2965e", "#e5b780", "#f0d2a1", "#f6e3c4", "#faefd8", "#fff8e7"];
      for (let y = 0; y < side; y++) {
        let prev = 0, start = 0;
        for (let x = 0; x <= side; x++) {
          const v = x === side ? 0 : Math.round(art.pixels[y * side + x] * 6);
          if (prev === v) continue;
          if (prev) box(colors[prev], cx + start - radius, cy + y - radius, x - start, 1);
          start = x;
          prev = v;
        }
      }
    }
    if (tip?.pouring && !art.full && art.phase === "blend") {
      const r = 4 + time / 55 % 8;
      for (let i = 0; i < 30; i++) {
        const a = i * Math.PI / 15;
        const x = tip.x + Math.cos(a) * r, y = tip.y + Math.sin(a) * r;
        if (Coffee.inside(x, y) && i % 5) box("#f7c88999", cx + x, cy + y, 2, 1);
      }
    }
  }

  // Pixel cross-section. The vessel rotates about its rim while gravity keeps
  // the coffee level. Project the fore/aft position of the tip onto this view.
  function sidePour(ctx, art, tip) {
    ctx.clearRect(0, 0, 176, 134);
    const { box, line, oval } = brush(ctx);
    const tilt = -art.tilt * Math.PI / 180;
    const place = (cx, cy, angle) => ([x, y]) => [
      cx + x * Math.cos(angle) - y * Math.sin(angle),
      cy + y * Math.cos(angle) + x * Math.sin(angle)
    ];
    function shape(points, paint) {
      const min = Math.ceil(Math.min(...points.map(p => p[1])));
      const max = Math.floor(Math.max(...points.map(p => p[1])));
      for (let y = min; y <= max; y++) {
        const ends = [];
        for (let i = 0; i < points.length; i++) {
          const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % points.length];
          if ((y1 > y) !== (y2 > y)) ends.push(x1 + (x2 - x1) * (y - y1) / (y2 - y1));
        }
        ends.sort((a, b) => a - b);
        for (let i = 0; i < ends.length; i += 2) {
          const c = typeof paint === "string" ? paint : paint(y);
          if (c) box(c, ends[i], y, Math.max(1, ends[i + 1] - ends[i]), 1);
        }
      }
    }
    const cup = place(98, 80, tilt);
    const level = Math.round(81 + (1 - art.fraction) * 26);
    oval("#201814", 100, 126, 44, 4);
    const ring = (r, color) => {
      const [x, y] = cup([47, 14]);
      oval(color, x, y, r, r);
    };
    ring(13, "#dfb98a");
    ring(9, "#32241f");
    shape([[-44,-2],[44,-2],[40,18],[31,32],[18,40],[17,44],[-17,44],[-18,40],[-31,32],[-40,18]].map(cup), "#ce9966");
    shape([[-44,-2],[44,-2],[39,18],[30,31],[15,38],[-15,38],[-30,31],[-39,18]].map(cup), cream);
    const bowl = [[-40,0],[40,0],[36,15],[28,28],[14,35],[-14,35],[-28,28],[-36,15]].map(cup);
    shape(bowl, y => y < level ? "#a87654" : y < level + 2 ? "#efbb78" : art.fraction < .25 ? "#61351e" : "#975128");
    if (art.white) {
      // Project visible white intervals, including the gaps between petals.
      for (let j = 0; j < Coffee.side; j++) {
        const i = j * Coffee.side + Coffee.radius;
        if (art.pixels[i] >= .5) box(white, 98 + (j - Coffee.radius) * .46, level, 1, 2);
      }
    }
    if (art.full || (!tip && art.cut >= .7)) return;
    const pouring = tip?.pouring;
    const x = Math.round(98 + (tip?.y || 0) * .39 + Math.sin(-tilt) * 13);
    const y = level - Math.round(art.height * 5) - (pouring ? 0 : 12);
    if (pouring) {
      const width = Math.max(1, Math.round(art.flow / 6 - art.height * .17));
      line(white, x - width / 2, y, x - width / 2, level, width);
      oval(cream, x, level, width + 1, 1);
    }
    // Pivot the steel jug at its lip. Reducing the tilt chokes off the stream.
    const lean = .55 + art.flow * .016 + Math.max(0, 1 - art.height / 4) * .6;
    const jug = place(x, y, pouring ? lean : .64);
    const draw = (color, pts) => shape(pts.map(([u, v]) => jug([u * .78, v * .78])), color);
    draw(steel, [[-45,6],[-65,5],[-68,28],[-45,29],[-45,25],[-62,24],[-61,10],[-45,10]]);
    draw("#71828b", [[0,0],[-10,14],[-7,40],[-53,40],[-48,2],[-15,2]]);
    draw("#b7c8c9", [[0,0],[-11,12],[-10,36],[-48,36],[-44,3]]);
    draw("#ebf1e8", [[-21,6],[-15,5],[-15,34],[-23,34]]);
    draw("#8da1a9", [[-39,7],[-35,7],[-36,35],[-44,35]]);
    draw(white, [[0,0],[-12,5],[-50,5],[-49,1]]);
    if (art.height > 1.5) {
      for (let h = y; h < level; h += 4) box("#ffce88", x + 7, h, 1, 2);
      for (const h of [y, level]) box("#ffce88", x + 5, h, 5, 1);
    }
  }

  function pitcher(ctx, art, tip) {
    const { oval, box, line, slab } = brush(ctx);
    const p = projection(art);
    const x = tip ? 180 + tip.x * p.sx : 278, y = tip ? 110 + tip.y * p.sy + p.y : 101;
    const raised = art.height * 4.8;
    const px = x + 30 + raised * .32, py = y - 25 - raised;
    const width = Math.max(1, Math.round(art.flow / 7 - art.height * .14));
    const pouring = tip?.pouring && !art.full;
    if (pouring) {
      line("#9a5a3277", x, y, px - 17, py + 23, width + 1);
      line(white, x - Math.floor(width / 2), y - 1, px - 22, py + 19, width);
    }
    // A polished steel pitcher with a folded spout facing the landing point.
    slab(ink, px + 16, py - 15, 22, 24, 5);
    slab(steel, px + 19, py - 12, 16, 18, 4);
    slab(ink, px + 21, py - 9, 10, 12, 3);
    oval("#351f1652", px + 2, py + 6, 25, 21);
    oval(ink, px, py + 2, 26, 22);
    oval(steel, px, py + 1, 24, 21);
    oval("#bbc7c3", px, py - 1, 24, 21);
    oval(white, px, py - 2, 23, 20);
    oval("#465059", px, py - 2, 21, 18);
    for (let i = 0; i < 4; i++) {
      line([ink, "#abb7b8", white, "#465059"][i], px - 26 + i, py + 19 - i, px - 17, py + 4, 8 - i * 2);
    }
    const level = Math.round(art.fraction * 5);
    oval("#dbc6a7", px - 1, py + level, 19, 15 - level);
    oval(cream, px - 1, py + level + 2, 18, 13 - level);
    oval(white, px - 3, py + level + 4, 14, 10 - level);
    if (pouring) line(white, px - 23, py + 20, px - 12, py + 9, width);
    box(white, px + 14, py + 14, 4, 2);
    if (tip && !pouring) {
      oval(ink, x, y, 3);
      oval("#ffdf91", x, y, 2);
    }
  }

  function latte(ctx, shift, art, time, tip, hint) {
    const working = shift.step === "art";
    const p = working ? projection(art) : { tilt: 1, sx: 1, sy: 1, y: 0 };
    teacup(ctx, shift.cup.color, null, { sx: 1, sy: p.tilt, y: 0 });
    surface(ctx, art, time, tip, p, shift.cup.flavor);
    if (!working) return;
    if (hint && !tip?.pouring && !art.full) {
      const { box, line } = brush(ctx);
      const y = 110 + p.y + (hint.start ?? (hint === "cut" ? -23 : hint === "spread" ? -6 : 0)) * p.sy;
      for (const [n, c] of [[1, "#512a1e"], [0, "#ffe09a"]]) {
        box(c, 175 - n, y - 1 - n, 11 + 2 * n, 3 + 2 * n);
        box(c, 179 - n, y - 5 - n, 3 + 2 * n, 11 + 2 * n);
      }
      if (hint.mode === "cut" || hint === "cut") {
        const end = 110 + p.y + 56 * p.sy;
        for (const dx of [-6, 6]) line("#854021", 179, end, 179 + dx, end - 6, 3);
      }
    }
    if (!art.full && tip) pitcher(ctx, art, tip);
  }

  function filter(ctx, tamp, value, time, running) {
    const { box, oval, slab, line } = brush(ctx);
    const x = 157;
    slab("#5525195e", 98, 95, 224, 41, 4);
    slab(ink, 83, 96, 228, 28, 4);
    slab(silver[2], 85, 98, 218, 24, 4);
    box(white, 88, 101, 192, 4);
    slab(ink, 237, 92, 84, 37, 4);
    slab("#613222", 240, 95, 78, 30, 4);
    slab("#a4522a", 241, 95, 74, 20, 4);
    box("#df9255", 244, 100, 65, 4);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 47; i++) box(walnut[1], 254 + i, 106 + j * 4 + Math.sin(i / 6 + j), 1, 1);
    }
    for (const u of [241, 307]) {
      box(ink, u, 94, 8, 32);
      box(brass[1], u + 1, 95, 6, 29);
      box(brass[3], u + 1, 99, 6, 8);
    }
    oval("#56281366", x + 5, 118, 69);
    for (const [size, c] of [[70,ink],[68,silver[1]],[66,silver[2]],[63,white],[60,silver[1]],[58,silver[0]],[54,"#968576"]]) oval(c, x, 110, size);
    for (let i = 0; i < 480; i++) {
      const dx = i % 22 * 5 - 53, dy = Math.floor(i / 22) * 5 - 53;
      if (dx * dx + dy * dy < 2800) box("#635752", x + dx, 110 + dy, 2, 2);
    }
    const radius = Math.round(54 * Math.sqrt(tamp ? 1 : value));
    if (radius > 0) oval("#50261c", x, 110, radius);
    for (let i = 1; i <= radius * 24; i++) {
      const a = i * 2.4, r = noise(i) * radius;
      box(["#3e1e17", "#89462a", "#693421", "#a85d2f"][i % 4],
        x + r * Math.cos(a), 110 + r * Math.sin(a), 2, 2);
    }
    if (!tamp) {
      slab(ink, x - 42, 3, 84, 36, 5);
      slab("#b0b9a2", x - 40, 5, 80, 31);
      slab("#56301f", x - 38, 8, 76, 26);
      for (let i = 0; i < 24; i++) {
        const bx = x - 31 + (i % 8) * 9 + noise(i) * 2;
        const by = 12 + Math.floor(i / 8) * 8 + noise(i + 2) * 2;
        const slope = noise(i + 1) > .5 ? 2 : -2;
        oval(ink, bx, by, 5, 5);
        oval(i % 3 ? "#9e582d" : "#743820", bx, by, 4, 4);
        line(ink, bx - slope, by - 3, bx + slope, by + 3);
        box("#edb474", bx - 3, by - 2, 2, 2);
      }
      box("#ffffdc63", x - 33, 8, 6, 24);
      box("#ffffdc85", x - 25, 8, 2, 24);
      slab(ink, x - 48, 31, 96, 15);
      box("#60856b", x - 46, 33, 92, 10);
      box("#a5c394", x - 46, 33, 92, 3);
      for (let i = 0; i < 12; i++) box(ink, x - 34 + 4 * i, 37, 2, 5);
      box(running ? "#ffcb56" : "#38493d", x + 30, 36, 6, 5);
      slab(ink, x - 14, 45, 28, 13);
      box(steel, x - 12, 46, 24, 8);
      box(white, x - 8, 46, 5, 8);
      if (running) {
        for (let i = 0; i < 56; i++) box(i % 2 ? ink : "#794022", x - 6 + noise(i) * 12, 58 + (i * 5 + time / 5) % 55, 2, 3);
      }
    }
    if (tamp) {
      const cy = 110 - Math.round((1 - value) * 22);
      oval("#401c1888", x, cy + 8, 54);
      for (const [size, c] of [[54,ink],[52,steel],[49,white],[46,silver[2]],[39,silver[1]],[32,ink],[29,"#763e28"],[26,"#ad6336"],[22,"#cc8042"]]) oval(c, x, cy, size);
      oval("#f8bb65", x - 10, cy - 14, 6, 2);
      oval(walnut[0], x, cy + 1, 16);
      oval(brass[3], x, cy + 1, 14);
      oval("#83502c", x, cy + 1, 12);
      print(box, x, cy + 1, "paw", 2);
    }
  }

  // The near wall hides most of a shot. Intersect a rising, recessed surface
  // with the ellipse of the mouth, one pixel column at a time.
  function hotExtraction(ctx, { x, y, r, h }, amount) {
    const { box } = brush(ctx);
    const fill = Math.max(0, Math.min(1, amount));
    const depth = h * (1.97 - 1.13 * fill);
    if (fill > 0) {
      for (let i = 1 - r; i < r; i++) {
        const arc = h * Math.sqrt(1 - (i / r) ** 2);
        const bottom = Math.round(arc) + 1;
        const top = Math.round(depth - arc + .82);
        if (top >= bottom) continue;
        box("#c18349", x + i, y + top, 1, 1);
        if (bottom > top + 1) box("#70371f", x + i, y + top + 1, 1, bottom - top - 1);
      }
    }
    return y + Math.round(h * (.8 - .45 * fill));
  }

  function machine(ctx, value, running, time, cup, cupArt) {
    const { slab, box, oval, line } = brush(ctx);
    const [dark, mid, light, shine] = cups[0].glaze;
    slab("#42221366", 68, 28, 237, 189, 8);
    slab(ink, 63, 16, 234, 193, 8);
    slab(dark, 66, 19, 228, 187, 7);
    slab(mid, 70, 21, 219, 180, 6);
    slab(ink, 85, 64, 190, 125, 4);
    slab("#55423a", 88, 68, 184, 115);
    for (let i = 0; i < 10; i++) box("#756052", 91, 84 + i * 10, 178, 2);
    slab(ink, 48, 10, 264, 67, 7);
    slab(light, 51, 13, 258, 60, 6);
    slab(shine, 55, 15, 250, 8, 3);
    box(mid, 52, 59, 256, 12);
    box("#f3bf64", 51, 62, 257, 3);
    for (const x of [112, 248]) {
      oval(ink, x, 42, 17);
      oval("#cb9e6f", x, 42, 15);
      oval(cream, x, 42, 13);
      for (let i = 0; i < 9; i++) box(ink, x + Math.cos(i * .4) * 10, 42 - Math.sin(i * .4) * 10, 1, 2);
      const angle = running ? 2.3 - value : 3;
      line("#bd4326", x, 43, x + 9 * Math.cos(angle), 42 - 9 * Math.sin(angle), 2);
      oval(ink, x, 43, 2);
      box(brass[2], x, 42, 2, 2);
    }
    for (let i = 0; i < 4; i++) {
      slab(ink, 143 + i * 20, 33, 15, 18);
      slab(i === 0 && running ? "#fc9b33" : cream, 145 + i * 20, 35, 11, 11);
      const cx = 150 + i * 20;
      if (i < 2) {
        slab(ink, cx - 3, 39, 6, 4, 1);
        box(ink, cx + 3, 39, 2, 2);
        box(ink, cx - 4, 44, 8, 1);
        if (i === 1) box(ink, cx - 3, 37, 6, 1);
      } else if (i === 2) {
        oval("#366c7e", cx, 42, 2);
        box("#366c7e", cx, 37, 1, 5);
      } else {
        for (let k = -1; k <= 1; k++) box(ink, cx + k * 3, 38 + k % 2, 1, 5);
      }
    }
    for (const x of [64, 280]) {
      slab(ink, x, 28, 16, 23, 3);
      slab(walnut[1], x + 2, 30, 12, 19);
      box(walnut[3], x + 3, 32, 3, 13);
      box(brass[3], x + 2, 37, 12, 3);
    }
    slab(ink, 148, 74, 64, 21, 3);
    box(steel, 151, 77, 58, 13);
    box(white, 158, 77, 15, 13);
    slab(ink, 199, 78, 87, 13, 3);
    slab(walnut[1], 218, 80, 66, 8);
    box(walnut[3], 221, 81, 56, 2);
    box(brass[2], 217, 80, 5, 9);
    slab(ink, 168, 91, 24, 10);
    line(ink, 99, 77, 82, 132, 6);
    line(silver[2], 100, 77, 83, 132, 3);
    slab(ink, 69, 176, 222, 24, 3);
    box(steel, 72, 178, 216, 13);
    for (let i = 0; i < 21; i++) box("#433634", 77 + i * 10, 180, 5, 7);
    let landing;
    if (cup.iced) {
      landing = glass(ctx, cup, 180, 177, .46, value);
    } else {
      const mouth = hotCup(ctx, cupArt, cup.color, 184, 181, 76, 60);
      landing = hotExtraction(ctx, mouth, value) - 2;
    }
    if (running) {
      for (const x of [174, 184]) {
        line("#a35427", x, 100, x + 1, landing, 3);
        box("#f1af5c", x + 1, 104 + Math.floor(time / 40) % 15, 1, 16);
      }
    }
  }
  function milk(ctx, value, time, running) {
    const { box, oval, slab, line } = brush(ctx);
    slab("#4327188a", 228, 89, 62, 52, 6);
    slab(ink, 226, 82, 62, 52, 6);
    slab(silver[2], 228, 84, 58, 46, 4);
    slab(ink, 237, 90, 45, 34, 4);
    slab("#bc743a", 242, 93, 37, 28, 2);
    oval("#49230d66", 185, 119, 84);
    for (const [size, c] of [[85,ink],[82,steel],[80,white],[78,silver[2]],[74,silver[0]],[70,"#c9b8a2"]]) oval(c, 180, 110, size);
    oval("#eedbb3", 180, 110, 64 + Math.round(value * 5));
    oval(cream, 180, 110, 60 + Math.round(value * 6));
    for (let i = 0; i < 210 * value; i++) {
      const theta = i * 2.4 + time / 740, r = 59 * Math.sqrt(noise(i));
      const x = 180 + r * Math.cos(theta), y = 110 + r * Math.sin(theta);
      const size = 2 + i % 4;
      oval("#efdaba", x, y, size);
      oval(white, x, y, size - 1);
    }
    tubing(line, [[68,44],[103,44],[115,50],[166,105]],
      [[13,ink,0],[10,steel,0],[6,silver[2],-1],[2,white,-2]]);
    for (const [r,c] of [[33,ink],[31,cups[0].glaze[1]],[27,brass[3]],[25,brass[0]],
      [22,ink],[19,walnut[1]],[15,walnut[2]]]) oval(c, 56, 44, r);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      oval(ink, 56 + Math.cos(a) * 20, 44 + Math.sin(a) * 20, 2);
    }
    const a = running ? -1.8 + value * 3.4 : -1.8;
    line(cream, 55, 43, 55 + Math.cos(a) * 15, 43 + Math.sin(a) * 15, 3);
    oval(ink, 56, 44, 5);
    oval(brass[3], 56, 43, 3);
    oval("#c6b89f", 168, 107, 9, 6);
    oval("#654f44", 166, 104, 7, 4);
    box(white, 167, 110, 8, 3);
    if (running) steamWisps(box, 183, 98, time);
  }

  // Cache static layers on the workbench's pixel grid. Moving them takes a single
  // blit per frame. A plain rectangle renderer also works without a browser.
  const stamps = new Map();
  function stamp(ctx, key, x, y, build) {
    if (!stamps.has(key)) {
      const { left, top, width, height, paint } = build();
      const image = ctx.canvas?.ownerDocument?.createElement("canvas");
      if (image) {
        image.width = width;
        image.height = height;
        paint(image.getContext("2d"), -left, -top);
        stamps.set(key, (c, u, v) => c.drawImage(image, u + left, v + top));
      } else stamps.set(key, paint);
    }
    stamps.get(key)(ctx, Math.round(x), Math.round(y));
  }

  // Sample around the lip so the nozzle stays on the first pixel of the stream.
  function tool(ctx, key, x, y, angle, width, height, lipX, lipY, paint) {
    stamp(ctx, key, x, y, () => {
      const pixels = new Array(width * height);
      paint(brush({
        fillRect(u, v, w, h) {
          for (let j = v; j < v + h; j++) pixels.fill(this.fillStyle, j * width + u, j * width + u + w);
        }
      }));
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const runs = [];
      const left = Math.floor(-lipX * cos - (height - lipY) * sin);
      const top = Math.floor(-lipX * sin - lipY * cos);
      const right = Math.ceil((width - lipX) * cos + lipY * sin);
      const bottom = Math.ceil((width - lipX) * sin + (height - lipY) * cos);
      for (let j = top; j <= bottom; j++) {
        let start, last;
        for (let i = left; i <= right; i++) {
          const u = lipX + Math.round(i * cos + j * sin);
          const v = lipY + Math.round(j * cos - i * sin);
          const color = i < right && u >= 0 && u < width && v >= 0 && v < height ? pixels[v * width + u] : null;
          if (last === color) continue;
          if (last) runs.push([last, start, j, i - start]);
          last = color;
          start = i;
        }
      }
      return {
        left, top, width: right - left + 5, height: bottom - top + 8,
        paint(c, x, y) {
          c.fillStyle = "#34170f4a";
          for (const [, u, v, w] of runs) c.fillRect(x + u + 4, y + v + 7, w, 1);
          for (const [color, u, v, w] of runs) {
            c.fillStyle = color;
            c.fillRect(x + u, y + v, w, 1);
          }
        }
      };
    });
  }

  const brass = ["#804225", "#c27936", "#efaf51", "#ffe295"];
  const walnut = ["#56291b", "#8c4727", "#bb6a36", "#eda764"];
  function tubing(line, points, colors) {
    for (const [width, color, offset] of colors) {
      const d = Math.floor(width / 2) - offset;
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1], [u, v] = points[i];
        line(color, x - d, y - d, u - d, v - d, width);
      }
    }
  }

  function kettle({ box, oval, line, slab }) {
    const handle = [[49,42],[28,37],[14,40],[8,51],[8,70],[15,86],[33,97],[47,99]];
    tubing(line, handle, [[15,ink,0],[11,walnut[0],0],[8,walnut[1],-1],[4,walnut[2],-2],[2,walnut[3],-3]]);
    const spout = [[115,102],[133,101],[143,95],[149,85],[151,71],[151,48],[154,37],[161,29],[169,27],[177,30]];
    tubing(line, spout, [[12,ink,0],[9,brass[0],0],[6,brass[2],-1],[2,brass[3],-2]]);
    oval(ink, 177, 30, 6, 5);
    oval(brass[3], 177, 30, 4, 4);
    oval(walnut[0], 179, 31, 3, 2);
    // Rounded enamel body with a brass foot and a turned walnut lid knob.
    const [dark, mid, light, shine] = cups[0].glaze;
    oval(ink, 82, 119, 49, 12);
    oval(brass[0], 82, 118, 47, 11);
    oval(brass[2], 82, 117, 47, 9);
    oval(dark, 82, 115, 48, 9);
    for (let i = 0; i < 84; i++) {
      const w = 31 + Math.round(19 * Math.sin(i / 84 * 1.9));
      const x = 82 - w, y = 33 + i;
      box(ink, x, y, 2 * w + 1, 1);
      box(dark, x + 2, y, 2 * w - 3, 1);
      box(mid, x + 4, y, Math.round(w * 1.62), 1);
      box(light, x + 6, y, 13, 1);
      if (i < 72) box(shine, x + 9, y, i < 29 ? 5 : 3, 1);
      if (i > 19) box(light, 82 + w - 7, y, 2, 1);
    }
    for (const [r, c] of [[38,ink],[36,brass[1]],[34,brass[3]],[31,dark],[28,light],[23,mid]]) {
      oval(c, 82, 32, r, Math.round(r * .34));
    }
    oval(ink, 82, 27, 15, 4);
    oval(brass[2], 82, 25, 13, 4);
    slab(ink, 76, 11, 13, 14);
    oval(ink, 82, 12, 15, 10);
    oval(walnut[1], 82, 11, 13, 8);
    oval(walnut[2], 80, 9, 10, 6);
    oval(walnut[3], 77, 7, 5, 2);
    for (const x of [58,64,70]) oval(dark, x, 31, 1);
    for (const [r,c] of [[18,dark],[16,brass[2]],[14,brass[3]],[12,mid]]) oval(c, 84, 81, r);
    print(box, 84, 81, "paw", 2);
    box(brass[3], 48, 121, 16, 2);
    box(white, 50, 53, 4, 6);
  }

  const syrups = {
    matcha: ["#4b4925", "#687438", "#8d994a", "#b9c478", "#e9e8bc"],
    strawberry: ["#742130", "#a63342", "#dc4e54", "#f6907c", "#ffdbb4"],
    ginger: ["#612918", "#ac471c", "#d37529", "#ffb74b", "#fce1a0"],
    mint: ["#183c32", "#247658", "#52a277", "#93d8a5", "#d6f6d9"],
    caramel: ["#773f20", "#aa5723", "#d9893b", "#f3bd6f", "#f3d8a3"],
    mocha: ["#2b1919", "#502921", "#824934", "#cf9572", "#e1b08e"],
    vanilla: ["#9d6233", "#be874c", "#dfa862", "#f3cf90", "#f8e5bc"]
  };
  // A spouted ceramic bowl for whisked tea. Turn the bowl about its lip
  // and carry the meniscus to the spout only while the tea is flowing.
  function teaBowl({box,oval,line,slab}, pouring) {
    const clay = "#b6865b", sand = "#e0b887", glaze = "#fae6bc";
    slab(ink,41,70,47,15,4);
    slab(clay,43,71,43,12,3);
    slab(glaze,46,72,32,10,2);
    for (let j=0;j<55;j++) {
      const span = Math.round(57*Math.sqrt(1-(j/59)**2));
      const left = 64-span, y = 24+j;
      box(ink,left,y,span*2+1,1);
      box(j>51 ? clay : sand,left+2,y,span*2-3,1);
      if (j<50) box(glaze,left+8,y,Math.round(span*1.61),1);
      if (j<31) box(white,left+11,y,5,1);
    }
    for (let i=0;i<64;i++) {
      const x = 31+noise(i+2)*66, y = 39+noise(i+91)*32;
      box(i%3 ? "#d0a674" : "#94603d",x,y,1,1);
    }
    garnish(box,"matcha",62,45,2);
    oval(ink,64,24,57,20);
    oval(glaze,64,24,55,18);
    oval(clay,64,24,52,15);
    oval("#686239",65,26,51,13);
    oval("#909b48",66,27,49,11);
    oval("#7e8c3d",67,27,44,9);
    for (let i=0;i<74;i++) {
      const t=i*2.38, d=.68+noise(i)*.32;
      box(i%4 ? "#cfd185" : "#f1e7b0",65+Math.cos(t)*46*d,26+Math.sin(t)*10*d,i%3 ? 1 : 2,1);
    }
    // Pinched rim and a shallow channel leading out of the bowl.
    for (let i=0;i<27;i++) {
      const r = 12-Math.round(i*.35);
      box(ink,111+i,24-r,1,2*r+1);
      box(glaze,111+i,26-r,1,2*r-3);
      if (i<25) box(clay,111+i,27-r,1,2*r-5);
      if (pouring || i<6) box("#879440",110+i,25-Math.floor(r/2),1,r-1);
    }
    line(white,30,12,46,9,2);
  }

  function teaTarget(amount) {
    return [177+9*Math.sin(amount*8),112-7*Math.cos(amount*8)];
  }
  const infusion = ["#7d4220","#955529","#9f6a33","#987039","#8c773b","#827937",
    "#747335","#686c31","#7c823a","#899246","#a6af5b","#cfca85"];
  function matchaBloom({oval,box},amount) {
    if (!amount) return;
    const [x,y] = teaTarget(amount);
    const radius = 48*Math.sqrt(amount);
    const cx = 180 + (x-180)*(1-amount);
    const cy = 110 + (y-110)*(1-amount);
    // Diffuse the tea into the shot. Use the dose for the swirl angle so a
    // stopped pour holds its shape. Group adjacent pixels of the same tone.
    const extent = Math.ceil(radius*1.2);
    for (let j=-extent;j<=extent;j++) {
      let last=-1, start=-extent;
      for (let i=-extent;i<=extent+1;i++) {
        const r = Math.sqrt(i*i+j*j)/radius;
        let shade = -1;
        if (r<1.2) {
          const t = Math.atan2(j,i) + 5*r - amount*3;
          const eddy = .6*Math.sin(2*t+r*1.5) + .3*Math.cos(3*t-2) + .12*Math.sin(.4*j+.2*i);
          const depth = 1-r + .15*eddy;
          if (depth>0) shade = Math.min(11,Math.floor(Math.min(1,depth*4)*(8+eddy*2.6)));
        }
        if (shade === last) continue;
        if (last>=0) box(infusion[last],cx+start,cy+j,i-start,1);
        start=i;
        last=shade;
      }
    }
    oval("#aeb363",x,y,7,5);
    oval("#747d35",x+1,y,6,4);
    for (let i=0;i<24;i++) {
      const a = i*2.38+amount;
      const d = radius*(.62+noise(i)*.35);
      box(i%3 ? "#d1b36c" : "#6a4b24",cx+Math.cos(a)*d,cy+Math.sin(a)*d,1,1);
    }
  }

  function squeezeBottle({ box, oval, line, slab }, kind) {
    const [dark, mid, light, shine, glint] = syrups[kind];
    // Tapered pastry nozzle, screw cap and neck.
    for (let i = 0; i < 47; i++) {
      const half = 3 + Math.round(9 * (1 - i / 46) ** 2);
      box(ink, 119 + i, 34 - half, 1, 2 * half + 1);
      box("#e1ad70", 119 + i, 35 - half, 1, 2 * half - 1);
      box(cream, 119 + i, 35 - half, 1, half);
    }
    box(dark, 162, 31, 4, 7);
    box(shine, 163, 32, 3, 2);
    slab(ink, 87, 16, 37, 37, 5);
    slab(mid, 91, 18, 31, 33, 4);
    for (let i = 0; i < 62; i++) {
      const d = Math.round(10 - 10 * Math.sqrt(1 - ((i - 30.5) / 31) ** 2));
      const x = 3 + d, y = 3 + i;
      box(ink, x, y, 104 - d * 2, 1);
      if (i < 2 || i > 59) continue;
      box(dark, x + 2, y, 100 - d * 2, 1);
      if (i < 53) box(mid, x + 4, y, 94 - d * 2, 1);
      if (i < 40) box(light, x + 7, y, 87 - d * 2, 1);
      if (i < 12 || i === 17) box(shine, x + 9, y, 80 - d * 2, 1);
    }
    slab(ink, 107, 12, 20, 45, 3);
    box("#593326", 109, 15, 16, 39);
    box("#975839", 109, 19, 16, 21);
    for (let i = 110; i < 125; i += 4) {
      box("#452129", i, 15, 2, 37);
      box("#eca65b", i, 20, 2, 7);
    }
    box(glint, 16, 10, 74, 3);
    box(glint, 12, 15, 3, 7);
    box(shine, 15, 52, 77, 2);
    // Paper wrap with a different confection on each flavour.
    box(dark, 31, 5, 49, 58);
    box("#dab27c", 33, 5, 45, 58);
    box("#fff0c4", 33, 9, 45, 43);
    for (const x of [35,74]) box(mid, x, 5, 2, 58);
    if (kind === "strawberry") {
      oval("#e4bd83",55,31,18,19);
      oval("#fff8db",55,30,17,18);
      garnish(box,kind,54,15,2);
    } else if (kind === "vanilla") {
      oval("#516940", 55, 33, 17, 18);
      line("#9bb659", 43, 22, 64, 43, 4);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * .4;
        const x = 55 + 8 * Math.sin(a), y = 32 + 8 * Math.cos(a);
        oval("#bc813d", x, y, 6);
        oval(white, x, y, 5);
      }
      oval("#df8130", 55, 32, 5);
      oval("#ffcf44", 54, 31, 3);
    } else if (kind === "mocha") {
      slab(dark, 43, 19, 25, 27);
      for (const x of [45, 56]) for (const y of [21, 33]) {
        slab(light, x, y, 9, 10, 1);
        box(shine, x + 1, y + 1, 7, 1);
        box(mid, x + 1, y + 6, 7, 3);
      }
    } else {
      for (const [x,y] of [[49,17],[40,29],[54,32]]) {
        slab(dark, x, y, 16, 14);
        slab(mid, x + 1, y + 1, 14, 11);
        slab(light, x + 1, y + 1, 13, 7);
        box(shine, x + 3, y + 2, 8, 2);
      }
    }
  }

  function glassJug({ box, oval, line, slab }, milk, pouring) {
    const rim = "#4e6c77", shade = milk ? "#d7b78f" : "#498ba6";
    const body = milk ? "#ffeabe" : "#73bfd1", light = milk ? white : "#c5f1ef";
    tubing(line, [[42,36],[18,30],[9,36],[7,71],[13,84],[38,94]],
      [[14,ink,0],[10,rim,0],[7,"#aac6c4",-1],[3,white,-3]]);
    oval(ink, 77, 115, 47, 12);
    oval(rim, 77, 113, 45, 11);
    oval(light, 77, 113, 43, 9);
    for (let i = 0; i <= 94; i++) {
      const inset = Math.round(5 * (1 - i / 94));
      box(ink, 30 + inset, 20 + i, 95 - 2 * inset, 1);
      box(rim, 32 + inset, 20 + i, 91 - 2 * inset, 1);
      box("#c0e1df", 34 + inset, 20 + i, 87 - 2 * inset, 1);
    }
    oval(ink, 77, 19, 43, 12);
    oval(white, 77, 19, 41, 10);
    oval(rim, 77, 19, 38, 8);
    oval("#95b6ba", 77, 22, 36, 6);
    // The surface stays level in the room when the glass tilts.
    for (let i = 0; i < 77; i++) {
      const top = pouring ? 24 + Math.round((77 - i) * .52) : 42;
      const round = Math.round(6 * Math.sqrt(1 - ((i - 38) / 39) ** 2));
      const x = 39 + i;
      box(shade, x, top - round, 1, 112 + 2 * round - top);
      box(body, x, top, 1, 110 + round - top);
      box(light, x, top - round, 1, 2 * round);
      box(white, x, top + round, 1, 2);
    }
    const spout = [[111,16],[143,14],[120,28],[110,27]];
    tubing(line, spout, [[6,ink,0],[4,"#c0e1df",0]]);
    for (let i = 0; i <= 32; i++) {
      const y = 15 - Math.round(i / 16);
      box(pouring ? light : "#8babaf", 111 + i, y, 1, Math.round(15 - i * .44));
    }
    line(white, 112, 13, 144, 11, 2);
    if (pouring) line(light, 111, 24, 144, 14, 4);
    line(white, 44, 30, 41, 103, 3);
    line("#e3f3ee", 47, 36, 46, 68, 2);
    line(white, 111, 63, 113, 105, 2);
    for (let i = 0; i <= 8; i++) box(rim, 98, 48 + 6 * i, i % 2 ? 5 : 9, 2);
    if (milk) {
      oval(ink, 73, 78, 20);
      oval(cream, 73, 78, 18);
      oval("#49778d", 73, 78, 16);
      for (let i = 0; i < 14; i++) box(white, 73 - Math.floor(i / 2), 67 + i, 1 + 2 * Math.floor(i / 2), 1);
      oval(white, 73, 81, 7);
      box("#add9db", 75, 82, 2, 3);
    } else {
      for (const [x,y] of [[64,78],[82,90],[78,64],[59,99],[85,74]]) {
        oval(shade, x, y, 4);
        oval(light, x, y - 1, 3);
        box(white, x - 2, y - 3, 3, 2);
      }
    }
    box(white, 52, 116, 16, 2);
  }

  const prep = { sx: .86, sy: .86, x: 54, y: 10 };
  const screenPoint = (x, y) => [center[0] + prep.x + (x - center[0]) * prep.sx,
    center[1] + prep.y + (y - center[1]) * prep.sy];
  // The nozzle and the trail left in the shot follow the same path.
  function drizzle(t) {
    const a = (6 * t + .08 * Math.sin(t * 9)) * Math.PI;
    const u = -Math.cos(a) * (24 + 20 * Math.sin(Math.PI * t));
    const v = 83 * (t - .5) + 2.7 * Math.sin(a * 2) + 2 * Math.cos(a * .7);
    const tilt = .86;
    const c = Math.cos(tilt), s = Math.sin(tilt);
    return [180 + u * c + v * s, 110 + v * c - u * s];
  }

  const stirredShots = {
    caramel:"#9a5429", mocha:"#5e3021", strawberry:"#9c4637",
    vanilla:"#a45f35", ginger:"#954622", mint:"#593124"
  };
  function dissolve(from, to, fraction) {
    const a = parseInt(from.slice(1),16), b = parseInt(to.slice(1),16);
    return "#" + [16,8,0].map(shift => Math.round((a>>shift & 255)*(1-fraction) +
      (b>>shift & 255)*fraction).toString(16).padStart(2,"0")).join("");
  }
  function syrupRibbon({ line, oval }, kind, amount, stirred = 0) {
    if (!amount) return;
    const [dark, mid, light, shine] = stirred ? syrups[kind].map(c =>
      dissolve(c,stirredShots[kind],stirred)) : syrups[kind];
    const n = Math.ceil(240 * amount);
    const path = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n * amount;
      let [u, v] = drizzle(t);
      if (stirred) {
        const radius = Math.hypot(u - 180, v - 110);
        const a = Math.atan2(v - 110, u - 180) + stirred * (14 - radius * .23);
        u = 180 + radius * Math.cos(a);
        v = 110 + radius * Math.sin(a);
      }
      // Slightly thicker where the hand slows at the turns.
      const turn = Math.cos(t * 6 * Math.PI);
      const width = 3.6 + 1.3 * turn ** 4 + .6 * Math.sin(t * 23);
      path.push([u, v, Math.max(1, Math.round(width * (1 - stirred * .85)))]);
    }
    for (const [color, extra, dy] of [[dark, 1, 1], [mid, 0, 0], [light, -2, 0]]) {
      for (let i = 1; i <= n; i++) {
        const [x, y, size] = path[i], [a, b] = path[i - 1];
        const w = Math.max(1, size + extra), d = Math.floor(w / 2);
        if (extra < 0 && size < 3) continue;
        line(color, a - d, b - d + dy, x - d, y - d + dy, w);
      }
    }
    for (let i = 3; i < n; i++) {
      const [x, y] = path[i];
      if (Math.sin(i * .23) + Math.sin(i * .43) > .91) {
        line(shine, x - 1, y - 1, x, y - 1);
      }
    }
    if (stirred > .35) return;
    for (const [x, y] of [path[0], path[n]]) {
      const radius = 3;
      oval(dark, x, y + 1, radius + 1, radius);
      oval(mid, x, y, radius);
      oval(shine, x - 1, y - 1, 1, 0);
    }
  }

  function stream(ctx, from, to, colors, time, syrup) {
    const { line, box, oval } = brush(ctx);
    const [x,y] = from, [u,v] = to;
    const [shade, body, light, shine] = colors;
    const path = t => [x + (u - x) * t, y + (v - y) * (.28 * t + .72 * t * t)];
    const points = Array.from({ length: 19 }, (_, i) => path(i / 18));
    if (!syrup) {
      for (let i = 0; i < 46; i++) {
        const a = i * Math.PI / 23;
        const r = 9 + (time / 47 + (i % 3 ? 0 : 6)) % 12;
        box(i % 3 ? "#fff3c7af" : "#eeba78ac", u + Math.cos(a) * r, v + Math.sin(a) * r * .64, 2, 1);
      }
      for (let i = 0; i < 7; i++) {
        const f = (time / 530 + noise(i)) % 1;
        oval("#fff6dcce", u + (i % 2 ? -1 : 1) * (8 + f * 13), v - 8 * Math.sin(f * Math.PI) + i - 3, 1);
      }
    }
    oval(shade, u, v + 1, syrup ? 5 : 8, syrup ? 4 : 5);
    oval(body, u, v, syrup ? 4 : 6, 3);
    tubing(line, points, syrup ? [[5,shade,0],[3,body,0],[2,light,-1]]
      : [[7,shade,0],[5,body,0],[2,light,-1]]);
    for (let i = 0; i < 3; i++) {
      const t = (i / 3 + time / (syrup ? 670 : 320)) % 1;
      line(shine, ...path(t), ...path(Math.min(1, t + .11)), 1);
    }
  }

  function steamWisps(box, x, y, time) {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 19; j++) {
        const wave = Math.sin(j * .36 + time / 260 + i * 2);
        box(j < 10 ? "#fff3c9ad" : "#fff3c957", x - 16 + i * 7 + wave * 2, y - 11 - j - i * 3, 2, 1);
      }
    }
  }

  function pourIngredient(ctx, shift, value, time, running) {
    const { step, selection, cup } = shift;
    const hot = step === "water" && !cup.iced;
    const milk = step === "coldMilk";
    const syrup = step === "syrup";
    const tea = syrup && Coffee.menu[selection].bowl;
    const target = tea ? screenPoint(...teaTarget(value)) :
      syrup ? screenPoint(...drizzle(value)) : screenPoint(178 + 3 * Math.sin(time / 410), 110);
    const x = running ? syrup ? 194 + (target[0] - 234) * .52 : 198 : syrup ? 177 : hot ? 184 : 159;
    // Keep the raised end of the bottle inside the board on the first pass.
    const y = running ? syrup ? Math.max(77, target[1] - 25) : 71 : syrup ? 87 : hot ? 53 : 43;
    const colors = syrup ? syrups[selection] : milk ? ["#d6b087", "#ffe3b7", cream, white] :
      ["#5296a3cb", "#98dbe5e0", "#d6faf6", white];
    if (running) stream(ctx, [x,y], target, colors, time, syrup);
    if (tea) {
      tool(ctx, "tea"+running, x, y, running ? .46 : .06, 140, 88, 137, 24, b => teaBowl(b,running));
    } else if (syrup) {
      tool(ctx, selection + running, x, y, running ? .25 : .12, 168, 69, 165, 34, b => squeezeBottle(b, selection));
    } else if (hot) {
      tool(ctx, "kettle" + running, x, y, running ? .26 : 0, 186, 134, 179, 31, kettle);
      steamWisps(brush(ctx).box, x, y, time);
    } else {
      tool(ctx, step + running, x, y, running ? .48 : 0, 150, 130, 144, 15, b => glassJug(b, milk, running));
    }
  }

  function tongs({ line, oval, box }) {
    for (const side of [-1, 1]) {
      const p = [[12,36],[25,36 + 5 * side],[110,36 + 25 * side],[127,36 + 24 * side],
        [139,36 + 16 * side],[153,36 + 15 * side]];
      tubing(line, p, [[10,ink,0],[7,steel,0],[4,"#d6e1d9",-1],[2,white,-2]]);
      tubing(line, p.slice(1,3), [[16,ink,0],[12,walnut[1],0],[8,walnut[2],-1],[2,walnut[3],-3]]);
      for (const n of [0,1]) {
        oval(ink, 33 + n * 68, 36 + (7 + n * 16) * side, 3);
        oval(brass[3], 33 + n * 68, 35 + (7 + n * 16) * side, 2);
      }
      for (let x = 140; x < 154; x += 4) box(ink, x, 35 + side * 11, 2, 3);
    }
    for (const [r,c] of [[12,ink],[10,brass[1]],[8,brass[3]],[5,ink],[3,steel]]) oval(c, 13, 36, r);
  }
  const cubes = [[-32,-8,.31,13],[19,28,-.41,14],[8,-33,.16,12],[-16,20,-.21,10],[31,-8,.58,12],[-19,-36,-.55,9]];

  // Rasterize a convex facet in horizontal runs, including translucent ones
  // exactly once per pixel. All vertices share the brush's cup projection.
  function facet(box, color, points) {
    const ys = points.map(p => p[1]);
    const bottom = Math.max(...ys);
    for (let y = Math.min(...ys); y < bottom; y++) {
      let left = Infinity, right = -Infinity;
      for (let i = 0; i < points.length; i++) {
        const [x, v] = points[i], [u, w] = points[(i + 1) % points.length];
        if ((v <= y) === (w <= y)) continue;
        const edge = Math.round(x + (u - x) * (y + .5 - v) / (w - v));
        left = Math.min(left, edge);
        right = Math.max(right, edge);
      }
      if (right > left) box(color, left, y, right - left, 1);
    }
  }

  // The clear centre shows the drink underneath. A dark submerged edge, the
  // reflected window and trapped bubbles stay distinct at different angles.
  function iceCube({ box, line }, cx, cy, angle, size, milk, view = 1, submerged = false) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const depth = Math.round(size * (submerged ? 1.28 : .8 - view * .57));
    const point = (x, y) => [Math.round(cx + size * (c * x - s * y)),
      Math.round(cy + size * view * (s * x + c * y) - depth * .7)];
    const rim = [[-.88,-.62],[-.6,-.89],[.66,-.96],[.96,-.63],[.88,.62],[.53,.9],[-.7,.81],[-.99,.48]];
    const top = rim.map(([x, y]) => point(x, y));
    const low = top.map(([x, y]) => [x, y + depth]);
    const [shade, edge] = milk === undefined ? ["#45647277","#c5edee81"] :
      milk ? ["#754c3540","#eed8b82c"] : ["#2b141638","#ffa64b42"];
    for (let j = 3; j < 7; j++) {
      facet(box, j % 2 ? edge : shade, [top[j], top[j + 1], low[j + 1], low[j]]);
    }
    // Leave the centre unpainted: sauce, milk and the dark shot are visible
    // through the same cube. Only the beveled faces bend the light.
    facet(box, submerged ? "#fcefdc45" : "#e1f3f45c",
      [top[0], top[1], top[2], point(.12,-.66), point(-.79,.22), top[7]]);
    facet(box, milk ? "#87572c42" : "#ffd18644", [top[3], top[4], top[5], point(.59,.38)]);
    facet(box, "#f3eddc30", [top[6], point(-.12,.51), point(.47,.17), top[5]]);
    if (submerged) {
      facet(box, "#ffdaa72b", [top[6], top[5], low[6]]);
      facet(box, "#52251b3a", [top[4], low[4], low[5]]);
      line("#ffdfb978", ...top[7], ...top[0]);
      line("#ffdfb952", ...top[1], ...top[2]);
      line("#fff5dd82", ...top[7], ...low[7]);
      line("#fbd8a073", ...top[6], ...top[5]);
      line("#fbe7cc78", ...low[5], ...low[4]);
      line("#f8e2bf6a", ...low[6], ...low[5]);
      line("#fff7da97", ...top[0], ...top[1], 2);
      box("#fff2ceb9", top[5][0] - 2, top[5][1] + 2, 1, 3);
      box("#fce5b875", top[6][0] + 2, low[6][1] - 2, 4, 1);
      return;
    }
    line("#ebead7bd", ...top[0], ...top[1]);
    line("#f3eedcde", ...top[1], ...top[2]);
    line("#cee1e1d9", ...top[7], ...top[6]);
    line("#cee1e1a0", ...top[6], ...top[5]);
    if (size < 6) return;
    line("#fffff1eb", ...point(-.64,-.72), ...point(-.29,-.78), 2);
    line("#dbf6f1e0", ...point(-.79,-.38), ...point(-.87,.38));
    line("#afdae0d6", ...point(.73,-.58), ...point(.78,-.17));
    line("#f5efde8c", ...point(-.52,.14), ...point(-.23,-.28));
    line("#c4d9d999", ...top[6], ...low[6]);
    line("#f7e1bf88", ...top[4], ...low[4]);
    line("#fbe4bd73", ...low[6], ...low[5]);
    if (view < .7) {
      facet(box, "#fbf3dc54", [top[6], point(-.36,.75), low[6]]);
      line("#fff0d691", ...point(-.56,-.62), ...point(-.07,-.7));
    }
    line("#d9ebeb9b", ...point(.11,.75), ...point(.41,.8));
    box("#fff6dbcc", ...point(.42,-.44), 2, 1);
    box("#f1ecddbd", ...point(-.14,.46), 1, 1);
    box("#ead6aeab", ...point(.57,.27), 1, 2);
    box("#ffeed8b0", low[6][0] + 2, low[6][1] - 2, 2, 1);
  }
  function addIce(ctx, value, running) {
    const amount = value * Coffee.meters.ice.max;
    const next = cubes[Math.floor(amount)];
    const phase = amount % 1;
    const x = running ? 190 + Math.round(6 * Math.sin(phase * Math.PI)) : 169;
    const y = running ? 75 : 99;
    if (next && (running || !value)) {
      const [dx,dy,angle,size] = next;
      const [u,v] = screenPoint(180 + dx, 110 + dy);
      const f = running ? Math.max(0, (phase - .37) / .63) : 0;
      iceCube(brush(ctx), x + (u - x) * f, y + (v - y) * f * f, .23 + (angle - .23) * f, 12 + (size * prep.sx - 12) * f);
    }
    tool(ctx, "tongs", x, y, .23, 161, 73, 147, 36, tongs);
  }

  function blendCoffee({ oval, line, box }, amount, milk, time) {
    const size = Math.round(64 * Math.min(1, Math.sqrt(amount * 1.5)));
    const color = milk ? ["#b57443", "#cd9360", "#dcaa7b", "#e3bf94"]
      : ["#502a20", "#563021", "#5e3222", "#6b3c27"];
    oval(color[Math.min(3, Math.floor(amount * 4))], 180, 110, size);
    // Raised crema moves out to the rim. Milk leaves lighter streaks in the centre.
    for (let i = 0; i < 5; i++) {
      let prev;
      const tint = milk ? (i % 2 ? "#e6c39d" : "#f3daba") : (i % 2 ? "#99572d" : "#794625");
      for (let j = 0; j <= 48; j++) {
        const f = j / 48;
        const a = i * 2.4 + f * (1.6 + noise(i) * 2) + amount * 3 + time / 2200;
        const start = milk ? .07 + .05 * i : .4 + .12 * i;
        const r = size * (start + (.96 - start) * f) + Math.sin(3 * a) * 1.6;
        const x = 179 + Math.cos(a) * r, y = 110 + Math.sin(a) * r;
        if (prev) {
          const w = Math.round(1 + (milk ? 4 : 2) * Math.sin(Math.PI * f) * (.55 + .45 * Math.cos(a * 3)));
          line(tint, ...prev, x, y, w);
        }
        prev = [x, y];
      }
    }
    for (let i = 0; i < 60; i++) {
      const a = i * 2.4 + amount * 3;
      const d = size * (.76 + .21 * noise(i));
      const x = 180 + Math.cos(a) * d, y = 110 + Math.sin(a) * d;
      if (i % 6 === 0) oval(milk ? cream : "#bc7235", x, y, 2);
      box(milk ? white : "#efae67", x, y - 1, 1, 1);
    }
  }

  function stirAngle({ x, y }) {
    const dx = x - prep.x, dy = y - prep.y;
    const r = Math.hypot(dx, dy);
    return r < 9 || r > 89 ? null : Math.atan2(dy, dx);
  }

  function stirSauce(b, kind, amount, progress, tip) {
    const { box, oval, line } = b;
    const angle = tip?.angle ?? (progress * Coffee.meters.stir.max * 2 * Math.PI - .75);
    // Blend the trail into the espresso before the ice or milk arrives.
    const color = dissolve("#7b391e",stirredShots[kind] || "#7b391e",progress);
    if (progress) oval(color, 180, 110, 59);
    if (progress < .96) syrupRibbon(b, kind, amount, progress);
    if (progress >= 1) return;
    for (let i = 0; progress && i < 5; i++) {
      for (let j = 0; j < 70; j++) {
        const a = angle - .034 * j + i * 1.9;
        const d = 21 + i * 8 - j * .13;
        box(i % 2 ? "#eba05299" : "#72331f70", 180 + Math.cos(a) * d, 110 + Math.sin(a) * d, j < 36 ? 2 : 1, 1);
      }
    }
    const x = 180 + Math.cos(angle) * 40, y = 110 + Math.sin(angle) * 40;
    oval("#3c1916a1", x, y + 4, 14, 11);
    oval("#eed0a2", x, y, 13, 10);
    oval("#685048", x, y, 11, 9);
    oval(color, x - 1, y + 1, 10, 8);
    oval("#e5a35a", x - 4, y - 2, 4, 2);
    const handle = [[x + 6,y - 5],[x + 22,y - 18],[x + 78,y - 53],[x + 95,y - 62]];
    tubing(line, handle, [[9,ink,0],[7,silver[1],0],[4,silver[2],-1],[1,silver[3],-2]]);
    const [u,v] = handle[3];
    for (const [r,c] of [[8,ink],[6,silver[2]],[4,"#af773c"],[2,"#edd596"]]) oval(c, u, v, r);
  }

  function mixInCup(ctx, shift, value, time, running, tip) {
    const { cup, step, selection } = shift;
    const working = ["water", "syrup", "stir", "coldMilk", "ice"].includes(step);
    const pose = working ? prep : null;
    if (!running) time = 0;
    const surface = brush(ctx, pose);
    const { oval } = surface;
    if (working) {
      stamp(ctx, (cup.iced ? "tumbler" : "saucer") + cup.color, 0, 0, () => ({
        left: 0, top: 0, width: 360, height: 220,
        paint: c => teacup(c, cup.color, { water: 0, iced: cup.iced }, prep)
      }));
    } else teacup(ctx, cup.color, cup);
    const milk = step === "coldMilk" ? value : cup.milk / Coffee.meters.coldMilk.max;
    const water = step === "water" ? value : cup.water / Coffee.meters.water.max;
    const syrup = (cup.syrup || 0) / Coffee.meters.syrup.max;
    if (step === "stir") return stirSauce(surface, cup.flavor, syrup, value, tip);
    if (syrup && !Coffee.menu[cup.flavor]?.bowl) stirSauce(surface, cup.flavor, syrup, 1);
    if (water || milk) blendCoffee(surface, milk || water, !!milk, time);
    if (step === "syrup") {
      if (Coffee.menu[selection].bowl) matchaBloom(surface,value);
      else syrupRibbon(surface,selection,value);
    } else if (syrup && Coffee.menu[cup.flavor]?.bowl) matchaBloom(surface,syrup);
    const count = step === "ice" ? Math.floor(value * Coffee.meters.ice.max) : cup.ice;
    for (let i = 0; i < count; i++) {
      const [dx, dy, angle, size] = cubes[i];
      const y = 110 + dy + (running ? Math.round(2 * Math.sin(time / 230 + i)) : 0);
      iceCube(surface, 180 + dx, y, angle, size, !!milk);
    }
    if (step === "ice") addIce(ctx, value, running);
    else if (working) pourIngredient(ctx, shift, value, time, running);
  }

  // Mouth radius, height, taper, belly and number of flutes. The shelf slot
  // stays stable when changing temperature or reopening an old recipe.
  const tumblers = [
    [53,119,.16,0,12], [50,127,.04,0,0], [48,118,.12,7,0],
    [55,111,.22,2,14], [48,129,.02,0,10], [54,116,.09,3,0],
    [49,120,.05,6,12], [53,113,.24,5,0], [49,108,.04,8,0],
    [52,125,.22,0,10], [56,116,.21,2,0], [47,130,.07,2,14]
  ];

  // Read the coffee through the glass. The bands are curved around the front
  // wall, with pockets of darker espresso descending through the fresh milk.
  const coldLayers = {
    espresso: ["#401f15","#54291b","#66321b","#793e1d","#8f5127","#a25c29","#d59953"],
    americano: ["#432116","#562416","#622f1b","#733419","#87451d","#a15a24","#bb722e"],
    mocha: ["#563127","#73402e","#86503a","#a4664a","#bf8260","#d79f7b","#eabf96"],
    caramel: ["#74401e","#925128","#ac662f","#c88246","#dc9f62","#e8bb86","#f5ddb2"],
    latte: ["#65331f","#874323","#a96239","#c48150","#dfa673","#f0c99a","#f5dfbc"],
    cappuccino: ["#6a3821","#834924","#a45b34","#bc7542","#cc8c58","#e9af74","#edcc9d"],
    vanilla: ["#7f4a29","#a06037","#b97646","#d4945b","#e7b982","#f1d3a2","#fae6c2"]
  };

  function throughGlass(b, brew, x, y, r, lip, bottom, widthAt, small) {
    const { box, oval } = b;
    const kind = Coffee.kindOf(brew);
    const colors = coldLayers[kind];
    const base = Math.round(bottom - lip * .34);
    const span = base - y;
    const foot = widthAt(base);
    oval(colors[brew.milk ? 6 : 3] + "e6", x, base, foot, Math.round(lip * .58));
    for (let v = y; v <= base; v++) {
      const width = widthAt(v);
      let start = -width, last;
      for (let i = -width; i <= width + 1; i++) {
        const f = i / width, arc = Math.sqrt(Math.max(0, 1 - f * f));
        const t = (v - y - lip * arc) / Math.max(1, span - lip);
        // Curled tongues of milk, displaced sideways as they sink.
        const u = f * 5 + 1.2 * Math.sin(t * 7 + f * 4) + t * 2;
        const swirl = (.105 * Math.sin(u) + .045 * Math.sin(u * 2.7 + t * 8) +
          .022 * Math.sin(f * 24 + t * 14)) * (1 - t);
        let depth = brew.milk ? t + swirl + .19 * Math.sin(f * 6 + t * 2) ** 8 * (1 - t) :
          .2 + t * .46 + swirl * .38;
        if (brew.milk && kind !== "mocha") depth += .10;
        const shade = Math.max(0, Math.min(6, Math.floor(depth * 7)));
        const head = kind === "cappuccino" ? .15 + .09 * brew.foam / 100 : .022;
        const c = t < head + .014 * Math.sin(i * .27) ?
          (kind === "cappuccino" ? "#f5e4c8" : brew.milk ? "#d6985d" : "#af692f") :
          colors[shade] + (brew.milk ? "f4" : "dc");
        if (last !== c || i > width) {
          if (last) box(last, x + start, v, i - start, 1);
          start = i;
          last = c;
        }
      }
    }
    if (small) {
      oval(colors[0], x, y, r, lip);
      oval(colors[4], x, y, r - 1, lip - 1);
    } else drinkSurface(b, brew, x, y, r, lip);
  }

  function glass(ctx, brew, x, bottom, scale, extraction, creamArt) {
    const b = brush(ctx);
    const { box, line, oval } = b;
    const [radius, height, taper, belly, flutes] = tumblers[brew.color];
    const cup = cups[brew.color], [dark, mid, light, shine] = cup.glaze;
    const small = scale < 1, machine = extraction !== undefined;
    const menu = small && !machine && brew.iced;
    const short = (!small || menu) && !brew.water && !brew.milk;
    const r = Math.round((radius + (small ? 0 : 4)) * scale);
    const lip = Math.round(r * .31);
    const tall = Math.round((short ? 85 : Math.min(height, brew.topping ? 109 : 132)) * scale);
    const y = bottom - tall;
    const edge = small ? 1 : 3, inset = small ? 2 : 5;
    const widthAt = v => {
      const t = Math.min(1, Math.max(0, (v - y) / tall));
      return Math.round(r * (1 - taper * t) + belly * scale * Math.sin(Math.PI * t));
    };
    const foot = widthAt(bottom), footLip = Math.round(lip * .72);
    const pad = Math.round(r * 1.31);
    if (!machine) {
      oval("#3216086a", x + edge * 2, bottom + edge * 2, pad, lip + edge);
      oval(dark, x, bottom + edge, pad, lip + edge);
      oval(mid, x, bottom, pad, lip + edge);
      oval(light, x, bottom - 1, pad - edge, lip + edge - 1);
      oval(mid, x, bottom, pad - 2 * edge, lip - 1);
      for (let i = 0; i < 46; i++) {
        const a = (i + .5) * Math.PI / 23;
        box(shine, x + (pad - edge * 1.6) * Math.cos(a), bottom + lip * Math.sin(a), edge, 1);
      }
    }
    // The back wall, empty centre, and solid foot are separate layers. Never
    // paint an opaque fill in the headspace or an empty tumbler on the shelf.
    oval("#2919106e", x + edge, bottom + edge, foot + edge, footLip);
    oval("#97adae75", x, bottom, foot, footLip);
    oval("#d5e1d6ab", x, bottom - edge, foot - 1, footLip);
    oval("#573c3075", x, bottom - edge, foot - edge, footLip - 1);
    oval("#ecede459", x, bottom - edge * 2, foot - 2 * edge, footLip - 2);
    for (let j = 0; j <= tall; j++) {
      const w = widthAt(y + j);
      box("#a6cbd523", x - w, y + j, 2 * w + 1, 1);
    }
    oval("#d7e6df21", x, y, r, lip);
    for (let i = 0; i <= 4 * r; i++) {
      const a = Math.PI * i / (4 * r);
      const u = x + Math.cos(a) * r, v = y - lip * Math.sin(a);
      box("#3d211960", u, v - 1, 1, 1);
      box(i < r && i > .3 * r ? "#fffbebd7" : "#d7e9e6a7", u, v, 1, edge);
    }
    const fill = machine ? (extraction > 0 ? .12 + extraction * .24 : 0) : small && !menu ? 0 : 1;
    const level = y + Math.round(tall * (1 - fill)) + (small ? 0 : 6);
    const inside = v => widthAt(v) - inset;
    const surface = inside(level);
    const depth = Math.max(2, lip - (small ? 1 : 2));
    if (fill) throughGlass(b, brew, x, level, surface, depth, bottom, inside, small);
    if (menu) {
      line(ink, x + 4, y, x + 10, y - 12, 3);
      line("#edc595", x + 4, y, x + 10, y - 12, 2);
      for (const [dx, dy, angle] of [[-5,0,-.38],[4,7,.23],[-3,12,.62]]) {
        iceCube(b, x + dx, y + dy, angle, 4, !!brew.milk, .71);
      }
    } else if (!small) {
      const u = x + Math.round(surface * .56), v = level - Math.round(depth * .29);
      const end = Math.min(48, v - 7);
      oval("#49221880", u, v + 1, 5, 2);
      const straw = [[u,v],[u + Math.round(end * .39),v - end]];
      tubing(line, straw, [[6,"#71452e",0],[5,"#bd8b62",0],[3,"#e4c593",-1],[1,"#fce6be",-2]]);
      oval("#e9c99c", ...straw[1], 3, 1);
      oval("#63412e", ...straw[1], 2, 0);
    }
    // A broad window on the left, a narrow counter-light on the right and
    // cut facets near the foot. The liquid and the wood show between them.
    for (let j = 0; j <= tall; j++) {
      const v = y + j, w = widthAt(v), t = j / tall;
      for (const d of [-1,1]) {
        const a = x + d * w;
        box("#39221ab3", a, v, 1, 1);
        box(d < 0 ? "#c7dbd9c4" : "#b9ced08c", d < 0 ? a + 1 : a - edge, v, edge, 1);
        if (small) continue;
        box("#d4e4df6e", d < 0 ? a + 4 : a - 6, v, 3, 1);
        box("#42261d49", d < 0 ? a + 7 : a - 9, v, 3, 1);
      }
      const window = x - Math.round(w * .73);
      if (t > .11 && t < .92) {
        box("#fff4dd36", window - edge, v, edge * 3, 1);
        box("#e2edef51", x + w - 4 * edge, v, edge, 1);
        if (t < .35 || t > .72) box("#fff9e8a1", window, v, edge, 1);
        if (t > .54 && t < .81) box("#fff9edd4", x + w - edge, v, 1, 1);
      }
      if (flutes && t >= .3 && t <= .94) {
        for (let i = 1; i < flutes; i++) {
          const f = Math.cos(i * Math.PI / flutes);
          if (Math.abs(f) > .9 || t < .36 + .07 * (i % 2)) continue;
          box("#4c342c2e", x + f * (w - inset), v, edge, 1);
          box("#fff7e745", x + f * (w - inset) + edge, v, 1, 1);
        }
      }
    }
    // Broken reflections around the rolled rim and the foot.
    for (let i = 0; i < Math.PI; i += 1 / (r * 1.2)) {
      const f = Math.cos(i), s = Math.sin(i);
      const gloss = f < -.38 || (f > .21 && f < .76);
      box("#63473598", x + f * r, y + s * lip + edge, 1, 1);
      box(gloss ? "#fff7e7ce" : "#cee2de8c", x + f * r, y + s * lip, 1, edge);
      box(gloss ? "#fff9e9ba" : "#bdd5d49b", x + f * foot, bottom + s * footLip - 1, 1, edge);
    }
    if (!fill && !machine) {
      // Coloured glass gathers along the curved edges, leaving a clear
      // window through the middle. A matching enamel seal sits below it.
      for (let j = lip; j < tall - footLip; j++) {
        const w = widthAt(y + j);
        const v = y + j;
        box(shine + "42", x - w + 2, v, 3, 1);
        box(light + "46", x + w - 4, v, 3, 1);
        if (j < tall * .38 || j > tall * .73) box("#fff8ddaf", x - w + 3, v, 1, 1);
        if (j > tall * .68) box("#ffe6bb54", x + w - 4, v, 1, 1);
      }
      for (let u = 1 - r; u < r; u++) {
        const v = y + Math.round(lip * Math.sqrt(1 - (u / r) ** 2));
        box(mid + "aa", x + u, v + 2, 1, 1);
        box(shine, x + u, v + 1, 1, 1);
      }
      const seal = y + Math.round(tall * .63);
      const size = tall >= 42 ? 2 : 1;
      print((_, u, v, w, h) => box(dark + "cb", u, v + 1, w, h), x, seal, cup.motif, size);
      print(box, x, seal, cup.motif, size);
      for (const side of [-1, 1]) {
        const u = x + side * (widthAt(seal) - 6), v = seal - 9 * side;
        box("#fff3cbe3", u - 1, v, 3, 1);
        box("#fff3cbe3", u, v - 2, 1, 5);
      }
    } else if (!fill) {
      print(box, x, y + Math.round(tall * .49), cup.motif, 1);
    } else if (!small) {
      print((c,u,v,w,h) => {
        box("#532b1c40", u, v + 1, w, h);
        box("#fffbdf99", u, v, w, h);
      }, x, bottom - 16, cup.motif, 1);
      for (let i = 0; i < 29; i++) {
        const v = level + tall * (.17 + .68 * noise(i));
        const u = x + (i % 2 ? -1 : 1) * (.35 + noise(i + 52) * .48) * widthAt(v);
        const w = i % 8 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        if (w) {
          oval("#5c341e69", u, v + 1, w, w + 1);
          oval("#f4fcf64f", u, v, w);
        }
        box("#fffce6bc", u - w / 2, v - w, 1, 1);
      }
      if (brew.topping) whippedCream(ctx, b, creamArt, brew.topping, x, level, surface, depth);
    }
    return level;
  }

  // The dark lip under the rim and the broken crema catch the light in
  // different places. Keep the middle clear for the sauce and floating ice.
  const finishes = {
    ginger: ["#984927", "#c16d2f", "#db9555", "#efbb80"],
    mint: ["#4c241c", "#794632", "#ab7151", "#cf9569"],
    americano: ["#814329", "#ac6a39", "#673420", "#47251b"],
    espresso: ["#8b4924", "#ce894b", "#a65c2b", "#763719"],
    mocha: ["#603423", "#995c3e", "#b87953", "#9b6046"],
    vanilla: ["#a86438", "#c98c54", "#dfb17c", "#eed0a3"],
    caramel: ["#874322", "#bb7541", "#d99b5d", "#e9bb87"],
    latte: ["#914d2a", "#bc7748", "#d69b69", "#dfac80"],
    cappuccino: ["#b37c50", "#deb27f", "#efd2ad", "#f9e9cf"]
  };
  function drinkSurface(b, brew, x, y, r, h) {
    const { oval, box } = b;
    const kind = Coffee.kindOf(brew), foam = kind === "cappuccino";
    const shades = winterMilk[kind];
    const [edge, crema, body, core] = shades ? [shades[1],shades[6],shades[4],shades[5]] : finishes[kind];
    oval(edge, x, y, r, h);
    oval(crema, x, y + 1, r - 1, h - 1);
    oval(body, x + 1, y, r - 4, h - 2);
    oval(core, x + 2, y, r - 7, h - 3);

    // Uneven crescents of oil and milk, with small clusters of bubbles
    // attached to the meniscus. Use the same pattern in the recipe book.
    for (let i = 0; i < 8; i++) {
      const a = [2.05,2.33,2.48,3.87,4.4,5.62,6.05,.02][i] + (brew.shot - 36) * .02;
      const sweep = .31 + noise(i + 3) * 1.1;
      const col = i % 2 ? body : brew.milk ? "#f6dbb14b" : "#cc884032";
      for (let k = 0; k < 45; k++) {
        const t = k / 45, angle = a + t * sweep;
        const d = .85 - (.12 + noise(i) * .17) * t + .04 * Math.sin(4 * angle);
        const w = Math.round((1 + 2 * noise(i)) * Math.sin(t * Math.PI));
        oval(col, x + r * d * Math.cos(angle), y + h * d * Math.sin(angle), w, Math.round(w * h / r));
      }
    }
    if (!brew.milk) {
      for (const [u,v,w] of [[-.40,-.41,.18],[-.58,-.27,.085],[-.27,-.53,.06],[.55,.38,.12]]) {
        oval("#ffe3b250", x + r * u, y + h * v, Math.round(w * r), w > .13 ? 1 : 0);
      }
    }
    for (let i = 0; i < 130; i++) {
      const a = i * 2.4;
      const d = .93 - noise(i) * (.13 + .16 * Math.cos(a * 3) ** 2);
      const u = x + Math.cos(a) * r * d, v = y + Math.sin(a) * h * d;
      const size = i % 11 === 0 ? 2 : i % 4 === 0 ? 1 : 0;
      if (size) oval(foam ? "#daaf84" : brew.milk ? "#f3d8b4" : "#ba7843", u, v, size, size - 1);
      box(i % 3 ? "#ffefcf9e" : "#582e2070", u, v - (size > 1 ? 1 : 0), 1, 1);
    }
    if (shades) {
      // Fine flecks of fruit or tea around the outer milk ring.
      for (let i=0;i<50;i++) {
        const a = i*2.4, d = .52 + noise(42+i)*.33;
        oval(shades[i%3 ? 2 : 11],x+Math.cos(a)*r*d,y+Math.sin(a)*h*d,i%3 ? 1 : 2,0);
      }
    }
    if (!brew.iced) return;
    // Count each piece once, including the cubes visible through the wall.
    const floating = [
      [-.43,.05,-.32,.29], [.29,2.14,.39,.34], [.12,-.27,.48,.24],
      [-.37,2.56,-.46,.31], [.28,.34,-.24,.22], [.02,3.61,.24,.26]
    ];
    for (const i of [2,0,4,5,1,3]) {
      if (i >= brew.ice) continue;
      const [dx, dy, angle, size] = floating[i];
      const under = dy > 1;
      const v = y + h * dy - (under ? 0 : 2);
      iceCube(b, x + r * dx, v, angle, Math.round(size * r), !!brew.milk, under ? .69 : .5, under);
    }
  }

  // Isolated star-tip swirls on a transparent sheet. Register the bottom of
  // the folds against the liquid, leaving the rolled rim and the straw visible.
  const rosettes = { cream: [36, 645], caramel: [764, 640], cocoa: [1484, 652] };
  function whippedCream(ctx, b, art, topping, x, y, r, h) {
    if (!art?.naturalWidth || !Object.hasOwn(rosettes, topping)) return;
    const [left, width] = rosettes[topping];
    const radius = Math.round(r * .95);
    const height = Math.round(2 * radius * 422 / width);
    const base = y + h - 1;
    // The PNG ends in scalloped folds. Seat them in a layer of soft cream
    // following the liquid ellipse, with only a one-pixel coffee meniscus.
    const foam = topping === "cocoa" ? "#ead1b2" : "#f9e2c5";
    const shade = topping === "cocoa" ? "#bd8c6b" : "#d9ad86";
    b.oval(shade, x, y, radius, h - 1);
    b.oval(foam, x, y - 1, radius - 1, h - 1);
    b.oval("#fff2d9", x - 2, y - 2, radius - 4, h - 2);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(art, left, 157, width, 422, x - radius, base - height, 2 * radius, height);
  }

  // The journal crops the 360 × 220 workbench to x 64..307, y 2..217.
  function finishedDrink(ctx, brew, creamArt, cupArt) {
    if (brew.iced) return glass(ctx, brew, 180, 188, 1, undefined, creamArt);
    const b = brush(ctx);
    const short = !brew.milk && !brew.water;
    const paper = cups[brew.color].shape === "paper";
    const height = brew.topping ? 146 : 161;
    const { x, y, r, h } = hotCup(ctx, cupArt, brew.color, 180, 204, short && !paper ? 166 : 210, height);
    drinkSurface(b, brew, x, y, r, h);
    if (brew.topping) {
      whippedCream(ctx, b, creamArt, brew.topping, x, y, r, h);
    } else {
      for (const d of [-1, 0, 1]) {
        for (let i = 0; i < 34; i++) {
          const u = x + d * 17 + 4 * Math.sin(i * .21 + d * 2);
          b.box(i < 21 ? "#fff0d477" : "#fff0d445", u, y - h - i - 3 + 6 * Math.abs(d), 3 - Math.floor(i / 12), 1);
        }
      }
    }
  }

  function draw(ctx, shift, art, value, time, running, tip, hint, creamArt, cupArt) {
    ctx.clearRect(0, 0, 360, 220);
    const step = shift.step;
    if (step === "grind" || step === "tamp") {
      filter(ctx, step === "tamp", value, time, running);
    } else if (step === "extract") machine(ctx, value, running, time, shift.cup, cupArt);
    else if (step === "steam") milk(ctx, value, time, running);
    else if (step === "review" && !shift.verdict) finishedDrink(ctx, shift.cup, creamArt, cupArt);
    else if (step === "art" || shift.verdict) latte(ctx, shift, art, time, tip, hint);
    else mixInCup(ctx, shift, value, time, running, tip);
  }
  return { person, sittingFrame, manager, sidePour, latteShades, draw, drawCup, drawDrink, teacup, center, liquidPoint, stirAngle };
})();
