"use strict";

(() => {
  // The query contains only a topic ID. Resolve it locally, never as a URL.
  const origins = new Map([
    ["coffee-blends", ["拼配", "beans.html#coffee-blends"]],
    ["bean-storage", ["保存", "beans.html#bean-storage"]],
    ["buying-beans", ["豆袋标签", "beans.html#buying-beans"]],
    ["moka-pot", ["摩卡壶", "pour-over.html#moka-pot"]],
    ["cold-brew", ["冷萃", "pour-over.html#cold-brew"]],
    ["espresso-steps", ["萃取步骤", "espresso.html#method"]],
    ["espresso-ratio", ["浓淡", "espresso.html#espresso-ratio"]],
    ["compare-drinks", ["配料说明", "drinks.html#compare-drinks"]],
    ["latte", ["拿铁", "drinks.html#latte"]],
    ["cappuccino", ["卡布奇诺", "drinks.html#cappuccino"]],
    ["americano", ["美式", "drinks.html#americano"]],
    ["flat-white", ["馥芮白", "drinks.html#flat-white"]],
    ["espresso-macchiato", ["玛奇朵", "drinks.html#espresso-macchiato"]],
    ["caffe-mocha", ["摩卡", "drinks.html#caffe-mocha"]],
    ["affogato", ["阿芙佳朵", "drinks.html#affogato"]]
  ]);
  const origin = origins.get(new URLSearchParams(window.location.search).get("from"));
  if (origin) {
    const source = document.querySelector("[data-source]");
    source.textContent = "返回" + origin[0];
    source.href = origin[1];
    source.hidden = false;
  }

  // Old bookmarks still lead to the last section of the same guide.
  function followLegacyLink() {
    if (location.hash === "#last-slide") {
      const sections = document.querySelectorAll("[data-section]");
      sections[sections.length - 1].scrollIntoView({ block: "start" });
    }
  }
  followLegacyLink();
  window.addEventListener("hashchange", followLegacyLink);

  const rail = document.querySelector("[data-progress]");
  let pending = false;
  function update() {
    const remaining = document.documentElement.scrollHeight - window.innerHeight;
    const fraction = remaining > 0 ? Math.min(1, Math.max(0, window.scrollY / remaining)) : 0;
    rail.style.transform = "scaleX(" + fraction + ")";
    pending = false;
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  }
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  new ResizeObserver(schedule).observe(document.body);
  update();
})();
