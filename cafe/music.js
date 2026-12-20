"use strict";

// Three original 32-bar loops. A chord starts with its bass note, followed by
// a close voicing for the right hand or the upper four guitar strings.
const CafeMusic = (() => {
  const tracks = [
    { id:"window", name:"窗边慢拍", style:"轻爵士 · 电钢琴与鼓刷", bpm:74, meter:4 },
    { id:"letter", name:"午后的信", style:"小圆舞曲 · 指弹木吉他", bpm:88, meter:3 },
    { id:"citrus", name:"橘子汽水", style:"波萨诺瓦 · 颤音琴与吉他", bpm:98, meter:4 }
  ];
  const chords = {
    Fmaj:[41,52,55,57,60], Em:[40,50,55,59,62], Dm:[38,53,57,60,64],
    G13:[31,53,57,59,64], Cmaj:[36,52,55,59,62], Am:[33,52,55,59,60],
    Bb:[34,50,53,57,60], E7:[40,50,56,59,64], C7:[36,52,55,58,62],
    D:[38,50,54,57,64], Ac:[37,52,57,59,64], Bm:[35,50,54,57,62],
    Fsm:[42,49,52,57,61], G:[43,50,55,59,62], Df:[42,50,57,62,64],
    A7:[33,52,55,57,61], A:[33,52,57,61,64], D7:[38,54,57,60,64],
    Gmaj:[31,54,57,59,62], G6:[31,52,55,59,62], B7:[35,51,54,57,62],
    A9:[33,49,52,55,59], Cm:[36,51,55,58,62], Gm:[31,53,58,62,65]
  };
  // Melody in eighth notes. A dash lets the previous note ring, a dot rests.
  // The reprises share a motif but take a different route back to bar one.
  const songs = {
    window: [
      ["Fmaj Em Dm G13 Cmaj Am Dm G13", [
        ". 69 72 - - 76 74 72", "71 - - . . 67 69 71", "69 - 65 - 64 - 62 -", ". . 67 - - 69 71 -",
        "76 - - 74 71 - 67 -", ". 64 67 - 71 - - .", "69 - - 65 64 - 62 -", "59 - - - . . . 67"
      ]],
      ["Fmaj Em Dm G13 Cmaj Am Dm G13", [
        ". 69 72 - - 76 79 76", "74 - 71 - . 67 69 71", "72 - 69 - 65 - 64 -", "62 - - . . 67 69 71",
        "74 - - 76 71 - 67 -", ". 64 67 - 69 - 72 -", "76 - - 72 69 - - 65", "67 - - - . . . ."
      ]],
      ["Bb C7 Fmaj Fmaj Dm E7 Am C7", [
        "65 - 69 72 74 - - -", ". 72 70 - 67 - 64 -", "69 - - - . 67 65 -", "64 - - - . . . .",
        "65 - 69 72 76 - - -", ". 74 71 - 68 - 64 -", "67 - 69 - - - 72 -", "70 - - 67 64 - . ."
      ]],
      ["Fmaj Em Dm G13 Cmaj Am Dm G13", [
        ". 69 72 - - 76 74 72", "71 - - . . 67 69 71", "69 - 65 - 64 - 62 -", ". . 64 65 67 - 71 -",
        "72 - - - . 71 67 -", "64 - . 60 62 - 64 -", "65 - - 64 62 - - -", "59 - 62 - 67 - - ."
      ]]
    ],
    letter: [
      ["D Ac Bm Fsm G Df Em A7", [
        "66 - - 64 62 -", "64 - - - 69 -", "71 - 69 - 66 -", "64 - - - . .",
        "62 - 67 - 71 -", "69 - 66 - - 64", "67 - - 66 64 -", "61 - - - . ."
      ]],
      ["D Ac Bm Fsm G Df A7 D", [
        "66 - - 64 62 -", "64 - 69 - 73 -", "74 - 73 - 71 -", "69 - - - . .",
        "67 - - 69 71 -", "69 - 66 - 62 -", "64 - - 62 61 -", "62 - - - . ."
      ]],
      ["G A Fsm Bm G Df Em A7", [
        ". 62 67 - 71 -", "73 - 71 - 69 -", ". 61 66 - 69 -", "71 - 69 - 66 -",
        "67 - - - 74 -", "73 - 69 - 66 -", "64 - 67 - 71 -", "69 - - - . ."
      ]],
      ["D Ac Bm Fsm G Df A7 D", [
        "66 - - 64 62 -", "64 - - - 69 -", "71 - 69 - 66 -", "64 - - - 61 -",
        "62 - 67 - 71 -", "69 - 66 - 62 -", "64 - 69 - 61 -", "62 - - - . ."
      ]]
    ],
    citrus: [
      ["Am D7 Gmaj G6 Em A9 Am D7", [
        ". 72 71 - 69 . 64 -", ". 66 - 69 . 72 76 -", "74 - . 71 - 69 67 -", ". . . 64 67 - - .",
        ". 71 69 - 67 . 64 -", ". 61 - 64 . 67 71 -", "69 - . 64 - 62 60 -", "62 - - . . . . ."
      ]],
      ["Am D7 Gmaj B7 Em A9 Am D7", [
        ". 72 71 - 69 . 64 -", ". 66 - 69 . 72 76 -", "74 - . 71 - 69 67 -", ". 66 69 - 71 - . .",
        "76 - . 74 - 71 67 -", ". 69 - 71 73 - . .", "72 - 71 69 - . 67 -", "66 - - . 64 62 - ."
      ]],
      ["Gm C7 Fmaj Fmaj Am D7 Gmaj E7", [
        "70 - - 69 . 67 65 -", ". 64 - 67 . 70 74 -", "72 - - . 69 - 67 -", "65 - . 64 - - . .",
        ". 64 67 - 69 . 72 -", "76 - . 74 . 72 69 -", "71 - 69 67 - . 66 -", "64 - - 68 71 - - ."
      ]],
      ["Am D7 Gmaj B7 Em A9 Am D7", [
        ". 72 71 - 69 . 64 -", ". 66 - 69 . 72 76 -", "74 - . 71 - 69 67 -", ". . 66 69 71 - . .",
        "67 - - . . 64 67 -", "69 - 71 - . 73 - .", "72 - . 71 69 - 67 -", "66 - 62 - . . . ."
      ]]
    ]
  };

  function score(track) {
    const notes = [];
    const { id, meter, bpm } = track;
    const beat = 60 / bpm;
    const jazz = id === "window", waltz = id === "letter";
    let bar = 0;
    for (const [progression, lines] of songs[id]) {
      const harmony = progression.split(" ");
      lines.forEach((line, i) => {
        const [root,...voicing] = chords[harmony[i]];
        const play = (voice, pitch, offset, length, level, pan=0) => {
          const swing = jazz && offset % 1 === .5 ? .095 : 0;
          const at = (bar*meter + offset + swing)*beat;
          notes.push({voice, pitch, at, hold:length*beat, level, pan});
        };
        const comp = (offset, length, level) => voicing.forEach((pitch,j) =>
          play(jazz ? "keys" : "nylon",pitch,offset+.012*j,length,level,-.28+j*.08));
        const melody = line.split(" ");
        melody.forEach((token,j) => {
          if (token === "." || token === "-") return;
          let steps = 1;
          while (melody[j+steps] === "-") steps++;
          const pitch = Number(token);
          const touch = (steps > 1 ? 1 : .82) * (bar%8 === 7 ? .84 : 1);
          play(jazz ? "keys" : waltz ? "nylon" : "vibes",pitch,j/2,steps*.46,touch*.085,.13);
          if (waltz && bar>=8 && bar<24 && steps>=3) play("vibes",pitch+12,j/2+.02,1.6,.017,.3);
        });
        if (waltz) {
          play("nylon",root+12,0,2.5,.082,-.17);
          const picking = bar%2 ? [1,3,2,1,2] : [0,1,3,2,1];
          picking.forEach((string,j) => play("nylon",voicing[string],.51+j*.5,1.12,j%2 ? .049 : .035,-.29));
          if (bar>=8 && bar<28) play("bass",root,0,1.7,.064);
          if (bar%4 < 3) play("keys",voicing[2],.08,2.7,.021,.28);
          if (bar>=16 && bar<24) comp(2,.48,.012);
        } else {
          const fifth = root>36 ? root-5 : root+7;
          play("bass",root,0,jazz ? 1.45 : 1.2,.103);
          play("bass",fifth,2,jazz ? .87 : 1.25,.081);
          if (jazz) {
            comp(.02,1.82,.038);
            if (i%2===0) comp(2.59,.47,.021);
            if (i%2===1 && i<7) play("bass",chords[harmony[i+1]][0]-1,3.5,.32,.055);
            for (const t of [1,3]) play("brush",60,t,.65,t===1 ? .021 : .016,-.24);
            for (const t of [0,2,3.5]) play("hat",60,t,.32,.017,.33);
          } else {
            const pattern = i%2 ? [.5,1.5,3] : [0,1.5,2.5];
            for (const t of pattern) comp(t,t===0 ? .83 : .45,.038);
            for (const t of [1,2.5]) play("rim",60,t,.22,.032,.29);
            for (let j=0;j<8;j++) play("hat",60,j/2,.24,j%2 ? .034 : .018,-.38);
          }
          for (const t of [0,jazz ? 2 : 2.5]) play("kick",60,t,.5,t ? .034 : .057);
        }
        bar++;
      });
    }
    return { notes, duration:bar*meter*beat };
  }

  // Render once on selection. A short set of original instrument samples can
  // be shared by all the notes. The audio device loops the finished buffer,
  // independent of animation frames, browser timers and machine sounds.
  const rate = 24000;
  const bank = new Map();
  function sample(voice) {
    if (bank.has(voice)) return bank.get(voice);
    const midi = { keys:64, nylon:60, vibes:72, bass:38 }[voice];
    const pcm = new Float32Array(rate * (midi ? 5 : .6));
    const hz = 440 * 2 ** (((midi || 60) - 69) / 12);
    let seed = 712, previous = 0;
    const { sin, exp, PI } = Math;
    for (let i=0; i<pcm.length; i++) {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      const t = i / rate, p = 2*PI*hz*t;
      const noise = seed / 2147483648 - 1, air = noise - previous;
      previous = noise;
      let v;
      if (voice === "keys") {
        const tine = .49*exp(-4*t)*sin(2.005*p);
        v = (.81*sin(p+tine) + .17*sin(p*1.002) + .13*exp(-2*t)*sin(p*2.001)) *
          exp(-1.28*t)*(1+.052*sin(26*t)) + .061*sin(p*5.04)*exp(-12*t);
      } else if (voice === "nylon") {
        v = (.77*sin(p)+.17*sin(1.0023*p))*exp(-1.53*t)
          + (.39*sin(2.0004*p)+.18*sin(3.001*p))*exp(-3.6*t)
          + (.12*sin(4.002*p)+.11*sin(6.01*p)+.09*noise)*exp(-22*t);
      } else if (voice === "vibes") {
        v = (.83*sin(p)+.15*sin(p*1.003))*(1+.1*sin(29*t))*exp(-1.8*t)
          + .13*sin(4.02*p)*exp(-8*t)+.043*sin(9.2*p)*exp(-18*t);
      } else if (voice === "bass") {
        v = (.88*sin(p-.25*exp(-40*t))+.34*sin(2*p)*exp(-1.8*t)+.13*sin(3*p)*exp(-5*t))*exp(-1.58*t);
      } else if (voice === "brush") {
        v = (noise*.7+air*.09)*Math.min(1,t*19)*exp(-9*t) + .1*sin(1160*t)*exp(-26*t);
      } else if (voice === "hat") {
        v = air*.45*exp(-37*t);
      } else if (voice === "rim") {
        v = (.72*sin(2850*t)+.34*sin(5130*t)+.37*noise)*exp(-52*t);
      } else {
        v = sin(342*t+7*(1-exp(-31*t)))*exp(-12*t);
      }
      pcm[i] = v*Math.min(1,t*(voice==="keys" || voice==="bass" ? 125 : 530));
    }
    const patch = { midi:midi || 60, pcm };
    bank.set(voice,patch);
    return patch;
  }

  async function render(track) {
    const {notes,duration} = score(track);
    const frames = Math.round(duration*rate);
    const left = new Float32Array(frames), right = new Float32Array(frames);
    // Let the picker repaint on slower devices, including local file:// games.
    const yieldUI = () => globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve,0));
    let slice = performance.now();
    for (const {voice,pitch,at,hold,level,pan} of notes) {
      if (performance.now()-slice>12) {
        await yieldUI();
        slice = performance.now();
      }
      const { midi,pcm } = sample(voice);
      const step = 2**((pitch-midi)/12);
      const release = rate * (voice==="bass" ? .09 : voice==="nylon" ? .21 : .34);
      const count = Math.min(Math.ceil(hold*rate+release),Math.floor((pcm.length-1)/step));
      const start = Math.round(at*rate), l = level*(1-pan), r = level*(1+pan);
      for (let j=0; j<count; j++) {
        const x = j*step, n = Math.floor(x);
        const value = (pcm[n]+(pcm[n+1]-pcm[n])*(x-n)) * Math.min(1,(count-j)/release);
        const k = start+j < frames ? start+j : start+j-frames;
        left[k] += l*value;
        right[k] += r*value;
      }
    }
    // Short cross-channel reflections wrap around at the loop boundary.
    // Keep just the end of the dry signal and mix backwards in place.
    const tailL = left.slice(-3007), tailR = right.slice(-3007);
    const read = (channel,tail,i) => i < 0 ? tail[tail.length+i] : channel[i];
    let energy = 0, peak = 0;
    for (let i=frames-1; i>=0; i--) {
      if (i%262144===0 && performance.now()-slice>12) {
        await yieldUI();
        slice = performance.now();
      }
      left[i] += read(right,tailR,i-689)*.12 + read(left,tailL,i-1371)*.079 - read(right,tailR,i-2501)*.057;
      right[i] += read(left,tailL,i-857)*.12 + read(right,tailR,i-1645)*.079 - read(left,tailL,i-3007)*.057;
      energy += left[i]**2 + right[i]**2;
      peak = Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
    }
    const factor = Math.min(.7/peak,.043/Math.sqrt(energy/(2*frames)));
    for (let i=0; i<frames; i++) {
      left[i] *= factor;
      right[i] *= factor;
    }
    return {rate, left, right};
  }

  return { tracks, score, render };
})();
if (typeof module !== "undefined") module.exports = CafeMusic;
