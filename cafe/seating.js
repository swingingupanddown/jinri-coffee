"use strict";

// Measure furniture in the 1672 × 941 room illustration. The sitting point is
// the hip at the cushion, not the feet or the middle of the character's canvas.
const CafeSeating = (() => {
  const width = 1672, height = 941;
  // The bench and the facing chair share the middle table. Each setting
  // specifies the plate centre, scale and optional narrow-screen offsets
  // in room coordinates, leaving space for the other plate and the props.
  // For a lamp or stack of books beside an arm, armSpace runs from the
  // clear side of the prop to the last supported hip position on the seat.
  const rooms = {
    oat: {
      seat: [530, 492], dish: [431, 453, 0.92, -16],
      edge: [[382,464],[423,464],[423,427],[445,427],[465,429],[484,432],[499,436],[511,440],[518,445],[523,451],
        [523,461],[518,468],[508,474],[489,481],[466,485],[440,486],[423,486],[390,484],[382,483]],
      // The stool is closer to the viewer than the seated guest's shoes.
      front: [[390, 530], [415, 530], [438, 534], [449, 541], [451, 555],
        [447, 561], [454, 603], [412, 603], [389, 566]]
    },
    rain: {
      seat: [543, 453], dish: [485, 420, 0.74, 0, 4],
      edge: [[368,424],[400,424],[400,394],[430,393],[480,395],[498,399],[510,403],[518,409],[522,414],[522,429],
        [514,435],[500,442],[478,447],[456,450],[430,450],[395,448],[368,442]],
      // The empty chair's spindles meet the underside of the table.
      // Trace the gaps as well, so the legs remain visible between them.
      front: [[386,502],[390,497],[381,445],[386,446],[397,495],
        [404,493],[397,448.2],[403,448.5],[410,492],[415,491],
        [412,449],[417,449.3],[420,490],[424,490],[424,449.7],[431,450],
        [432,490],[444,490],[447,462],[445,455],[443,450],[455,450],
        [458,460],[454,490],[471,493],[481,497],[485,502],[487,514],
        [484,520],[490,579],[483,579],[477,525],[453,534],[413,536],[386,529]]
    },
    jazz: {
      seat: [503, 501], dish: [393, 453, 0.75], armSpace: [435, 545],
      edge: [[395,461],[402,461],[402,424],[460,426],[484,430],[503,434],[512,442],[509,457],
        [498,465],[475,471],[447,474],[402,474],[395,473]],
      // This chair faces away. Its upholstered back and near leg cover the sitter.
      front: [[497, 507], [501, 479], [506, 465], [511, 457], [519, 450],
        [532, 444], [536, 436], [545, 430], [557, 425], [568, 425],
        [575, 428], [580, 434], [581, 445], [570, 501], [566, 507],
        [553, 514], [531, 520], [516, 520], [509, 518], [509, 549],
        [518, 626], [511, 627], [496, 549]]
    }
  };
  // The bench faces right. The small table by the far window has no diner.
  const windowSeats = {
    oat: {
      seat: [354, 423], dish: [382, 448, 0.79, -13],
      edge: [[342,449],[358,438],[382,432],[410,428],[426,427],[445,427],[461,429],[492,432],[507,439],[505,479],[352,479]]
    },
    rain: {
      seat: [365, 412], dish: [378, 413, 0.7],
      edge: [[343,415],[375,397],[400,393],[400,389],[436,384],[465,390],[467,397],[497,404],[497,465],[343,465]]
    },
    jazz: {
      seat: [354, 404], dish: [355, 444, 0.7],
      edge: [[329,440],[369,428],[417,423],[417,402],[405,401],[387,396],[391,386],[404,378],[419,374],
        [431,375],[445,382],[453,391],[455,397],[435,402],[425,402],[425,423],[478,427],[494,439],[482,476],[335,473]]
    }
  };
  const nearSeats = {
    oat: {
      seat: [294, 701], dish: [170, 639, 1, -18],
      front: [[155,590],[197,591],[226,594],[253,600],[278,609],[288,618],[294,628],[294,646],[287,658],[263,673],[220,685],[155,687]]
    },
    rain: {
      seat: [300, 695], dish: [205, 647, 0.78, -8, 4], armSpace: [214, 328],
      front: [[162,582],[225,586],[252,593],[270,603],[279,615],[279,630],[268,648],[237,663],[204,673],[162,673]]
    },
    jazz: {
      seat: [309, 687], dish: [206, 634, 0.85, -23, 1], armSpace: [208, 338],
      front: [[172,584],[244,586],[273,591],[294,599],[306,607],[312,616],[311,628],[299,639],[271,652],[234,659],[172,661]]
    }
  };
  // Keep chairs fixed while the queue changes. Only successful deliveries
  // take a seat, and a returning guest leaves their previous chair first.
  class DiningRoom {
    constructor(random = Math.random) {
      this.seated = [];
      this.random = random;
    }
    leave(person) {
      this.seated = this.seated.filter(diner => diner.person !== person);
    }
    next() {
      return [0, 1, 2].find(index => !this.seated.some(d => d.index === index)) ?? null;
    }
    advance(ms) {
      for (const diner of this.seated) {
        if (diner.satAt !== undefined) diner.remaining -= ms;
      }
    }
    soonest(diners) {
      return diners.reduce((first, d) => !first || d.remaining < first.remaining ? d : first, null);
    }
    due(speaking) {
      return this.soonest(this.seated.filter(d => d.person !== speaking && d.remaining <= 0));
    }
    leavingFor(person) {
      const repeat = this.seated.find(d => d.person === person);
      if (repeat || this.next() !== null) return repeat ?? null;
      // At capacity let the most nearly finished customer leave. Give the
      // person who just sat down at least one turn to enjoy their drink.
      return this.soonest(this.seated.slice(0, -1));
    }
    sit(person, { color, iced }, pastry, preferred) {
      const current = this.seated.find(d => d.person === person);
      const index = [0, 1, 2].includes(preferred) ? preferred : current?.index ?? this.next();
      // A full table must be vacated explicitly, even on a repeated click.
      if (index === null || this.seated.some(d => d.index === index && d !== current)) return null;
      if (current) this.leave(person);
      const remaining = person === -1 ? Infinity : 28000 + this.random() * 48000 + (pastry ? 12000 : 0);
      this.seated.push({ index, person, color, iced, pastry, remaining });
      return index;
    }
  }

  // The plates sit at different offsets inside their transparent sprite cells.
  // Anchor the centre of each plate's base so changing the food never moves it.
  const dishes = {
    sandwich: { size: 54, cx: .512, cy: .697 },
    pudding: { size: 46, cx: .482, cy: .697 },
    cake: { size: 49, cx: .511, cy: .603 },
    cookies: { size: 46, cx: .484, cy: .603 },
    croissant: { size: 50, cx: .512, cy: .697 },
    tart: { size: 45, cx: .482, cy: .697 },
    roll: { size: 48, cx: .511, cy: .603 },
    pretzel: { size: 48, cx: .484, cy: .603 }
  };
  const doors = { oat: [811, 380], rain: [811, 346], jazz: [811, 365] };
  // When using the window bench, walk behind the middle table and chair.
  // The backdrop includes its own tables, books or lamp. Keep them in front
  // until the walker reaches the open aisle.
  const crossing = {
    oat: [[333,460],[343,445],[367,434],[399,428],[426,427],[445,427],[459,428],
      [505,434],[515,434],[513,397],[523,389],[562,389],[585,400],[566,497],[333,497]],
    rain: [[330,435],[343,410],[372,399],[404,393],[410,388],[436,384],[466,390],[467,396],
      [498,402],[520,412],[544,409],[546,367],[559,352],[579,350],[594,358],[601,373],[589,486],[330,486]],
    jazz: [[310,453],[323,439],[346,431],[388,424],[416,423],[416,401],[390,399],[386,392],[399,379],
      [418,374],[437,377],[456,392],[452,399],[426,402],[426,422],[476,428],[514,443],[539,438],
      [565,425],[581,430],[581,448],[564,486],[310,486]]
  };
  const polygon = points => "polygon(evenodd, " + points.map(([x, y]) =>
    (x / width * 100).toFixed(4) + "% " + (y / height * 100).toFixed(4) + "%").join(",") + ")";

  // Route in the room's pixel coordinates. Parameterize by distance so a
  // short corner and a long stretch of floor have the same walking speed.
  const bar = { x: .555, y: .707 };
  // Round each turn inside its two adjacent aisle segments. Measure the
  // resulting path by distance, so a bend doesn't change the walking speed.
  function roundCorners(stops) {
    const path = [stops[0]];
    for (let i = 1; i < stops.length - 1; i++) {
      const [x, y] = stops[i];
      function offset([u, v]) {
        const fraction = Math.min(.35, 30 / Math.hypot(u - x, v - y));
        return [(u - x) * fraction, (v - y) * fraction];
      }
      const [a, b] = offset(stops[i - 1]), [c, d] = offset(stops[i + 1]);
      for (let j = 0; j <= 8; j++) {
        const t = j / 8, p = (1 - t) ** 2, q = t * t;
        path.push([x + a * p + c * q, y + b * p + d * q]);
      }
    }
    path.push(stops.at(-1));
    return path;
  }

  function route(style, index, leaving, counterX, barista = false) {
    const counter = [counterX * width, .584 * height];
    const exit = doors[style];
    // Pass to the left of someone ordering, then turn behind them.
    const passing = leaving && !barista && index !== -1;
    const aisle = counter[0] - 104;
    const toAisle = index === -1 ? [counter] : (() => {
      const { approachX, approachY } = layout(style, index);
      const foot = [approachX * width, approachY * height];
      // Keep the walker's feet at floor height behind the middle table
      // until they clear the chair, including when the table is empty.
      if (index === 1) return [foot, [500, 478], [574, 459], [652, 428]];
      if (passing && index === 2) return [foot, [518, 754], [aisle, 673], [aisle, 537]];
      if (passing) return [foot, [aisle, 537]];
      if (index === 2) return [foot, [518, 754], [629, 691], [690, 609]];
      return [foot, [646, 551]];
    })();
    const stops = barista ? [...toAisle, [bar.x * width, bar.y * height]]
      : passing ? [...toAisle, ...(index === 1 ? [] : [[aisle + 19, 450]]), [686, 408], exit]
      : leaving ? [...toAisle, [724, 450], exit] : [...toAisle, counter];
    const points = roundCorners(stops);
    if (!leaving) points.reverse();
    let distance = 0;
    const lengths = points.map(([x, y], i) => {
      if (i) distance += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
      return distance;
    });
    const duration = Math.round(distance * 3.2);
    function position(t) {
      const d = Math.max(0, Math.min(t, 1)) * distance;
      const i = lengths.findIndex((total, i) => i > 0 && total >= d);
      const f = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
      const [x, y] = points[i - 1], [u, v] = points[i];
      // Keep the same facing while walking straight up the aisle.
      return { x: (x + (u - x) * f) / width, y: (y + (v - y) * f) / height, right: u === x ? leaving : u > x };
    }
    return { duration, position };
  }

  // Right-facing source frames (204 × 320), before posture and mirroring.
  // Each row starts with the seated hip (x, y) and the farthest reach
  // from that hip across the entire sip. Trace the lower sleeve edges from
  // near elbow to chest to far cuff for a low cup, a sip, then (where the
  // atlas has one) the intermediate drawing. A raised elbow also moves sideways.
  const landmarks = [
    [79,264,64, [78,220, 86,217, 105,202, 114,202, 119,214, 126,218],
      [86,208, 93,206, 98,202, 115,202, 125,208],
      [81,219, 89,216, 100,202, 114,202, 120,216, 127,219]],
    [79,259,68, [79,220, 90,217, 105,203, 123,203, 128,213, 132,216],
      [85,208, 94,205, 99,203, 122,203, 131,205],
      [81,217, 92,213, 101,203, 120,203, 127,214, 132,216]],
    [77,257,63, [64,220, 78,213, 95,202, 112,202, 116,213, 121,215],
      [76,209, 83,207, 90,202, 114,202, 124,205],
      [66,218, 77,213, 89,202, 112,202, 117,213, 123,215]],
    [76,258,64, [70,220, 78,217, 90,203, 118,203, 122,216, 127,217],
      [75,207, 87,203, 119,203, 129,204],
      [69,218, 80,215, 89,203, 119,203, 125,214]],
    [80,261,73, [82,215, 90,211, 103,202, 121,202, 128,210, 134,211],
      [90,204, 103,202, 126,202, 140,203],
      [86,211, 92,209, 99,202, 122,202, 129,209, 134,210]],
    [76,257,61, [60,218, 72,212, 87,202, 109,202, 114,211, 119,213],
      [75,206, 85,202, 113,202, 122,203],
      [65,215, 76,211, 85,202, 110,202, 118,209]],
    [82,262,70, [74,215, 86,212, 96,203, 126,203, 130,211, 135,213],
      [83,206, 93,203, 127,203, 135,204],
      [77,213, 89,209, 96,203, 126,203, 133,211]],
    [82,259,63, [71,223, 81,219, 99,204, 116,204, 122,218, 128,219],
      [80,210, 90,207, 95,204, 118,204, 128,205],
      [73,221, 86,217, 96,204, 117,204, 122,214, 128,216]],
    [82,264,69, [84,218, 92,215, 106,204, 128,204, 132,214, 138,217],
      [88,206, 97,204, 128,204, 138,205],
      [86,217, 98,212, 106,204, 127,204, 133,213, 138,215]],
    [77,258,65, [72,222, 83,218, 97,203, 116,203, 120,215, 124,217],
      [79,210, 87,208, 96,203, 117,203, 128,204],
      [71,218, 82,215, 91,203, 114,203, 120,214, 126,216]],
    [81,259,68, [78,217, 87,213, 101,202, 119,202, 123,211, 129,213],
      [87,205, 93,203, 97,202, 121,202, 131,203],
      [82,215, 91,211, 101,202, 119,202, 125,210, 132,212]],
    [81,261,65, [76,216, 85,213, 102,202, 114,202, 119,214, 124,216],
      [81,204, 90,202, 118,202, 131,204],
      [79,213, 87,210, 97,202, 116,202, 125,211, 131,213]],

    // The larger bench and sip sheets use the low drawing for the lift.
    [75,281,94, [77,234, 89,231, 97,225, 105,212, 126,212, 133,225, 150,225, 155,223],
      [85,224, 94,220, 102,212, 128,212, 137,219, 150,220]],
    [70,276,101, [73,237, 91,230, 106,211, 128,211, 137,226, 148,227],
      [79,230, 95,225, 108,211, 126,211, 138,220]],
    [79,275,91, [85,235, 92,230, 102,211, 127,211, 134,222, 145,223, 152,221],
      [80,227, 96,222, 108,211, 129,211, 139,218, 146,219]],
    [63,275,103, [62,236, 77,231, 86,222, 94,211, 129,211, 136,220, 148,221, 154,218],
      [63,224, 77,220, 86,211, 128,211, 138,216]],
    [79,276,92, [78,240, 89,235, 100,226, 110,211, 131,211, 136,225, 145,225, 154,225, 158,223],
      [85,233, 96,229, 106,220, 111,211, 132,211, 140,219, 150,222]],
    [67,280,98, [69,241, 86,233, 99,222, 108,211, 123,211, 129,224, 142,225],
      [72,234, 92,227, 104,211, 124,211, 134,222]],
    [79,278,106, [85,239, 99,233, 115,211, 134,211, 143,224, 156,225],
      [87,233, 103,227, 117,211, 134,211, 144,222]],
    [70,279,100, [70,241, 84,235, 101,211, 125,211, 135,225, 147,226],
      [76,234, 94,226, 104,211, 126,211, 139,221]],
    [63,282,107, [67,238, 80,233, 95,224, 105,212, 126,212, 131,224, 139,224, 150,223, 156,224, 161,220],
      [72,232, 82,229, 95,219, 100,212, 128,212, 138,219, 147,220, 154,220, 159,216]],
    [67,282,97, [61,241, 76,237, 88,228, 98,212, 120,212, 126,224, 132,226, 143,223, 151,224, 156,220],
      [67,235, 81,231, 90,224, 96,212, 124,212, 132,220, 144,222]],
    [74,286,94, [77,243, 88,239, 100,229, 112,212, 133,212, 139,221, 149,226, 156,226, 161,221],
      [79,232, 92,228, 101,219, 105,212, 133,212, 139,219, 149,221]],
    [74,278,85, [74,238, 90,230, 103,211, 122,211, 130,222],
      [74,227, 92,222, 104,211, 122,211, 136,219]],
    [73,278,100, [80,236, 92,231, 103,222, 111,211, 128,211, 136,220, 148,221, 156,221, 160,219],
      [91,223, 101,220, 111,211, 132,211, 142,215, 153,216]],
    [68,279,94, [71,240, 82,235, 94,227, 102,212, 119,212, 124,222, 131,225, 143,222, 149,222, 153,219],
      [81,230, 89,227, 98,220, 104,212, 123,212, 134,218, 141,220, 146,220, 152,217]],
    [85,277,87, [90,235, 101,229, 111,211, 139,211, 148,221, 158,221, 164,220],
      [100,223, 108,220, 115,211, 140,211, 150,218, 158,218, 164,216]],
    [65,284,98, [62,243, 75,238, 85,232, 102,212, 122,212, 127,225, 132,228, 144,226, 152,226, 157,223],
      [70,234, 81,231, 94,221, 100,212, 121,212, 132,221, 143,223]],
    [73,281,92, [73,235, 89,230, 103,211, 122,211, 132,224, 144,225],
      [75,231, 92,222, 102,211, 122,211, 133,221]],
    [67,290,103, [60,244, 71,241, 91,229, 102,221, 108,212, 126,212, 131,226, 137,228, 146,226, 154,226, 159,224, 164,218],
      [62,239, 73,236, 84,228, 101,212, 131,212, 136,220, 143,223, 150,224, 156,223, 162,220]],
    [75,283,104, [94,234, 103,229, 116,211, 137,211, 143,222, 150,224],
      [96,220, 108,215, 111,211, 138,211, 147,218, 154,220]]
  ];

  // Inside knee, knee bend, top of the cuff (or hem), and forward reach.
  // Measured in the same right-facing frames as the hip landmarks. Keep the
  // shoes, cup and hands rigid, and let the calves hang beyond the cushion.
  const legs = [
    [100,248,278,11], [64,239,279,10], [96,241,282,14], [95,242,277,12],
    [78,243,279,10], [97,243,277,13], [83,241,279,10], [97,244,277,13],
    [85,242,282,11], [97,243,277,14], [83,242,280,9], [90,244,275,13],
    [66,245,278,10], [98,243,277,14], [95,244,279,13], [85,244,280,14],
    [102,246,270,11], [95,246,279,12], [112,244,275,11], [92,245,278,14],
    [72,244,281,9], [100,245,270,12], [63,246,279,9], [94,244,280,11],
    [78,245,279,9], [95,246,270,12], [112,245,270,10], [93,246,281,13],
    [72,245,279,10], [102,246,281,12], [80,245,280,9]
  ];
  const canvasWidth = 220, canvasHeight = 384;
  function posture(person, frame, index) {
    const [, hip] = landmarks[person + 1];
    const [seam, knee, cuff, reach] = legs[person + 1];
    // On the tall front stool the shoulders sit higher above the table.
    const lift = index === 2 ? 16 : (person < 11 ? 5 : 12);
    const drop = Math.max(0, hip + [77, 61, 83][index] - 316);
    const stride = index === 1 ? 3 : reach;
    const inner = seam - (frame === 2 && [1, 2, 4].includes(person) ? 3 : 0);
    const upperY = y => y - lift * Math.min(1, Math.max(0, (knee - y) / (knee - 195)));
    function draw(ctx, sprite, right) {
      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      function part(x, y, w, h, dx, dy, dh = h) {
        ctx.drawImage(sprite, right ? x : 204 - x - w, y, w, h,
          right ? dx : canvasWidth - dx - w, dy, w, dh);
      }
      // Raise the shoulders at the waist without moving the pelvis.
      part(0, 0, 204, 195, 0, upperY(0));
      part(0, 195, 204, knee - 195, 0, upperY(195), knee - upperY(195));
      part(0, knee, inner, hip - knee + (person === 28 ? 9 : 3), 0, knee);
      // Start the forward slope below the hip. Draw each column offset
      // in one pass so the joint and the cuff share exact pixel boundaries.
      const ratio = (cuff - knee) / (cuff + drop - knee);
      let from = knee;
      for (let dx = 0; dx <= stride; dx++) {
        const to = dx === stride ? cuff + drop : hip + Math.ceil((dx + .5) * (cuff + drop - hip) / stride);
        part(inner, knee + (from - knee) * ratio, 204 - inner, (to - from) * ratio, inner + dx, from, to - from);
        from = to;
      }
      part(inner, cuff, 204 - inner, 320 - cuff, inner + stride, cuff + drop);
    }
    return { upperY, draw };
  }

  // Use the same vertical stretch as the sprite. Once past the lowest
  // part of the cuff, stay below it all the way to its transparent edge.
  function sleeveY(points, x) {
    if (x <= points[0]) return points[1];
    for (let i = 2; i < points.length; i += 2) {
      if (x > points[i]) continue;
      const t = (x - points[i - 2]) / (points[i] - points[i - 2]);
      return points[i - 1] + (points[i + 1] - points[i - 1]) * t;
    }
    return points.at(-1);
  }

  // The furniture is in room pixels. Keep the back edge continuous across
  // the jacket, with only the actual forearms coming forward over the rim.
  function tabletop(points, overlap) {
    const top = [], bottom = [], contact = [];
    const left = points[0][0], right = Math.max(...points.map(([x]) => x));
    for (let x = left; x <= right; x++) {
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < points.length; i++) {
        const [a, b] = points[i], [u, v] = points[(i + 1) % points.length];
        if (a === u || x < Math.min(a, u) || x > Math.max(a, u)) continue;
        const y = b + (x - a) / (u - a) * (v - b);
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
      const { waist, arm } = overlap(x);
      const line = Math.max(low, waist, arm);
      top.push([x, Math.min(high, line)]);
      bottom.push([x, high]);
      contact.push(waist >= arm && waist > low + 1 && waist < high);
    }

    // Where the torso hides part of the round table, turn the rim down
    // into its front face rather than leaving a pointed sliver of wood.
    let tip = top.length - 1;
    while (tip > 0 && bottom[tip][1] - top[tip][1] < 6) tip--;
    if (contact[tip]) {
      top.length = bottom.length = tip + 1;
      const radius = Math.min(8, tip);
      for (let i = 1; i <= radius; i++) {
        const j = tip - radius + i;
        if (!contact[j]) continue;
        const depth = bottom[j][1] - top[j][1];
        const turn = 1 - Math.sqrt(1 - (i / radius) ** 2);
        top[j][1] += Math.min(radius, depth * .72) * turn;
        bottom[j][1] -= Math.min(2, depth * .18) * turn;
      }
    }
    return { points: top.concat(bottom.reverse()), rim: top.map((p, i) => contact[i] ? p : null) };
  }

  // Continue the artwork's dark outline and narrow highlight only across
  // opaque clothing. The room already supplies them on the exposed table.
  function drawRim(ctx, rim, style) {
    if (!rim.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    ctx.lineJoin = "round";
    ctx.beginPath();
    let drawing = false;
    for (const point of rim) {
      if (point) {
        if (drawing) ctx.lineTo(...point);
        else ctx.moveTo(...point);
      }
      drawing = !!point;
    }
    const light = { oat: "#f6cc94", rain: "#f4dfc6", jazz: "#db8d51" }[style];
    for (const [weight, color] of [[6, "#3b1b0d38"], [3.8, "#30190fc9"], [1.6, light]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
    ctx.restore();
  }

  function layout(style, index = 0, aspect = width / height) {
    const { seat, dish, front, edge, armSpace } = [rooms, windowSeats, nearSeats][index][style];
    const back = index === 1, near = index === 2;
    // Scenery fills the room, sprites keep their native proportions. Convert
    // vertical sleeve measurements independently when the window is resized.
    const stretch = width / height / aspect;
    const size = (back ? 9.8 : near ? 12.5 : 11.75) * Math.min(1.25, Math.sqrt(stretch));
    // Keep the plate within reach as long-armed guests sit farther back
    // on the oak stool. The outermost supported sitting point is x = 317.
    function stoolOffset(person) {
      if (!near || style !== "oat" || person === undefined) return 0;
      return Math.min(23, Math.max(0, landmarks[person + 1][2] - 72));
    }
    function pose(person) {
      const [x, y, reach] = landmarks[person + 1];
      let scale = size * (person >= 11 ? .91 : 1) / 100 * width / 204;
      let seatX = seat[0] + stoolOffset(person);
      if (armSpace) {
        // Fit the full gesture once, so the body stays still as the cup moves.
        const [clear, limit] = armSpace;
        scale = Math.min(scale, (limit - clear) / reach);
        seatX = Math.max(seatX, clear + reach * scale);
      }
      return { x: back ? x : 204 - x, y, left: seatX / width,
        width: scale * 204 / width * 100, scale, scaleY: scale / stretch };
    }
    function furniture(person, frame) {
      if (back) return { clip: polygon(edge), rim: [] };
      const anchor = pose(person);
      const [hip, y, , low, sip, lifting = low] = landmarks[person + 1];
      const sleeves = [low, lifting, sip][frame];
      const { upperY } = posture(person, frame, index);
      const sourceX = x => hip + (anchor.left * width - x) / anchor.scale;
      const roomY = v => seat[1] + (upperY(v) - y) * anchor.scaleY;
      // The two atlases have different waist heights. Keep this shallow
      // arc fixed as the elbows move, right down to the lower buttons.
      const [middle, hem] = person < 11 ? [105, 207] : [114, 219];
      const { points, rim } = tabletop(near ? front : edge, x => {
        const u = sourceX(x);
        const dx = Math.max(-30, Math.min(28, middle - u));
        return { waist: roomY(hem + .24 * dx + .003 * dx * dx), arm: roomY(sleeveY(sleeves, u)) };
      });
      // Close the chair and table separately to keep the space between them clear.
      const clip = polygon(near ? points : [...front, front[0], ...points, points[0]]);
      const line = rim.map(p => p && [canvasWidth - sourceX(p[0]), y + (p[1] - seat[1]) / anchor.scaleY]);
      return { clip, rim: line };
    }
    const clipFor = (person, frame) => furniture(person, frame).clip;
    return {
      x: seat[0] / width, y: seat[1] / height,
      right: back, width: size, pose, furniture,
      drawRim: (ctx, rim) => drawRim(ctx, rim, style),
      approachX: (seat[0] + (near ? 69 : back ? 26 : 48)) / width,
      approachY: (seat[1] + (back ? 62 : near ? 105 : 122)) / height,
      get clip() { return clipFor(0, 0); }, clipFor, crossing: polygon(crossing[style]),
      door: { x: doors[style][0] / width, y: doors[style][1] / height },
      plate(key, person) {
        const { size, cx, cy } = dishes[key];
        const [x, y, scale, dx = 0, dy = 0] = dish;
        // The sprite stays square as the scenery stretches. Keep some room
        // beside a lowered cup on narrow screens, and inside the rim on wide ones.
        const narrow = Math.min(1, Math.max(0, (stretch - 1) * 2));
        const side = size * scale * Math.min(1, 1.3 * stretch);
        return { left: (x + stoolOffset(person) + narrow * dx) / width * 100 + "%", top: (y + narrow * dy) / height * 100 + "%",
          width: side / width * 100 + "%", transform: "translate(" + -cx * 100 + "%," + -cy * 100 + "%)" };
      }
    };
  }
  return { layout, route, DiningRoom, bar, posture, canvasWidth, canvasHeight };
})();

if (typeof module !== "undefined") module.exports = CafeSeating;
