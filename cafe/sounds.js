"use strict";

// Game effects and the music bus share a context, but have independent levels.
const cafeSounds = (() => {
  let audio, motor, bus, current, volume = .65;

  function tone(hz, delay, duration, volume) {
    if (!audio || audio.state !== "running") return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const at = audio.currentTime + delay;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + duration);
  }

  function setVolume(value) {
    volume = value;
    if (bus) bus.gain.setTargetAtTime(volume,audio.currentTime,.025);
  }

  async function select(track) {
    if (current?.track === track) return;
    const {rate,left,right} = await CafeMusic.render(track);
    const buffer = audio.createBuffer(2,left.length,rate);
    buffer.copyToChannel(left,0);
    buffer.copyToChannel(right,1);
    const source = audio.createBufferSource(), fade = audio.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(fade).connect(bus);
    const at = audio.currentTime;
    fade.gain.setValueAtTime(0,at);
    fade.gain.linearRampToValueAtTime(1,at+.32);
    source.start(at);
    if (current) {
      const old = current;
      const level = Math.min(1,(at-old.at)/.32);
      old.fade.gain.cancelScheduledValues(at);
      old.fade.gain.setValueAtTime(level,at);
      old.fade.gain.linearRampToValueAtTime(0,at+.26);
      old.source.stop(at+.27);
    }
    current = {track,source,fade,at};
  }

  function chime() {
    [1174.66, 1479.98, 1760].forEach((hz, i) => tone(hz, i * .105, 1.6, .032));
  }

  function stopMotor() {
    if (!motor) return;
    motor.stop();
    motor = null;
  }
  function machine(step) {
    stopMotor();
    if (!audio || audio.state !== "running") return;
    if (step === "tamp") return tone(128, 0, .2, .1);
    if (step === "stir") return tone(1370, 0, .18, .035);
    const n = audio.sampleRate;
    const buffer = audio.createBuffer(1, n, n);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) samples[i] = (Math.random() - .5) * .085;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = { grind: 650, extract: 220, steam: 3700, water: 1350, coldMilk: 950,
      syrup: 460, ice: 2400 }[step];
    motor = audio.createBufferSource();
    motor.buffer = buffer;
    motor.loop = true;
    motor.connect(filter).connect(audio.destination);
    motor.start();
  }

  async function toggle(on, track) {
    if (!on) {
      stopMotor();
      return audio?.suspend();
    }
    if (!audio) {
      audio = new AudioContext();
      bus = audio.createGain();
      bus.gain.value = volume;
      bus.connect(audio.destination);
    }
    await audio.resume();
    if (track) await select(track);
  }
  return { tracks:CafeMusic.tracks, toggle, setVolume, chime, machine, stopMotor, tap: () => tone(698, 0, .16,.04) };
})();
