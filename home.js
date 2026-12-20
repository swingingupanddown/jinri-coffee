"use strict";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

const hero = document.querySelector("[data-hero]");
const heroPhoto = hero.querySelector("[data-hero-photo]");
let heroFrame = 0;

function resetHeroPhoto() {
  window.cancelAnimationFrame(heroFrame);
  heroPhoto.style.transform = "";
}

hero.addEventListener("pointermove", (event) => {
  if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
  window.cancelAnimationFrame(heroFrame);
  heroFrame = window.requestAnimationFrame(() => {
    const bounds = hero.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - .5) * 16;
    const y = ((event.clientY - bounds.top) / bounds.height - .5) * 12;
    heroPhoto.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.035)`;
  });
});
hero.addEventListener("pointerleave", resetHeroPhoto);
hero.addEventListener("pointercancel", resetHeroPhoto);
reducedMotion.addEventListener("change", resetHeroPhoto);
finePointer.addEventListener("change", resetHeroPhoto);
