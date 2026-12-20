"use strict";

function createAlbum({ el, sheets, shift, load, save, note }) {
  const { profiles, guests, guestById, Guestbook } = CafePeople;
  const panel = el("album-panel");
  const roster = el("roster");
  const readBook = () => new Guestbook(load("visits", {}), Coffee.menu, Coffee.pastries);
  let book = readBook();
  let selected = 0;
  let unlockedPerson = null;

  function persist() {
    if (!save("visits", book.snapshot())) {
      note("浏览器没有保存图鉴。这一页关闭前，记录仍在。");
      return false;
    }
    return true;
  }
  function meet(order) {
    if (book.meet(order)) persist();
    if (order) Coffee.prepareVisit(order, book.records[guestById[order.person].key]);
  }
  function readStory(order) {
    if (book.readStory(order)) persist();
  }
  function serve(order, drink, color) {
    if (!book.serve(order, drink, color)) return;
    const guest = guestById[order.person];
    persist();
    if (book.records[guest.key].cups === 1) open(order.person, true);
  }

  function history(profile, record) {
    if (profile.key === "barista") {
      return "已为客人做了 " + book.cups + " 杯咖啡";
    }
    if (!record) return "还没见过面";
    const here = shift.order?.person === profile.person;
    const last = record.last ? Coffee.drinkName(record.last, record.iced) : "";
    if (record.cups) {
      const style = Coffee.cups[record.color] && Coffee.cupLabel(record.color, record.iced);
      return "已送 " + record.cups + " 杯　最近一杯 · " + last + (style ? " · " + style : "") + (record.takeaway ? " · 外带" : "");
    }
    return here ? "正在店里 · " + Coffee.drinkName(shift.order.kind, shift.order.iced) : "已经见过面";
  }

  function portrait(canvas, profile, locked, options) {
    const ctx = canvas.getContext("2d");
    CafePixels.person(ctx, sheets, profile.person, options);
    if (!locked) return;
    ctx.save();
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#473c38";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  function showProfile(index) {
    selected = index;
    const profile = profiles[index];
    const cat = profile.key === "chestnut";
    const guest = profile.person >= 0;
    const record = book.records[profile.key];
    const gotNote = !!record?.cups;
    const locked = guest && !gotNote;
    el("profile-new").hidden = !gotNote || profile.person !== unlockedPerson;
    for (const [i, btn] of buttons.entries()) btn.setAttribute("aria-pressed", String(i === index));
    el("profile-number").textContent = "No. " + String(index + 1).padStart(2, "0");
    el("profile-name").textContent = locked ? "？？？" : profile.name;
    el("profile-role").textContent = locked ? "" : profile.role;
    el("profile-bio").textContent = locked ? "" : profile.bio;
    el("profile-room").classList.toggle("locked", locked);
    el("letter").classList.toggle("waiting", locked);
    el("costumes").hidden = !cat;
    el("next-line").hidden = !cat;
    const recall = el("last-reply");
    recall.hidden = !gotNote;
    recall.textContent = "上次的对话";
    let reading = false;
    recall.onclick = !gotNote ? null : () => {
      reading = !reading;
      const last = Coffee.counterOrder(profile.person, record.last, record.iced, record.pastry, record.repeat, record.takeaway);
      recall.textContent = reading ? "读留言" : "上次的对话";
      el("letter-title").textContent = reading ? Coffee.drinkName(last.kind, last.iced) + (last.takeaway ? " · 纸杯外带" : "") : profile.name + "的留言";
      el("letter-body").textContent = reading ? last.wish + "　" + last.reply : profile.note;
    };
    el("figure-cat").hidden = !cat;
    el("figure").hidden = cat;
    if (cat) wardrobe.showLine();
    else {
      el("profile-history").textContent = locked ? (record ? "已见面 · 尚未解锁" : "尚未见面") : history(profile, record);
      el("letter-title").textContent = locked ? "未拆的便笺" : guest ? profile.name + "的留言" : "店内便笺";
      el("letter-body").textContent = locked ? "第一次把点的饮品送对，就能解锁这位客人的介绍和留言。" : profile.note;
      portrait(el("figure"), profile, locked, {
        holding: gotNote, color: record?.color, iced: record?.iced, waving: profile.key === "barista"
      });
    }
  }

  const buttons = profiles.map((profile, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-controls", "profile-name");
    const name = document.createElement("span");
    let picture;
    if (profile.key === "chestnut") {
      picture = document.createElement("i");
      picture.className = "cat-art";
    } else {
      picture = document.createElement("canvas");
      picture.width = picture.height = 180;
      picture.setAttribute("aria-hidden", "true");
    }
    btn.append(picture, name);
    btn.onclick = () => showProfile(index);
    roster.append(btn);
    return btn;
  });
  const wardrobe = Chestnut.createWardrobe({ el, load, save, note, shift });

  function refresh() {
    el("progress").textContent = "见过 " + book.met + " / " + guests.length + "　解锁 " + book.notes + " / " + guests.length;
    for (const [i, btn] of buttons.entries()) {
      const profile = profiles[i];
      const record = book.records[profile.key];
      const locked = profile.person >= 0 && !record?.cups;
      const name = btn.querySelector("span");
      name.textContent = locked ? "？？？" : profile.name;
      btn.setAttribute("aria-label", locked ? "未解锁的客人 " + (i + 1) : profile.name);
      btn.style.setProperty("--tint", locked ? "#d7cbb7" : profile.tint);
      btn.classList.toggle("unmet", locked);
      btn.classList.toggle("signed", !!record?.cups);
      const canvas = btn.querySelector("canvas");
      if (canvas) portrait(canvas, profile, locked, { portrait: true });
    }
    showProfile(selected);
  }

  function open(person = shift.order?.person ?? -1, justUnlocked = false) {
    if (panel.open) return;
    unlockedPerson = justUnlocked ? person : null;
    selected = profiles.findIndex(profile => profile.person === person);
    el("profile-room").src = el("backdrop").src;
    refresh();
    panel.showModal();
    panel.scrollTop = 0;
    const btn = buttons[selected];
    roster.scrollTop = btn.offsetTop - roster.offsetTop - (roster.clientHeight - btn.offsetHeight) / 2;
  }
  el("album").onclick = () => open();
  el("open-wardrobe").onclick = () => {
    el("decor-panel").close();
    open(-2);
  };
  el("portrait").onclick = () => open(el("face").hidden ? shift.order.person : -2);
  roster.addEventListener("keydown", event => {
    const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = (buttons.indexOf(event.target) + delta + buttons.length) % buttons.length;
    buttons[next].focus();
    showProfile(next);
  });
  for (const image of [sheets.idle, sheets.served, sheets.neighbors, sheets.yue, sheets.town,
    sheets.stride, sheets.winter, sheets.weave].filter(Boolean)) {
    image.addEventListener("load", () => { if (panel.open) refresh(); });
  }
  window.addEventListener("storage", event => {
    if (event.key !== "sunny-cafe.visits" && event.key !== null) return;
    book = readBook();
    if (panel.open) refresh();
  });
  function returning(order) { return !!book.records[guestById[order.person].key]?.cups; }
  return { open, meet, serve, returning, readStory, updateOutfit: wardrobe.updateLabel };
}
