"use strict";

// All motion is sampled in seconds. Pausing, seeking and a slow frame use the same path.
const demonstration = (() => {
  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const ramp = (t, a, b) => clamp((t - a) / (b - a));
  function ease(t, a, b) {
    const u = ramp(t, a, b);
    return u * u * (3 - 2 * u);
  }
  const pulse = (t, a, b, edge = .24) => ease(t, a, a + edge) * (1 - ease(t, b - edge, b));

  async function photos(paths) {
    const entries = await Promise.all(Object.entries(paths).map(async ([key, src]) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return [key, image];
    }));
    return Object.fromEntries(entries);
  }

  function mount(figure, draw) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const canvas = figure.querySelector("canvas");
    const toggle = figure.querySelector("[data-play]");
    const replay = figure.querySelector("[data-replay]");
    const seek = figure.querySelector("input");
    const cue = figure.querySelector("[data-cue]");
    const reading = figure.querySelector("[data-reading]");
    const ctx = canvas.getContext("2d");
    const first = document.createElement("canvas");
    first.width = canvas.width;
    first.height = canvas.height;
    let visible = false, paused = reduced.matches, time = 0, last, frame, clip, position, description;

    function render() {
      // Blend only the seam between the still ending and the next take.
      const moment = draw(ctx, clip, time);
      const blend = ease(time, clip.duration - .68, clip.duration);
      if (blend > 0 && !paused) {
        ctx.save();
        ctx.resetTransform();
        ctx.globalAlpha = blend;
        ctx.drawImage(first, 0, 0);
        ctx.restore();
      }
      if (cue.textContent !== moment.caption) cue.textContent = moment.caption;
      if (reading.textContent !== moment.reading) reading.textContent = moment.reading;
      const tick = Math.round(time * 100);
      if (position !== tick) {
        position = tick;
        seek.value = position;
        const now = moment.caption + " · " + Math.floor(time) + " s";
        if (description !== now) {
          description = now;
          seek.setAttribute("aria-valuetext", now);
        }
        seek.style.setProperty("--played", (100 * position / Number(seek.max)) + "%");
      }
    }

    function tick(now) {
      frame = 0;
      if (last !== undefined) time = (time + Math.min(now - last, 100) / 1000) % clip.duration;
      last = now;
      render();
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      const playing = visible && !paused && !document.hidden;
      if (!playing) {
        cancelAnimationFrame(frame);
        frame = 0;
        last = undefined;
      } else if (!frame) frame = requestAnimationFrame(tick);
      figure.toggleAttribute("data-playing", playing);
      toggle.setAttribute("aria-label", paused ? "播放演示" : "暂停演示");
      toggle.title = toggle.getAttribute("aria-label");
    }

    function restart(at = 0) {
      last = undefined;
      time = at;
      render();
      sync();
    }

    function load(next) {
      clip = next;
      seek.max = Math.round(next.duration * 100);
      paused = reduced.matches;
      position = undefined;
      draw(first.getContext("2d"), clip, 0);
      restart(reduced.matches ? clip.duration - 1 : 0);
      figure.setAttribute("data-ready", "");
      figure.querySelector("figcaption").hidden = false;
    }

    toggle.addEventListener("click", () => {
      paused = !paused;
      if (!paused && time >= clip.duration - 1.1) restart();
      else sync();
    });
    replay.addEventListener("click", () => { paused = false; restart(); });
    seek.addEventListener("input", () => { paused = true; restart(Number(seek.value) / 100); });
    reduced.addEventListener("change", () => {
      paused = reduced.matches;
      restart(paused ? clip.duration - 1 : 0);
    });
    document.addEventListener("visibilitychange", sync);
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].intersectionRatio >= .26;
      sync();
    }, { threshold: [0, .26] }).observe(canvas);
    return { load };
  }

  const api = { clamp, mix, ramp, ease, pulse, photos, mount };
  if (typeof module !== "undefined") module.exports = api;
  return api;
})();
