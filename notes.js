"use strict";

(() => {
  const tabs = document.querySelector(".note-tabs");
  const sectionHash = "#" + tabs.closest("[data-section]").id;
  const links = [...tabs.querySelectorAll("a")];
  const panels = links.map(link => document.getElementById(link.hash.slice(1)));

  function select(index) {
    links.forEach((link, i) => {
      const active = i === index;
      link.setAttribute("aria-selected", String(active));
      link.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
  }

  function followHash() {
    const hash = window.location.hash;
    const index = links.findIndex(link => link.hash === hash);
    if (index >= 0) select(index);
    else if (hash === sectionHash || hash === "#last-slide") select(0);
  }

  // Keep the links and all four articles readable when scripting is unavailable.
  tabs.setAttribute("role", "tablist");
  links.forEach((link, index) => {
    link.setAttribute("role", "tab");
    link.setAttribute("aria-controls", panels[index].id);
    panels[index].setAttribute("role", "tabpanel");
    panels[index].tabIndex = 0;

    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      // Update shareable links without moving the tabs under the pointer.
      if (window.location.hash !== link.hash) window.history.pushState(null, "", link.hash);
      select(index);
    });

    link.addEventListener("keydown", event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      let next = index;
      switch (event.key) {
        case "ArrowLeft": next = (index + links.length - 1) % links.length; break;
        case "ArrowRight": next = (index + 1) % links.length; break;
        case "Home": next = 0; break;
        case "End": next = links.length - 1; break;
        case " ": break;
        default: return;
      }
      event.preventDefault();
      links[next].focus({ preventScroll: true });
      links[next].click();
    });
  });

  // Keep the illustration local. The separate caption link names its destination.
  const tipDialog = document.createElement("dialog");
  tipDialog.className = "note-dialog";
  tipDialog.setAttribute("aria-labelledby", "tip-title");
  tipDialog.setAttribute("aria-describedby", "tip-copy");
  tipDialog.setAttribute("closedby", "any");
  tipDialog.innerHTML = `
    <h2 id="tip-title"></h2>
    <p id="tip-copy"></p>
    <form method="dialog"><button autofocus>关闭</button></form>`;
  document.body.append(tipDialog);

  for (const prompt of document.querySelectorAll("[data-tip]")) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "note-tip";
    button.setAttribute("aria-haspopup", "dialog");
    button.textContent = prompt.textContent;
    button.addEventListener("click", () => {
      tipDialog.querySelector("h2").textContent = button.textContent;
      tipDialog.querySelector("p").textContent = prompt.dataset.tip;
      tipDialog.showModal();
    });
    prompt.replaceWith(button);
  }

  select(0);
  followHash();
  window.addEventListener("hashchange", followHash);
})();
