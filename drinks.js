"use strict";

(() => {
  const picker = document.querySelector(".drink-picker");
  const links = [...picker.querySelectorAll("a")];
  const cards = new Map([...document.querySelectorAll(".menu-entry")].map(card => [card.id, card]));
  const figure = document.getElementById("drink-film");
  const flavor = document.querySelector(".latte-flavor");
  const variant = flavor.querySelector("button");
  let active, film;

  function select(id) {
    if (!cards.has(id)) id = "latte";
    if (active === id) return;
    active = id;
    for (const [key, entry] of cards) entry.hidden = key !== id;
    for (const link of links) {
      if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    variant.setAttribute("aria-pressed", "false");
    variant.textContent = "切换抹茶拉花";
    const name = cards.get(id).querySelector("h2").textContent;
    figure.setAttribute("aria-label", name + "制作演示");
    film?.load(drinkScene.clip(id));
  }

  function followLocation() {
    const id = location.hash.slice(1);
    if (!id || cards.has(id)) select(id);
  }
  function showMenu() {
    picker.scrollIntoView({ block: "start" });
  }
  document.addEventListener("click", event => {
    const link = event.target.closest?.('a[href^="#"]');
    const id = link?.hash.slice(1);
    if (!cards.has(id) || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    select(id);
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (!picker.contains(link)) {
      showMenu();
      if (!event.detail) picker.querySelector("[aria-current]").focus({ preventScroll: true });
    }
  });
  picker.addEventListener("keydown", event => {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const index = links.indexOf(event.target);
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move || index < 0) return;
    event.preventDefault();
    const next = links[(index + move + links.length) % links.length];
    next.focus({ preventScroll: true });
    next.click();
  });
  window.addEventListener("popstate", followLocation);
  window.addEventListener("hashchange", followLocation);
  select(location.hash.slice(1));

  variant.addEventListener("click", () => {
    const matcha = variant.getAttribute("aria-pressed") !== "true";
    variant.setAttribute("aria-pressed", String(matcha));
    variant.textContent = matcha ? "切换咖啡拉花" : "切换抹茶拉花";
    figure.setAttribute("aria-label", matcha ? "抹茶拿铁制作演示" : "拿铁制作演示");
    film.load(drinkScene.clip(matcha ? "matcha" : "latte"));
  });

  demonstration.photos(drinkScene.assets).then(photos => {
    film = demonstration.mount(figure, (ctx, clip, t) => drinkScene.paint(ctx, photos, clip, t));
    film.load(drinkScene.clip(active));
    flavor.hidden = false;
    if (cards.has(location.hash.slice(1))) picker.scrollIntoView({ block: "start", behavior: "instant" });
  }).catch(error => console.error("饮品演示未载入", error));
})();
