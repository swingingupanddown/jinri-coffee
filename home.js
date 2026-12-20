"use strict";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

const hero = document.querySelector("[data-hero]");
const heroPhoto = hero.querySelector("[data-hero-photo]");
let heroFrame = 0;

// The cover is full bleed. Keep drift inside the 1.75% added at each
// edge by the zoom, even after resizing to a short landscape viewport.
function drift(offset, size, limit) {
  const fraction = Math.max(-1, Math.min(1, 2 * offset / size - 1));
  return fraction * Math.min(limit, size * .015);
}

function resetHeroPhoto() {
  window.cancelAnimationFrame(heroFrame);
  heroPhoto.style.transform = "";
}

hero.addEventListener("pointermove", (event) => {
  if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
  window.cancelAnimationFrame(heroFrame);
  heroFrame = window.requestAnimationFrame(() => {
    const bounds = hero.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = drift(event.clientX - bounds.left, bounds.width, 8);
    const y = drift(event.clientY - bounds.top, bounds.height, 6);
    heroPhoto.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.035)`;
  });
});
hero.addEventListener("pointerleave", resetHeroPhoto);
hero.addEventListener("pointercancel", resetHeroPhoto);
reducedMotion.addEventListener("change", resetHeroPhoto);
finePointer.addEventListener("change", resetHeroPhoto);
window.addEventListener("resize", resetHeroPhoto);
