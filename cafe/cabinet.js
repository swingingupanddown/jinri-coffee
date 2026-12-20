"use strict";

const CafeCabinet = (() => {
  const { cards, byKey, picture, scene } = typeof module !== "undefined" ? require("./keepsakes.js") : CafeKeepsakes;
  const { guestById, responses } = typeof module !== "undefined" ? require("./people.js") : CafePeople;
  const conversations = typeof module !== "undefined" ? require("./conversations.js") : CafeConversations;
  const cardOf = order => byKey[guestById[order.person].key];
  const line = s => typeof s === "string" && s.length <= 512;
  const exchange = lines => Array.isArray(lines) && lines.length <= 9 && lines.length % 2 === 1 &&
    lines.every(line) && !!lines.at(-1);
  // A callback that assumes a particular conversation needs that conversation first.
  const references = {
    man: [1, /首歌|点歌|放歌|听两首/],
    zhai: [0, /故事|给孩子们念|三只小猪/], ke: [2, /馄饨/]
  };

  class Collection {
    constructor(saved, random = Math.random) {
      this.random = random;
      this.records = {};
      for (const { key } of cards) {
        const old = saved?.[key];
        const pages = Array.isArray(old?.pages) ? old.pages.filter(exchange).slice(0, 128) : [];
        this.records[key] = {
          misses: Number.isInteger(old?.misses) && old.misses >= 0 ? Math.min(4, old.misses) : 0,
          recent: Array.isArray(old?.recent) ? old.recent.filter(line).slice(-2) : [],
          // Older saves have a receipt and no introduction. Keep those items unlocked.
          intro: exchange(old?.intro) ? old.intro : null,
          invited: !pages.length && old?.invited === true,
          context: old?.context === true, pages
        };
      }
    }
    get count() { return cards.filter(c => this.records[c.key].pages.length).length; }

    prepare(order) {
      const visit = order?.visit;
      if (!visit || visit.prepared) return;
      visit.prepared = true;
      const card = cardOf(order);
      const { pages, recent, context } = this.records[card.key];
      const { topics, chat } = guestById[order.person];
      const allowed = text => !recent.includes(text) &&
        (!order.takeaway || !/坐|歇一会|慢慢来|不赶时间|摊一桌/.test(text));
      const ready = i => references[card.key]?.[0] !== i || context;
      const later = pages.length && ready(2) && allowed(card.later);
      const fresh = card.chat.filter(([text], i) => ready(i) && allowed(text));
      const draw = pool => pool[Math.floor(this.random() * pool.length)];
      const roll = this.random();
      if (later && roll < .2) visit.topic = card.later;
      else if (fresh.length && roll < (later ? .6 : .45)) visit.topic = draw(fresh)[0];
      else if (visit.topic === card.later || !allowed(visit.topic)) {
        const pool = [chat.before, ...Object.values(topics).flat()];
        visit.topic = draw(pool.filter(text => text !== card.later && allowed(text)));
      }
    }

    choices(order, text) {
      const original = responses.get(text);
      if (original) return original;
      const card = cardOf(order);
      if (card.key === "shen" && text === card.chat[1][0]) {
        return [card.chat[1].slice(1), ["浅的这块。", "这是枫木。摸起来也细，磨一磨就很光滑。"]];
      }
      const scene = card.chat.find(([first]) => first === text);
      return scene && [scene.slice(1)];
    }

    // Pages alternate guest and player lines. Stories start with an empty guest line.
    finish(order, lines) {
      const visit = order?.visit;
      if (!visit || visit.pending || !exchange(lines)) return null;
      const card = cardOf(order);
      const record = this.records[card.key];
      const topic = lines[0] || lines[1];
      record.recent = [...record.recent.filter(s => s !== topic), topic].slice(-2);
      if (references[card.key]?.[1].test(lines.join(""))) record.context = true;
      if (record.pages.length) {
        if (!record.pages.some(page => page.length === lines.length && page.every((s, i) => s === lines[i]))) {
          record.pages.push(lines);
        }
        return null;
      }
      if (visit.giftChecked) return null;
      visit.giftChecked = true;
      // Roll for the introduction only. A conversation interrupted before the
      // player's reply can be picked up on another visit without rolling again.
      const started = Object.values(this.records).some(r => r.pages.length || r.intro || r.invited);
      if (!record.intro && !record.invited && started && record.misses < 4 && this.random() >= .25) {
        record.misses++;
        return null;
      }
      record.misses = 0;
      record.invited = true;
      const stage = record.intro ? 2 : 1;
      visit.keepsake = { stage, source: lines };
      visit.pending = scene(card, stage)[0];
      return this.current(order);
    }

    current(order) {
      const event = order?.visit?.keepsake;
      if (!event) return null;
      const card = cardOf(order);
      return { card, stage: event.stage, lines: scene(card, event.stage) };
    }

    // The invitation remains pending until the player actually replies.
    approach(order) {
      const event = this.current(order);
      if (!event || order.visit.keepsake.started) return;
      const { keepsake } = order.visit;
      keepsake.started = true;
      const lead = conversations.leads[event.card.key][event.stage - 1];
      keepsake.source = [...keepsake.source, lead, event.lines[0]];
    }

    answer(order) {
      const event = this.current(order);
      if (!event) return null;
      const { visit } = order;
      const { source } = visit.keepsake;
      const record = this.records[event.card.key];
      delete visit.keepsake;
      delete visit.pending;
      if (!record.invited || record.pages.length || event.stage !== (record.intro ? 2 : 1) || !exchange(source)) return null;
      record.invited = false;
      if (references[event.card.key]?.[1].test(event.lines.join(""))) record.context = true;
      if (event.stage === 1) record.intro = source;
      else record.pages.push(source);
      return event;
    }
  }
  return { Collection, cards, picture, scene };
})();

