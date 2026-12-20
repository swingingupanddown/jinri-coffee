"use strict";

(() => {
  const el = id => document.getElementById(id);
  const board = el("board");
  const ctx = board.getContext("2d");
  const creamArt = el("cream-art");
  const cupArt = el("cup-art");
  const sheets = Object.fromEntries([...el("sprites").children].map(img => [img.dataset.pose, img]));
  const player = el("player").querySelector("canvas").getContext("2d");
  const visitor = el("visitor").querySelector("canvas").getContext("2d");
  const traveler = el("traveler");
  const goodbye = el("goodbye");
  const travelerCtx = traveler.querySelector("canvas").getContext("2d");
  const cat = el("cat-idle");
  let catTick, catOutfit;
  const tables = new CafeSeating.DiningRoom(Math.random);
  const sitting = document.createElement("canvas");
  sitting.width = 204;
  sitting.height = 320;
  const sittingCtx = sitting.getContext("2d");
  const chairs = ["", "-back", "-near"].map(suffix => {
    const actor = el("diner" + suffix);
    const canvas = actor.querySelector("canvas");
    canvas.width = CafeSeating.canvasWidth;
    canvas.height = CafeSeating.canvasHeight;
    return { actor, ctx: canvas.getContext("2d"),
      front: el("seat-front" + suffix), plate: el("table-plate" + suffix) };
  });
  let roomAspect;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const prefix = "sunny-cafe.";
  function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; }
    catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(prefix + key, JSON.stringify(value)); return true; }
    catch { return false; }
  }

  const url = new URL(location.href);
  const winter = load("christmas", null);
  const shift = new Coffee.Shift(load("taught", false), Math.random, url.searchParams.get("guest"), winter?.on === true);
  const reviewTurns = load("reviewTurns", null);
  if (reviewTurns && typeof reviewTurns === "object" && !Array.isArray(reviewTurns)) shift.reviewTurns = reviewTurns;
  const { menu, meters, kindOf, cups, cupIndex, cupLabel, drinkName, pastries, toppings } = Coffee;
  const portions = Coffee.bakeryTotals(load("bakery", {})).counts;
  const cupName = cup => drinkName(kindOf(cup), cup.iced);
  const toppingName = cup => Object.hasOwn(toppings, cup.topping) ? " · " + toppings[cup.topping] : "";
  const art = Coffee.makeArt();
  const book = load("journal", []);
  const entries = Array.isArray(book) ? book.filter(item => item?.cup && (
    item.image === null ? !item.verdict && cupIndex(item.cup.color) === item.cup.color :
      typeof item.image === "string" && item.image.startsWith("data:image/png;base64,")
  )) : [];
  // Preserve the original journal images and cup counts when retiring iced recipes.
  for (const { cup } of entries) {
    if (cup.iced && !cup.milk && !cup.water) { cup.iced = false; cup.ice = 0; }
    if (cup.iced && cup.foam) cup.foam = 0;
  }
  const hero = { ...CafeSeating.bar, faceRight: false };
  const narrow = matchMedia("(max-width: 560px)");
  const guestPosition = () => narrow.matches ? .443 : .428;
  let settling = null;
  let pickup = null;
  const pickupTime = 4000;
  let style, path, departure = null, queuedVisit = null;
  let aisleFreeAt = 0;
  const sitDuration = () => (path?.duration || 0) + 170;
  let destination, visitTime = reduce.matches ? 0 : 850, lastFrame = performance.now();
  let seatedTime = 0, idleTime = 0, restingSince = 0, repaintIn = 0;
  tables.sit(shift.order?.person === 1 ? 0 : 1, { color: 0, iced: false }, null, 1);
  let view = "room", saved = false, sound = false, noteTimer;
  let running = false, amount = 0, guide = false;
  let workshop, freshPour = true;
  let stirDrag = null;
  let result;
  const album = createAlbum({ el, sheets, shift, load, save, note });
  const cabinet = typeof createCabinet === "function" ? createCabinet({ el, load, save, note, sheets }) : null;
  const packed = () => shift.order?.takeaway ? "已装袋" : "已装盘";

  function note(message) {
    clearTimeout(noteTimer);
    el("note").hidden = false;
    el("note").textContent = message;
    noteTimer = setTimeout(() => { el("note").hidden = true; }, 2600);
  }

  function button(parent, text, action, style = "btn quiet") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = style;
    b.textContent = text;
    b.addEventListener("click", action);
    el(parent).append(b);
    return b;
  }
  const choice = (text, action, active) => button("choices", text, action, active ? "btn selected" : "btn quiet");
  const primary = (text, action) => button("actions", text, action, "btn primary");
  const minor = (text, action) => button("actions", text, action, "minor");

  const shelf = el("cup-shelf");
  const rows = Array.from({ length: 3 }, () => {
    const row = document.createElement("div");
    row.className = "cup-row";
    shelf.append(row);
    return row;
  });
  const cupButtons = cups.map(({ shape }, index) => {
    const pick = document.createElement("button");
    const picture = document.createElement("canvas");
    picture.width = 208;
    picture.height = 152;
    picture.setAttribute("aria-hidden", "true");
    const tag = document.createElement("span");
    pick.append(picture, tag);
    pick.onclick = () => takeCup(index);
    const row = shape === "paper" ? index % 3 : Math.floor(index / 3);
    rows[row].append(pick);
    return pick;
  });

  function paintShelf() {
    const { iced } = shift.cup;
    const takeaway = !!shift.order?.takeaway;
    shelf.classList.toggle("takeaway", takeaway);
    cupButtons.forEach((pick, index) => {
      const cup = cups[index];
      pick.hidden = takeaway && cup.shape !== "paper";
      const name = cupLabel(index, iced);
      pick.querySelector("span").textContent = iced ? cup.name.replace(/纸杯$/, "") : cup.name;
      pick.title = !iced && cup.shape === "paper" ? "纸杯可选雪顶，也可以亲手拉花" : name;
      pick.setAttribute("aria-label", name);
      const surface = pick.querySelector("canvas").getContext("2d");
      surface.setTransform(2, 0, 0, 2, 0, 0);
      CafePixels.drawCup(surface, index, iced, cupArt);
    });
  }

  function drinkMenu(wanted, iced) {
    el("drink-menu").replaceChildren();
    el("drink-menu").dataset.count = shift.choices.length;
    for (const kind of shift.choices) {
      const pick = button("drink-menu", "", () => {
        cafeSounds.tap();
        shift.mix(kind);
        show("work");
      }, "drink");
      const image = document.createElement("canvas");
      image.width = 80;
      image.height = 64;
      image.setAttribute("aria-hidden", "true");
      CafePixels.drawDrink(image.getContext("2d"), kind, iced, shift.cup.color);
      const tag = document.createElement("span");
      tag.textContent = drinkName(kind, iced);
      if (menu[kind].seasonal) pick.classList.add("holiday-drink");
      pick.append(image, tag);
      if (kind === wanted && iced === !!(shift.order || shift.target)?.iced) {
        pick.setAttribute("aria-current", "true");
        pick.title = shift.order ? "客人点的饮品" : "手账里的饮品";
      }
    }
  }

  function displayPastry(icon, key) {
    icon.hidden = !key;
    icon.dataset.pastry = key || "";
  }
  function plate(key) {
    shift.plate(key);
    el("bakery-panel").close();
    cafeSounds.tap();
    show(view);
    note(key ? pastries[key].name + packed() + "。" : "已经取下点心。");
  }
  function openBakery() {
    if (destination?.done) return;
    const order = shift.order;
    const closed = view === "result";
    el("bakery-total").textContent = "已为客人送上 " + Coffee.bakeryTotals(portions).served + " 份点心";
    el("bakery-help").textContent = closed ? "这份订单已结束。下一杯再配点心吧。"
      : !order ? "挑一份点心带去窗边吧。"
      : order?.takeaway ? (order.pastry ? order.name + "要一份" + pastries[order.pastry].name + "。" : "") + "点一下装袋，和咖啡一起带走。"
      : order.pastry ? order.name + "点了" + pastries[order.pastry].name + "。点一下装盘，和咖啡一起送过去。"
      : "想给" + order.name + "配一份点心吗？也可以只送饮品。";
    el("unplate").textContent = order?.takeaway ? "取出点心" : "取下点心";
    el("unplate").hidden = !shift.pastry || closed;
    el("bakes").replaceChildren();
    for (const [key, item] of Object.entries(pastries)) {
      const pick = button("bakes", "", () => plate(key), "bake");
      pick.disabled = closed;
      pick.setAttribute("aria-pressed", String(shift.pastry === key));
      const image = document.createElement("i");
      image.className = "pastry";
      image.setAttribute("aria-hidden", "true");
      displayPastry(image, key);
      const tag = document.createElement("strong");
      tag.textContent = item.name;
      pick.append(image, tag);
      if (key === shift.pastry || key === order?.pastry) {
        const status = document.createElement("small");
        status.textContent = key === shift.pastry ? (closed && result.ok ? "已送上" : packed()) : "客人点单";
        pick.append(status);
      }
    }
    el("bakery-panel").showModal();
  }
  el("bakery").onclick = openBakery;
  el("unplate").onclick = () => plate(null);
  function pastryButton() {
    const label = shift.pastry ? packed() + " · " + pastries[shift.pastry].name : "烘焙柜";
    choice(label, openBakery, shift.needsPastry).setAttribute("aria-haspopup", "dialog");
  }

  function say(title, text, customer = false) {
    const chat = el("chat"), ask = el("ask-story"), answers = el("responses");
    const caption = el("chat-cue"), inspect = el("inspect-chat");
    inspect.hidden = true;
    inspect.onclick = null;
    caption.hidden = true;
    el("stage").hidden = false;
    el("stage").textContent = title;
    el("sentence").textContent = text;
    const talking = customer && view === "result" && result.ok && (!shift.order.takeaway || pickup);
    el("actions").hidden = false;
    chat.hidden = !talking;
    ask.hidden = answers.hidden = true;
    answers.replaceChildren();
    chat.onclick = ask.onclick = null;
    if (talking) {
      chat.textContent = "聊两句";
      const { order } = shift;
      const { visit } = order;
      const story = !visit.read && CafePeople.guestById[order.person].story[visit.chapter];
      const showLine = (line, cue, image) => {
        chat.hidden = ask.hidden = answers.hidden = true;
        answers.replaceChildren();
        el("stage").hidden = true;
        el("actions").hidden = !!pickup && !!visit.pending;
        caption.hidden = false;
        caption.textContent = !cue ? "聊两句" : cue.startsWith("*") ? cue.slice(1) :
          (cue.endsWith("？") ? "你问" : "你说") + "「" + cue + "」";
        el("sentence").textContent = line.replace(/^\*/, "").replaceAll("\n", "");
        inspect.hidden = !image;
        if (image) {
          inspect.textContent = image === "street" ? "翻看老照片" : "再看一眼";
          inspect.onclick = () => CafeConversations.exhibit(el, image, order.name);
        }
      };
      const done = (response, cue, image) => {
        visit.exchange = [response, cue, image];
        showLine(...visit.exchange);
        if (pickup) leaveWithCup();
      };
      const option = (label, callback) => {
        answers.hidden = false;
        const b = button("responses", label.replace(/^\*/, ""), () => {
          if (shift.order !== order || b.disabled) return;
          b.disabled = true;
          callback();
        }, "talk-option");
      };
      const giftTalk = (event, opening = false) => {
        const { card, stage, lines: [opener, reply] } = event;
        const { source, started } = visit.keepsake;
        if (!started) {
          const image = CafeConversations.route(source)?.exhibit;
          showLine(source.at(-1), source.at(-2), image);
          option(CafeConversations.leads[card.key][stage - 1], () => {
            cabinet.approach(order);
            giftTalk(event, true);
          });
          option("下回再聊", () => {
            delete visit.keepsake;
            delete visit.pending;
            done(source.at(-1), source.at(-2), image);
          });
          return;
        }
        const image = CafeConversations.giftExhibit(card.key, stage);
        showLine(opener, source.at(-2), image);
        option(reply, () => {
          const heard = cabinet.answer(order);
          if (!heard) return done("这段对话已经记下了。", reply);
          const reveal = stage === 2 ? card.key : image;
          done(heard.lines[2], reply, reveal);
          if (reveal && !image) CafeConversations.exhibit(el, reveal, card.name, "收好");
        });
        if (image && opening) inspect.onclick();
      };
      const advance = (lines, opening = true) => {
        const route = typeof CafeConversations !== "undefined" && CafeConversations.route(lines);
        // An invitation can be reached from either button. Only advance the
        // story once the player has accepted it, never on a refusal or redraw.
        if (story && !visit.read && !route?.end && opening) {
          const exchange = lines[0] ? lines : lines.slice(2);
          if (exchange[0] === story[1] && (exchange.length > 1 || !CafePeople.responses.has(story[1]))) {
            album.readStory(order);
          }
        }
        const image = route?.exhibit;
        const choices = lines.length === 1
          ? cabinet?.choices(order, lines[0]) || CafePeople.responses.get(lines[0])
          : route?.choices;
        if (choices) {
          visit.thread = lines;
          visit.pending = lines.at(-1);
          showLine(visit.pending, lines.at(-2), image);
          for (const [reply, response] of choices) {
            option(reply, () => {
              delete visit.thread;
              delete visit.pending;
              advance([...lines, reply, response]);
            });
          }
        } else {
          const event = !route?.end && cabinet?.finish(order, lines);
          if (event) giftTalk(event);
          else done(lines.at(-1), lines.at(-2), image);
        }
        // Open only on the turn that introduced the picture, never on redraw.
        if (opening && image && !route.replayOnly) inspect.onclick();
      };
      chat.onclick = () => {
        const tray = !order.takeaway && (shift.pastry || shift.cup.topping || shift.paper);
        const line = Coffee.conversation(shift.order, album.returning(shift.order), tray ? shift : null).join("\n");
        advance([line]);
      };
      if (story) {
        ask.hidden = false;
        ask.textContent = story[0];
        ask.onclick = () => advance(["", ...story]);
      }
      if (visit.keepsake) giftTalk(cabinet.current(order));
      else if (visit.thread) advance(visit.thread, false);
      else if (visit.exchange) showLine(...visit.exchange);
    }
    el("face").hidden = customer;
    el("guest-face").hidden = !customer;
    const profile = "查看" + (customer ? shift.order.name : "栗子") + "的图鉴";
    el("portrait").title = customer ? profile : "栗子换装与语录";
    el("portrait").setAttribute("aria-label", profile);
    el("speaker").querySelector("svg").toggleAttribute("hidden", customer);
    el("speaker").querySelector("span").textContent = customer ? shift.order.name : "店长 · 栗子";
    if (customer) paintPortrait();
  }
  function paintPortrait() {
    if (!el("guest-face").hidden && shift.order) {
      CafePixels.person(el("guest-face").getContext("2d"), sheets, shift.order.person, {
        portrait: true, holding: view === "result" && result?.ok, color: shift.cup.color, iced: shift.cup.iced
      });
    }
  }

  function resetDrink() {
    shift.reset();
    amount = 0;
    saved = false;
    guide = shift.lesson;
    freshPour = true;
    art.clear();
  }
  function lockAisle(locked) {
    el("scene").inert = el("talk").inert = el("journal").disabled = locked;
  }
  // Queue one action behind the current walker. The customer at the counter
  // and the barista's tray stay in the room until the hand-off actually starts.
  function waitForAisle(next) {
    if (!departure) return false;
    if (!departure.next) {
      departure.next = next;
      if (view === "work") show("room");
      lockAisle(true);
    }
    return true;
  }
  function seeOff(diner, next = null) {
    if (!diner) return next?.();
    if (waitForAisle(() => seeOff(diner, next))) return;
    if (reduce.matches) return finishDeparture(diner, next);
    const seated = diner.index !== -1;
    const guest = seated && diner.person !== -1;
    const frame = CafePixels.sittingFrame(idleTime - (diner.satAt ?? idleTime));
    // Finish the last sip and lower the cup before standing.
    const lower = guest ? [0, 180, 340][frame] : 0;
    goodbye.textContent = diner.farewell && Math.random() < .25 ? diner.farewell : "";
    departure = {
      diner, ms: 0, next, lower,
      pause: guest ? lower + 150 + Math.random() * 240 : seated ? 150 : 0,
      rise: guest ? 240 + Math.random() * 140 : seated ? 210 : 0,
      pace: guest ? .92 + Math.random() * .24 : 1,
      route: CafeSeating.route(style, diner.index, true, guestPosition(), diner.person === -1)
    };
    if (next) {
      resumeClock();
      show("leaving");
    }
  }
  function open(mode, target = null) {
    if (pickup && shift.order.visit.pending) return;
    if (pickup) leaveWithCup();
    if (queuedVisit || waitForAisle(() => open(mode, target))) return;
    if (view === "result" && result.ok && settling !== null && seatedTime < sitDuration()) {
      // A quick "next" should not teleport the person still carrying the cup.
      queuedVisit = () => open(mode, target);
      return;
    }
    resumeClock();
    // Switching to a lesson or a saved recipe can also end a counter visit.
    // Keep that ticket until the original guest has walked out.
    const closing = shift.order && !shift.settled
      ? { person: shift.order.person, index: -1 } : tables.seated.find(d => d.person === -1);
    seeOff(closing, () => startVisit(mode, target));
  }
  function startVisit(mode, target) {
    shift.start(mode, target, null, tables.seated);
    settling = null;
    const leaving = !shift.order ? null : shift.order.takeaway
      ? tables.seated.find(d => d.person === shift.order.person) : tables.leavingFor(shift.order.person);
    if (shift.order) hero.faceRight = hero.x < guestPosition();
    resetDrink();
    seeOff(leaving, () => {
      visitTime = mode === "free" || reduce.matches ? 0 : 850;
      if (visitTime) cafeSounds.chime();
      show("room");
      if (target) startWork();
    });
  }
  function skip() {
    save("taught", true);
    open("free");
    note("教学可在手账里重温。点门牌就能接客。");
  }
  function practice() {
    resetDrink();
    shift.practice();
    guide = true;
    show("work");
  }
  function resumeClock() {
    lastFrame = performance.now();
  }
  function elapsed(time) {
    const dt = Math.max(0, time - lastFrame);
    lastFrame = Math.max(time, lastFrame);
    return dt;
  }
  // Ease into the first and last steps, keeping a steady pace in between.
  function walkProgress(t) {
    return t < .1 ? t * t / .18 : t > .9 ? 1 - (1 - t) ** 2 / .18 : (t - .05) / .9;
  }
  function walk(x, y, done) {
    resumeClock();
    if (reduce.matches) {
      Object.assign(hero, { x, y });
      done?.();
      paintPeople();
      return;
    }
    hero.faceRight = x > hero.x;
    const dx = x - hero.x, dy = y - hero.y;
    const duration = Math.hypot(dx * 16 / 9, dy) / .00034;
    const start = destination?.stride ?? 0;
    destination = { x: hero.x, y: hero.y, dx, dy, done, duration, elapsed: 0, start, stride: start };
  }
  function startWork() {
    if (view !== "room") return;
    walk(.622, .644, () => {
      if (!shift.started) {
        shift.started = true;
        guide = shift.lesson;
      }
      show("work");
    });
  }
  function leaveWithCup() {
    const guest = pickup;
    pickup = null;
    el("chat").hidden = el("ask-story").hidden = true;
    el("chat").onclick = el("ask-story").onclick = null;
    seeOff(guest);
  }
  function deliver() {
    if (view !== "serve") return;
    if (shift.needsPastry) return openBakery();
    if (!departure && !shift.order?.takeaway && tables.next() === null) {
      seeOff(tables.leavingFor(shift.order?.person ?? -1));
    }
    if (waitForAisle(deliver)) return;
    const handoff = shift.order ? { x: .508, y: .649 } : CafeSeating.bar;
    walk(handoff.x, handoff.y, () => {
      hero.faceRight = false;
      result = shift.serve(portions);
      const persisted = !result.pastry || save("bakery", portions);
      settling = result.ok && !shift.order?.takeaway ? tables.sit(shift.order?.person ?? -1, shift.cup, shift.pastry) : null;
      // Takeaway guests can chat while collecting the cup, without taking a seat.
      if (result.ok && shift.order?.takeaway) {
        pickup = { person: shift.order.person, index: -1, color: shift.cup.color,
          parcel: { bag: !!shift.pastry, lid: !shift.cup.topping || shift.cup.topping === "plain" } };
      }
      if (settling !== null) path = CafeSeating.route(style, settling, false, guestPosition(), !shift.order);
      seatedTime = reduce.matches && settling !== null ? sitDuration() : 0;
      if (shift.lesson && result.ok) save("taught", true);
      cafeSounds.chime();
      show("result");
      if (!persisted) note("浏览器无法保存，点心份数只在本次营业有效。");
      if (result.ok && shift.order) {
        // Capture familiarity before this cup is counted in the album.
        if (settling !== null && album.returning?.(shift.order)) {
          const diner = tables.seated.find(d => d.index === settling);
          diner.farewell = CafePeople.guestById[diner.person].farewell;
        }
        album.serve(shift.order, kindOf(shift.cup), shift.cup.color);
        christmas?.reward(shift.order);
      }
    });
  }
  function roomTalk() {
    const order = shift.order;
    album.meet(order);
    cabinet?.prepare(order);
    if (order) el("visitor").setAttribute("aria-label", (view === "serve" ? "送给" : "客人") + " · " + order.name);
    const happy = view === "result" && result.ok;
    displayPastry(el("wish").querySelector("i"), !happy && order?.pastry);
    displayPastry(el("bakery").querySelector("i"), !happy && shift.pastry || "cake");
    el("bakery").classList.toggle("requested", !happy && shift.needsPastry);
    el("bakery").querySelector(".label span").textContent = !happy && shift.pastry ? packed() : "烘焙柜";
    el("wish").hidden = shift.started && view !== "serve" && !happy;
    el("wish").querySelector("use").setAttribute("href", happy ? "#heart" : "#coffee");
    el("visitor").disabled = view === "result";
    el("machine").classList.toggle("active", view === "room" && (shift.started || !order));
    el("sign").textContent = order ? "OPEN" : "CLOSED";
    el("sign").classList.toggle("closed", !order);
    if (view === "result") {
      const title = !order ? "窗边休息"
        : result.ok && order.takeaway ? "纸杯外带" + (result.pastry ? " · " + result.pastry.name + "已装袋" : " · 订单完成")
        : result.pastry ? "订单完成 · " + result.pastry.name
        : result.ok ? "订单完成" : "重做提示 · " + result.tip;
      say(title, result.message, !!order);
      if (!result.ok) {
        primary("重新做一杯", () => { resetDrink(); shift.started = true; show("work"); });
        minor("自己喝掉", () => seeOff({ person: order.person, index: -1 }, () => {
          shift.order = null;
          show("serve");
          deliver();
        }));
      } else {
        primary(shift.lesson ? "开始营业" : order ? "下一位客人" : "再做一杯",
          () => open(order ? "shop" : "free"));
        minor(order ? "自由制作" : "开门接客", () => open(order ? "free" : "shop"));
      }
      if (!saved) minor("收藏配方", nameDrink);
    } else if (view === "serve") {
      const tray = cupName(shift.cup) + toppingName(shift.cup) + (shift.pastry ? " · " + pastries[shift.pastry].name : "");
      if (order?.takeaway) say(tray + " · 纸杯外带", "点一下" + order.name + "，把咖啡" + (shift.pastry ? "和点心袋" : "") + "递过去。");
      else say(tray, order ? "点一下" + order.name + "，把托盘送过去。" : "点「坐下喝咖啡」去窗边。");
      primary(order ? "送给" + order.name : "坐下喝咖啡", deliver);
      minor("看看成品", () => show("work"));
    } else if (shift.started) {
      say("暂时离开吧台", "我替你看着杯子呢。想接着做就点右边的咖啡机。");
      primary("继续制作", startWork);
      minor("重新制作", () => { resetDrink(); show("room"); });
    } else if (shift.lesson) {
      say("上班第一天", "来，咱俩先做一杯。" + order.name + "点了热拿铁。点「接下订单」去吧台。");
      primary("接下订单", startWork);
      minor("跳过教学", skip);
    } else if (order) {
      say(drinkName(order.kind, order.iced) + (order.takeaway ? " · 纸杯外带" : "") + (order.pastry ? " · " + pastries[order.pastry].name : ""), order.wish, true);
      primary("接下订单", startWork);
      minor("自由制作", () => open("free"));
    } else {
      say("自由制作", shift.target ? "配方已经放在吧台了。照着刻度做，也可以改改用量。" : "吧台归你了。点门上的木牌开门接客，或者给自己做一杯。");
      primary("去吧台", startWork);
      minor("拉花练习", practice);
      minor("开门接客", () => open("shop"));
    }
    paintPeople();
  }

  const instructions = {
    cup: ["挑个杯子", "点一只喜欢的杯子。最下面那只有耳朵的，是照着我做的。"],
    grind: ["研磨咖啡豆", "点磨豆机，研磨 18 克咖啡豆。第一杯我帮你停。"],
    tamp: ["压实咖啡粉", "按住压粉器，等进度条走满。手要稳，爪子也是。"],
    extract: ["萃取浓缩", "点击咖啡机，让浓缩液流进杯子。第一杯会在 36 克停下。"],
    mix: ["选择饮品", "浓缩好了。挑一种喝法吧，这里还可以换冷热。"],
    steam: ["打发牛奶", "点奶缸打出薄奶泡。拿铁只要薄薄一层，别打成一缸云。"],
    water: ["加热水", "点一下加水，再点一下停。加得越多，口味越淡。"],
    ice: ["加冰块"], coldMilk: ["倒入鲜奶"], syrup: ["调味"],
    stir: ["搅匀", "按住杯里的小勺，沿杯壁转三圈。也可以点「自动搅拌」。"],
    art: ["亲手拉花", "杯心按住鼠标注奶。"]
  };
  const labels = { grind: "开始研磨", tamp: "按住压粉", extract: "开始萃取", steam: "打奶泡",
    ice: "加冰块", coldMilk: "倒入鲜奶", stir: "自动搅拌" };
  function workTalk() {
    const step = shift.step;
    const spec = meters[step];
    const target = shift.target;
    const wanted = shift.order?.kind || (target && kindOf(target));
    const { iced } = shift.cup;
    const kind = wanted ? drinkName(wanted, (shift.order || target).iced) : null;
    const selected = shift.selection ? drinkName(shift.selection, iced) : iced ? "冰饮" : "热饮";
    const ticket = [shift.order?.name || (target ? "手账" : "自由制作"), kind];
    const takeaway = !!shift.order?.takeaway;
    if (takeaway) ticket.push("纸杯外带");
    const snack = shift.order?.pastry || shift.pastry;
    if (snack) ticket.push(pastries[snack].name + (shift.pastry === snack ? " ✓" : ""));
    if (step !== "cup") {
      if (selected !== kind && (shift.selection || !wanted || iced !== !!(shift.order || target).iced)) ticket.push(selected);
      if (!snack) ticket.push(cupLabel(shift.cup.color, iced));
    }
    el("ticket").textContent = ticket.filter(Boolean).join("  ·  ");
    shelf.hidden = step !== "cup";
    el("drink-menu").hidden = step !== "mix";
    board.hidden = step === "cup" || step === "mix" || step === "art";
    el("gauge").hidden = !spec;
    el("latte-station").hidden = el("latte-tools").hidden = step !== "art";
    el("report").hidden = step !== "review" || !shift.verdict;
    board.className = step === "review" ? "still" : step === "stir" ? "stir" : "";
    const action = step === "syrup" ? "加" + menu[shift.selection].syrup :
      step === "water" ? (iced ? "加冷水" : "加热水") : labels[step];
    board.setAttribute("aria-label", action || instructions[step]?.[0] || "制作完成");
    if (step === "review") {
      const verdict = shift.verdict;
      const { cup } = shift;
      say(cupName(cup) + toppingName(cup) + (verdict ? "  ·  拉花 " + verdict.score + " 分" : ""),
        verdict ? verdict.line : Coffee.readyLine(cup, shift.order, shift.pastry));
      primary(shift.needsPastry ? "选点心" : shift.order ? "端给客人" : "端回店里",
        () => shift.needsPastry ? openBakery() : show("serve"));
      if (!saved) minor("收藏配方", nameDrink);
      else minor("查看手账", openJournal);
      const pour = () => {
        saved = false;
        shift.pourAgain();
        freshPour = true;
        show("work");
      };
      if (verdict) {
        showReport(verdict);
        choice("听听建议", () => note(verdict.tip));
        choice("重拉一次", pour);
      } else if (shift.canTop) {
        for (const [key, label] of Object.entries(toppings)) {
          const active = (cup.topping || "plain") === key;
          const b = choice(label, () => {
            if (active) return;
            shift.decorate(key);
            saved = false;
            show("work");
            el("choices").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
          }, active);
          b.setAttribute("aria-pressed", String(active));
        }
        if (!iced && cup.milk) minor("亲手拉花", pour);
      }
      if (!shift.lesson || shift.pastry) pastryButton();
      return;
    }
    if (step === "art") return setupPour();
    let [title, help] = instructions[step];
    if (shift.lesson) {
      const i = ["cup", "grind", "tamp", "extract", "steam", "art"].indexOf(step);
      title = (i + 1) + " / 6　" + title;
    } else if (step === "stir") {
      const ingredient = menu[shift.cup.flavor].syrup;
      title += ingredient;
      board.setAttribute("aria-label", title + "，沿杯壁转三圈");
      if (shift.pause) help = ingredient + "已和浓缩咖啡混匀。" + (iced ? "现在可以加冰了。" : "接下来打奶泡。");
    } else if (spec && step !== "tamp") {
      if (step === "syrup" || step === "water") title = action;
      help = "点一下" + action + "，再点一下停。";
      if (step === "steam" && !shift.cup.syrup) help += "低于 50% 是拿铁，达到 50% 是卡布奇诺。";
      help += (target ? "手账目标 " : "白线建议 ") + shift.meterGoal() + spec.unit + "。";
    } else if (step === "cup") {
      if (iced) title = "挑只玻璃杯";
      help = iced ? "冰饮用透明玻璃杯。喜欢直筒的，还是带竖纹的？" :
        "先选冷热，再挑杯子。右边一列是纸杯，做热奶咖也能选雪顶。";
    }
    if (!shift.lesson && (step === "cup" || step === "mix")) {
      for (const cold of takeaway ? [] : [false, true]) {
        const b = choice(cold ? "冰饮" : "热饮", () => {
          if (cold === iced) return;
          shift.temperature(cold);
          cafeSounds.tap();
          show("work");
          el("choices").children[Number(cold)].focus({ preventScroll: true });
        }, cold === iced);
        b.setAttribute("aria-pressed", String(cold === iced));
      }
      pastryButton();
    }
    if (step === "cup" && takeaway) help = "这杯要带走，挑一只纸杯吧。";
    if (step === "mix" && takeaway) help = "浓缩好了。对一下纸杯外带单，选要做的热饮吧。";
    if (step === "cup" && target) help = "手账上用的是「" + cupLabel(target.color, target.iced) + toppingName(target) + "」。想换个杯子也可以。";
    say(title, help);
    if (step === "cup") {
      paintShelf();
      const original = target ? cupIndex(target.color) : -1;
      cupButtons.forEach((b, i) => b.setAttribute("aria-current", String(i === original)));
      primary(target ? (!!target.iced === iced ? "沿用原杯" : "沿用花色") : "帮我挑一只",
        () => takeCup(takeaway ? Coffee.paperCups[Math.floor(Math.random() * Coffee.paperCups.length)]
          : target ? original : Math.floor(Math.random() * cups.length)));
    } else if (spec) {
      el("gauge").dataset.mode = step;
      el("target").style.left = shift.meterGoal() / spec.max * 100 + "%";
      updateMeter();
      if (shift.pause) {
        primary("已完成", () => {}).disabled = true;
        return;
      }
      const label = amount > 0 && step !== "tamp" && step !== "stir" ? "继续制作" : action;
      const trigger = primary(label, event => {
        if (step !== "tamp" || !event.detail) operate();
      });
      if (step === "tamp") trigger.addEventListener("pointerdown", pressTamper);
    } else if (step === "mix") {
      drinkMenu(wanted, iced);
    }
    if (shift.lesson) minor("跳过教学", skip);
  }

  function show(next) {
    destination = null;
    if (next !== "room") visitTime = 0;
    el("note").hidden = true;
    stopInput();
    el("portrait").dataset.reaction = "";
    view = next;
    if (view === "serve") hero.faceRight = false;
    const work = view === "work";
    if (work) el("gift").hidden = true;
    el("room").hidden = work;
    el("title").hidden = work;
    el("back").hidden = !work;
    el("work").hidden = !work;
    el("choices").replaceChildren();
    el("actions").replaceChildren();
    const leaving = next === "leaving";
    el("talk").hidden = leaving;
    lockAisle(leaving);
    if (leaving) paintPeople();
    else if (work) { workTalk(); paintBoard(); }
    else roomTalk();
  }

  function takeCup(i) {
    cafeSounds.tap();
    shift.chooseCup(i);
    show("work");
  }
  function updateMeter() {
    const spec = meters[shift.step];
    const label = shift.step === "steam" ? amount < 50 ? "薄泡 " : "厚泡 " : "";
    el("amount").textContent = label + Math.floor(amount) + " " + spec.unit;
    el("fill").style.width = amount / spec.max * 100 + "%";
  }
  function stopInput() {
    running = false;
    stirDrag = null;
    cafeSounds.stopMotor();
    workshop?.suspend();
  }
  function operate() {
    const spec = meters[shift.step];
    if (!spec || shift.pause || view !== "work") return;
    if (!running) {
      stirDrag = null;
      resumeClock();
      running = true;
      if (shift.step !== "tamp") {
        const trigger = el("actions").firstChild;
        const automatic = shift.lesson || shift.step === "stir";
        trigger.textContent = automatic ? "制作中…" : "停下";
        trigger.disabled = automatic;
      }
      cafeSounds.machine(shift.step);
      return;
    }
    amount = Coffee.measure(shift.step, amount, elapsed(performance.now()), shift.lesson);
    if (shift.lesson && amount < spec.target) return;
    if (amount < spec.min) {
      note(shift.step === "tamp" ? "继续按住压粉器。" : "还差一点，至少要 " + spec.min + spec.unit + "。");
      return;
    }
    finishReading();
  }
  function finishReading() {
    if (shift.holdReading(amount)) {
      amount = shift.pause.value;
      resumeClock();
      cafeSounds.tap();
      show("work");
    }
  }
  function pressTamper(e) {
    if (e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!running) operate();
  }
  function releaseTamper() {
    if (shift.step === "tamp" && running) {
      amount = Coffee.measure("tamp", amount, elapsed(performance.now()), shift.lesson);
      if (amount >= meters.tamp.target) return operate();
      updateMeter();
      paintBoard();
      running = false;
      cafeSounds.stopMotor();
      note("再按住一会儿就压好了。");
    }
  }
  window.addEventListener("pointerup", releaseTamper);
  window.addEventListener("pointercancel", releaseTamper);
  function atPointer(e) {
    const bounds = board.getBoundingClientRect();
    return { x: (e.clientX - bounds.left) * board.width / bounds.width - 180,
      y: (e.clientY - bounds.top) * board.height / bounds.height - 110 };
  }
  function showReport(verdict) {
    const labels = { balance: "构图", space: "留白", clarity: "清晰", creativity: "创意" };
    el("portrait").dataset.reaction = verdict.reaction;
    el("grade").textContent = verdict.score + " 分";
    el("marks").replaceChildren();
    for (const [key, label] of Object.entries(labels)) {
      const row = document.createElement("div");
      const bar = document.createElement("i");
      const score = verdict.points[key];
      bar.style.setProperty("--mark", 4 * score + "%");
      row.append(label, bar, String(score));
      el("marks").append(row);
    }
    el("advice").textContent = verdict.tip;
  }
  let previousHelp, gradeButton;
  function describePour(name, tip, practice, savedCup, done) {
    const label = practice ? "请猫打分" : savedCup ? "继续我的杯子" : done ? "我来试试" : "接手练习";
    if (gradeButton.textContent !== label) gradeButton.textContent = label;
    if (!practice && savedCup) tip += " 原杯已保留。";
    const prefix = !practice ? "栗子示范 · " : shift.lesson ? "6 / 6　" : "";
    const goal = practice && shift.target?.milk ? " · 手账 " + shift.target.milk + " mL" : "";
    const title = prefix + name + goal;
    if (previousHelp === title + tip) return;
    previousHelp = title + tip;
    say(title, tip);
  }
  function finishPour(sim) {
    if (!sim.milk) return note("先按住左键，在杯里倒一点牛奶。");
    const fraction = sim.milk / FreePour.milkCapacity;
    if (shift.lesson && fraction < .65) return note("先融合到半杯，再贴面注奶，让奶泡浮起来。");
    // Convert the workshop's standard cup into this recipe's milk portion.
    // The judge, the finished cup and the journal all use the same grid.
    art.milk = fraction * art.capacity;
    // Journal thumbnails retain the actual swirls around the white foam.
    art.tones = menu[shift.cup.flavor]?.seasonal ? new Uint8Array(art.pixels.length) : null;
    sim.copyFoam(art.pixels,art.tones);
    art.white = art.pixels.some(value => value > 0);
    shift.finishArt(art);
    save("reviewTurns", shift.reviewTurns);
    show("work");
  }
  function setupPour() {
    previousHelp = "";
    gradeButton = primary("请猫打分", () => workshop.confirm());
    if (!workshop) workshop = createPourDesk({
      capacity: () => art.capacity,
      texture: () => 1 + (art.foam - 35) / 400,
      palette: blend => CafePixels.latteShades(shift.cup.flavor,blend),
      vessel(ctx, x, y, tilt, radius) {
        const scale = radius / Coffee.radius;
        CafePixels.teacup(ctx, shift.cup.color, null, {
          x: x - CafePixels.center[0], y: y - CafePixels.center[1], sx: scale, sy: scale * tilt
        });
      },
      describe: describePour, finish: finishPour
    });
    if (freshPour) {
      art.clear(shift.cup);
      freshPour = false;
      workshop.start(guide);
    } else workshop.resume();
  }
  board.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !e.isPrimary) return;
    if (shift.step === "stir") {
      if (running || shift.pause) return;
      board.setPointerCapture(e.pointerId);
      stirDrag = new Coffee.Stir(amount, CafePixels.stirAngle(atPointer(e)));
      stirDrag.id = e.pointerId;
      paintBoard();
    } else if (shift.step === "tamp") pressTamper(e);
    else if (meters[shift.step]) operate();
  });
  board.addEventListener("pointermove", e => {
    if (stirDrag?.id === e.pointerId) {
      const turns = stirDrag.move(CafePixels.stirAngle(atPointer(e)));
      if (Math.floor(turns) > Math.floor(amount)) cafeSounds.machine("stir");
      amount = turns;
      updateMeter();
      paintBoard();
      if (amount >= meters.stir.max) finishReading();
      return;
    }
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    board.addEventListener(type, e => {
      if (stirDrag?.id === e.pointerId) {
        stirDrag = null;
        paintBoard();
        return;
      }
    });
  }
  window.addEventListener("blur", () => { stirDrag = null; releaseTamper(); });

  function paintBoard(time = 0) {
    if (board.hidden) return;
    const spec = meters[shift.step];
    const fraction = spec ? amount / spec.max : 0;
    CafePixels.draw(ctx, shift, art, fraction, reduce.matches ? 0 : time, running,
      stirDrag, null, creamArt, cupArt);
  }
  cupArt.addEventListener("load", () => {
    if (view !== "work" || shift.cup.iced) return;
    if (shift.step === "cup") paintShelf();
    else if (shift.step === "review" || shift.step === "extract") paintBoard();
  });
  creamArt.addEventListener("load", () => {
    if (view === "work" && shift.step === "review" && shift.cup.topping) paintBoard();
  });
  function place(actor, x, y, depth, seated, resting) {
    if (seated) {
      actor.style.left = x * 100 + "%";
      actor.style.top = y * 100 + "%";
    } else {
      // The scene is the reference box. Keep the actor's feet on the path
      // without resizing the canvas or reflowing its speech bubble each frame.
      actor.style.transform = `translate(${x * 100}cqw, ${y * 100}cqh) translate(-50%, -100%) scale(${depth})`;
    }
    actor.classList.toggle("seated", seated);
    actor.classList.toggle("resting", resting);
  }
  function paintTables(arriving) {
    for (const [index, chair] of chairs.entries()) {
      const diner = index === arriving ? undefined : tables.seated.find(d => d.index === index);
      const { actor, ctx, front, plate, layout } = chair;
      if (chair.occupant !== diner) {
        chair.occupant = diner;
        chair.frame = null;
        actor.hidden = front.hidden = plate.hidden = true;
        if (!diner) continue;
        const anchor = layout.pose(diner.person);
        place(actor, anchor.left, layout.y, 1, true, false);
        const width = CafeSeating.canvasWidth;
        const hipX = anchor.x + (layout.right ? 0 : width - 204);
        actor.style.width = anchor.width * width / 204 + "%";
        actor.style.setProperty("--hip-x", hipX / width * 100 + "%");
        actor.style.setProperty("--hip-y", anchor.y / CafeSeating.canvasHeight * 100 + "%");
        chair.masks = [];
        if (diner.pastry) Object.assign(plate.style, layout.plate(diner.pastry, diner.person));
        const person = diner.person;
        actor.setAttribute("aria-label", person === -1 ? "喝咖啡的你" : "窗边的" + CafePeople.guestById[person].name);
        actor.onclick = () => album.open(person);
      }
      if (!diner) continue;
      // Start by lowering the cup. Other diners keep their own sip clocks.
      diner.satAt ??= idleTime;
      const time = reduce.matches ? 0 : departure?.diner === diner
        ? 2500 - departure.lower + departure.ms : idleTime - diner.satAt;
      const frame = CafePixels.sittingFrame(time);
      if (chair.frame === frame) continue;
      // Keep the previous seated pose until its replacement has loaded.
      const pose = diner.person < 11 ? "seat" : frame === 2 ? "sip" : "bench";
      // The PNG header supplies naturalWidth before drawImage can paint
      // the pixels. Do not cache an empty frame during the first download.
      if (sheets[pose] && (!sheets[pose].complete || !sheets[pose].naturalWidth)) continue;
      if (chair.frame === null) displayPastry(plate, diner.pastry);
      actor.hidden = front.hidden = false;
      const mask = chair.masks[frame] ??= layout.furniture(diner.person, frame);
      front.style.clipPath = mask.clip;
      CafePixels.person(sittingCtx, sheets, diner.person, {
        time, seated: true, right: layout.right, still: reduce.matches, color: diner.color, iced: diner.iced
      });
      CafeSeating.posture(diner.person, frame, index).draw(ctx, sitting, layout.right);
      layout.drawRim(ctx, mask.rim);
      chair.frame = frame;
    }
  }
  function paintTraveler(arriving) {
    const outgoing = departure?.diner;
    const index = outgoing ? outgoing.index : settling;
    const elapsed = outgoing ? departure.ms - departure.pause : seatedTime;
    traveler.hidden = !arriving && (!outgoing || elapsed < 0);
    el("aisle-front").hidden = traveler.hidden || index !== 1;
    if (traveler.hidden) {
      el("visitor").classList.toggle("passing", false);
      return;
    }
    const route = outgoing ? departure.route : path;
    const movingTime = outgoing ? (elapsed - departure.rise) / departure.pace : elapsed;
    goodbye.hidden = !outgoing || !goodbye.textContent || movingTime < 0 ||
      (view !== "leaving" && !!shift.order && (view !== "result" || !result.ok || el("chat").hidden));
    const t = Math.max(0, Math.min(1, movingTime / route.duration));
    const travel = walkProgress(t);
    const pos = route.position(travel);
    const progress = outgoing ? departure.rise ? Math.min(1, elapsed / departure.rise) : 1
      : 1 - Math.max(0, (elapsed - route.duration) / 170);
    const stand = progress * progress * (3 - 2 * progress);
    const person = outgoing?.person ?? shift.order?.person ?? -1;
    const chair = chairs[index];
    // Turn at the edge of the cushion, then straighten with both feet
    // close to the floor. The window bench stays behind the table.
    if (stand < 1 && chair) {
      pos.x += (chair.layout.pose(person).left - pos.x) * (1 - stand) * .65;
      pos.y -= (index === 1 ? .006 : .016) * (1 - stand);
      if (!outgoing) pos.right = chair.layout.right;
    }
    const atChair = index === -1 ? 0 : Math.min(1, Math.max(0,
      1 - (outgoing ? movingTime : route.duration - movingTime) / 360));
    const depth = (.89 + .68 * (pos.y - .584)) * (.92 + .08 * stand + .09 * atChair);
    place(traveler, pos.x, pos.y, depth, false, false);
    traveler.style.opacity = String(outgoing && outgoing.person !== -1
      ? Math.max(0, Math.min(1, 1 - (movingTime - route.duration) / 180)) : 1);
    traveler.style.zIndex = index === 1 || (outgoing && pos.y < .584) ? "" : "1";
    el("visitor").classList.toggle("passing", !!outgoing && view !== "leaving" &&
      pos.y < .56 && Math.abs(pos.x - guestPosition()) < .065);
    const moving = movingTime > 0 && movingTime < route.duration;
    CafePixels.person(travelerCtx, sheets, person, {
      walking: moving, time: travel * route.duration, right: pos.right,
      holding: !outgoing || !!outgoing.parcel, color: outgoing?.color ?? shift.cup.color,
      iced: shift.cup.iced, parcel: outgoing?.parcel
    });
  }

  function finishDeparture(diner, next) {
    if (diner.index !== -1) tables.leave(diner.person);
    // Finished drinks can coincide after a long order, even without animations.
    aisleFreeAt = idleTime + 3000 + Math.random() * 5000;
    repaintIn = 0;
    departure = null;
    goodbye.hidden = true;
    traveler.hidden = el("aisle-front").hidden = true;
    if (next) {
      lockAisle(false);
      next();
    } else if (reduce.matches && view !== "work") paintPeople();
  }
  function advanceDeparture(dt) {
    departure.ms += dt;
    const { diner, next, ms, pause, rise, route, pace } = departure;
    const fade = diner.person === -1 ? 0 : 180;
    if (reduce.matches || ms >= pause + rise + (route.duration + fade) * pace) {
      finishDeparture(diner, next);
    }
  }

  function paintPeople() {
    const moving = !reduce.matches && !!destination;
    const greeting = visitTime > 0 && !moving;
    const host = el("player");
    const happy = view === "result" && result.ok;
    const progress = happy ? Math.min(1, seatedTime / sitDuration()) : 0;
    const atTable = happy && progress === 1;
    const tick = reduce.matches ? 0 : Math.floor(idleTime / 100);
    const outfit = shift.christmas ? "santa" : Number(el("cat").dataset.outfit);
    if (sheets.manager && (cat.hidden || catTick !== tick || catOutfit !== outfit)) {
      const ready = CafePixels.manager(cat.getContext("2d"), sheets, outfit, idleTime, reduce.matches);
      catTick = tick;
      catOutfit = outfit;
      cat.hidden = !ready;
      el("cat").querySelector(".cat-art").hidden = ready;
    }
    const arriving = happy && settling !== null && !atTable;
    const leavingSeat = departure && departure.ms >= departure.pause ? departure.diner.index : null;
    paintTables(arriving ? settling : leavingSeat);
    paintTraveler(arriving);
    host.hidden = (happy && !shift.order) || tables.seated.some(d => d.person === -1);
    el("visitor").hidden = !shift.order || (happy && !pickup) || view === "leaving";
    if (host.hidden) return;
    const waiting = !moving && !greeting && view !== "serve";
    if (!waiting) restingSince = idleTime;
    place(host, hero.x, hero.y, 1 + (hero.y - .7) * .68, false, waiting);
    CafePixels.person(player, sheets, -1, {
      time: moving ? destination.stride : idleTime - restingSince,
      walking: moving, idling: waiting, still: reduce.matches,
      right: hero.faceRight, waving: greeting, holding: view === "serve", color: shift.cup.color, iced: shift.cup.iced
    });
    if (el("visitor").hidden) {
      host.style.zIndex = "2";
      return;
    }
    const t = walkProgress(visitTime / 850);
    const door = chairs[0].layout.door;
    const walking = t > 0;
    const x = guestPosition() + (door.x - guestPosition()) * t;
    const y = .584 + (door.y - .584) * t;
    host.style.zIndex = hero.y > y ? 1 : 0;
    place(el("visitor"), x, y, .89 + .68 * (y - .584), false, !walking);
    el("visitor").classList.toggle("arriving", walking);
    CafePixels.person(visitor, sheets, shift.order.person, {
      time: walking ? (1 - t) * Math.hypot((door.x - guestPosition()) * 1672, (door.y - .584) * 941) * 3.2 : idleTime,
      walking, right: !t && hero.x >= guestPosition(),
      idling: !walking, still: reduce.matches,
      holding: !!pickup, color: pickup?.color, parcel: pickup?.parcel
    });
  }
  for (const img of Object.values(sheets)) {
    img.addEventListener("load", () => {
      if (view !== "work") paintPeople();
      paintPortrait();
    });
  }

  function update(time) {
    const dt = elapsed(time);
    requestAnimationFrame(update);
    if (document.hidden || document.querySelector("dialog[open]")) return;
    tables.advance(dt);
    if (view !== "work") idleTime += dt;
    if (departure) {
      const waiting = departure.next;
      advanceDeparture(dt);
      if (waiting) {
        if (departure) paintPeople();
        return;
      }
    }
    if (view !== "work") {
      if (view === "result" && result.ok) seatedTime += dt;
      if (pickup && !shift.order.visit.pending && seatedTime >= pickupTime) leaveWithCup();
      if (queuedVisit && seatedTime >= sitDuration()) {
        const next = queuedVisit;
        queuedVisit = null;
        next();
        return;
      }
      const carrying = view === "result" && result.ok && settling !== null && seatedTime < sitDuration();
      if (!departure && !destination && !visitTime && !carrying && !pickup && idleTime >= aisleFreeAt) {
        const diner = tables.due(shift.order?.person);
        if (diner) seeOff(diner);
      }
      repaintIn -= dt;
      if (!departure && !destination && !visitTime && !carrying && traveler.hidden) {
        if (reduce.matches || repaintIn > 0) return;
        repaintIn = 100;
      }
      if (destination) {
        const { x, y, dx, dy, duration } = destination;
        destination.elapsed += dt;
        const f = duration ? walkProgress(Math.min(1, destination.elapsed / duration)) : 1;
        destination.stride = destination.start + duration * f;
        hero.x = x + dx * f;
        hero.y = y + dy * f;
        if (f === 1) {
          const onArrival = destination.done;
          destination = null;
          onArrival?.();
        }
      }
      visitTime = Math.max(0, visitTime - dt);
      if (view !== "work") paintPeople();
    } else if (shift.pause) {
      if (shift.advanceReading(dt)) {
        amount = 0;
        if (shift.step === "art") freshPour = true;
        show("work");
      }
    } else if (running) {
      const spec = meters[shift.step];
      const limit = shift.lesson ? spec.target : spec.max;
      amount = Coffee.measure(shift.step, amount, dt, shift.lesson);
      updateMeter();
      paintBoard(time);
      if (amount >= limit) operate();
    } else if (shift.step === "art") workshop.update(time);
  }

  function describe({ cup, verdict }) {
    let detail = cupName(cup) + toppingName(cup) + " · " + cupLabel(cup.color, cup.iced) + " · " + cup.dose + "g 粉 · " + cup.shot + "g 浓缩";
    if (cup.syrup && menu[cup.flavor]?.syrup) detail += " · " + cup.syrup + "ml " + menu[cup.flavor].syrup;
    if (cup.ice) detail += " · " + cup.ice + " 块冰";
    if (cup.milk) detail += " · " + cup.milk + "ml 奶";
    if (cup.foam) detail += " · " + cup.foam + "% 奶泡";
    if (cup.water) detail += " · " + cup.water + "ml 水";
    if (verdict) detail += " · 拉花 " + verdict.score + " 分";
    return detail;
  }
  // A local cup or whipped-cream sprite makes a canvas non-exportable on
  // file://. Plain drinks can be drawn again from their recipe. Only the
  // player's actual foam pattern needs a permanent PNG.
  function thumbnail({ cup, verdict }) {
    const thumb = document.createElement("canvas");
    thumb.width = 244;
    thumb.height = 216;
    const preview = thumb.getContext("2d");
    preview.translate(-64, -2);
    const drink = { step: "review", cup, verdict };
    const paint = () => CafePixels.draw(preview, drink, art, 0, 0, false, null, null, creamArt, cupArt);
    if (!verdict) {
      if (!cup.iced && !cupArt.complete) cupArt.addEventListener("load", paint, { once: true });
      if (cup.topping && !creamArt.complete) creamArt.addEventListener("load", paint, { once: true });
    }
    paint();
    return thumb;
  }
  function nameDrink() {
    el("preview").replaceChildren(thumbnail(shift));
    el("detail").textContent = describe(shift);
    el("recipe-name").value = (entries.length ? "第 " + (entries.length + 1) + " 杯" : "第一杯") + " · " + cupName(shift.cup);
    el("save-panel").showModal();
    el("recipe-name").select();
  }
  el("save-form").addEventListener("submit", event => {
    event.preventDefault();
    const title = el("recipe-name").value.trim();
    if (!title) return el("recipe-name").focus();
    const image = shift.verdict ? el("preview").firstChild.toDataURL() : null;
    const entry = { title, cup: { ...shift.cup }, verdict: shift.verdict, image };
    entries.unshift(entry);
    saved = true;
    const persisted = save("journal", entries);
    el("save-panel").close();
    show(view);
    note(persisted ? "已收藏「" + title + "」" : "浏览器无法保存，这一页关闭前仍能查看。");
  });

  function openJournal() {
    const list = el("entries");
    list.replaceChildren();
    if (!entries.length) list.textContent = "还没有收藏。做好一杯咖啡后，点「收藏配方」留住它。";
    for (const entry of entries) {
      const row = document.createElement("article");
      row.className = "recipe";
      const image = entry.image ? document.createElement("img") : thumbnail(entry);
      if (entry.image) {
        image.alt = "";
        image.src = entry.image;
      } else image.setAttribute("aria-hidden", "true");
      const text = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = entry.title;
      const detail = document.createElement("p");
      detail.textContent = describe(entry);
      text.append(title, detail);
      if (entry.verdict) {
        const quote = document.createElement("p");
        quote.textContent = "栗子说「" + entry.verdict.line + "」";
        text.append(quote);
      }
      const redo = document.createElement("button");
      redo.className = "btn quiet";
      redo.textContent = "照着做";
      redo.onclick = () => {
        el("book-panel").close();
        open("free", entry.cup);
      };
      row.append(image, text, redo);
      list.append(row);
    }
    el("book-panel").showModal();
  }
  el("journal").onclick = openJournal;
  el("lesson").onclick = () => {
    el("book-panel").close();
    open("lesson");
  };
  for (const close of document.querySelectorAll("[data-close]")) {
    close.onclick = () => close.closest("dialog").close();
  }
  el("back").onclick = () => show("room");
  el("visitor").onclick = () => {
    if (view === "result") return;
    if (view === "serve") deliver();
    else startWork();
  };
  el("machine").onclick = () => {
    if (view === "serve") show("work");
    else if (view === "result") note("先听听这杯的评价吧。");
    else startWork();
  };
  el("sign").onclick = () => {
    if (view === "serve" || shift.started && view !== "result") return note("先把手里的这杯做完吧。");
    if (shift.lesson && view === "room") return note("先接第一单吧。想直接玩，可以跳过教学。");
    open(shift.order ? "free" : "shop");
  };
  el("scene").addEventListener("click", event => {
    if (event.target.closest("button") || destination?.done) return;
    if (view === "result" && !shift.order) return;
    if (view === "serve" && !shift.order) return deliver();
    const bounds = el("scene").getBoundingClientRect();
    const y = Math.min(.78, Math.max(.493, (event.clientY - bounds.top) / bounds.height));
    const x = (event.clientX - bounds.left) / bounds.width;
    const atTable = view === "result" && result.ok && !pickup;
    const left = tables.seated.reduce((limit, { index }) => {
      const seat = chairs[index].layout;
      return y < seat.y + .21 ? Math.max(limit, seat.x + .083) : limit;
    }, .4 - (y - .493) * .5);
    const right = Math.min(.527 + (y - .493) * .76, shift.christmas ? .619 : 1);
    let stop = Math.max(left, Math.min(right, x));
    // Leave enough space for both faces when the player stops by a guest.
    if (shift.order && !atTable) {
      const guestX = guestPosition();
      if (Math.abs(stop - guestX) < .072) {
        stop = stop < guestX && guestX - left >= .072 ? guestX - .072 : guestX + .072;
      }
    }
    walk(stop, y);
  });
  el("fullscreen").hidden = !document.fullscreenEnabled;
  el("fullscreen").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { note("当前浏览器未允许全屏。"); }
  };
  el("sound").onclick = () => {
    const panel = el("sound-panel"), list = el("tracks");
    if (list.firstChild) return panel.showModal();
    const toggle = el("sound-toggle"), volume = el("music-volume");
    const status = el("now-playing"), tracks = cafeSounds.tracks;
    const savedMusic = load("music",null);
    let selected = tracks.find(t => t.id === savedMusic?.id) || tracks[0];
    if (Number.isFinite(savedMusic?.volume)) volume.value = savedMusic.volume;
    const persist = () => save("music",{id:selected.id,volume:Number(volume.value)});
    function refresh() {
      for (const [i,b] of [...list.children].entries()) {
        b.setAttribute("aria-pressed",String(tracks[i] === selected));
        b.classList.toggle("playing",sound && tracks[i] === selected);
      }
      el("sound").querySelector("use").setAttribute("href",sound ? "#volume" : "#mute");
      toggle.textContent = sound ? "全部静音" : "开启声音";
      status.textContent = !sound ? "点一张唱片试听" : Number(volume.value) === 0 ? "仅播放音效" : "正在播放 · " + selected.name;
      el("volume-label").textContent = volume.value + "%";
      cafeSounds.setVolume(Number(volume.value)/100);
    }
    async function play(on,track) {
      const controls = [toggle,...list.children];
      controls.forEach(b => b.disabled = true);
      if (on) status.textContent = "准备播放 · " + track.name;
      try {
        await cafeSounds.toggle(on,track);
        sound = on;
        selected = track;
        persist();
        refresh();
        if (sound && document.hidden) await cafeSounds.toggle(false);
      } catch {
        status.textContent = "当前浏览器无法播放声音。";
      } finally {
        controls.forEach(b => b.disabled = false);
      }
    }
    for (const track of tracks) {
      const b = document.createElement("button"), title = document.createElement("strong");
      const style = document.createElement("small");
      title.textContent = track.name;
      style.textContent = track.style;
      b.append(title,style);
      b.onclick = () => play(true,track);
      list.append(b);
    }
    volume.oninput = () => { refresh(); persist(); };
    toggle.onclick = () => play(!sound,selected);
    refresh();
    panel.showModal();
  };
  function refreshRoom() {
    resumeClock();
    if (view !== "work") paintPeople();
  }
  document.addEventListener("close", refreshRoom, true);
  reduce.addEventListener?.("change", refreshRoom);
  window.addEventListener("storage", event => {
    if (event.key === "sunny-cafe.outfit" || event.key === null) refreshRoom();
  });
  document.addEventListener("visibilitychange", () => {
    resumeClock();
    if (sound) cafeSounds.toggle(!document.hidden).catch(() => {});
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && view === "work" && !document.querySelector("dialog[open]")) show("room");
  });
  // Derive the backdrop only from local choices, including when opened from a shared link.
  const christmas = typeof CafeChristmas !== "undefined" && CafeChristmas.create({
    el, winter, sheets, save, note, change(on) {
      shift.christmas = on;
      // A freely chosen spot can be occupied by the new tree. Keep the
      // automatic route to the espresso machine and the guest aisle intact.
      if (on && view === "room" && !destination?.done) {
        if (hero.x > .619) hero.x = .619;
        if (destination && destination.x + destination.dx > .619) destination = null;
      }
      album.updateOutfit();
      catTick = null;
      for (const chair of chairs) chair.frame = null;
      if (view !== "work") {
        paintPeople();
        paintPortrait();
      } else if (shift.step === "mix") {
        drinkMenu(shift.order?.kind || (shift.target && kindOf(shift.target)), shift.cup.iced);
      }
    }
  }) || null;
  const rooms = [...el("decor-panel").querySelectorAll("[data-style]")];
  function positionChairs() {
    for (const [index, chair] of chairs.entries()) {
      chair.layout = CafeSeating.layout(style, index, roomAspect);
      chair.occupant = null;
    }
  }
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (!height || !width || roomAspect === width / height) return;
      roomAspect = width / height;
      positionChairs();
      if (view !== "work") paintPeople();
    }).observe(el("scene"));
  }
  function furnish(room, persist) {
    style = room.dataset.style;
    document.documentElement.dataset.style = style;
    el("backdrop").src = room.querySelector("img").src;
    positionChairs();
    for (const chair of chairs) chair.front.src = el("backdrop").src;
    el("aisle-front").src = el("backdrop").src;
    el("aisle-front").style.clipPath = chairs[1].layout.crossing;
    if (departure) departure.route = CafeSeating.route(style, departure.diner.index, true, guestPosition(), departure.diner.person === -1);
    else if (settling !== null && !traveler.hidden) path = CafeSeating.route(style, settling, false, guestPosition(), !shift.order);
    el("backdrop").alt = room.textContent + "，左侧是窗边座位，右侧是咖啡吧台。";
    for (const option of rooms) option.setAttribute("aria-pressed", String(option === room));
    if (persist) {
      if (view !== "work") paintPeople();
      save("style", style);
      if (url.protocol.startsWith("http")) {
        url.searchParams.set("style", style);
        history.replaceState(history.state, "", url);
      }
      el("decor-panel").close();
    }
  }
  const selected = url.searchParams.get("style") || load("style", "oat");
  furnish(rooms.find(room => room.dataset.style === selected) || rooms[0], false);
  for (const room of rooms) room.onclick = () => furnish(room, true);
  el("decor").onclick = () => el("decor-panel").showModal();
  if (url.searchParams.get("practice") === "latte") {
    practice();
    const shape = url.searchParams.get("demo");
    if (["heart", "tulip", "rosetta", "leaf"].includes(shape)) workshop.watch(shape === "leaf" ? "rosetta" : shape);
  }
  else if (url.searchParams.get("practice") === "cups") {
    shift.start("free");
    shift.temperature(url.searchParams.get("iced") === "1");
    shift.started = true;
    show("work");
  }
  else if (shift.lesson && window.cafeOpening?.resume) {
    shift.started = guide = true;
    const progress = window.cafeOpening.resume(shift);
    amount = progress?.amount || 0;
    show("work");
    if (progress?.running) operate();
  }
  else show("room");
  if (url.searchParams.get("album") === "open") album.open();
  if (url.searchParams.get("album") === "chestnut") album.open(-2);
  requestAnimationFrame(update);
  window.cafeOpening?.ready();
})();
