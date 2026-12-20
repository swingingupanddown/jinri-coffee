"use strict";

const doseControl = document.querySelector("#dose-control");
const doseAmount = document.querySelector("#dose-amount");
const totalWater = document.querySelector("#water-amount");
const firstPourTarget = document.querySelector("#first-pour-target");
const pourWaterTarget = document.querySelector("#pour-water-target");
const bloomAmount = document.querySelector("#bloom-amount");
const bloomWater = document.querySelector("#bloom-water");
const recipeStatus = document.querySelector("#recipe-status");

function updateRecipe(dose, announce = false) {
  const grams = Number(dose.value);
  const water = grams * 16;
  const bloom = grams * 3;
  const firstPour = Math.round((water + bloom) / 2);
  doseAmount.textContent = grams;
  totalWater.textContent = water;
  firstPourTarget.textContent = firstPour;
  pourWaterTarget.textContent = water;
  bloomAmount.textContent = bloom;
  bloomWater.textContent = bloom;
  if (announce) recipeStatus.textContent = `闷蒸用水 ${bloom} g，第一轮注水至 ${firstPour} g，总注水量 ${water} g。`;
}

doseControl.addEventListener("change", (event) => updateRecipe(event.target, true));
updateRecipe(doseControl.querySelector("input:checked"));
doseControl.hidden = false;

const timer = document.querySelector("#bloom-timer");
const readout = document.querySelector("#timer-readout");
const timeRemaining = document.querySelector("#timer-progress");
const toggle = document.querySelector("#timer-toggle");
const reset = document.querySelector("#timer-reset");
const timerStatus = document.querySelector("#timer-status");
const duration = 30_000;
let remaining = duration;
let deadline = 0;
let interval = null;

function displayTime() {
  const seconds = Math.ceil(remaining / 1000);
  readout.textContent = `00:${String(seconds).padStart(2, "0")}`;
  timeRemaining.style.transform = `scaleX(${remaining / duration})`;
}

function stopTimer() {
  clearInterval(interval);
  interval = null;
}

function updateTimer() {
  remaining = Math.max(0, deadline - performance.now());
  displayTime();
  if (remaining === 0) {
    stopTimer();
    toggle.textContent = "重新计时";
    timerStatus.textContent = "闷蒸结束，可以继续注水。";
  }
}

toggle.addEventListener("click", () => {
  if (interval !== null) {
    updateTimer();
    if (remaining > 0) {
      stopTimer();
      toggle.textContent = "继续计时";
      timerStatus.textContent = "计时已暂停。";
    }
    return;
  }

  if (remaining === 0) remaining = duration;
  deadline = performance.now() + remaining;
  interval = setInterval(updateTimer, 100);
  toggle.textContent = "暂停";
  timerStatus.textContent = "";
  reset.disabled = false;
  displayTime();
});

reset.addEventListener("click", () => {
  stopTimer();
  remaining = duration;
  toggle.textContent = "开始计时";
  timerStatus.textContent = "";
  reset.disabled = true;
  displayTime();
  toggle.focus();
});
timer.hidden = false;