if (typeof module !== "undefined") module.exports = CafeCabinet;

function createCabinet({ el, load, save, note, sheets }) {
  const { Collection, cards, picture, scene } = CafeCabinet;
  const panel = el("cabinet-panel"), door = el("cabinet"), gift = el("gift");
  const restore = () => new Collection(load("keepsakes", {}));
  let book = restore();
  const buttons = [];
  let selected = Math.max(0, cards.findIndex(c => book.records[c.key].intro || book.records[c.key].pages.length));
  let page = 0, timer;
  const pagesOf = index => {
    const { intro, pages } = book.records[cards[index].key];
    return intro ? [intro, ...pages] : pages;
  };
  const number = i => String(i + 1).padStart(2, "0");

  function write(speaker, text) {
    const row = document.createElement("p");
    const name = document.createElement("b");
    name.textContent = speaker;
    row.append(name, text);
    el("memory-lines").append(row);
    return row;
  }
  function read(index) {
    const card = cards[selected], pages = pagesOf(selected);
    const { intro } = book.records[card.key];
    const first = !!intro && index === 0;
    const received = index === Number(!!intro);
    page = index;
    el("page-title").textContent = (first ? "第一次聊起" : received ? "收下那天" : "后来聊过") +
      (pages.length > 1 ? "　" + (page + 1) + " / " + pages.length : "");
    el("page-prev").hidden = el("page-next").hidden = pages.length < 2;
    el("page-prev").disabled = page === 0;
    el("page-next").disabled = page === pages.length - 1;
    el("memory-lines").replaceChildren();
    el("memory-lines").scrollTop = 0;
    const source = pages[page];
    const script = intro ? scene(card, first ? 1 : 2) : [card.gift];
    const linked = (first || received) && source.at(-1) === script[0];
    const conversation = linked ? source.slice(0, -2) : source;
    const images = new Set([CafeConversations.route(conversation)?.exhibit]);
    if (first) images.add(CafeConversations.giftExhibit(card.key, 1));
    for (const image of images) {
      if (!image) continue;
      const view = document.createElement("button");
      view.className = "talk-option";
      view.textContent = image === "street" ? "翻看老照片" : "再看" + CafeConversations.frames(image)[0].title;
      view.onclick = () => CafeConversations.exhibit(el, image, card.name, "回到对话");
      el("memory-lines").append(view);
    }
    source.forEach((text, i) => {
      if (!text) return;
      const row = write(text.startsWith("*") ? "动作" : i % 2 ? "你" : card.name, text.replace(/^\*/, ""));
      if (linked && i === source.length - 2) row.className = "receipt";
    });
    if (!first && !received) return;
    script.forEach((text, i) => {
      if (linked && !i) return;
      const who = i === 1 ? "你" : text.startsWith("*") ? "动作" : card.name;
      const row = write(who, text.replace(/^\*/, ""));
      if (i === 0) row.className = "receipt";
    });
  }
  function select(index) {
    selected = index;
    const card = cards[index], record = book.records[card.key];
    const unlocked = !!record.pages.length, known = unlocked || !!record.intro;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    el("memory-no").textContent = number(index) + " / " + cards.length;
    el("memory-owner").textContent = known ? card.name : "？？？";
    el("memory-role").textContent = known ? card.role : "还没收到纪念品";
    el("memory-face").hidden = el("memory-pages").hidden = !known;
    el("memory-help").hidden = known;
    el("memory-name").textContent = unlocked ? card.title : known ? "聊到一半 · 1 / 2" : "一点线索";
    el("memory-desc").textContent = unlocked ? card.desc : card.hint +
      (known ? "下次" + card.name + "来店，再聊聊吧。" : "");
    el("memory-icon").disabled = !unlocked;
    el("memory-icon").innerHTML = picture(index);
    el("memory-icon").setAttribute("aria-label", unlocked ? "放大查看" + card.title : "还未收下");
    el("memory-icon").onclick = unlocked ? () => CafeKeepsakes.inspect(el, index) : null;
    if (known) {
      const profile = CafePeople.guests.find(g => g.key === card.key);
      CafePixels.person(el("memory-face").getContext("2d"), sheets, profile.person, { portrait: true });
      read(unlocked && record.intro ? 1 : 0);
    } else {
      el("memory-lines").replaceChildren();
    }
  }
  for (const size of [6, 5, 6, 5]) {
    const shelf = document.createElement("div");
    shelf.className = "gift-shelf";
    el("shelves").append(shelf);
    for (let n = 0; n < size; n++) {
      const i = buttons.length;
      const button = document.createElement("button");
      button.className = "gift-slot";
      button.onclick = () => select(i);
      shelf.append(button);
      buttons.push(button);
    }
  }
  el("page-prev").onclick = () => { if (page) read(page - 1); };
  el("page-next").onclick = () => { if (page + 1 < pagesOf(selected).length) read(page + 1); };
  function refresh() {
    el("cabinet-count").textContent = "已收下 " + book.count + " / " + cards.length;
    buttons.forEach((button, i) => {
      const card = cards[i], record = book.records[card.key], unlocked = !!record.pages.length;
      button.dataset.state = unlocked ? "received" : record.intro ? "started" : "locked";
      button.innerHTML = picture(i);
      const plate = document.createElement("span");
      plate.textContent = unlocked ? card.name : "？？？";
      button.append(plate);
      if (!unlocked && record.intro) {
        const progress = document.createElement("small");
        progress.textContent = "1/2";
        button.append(progress);
      }
      button.setAttribute("aria-label", unlocked ? card.name + " · " + card.title :
        record.intro ? card.name + " · 已聊一次" : "第 " + number(i) + " 格 · 查看线索");
    });
    select(selected);
  }
  window.addEventListener("storage", event => {
    if (event.key !== "sunny-cafe.keepsakes" && event.key !== null) return;
    book = restore();
    if (panel.open) refresh();
  });
  door.onclick = () => {
    gift.hidden = true;
    door.classList.remove("new-gift");
    refresh();
    panel.showModal();
  };
  function persist() {
    if (!save("keepsakes", book.records)) note("浏览器无法保存，纪念品暂时只留在这次营业里。");
  }
  function finish(order, lines) {
    const event = book.finish(order, lines);
    persist();
    return event;
  }
  function answer(order) {
    const event = book.answer(order);
    if (!event) return null;
    persist();
    const { card, stage } = event;
    selected = cards.indexOf(card);
    door.classList.add("new-gift");
    gift.querySelector("i").innerHTML = stage === 2 ? picture(selected) : "";
    gift.querySelector("strong").textContent = stage === 2 ? "收到了" + card.name + "的" + card.title : card.name + " · 纪念品对话 1 / 2";
    gift.querySelector("p").textContent = stage === 2 ? "已放进纪念品柜，可以回看两次对话了。" : "下次见面，记得接着聊。";
    gift.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { gift.hidden = true; }, 5200);
    return event;
  }
  return { prepare: order => book.prepare(order), choices: (order, text) => book.choices(order, text),
    approach: order => book.approach(order), current: order => book.current(order), finish, answer };
}
