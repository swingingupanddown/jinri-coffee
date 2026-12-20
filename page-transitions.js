"use strict";

(() => {
  if (!("onpagereveal" in window)) return;

  const pages = ["index.html", "beans.html", "pour-over.html", "espresso.html", "drinks.html"];
  const site = new URL(".", window.location.href);
  let keyboardDestination;
  let capturedPhoto;

  function pageName(entry) {
    if (!entry?.url) return;
    const url = new URL(entry.url);
    if (url.origin !== site.origin || !url.pathname.startsWith(site.pathname)) return;
    const name = url.pathname.slice(site.pathname.length) || "index.html";
    if (pages.includes(name)) return name;
  }

  function getPages(activation) {
    const from = pageName(activation?.from);
    const to = pageName(activation?.entry);
    if (!from || !to || from === to) return;
    // Practice and other deep links skip the chapter's opening photo.
    const article = from === "index.html" ? activation.entry : to === "index.html" ? activation.from : null;
    return { from, to, sharePhoto: article && !new URL(article.url).hash };
  }

  function isBack(activation, { from, to }) {
    if (activation.navigationType === "traverse" && activation.from.index >= 0 && activation.entry.index >= 0) {
      return activation.entry.index < activation.from.index;
    }
    return pages.indexOf(to) < pages.indexOf(from);
  }

  function findPhoto(page, otherPage) {
    const onHome = page === "index.html";
    const image = document.querySelector(onHome
      ? `.cover-chapters a[href="${otherPage}"] img`
      : ".article-header img");
    if (!image?.complete || !image.naturalWidth) return;
    const rect = image.getBoundingClientRect();
    const frame = onHome ? image.parentElement.getBoundingClientRect() : rect;
    const width = Math.min(rect.right, frame.right, window.innerWidth) - Math.max(rect.left, frame.left, 0);
    const height = Math.min(rect.bottom, frame.bottom, window.innerHeight) - Math.max(rect.top, frame.top, 0);
    if (width > 0 && height > 0 && width >= rect.width * .85 && height >= rect.height * .55) return image;
  }

  function capturePhoto(page, otherPage, afterCapture) {
    capturedPhoto?.image.removeAttribute("data-page-photo");
    capturedPhoto = undefined;
    const image = findPhoto(page, otherPage);
    if (!image) return;

    const snapshot = { image };
    capturedPhoto = snapshot;
    image.setAttribute("data-page-photo", "");
    // A page restored from history can own a new snapshot before an old promise settles.
    const release = () => {
      if (capturedPhoto !== snapshot) return;
      image.removeAttribute("data-page-photo");
      capturedPhoto = undefined;
    };
    afterCapture.then(release, release);
    return true;
  }

  window.addEventListener("click", (event) => {
    keyboardDestination = event.detail === 0 ? event.target?.closest?.("a[href]")?.href : undefined;
  }, { capture: true, passive: true });

  window.addEventListener("pageswap", ({ activation, viewTransition }) => {
    const keyboard = keyboardDestination && keyboardDestination === activation?.entry?.url;
    keyboardDestination = undefined;
    if (!viewTransition) return;
    // The outgoing document never plays the view transition.
    viewTransition.ready.catch(() => {});
    if (keyboard) {
      viewTransition.skipTransition();
      return;
    }
    const pair = getPages(activation);
    if (!pair) return;
    viewTransition.types?.add("page-leaving");
    if (pair.sharePhoto) capturePhoto(pair.from, pair.to, viewTransition.finished);
  });

  window.addEventListener("pagereveal", ({ viewTransition }) => {
    const activation = window.navigation?.activation;
    const pair = getPages(activation);
    if (!pair || !viewTransition) return;
    viewTransition.ready.catch(() => {});

    const header = document.querySelector(".site-header");
    if (header) {
      const edge = Math.max(0, header.getBoundingClientRect().bottom);
      document.documentElement.style.setProperty("--page-header-edge", `${edge}px`);
    }
    viewTransition.types?.add("page-entering");
    if (isBack(activation, pair)) viewTransition.types?.add("page-back");
    if (pair.sharePhoto && capturePhoto(pair.to, pair.from, viewTransition.ready)) viewTransition.types?.add("page-with-photo");
  });
})();
