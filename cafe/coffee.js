"use strict";

const Coffee = (() => {
  const menu = {
    latte: { name: "热拿铁", cold: "冰拿铁", base: "milk", tip: "薄奶泡", icedTip: "鲜奶" },
    cappuccino: { name: "卡布奇诺", base: "milk", tip: "厚奶泡" },
    americano: { name: "热美式", cold: "冰美式", base: "water", tip: "热水", icedTip: "冷水" },
    espresso: { name: "意式浓缩", base: "shot", tip: "直接出杯" },
    matcha: { name: "抹茶拿铁", seasonal: true, base: "milk", syrup: "抹茶浓液", bowl: true, tone: "#87904a", tip: "抹茶浓液" },
    strawberry: { name: "草莓拿铁", seasonal: true, base: "milk", syrup: "草莓果酱", tone: "#cc5056", tip: "草莓果酱" },
    // Old journal entries and guestbook visits retain their original identities.
    ginger: { name: "姜饼拿铁", archived: true, base: "milk", syrup: "姜饼糖浆", tone: "#b04524", tip: "姜饼糖浆" },
    mint: { name: "薄荷摩卡", archived: true, base: "milk", syrup: "薄荷巧克力酱", tone: "#287663", tip: "薄荷巧克力酱" },
    mocha: { name: "摩卡", cold: "冰摩卡", base: "milk", syrup: "巧克力酱", tone: "#61382c", tip: "巧克力酱" },
    caramel: { name: "焦糖玛奇朵", cold: "冰焦糖玛奇朵", base: "milk", syrup: "焦糖酱", tone: "#af622b", tip: "焦糖酱" },
    vanilla: { name: "香草拿铁", cold: "冰香草拿铁", base: "milk", syrup: "香草糖浆", tone: "#d5a76a", tip: "香草糖浆" }
  };
  const { guests, guestById } = typeof module !== "undefined" ? require("./people.js") : CafePeople;
  const { byKey } = typeof module !== "undefined" ? require("./keepsakes.js") : CafeKeepsakes;
  const pastries = {
    sandwich: { name: "火腿三明治", line: "三明治我掰一半，留着路上吃。" },
    pudding: { name: "焦糖布丁", line: "你看，盘子一动，布丁就跟着晃。" },
    cake: { name: "草莓蛋糕", line: "这颗草莓我留着最后吃。" },
    cookies: { name: "巧克力饼干", line: "这饼干挺脆的。还好我接着点儿，差点掉一身。" },
    croissant: { name: "黄油可颂", line: "还有纸巾吗？可颂掉了我一腿渣。" },
    tart: { name: "蓝莓挞", line: "这几颗蓝莓还挺酸。" },
    roll: { name: "抹茶卷", line: "我喜欢抹茶卷中间那一口。" },
    pretzel: { name: "海盐扭结", line: "我先把上头这几粒盐拨掉一点。" }
  };
  const toppings = { plain: "原味", cream: "奶油雪顶", caramel: "焦糖雪顶", cocoa: "可可雪顶" };
  const bakes = Object.keys(pastries);
  function bakeryTotals(saved) {
    const counts = {};
    let served = 0;
    for (const key of bakes) {
      const n = saved?.[key];
      counts[key] = Number.isSafeInteger(n) && n > 0 && n <= Number.MAX_SAFE_INTEGER / bakes.length ? n : 0;
      served += counts[key];
    }
    return { counts, served };
  }
  // Journal entries store the position in this collection. Keep the original three first.
  const cups = [
    { name: "苔绿", motif: "leaf", shape: "bowl", glaze: ["#303c34", "#506650", "#879873", "#c6ceb1"] },
    { name: "陶橙", motif: "sun", shape: "mug", glaze: ["#733e33", "#9f563e", "#ce8258", "#e6b992"] },
    { name: "雾蓝", motif: "cloud", shape: "tulip", glaze: ["#364456", "#556e7f", "#8ea8b4", "#cbd4ce"] },
    { name: "樱吹雪", motif: "cherry", shape: "tulip", glaze: ["#774451", "#a65f73", "#d89799", "#eac6b5"] },
    { name: "星月夜", motif: "moon", shape: "bowl", glaze: ["#2c2b3b", "#40415e", "#5c6281", "#9eabc0"] },
    { name: "小雏菊", motif: "daisy", shape: "mug", glaze: ["#824725", "#b27b3f", "#dca858", "#ecd298"] },
    { name: "海盐", motif: "wave", shape: "bowl", glaze: ["#2b4546", "#406e70", "#74a6a0", "#b1cec4"] },
    { name: "草莓奶霜", motif: "berry", shape: "tulip", glaze: ["#77403a", "#ab6861", "#e7c6a1", "#f7e6d1"] },
    { name: "栗子", motif: "paw", shape: "mug", glaze: ["#6d3826", "#a75931", "#d5894b", "#edbf80"] },
    { name: "松林纸杯", motif: "leaf", shape: "paper", glaze: ["#273e34", "#3c5a48", "#5c7c63", "#a9bd94"] },
    { name: "莓果纸杯", motif: "berry", shape: "paper", glaze: ["#622e39", "#924655", "#c06e70", "#e6b0a0"] },
    { name: "夜航纸杯", motif: "moon", shape: "paper", glaze: ["#292b41", "#414265", "#696b89", "#bfb8cc"] }
  ];
  const cupIndex = n => Number.isInteger(n) && n >= 0 && n < cups.length ? n : 0;
  const paperCups = cups.flatMap((cup, i) => cup.shape === "paper" ? [i] : []);
  const cupLabel = (n, iced = false) => {
    const cup = cups[cupIndex(n)];
    if (iced) return cup.name.replace(/纸杯$/, "") + "玻璃杯";
    return cup.shape === "paper" ? cup.name : cup.name + "杯";
  };
  function drinks(iced, christmas = false) {
    return Object.keys(menu).filter(key => !menu[key].archived && (!iced || menu[key].cold) && (christmas || !menu[key].seasonal));
  }
  function drinkName(kind, iced) {
    return iced && menu[kind].cold || menu[kind].name;
  }
  function guest(person, kind, iced = false, pastry = null, repeat = false) {
    const profile = guestById[person];
    if (!Number.isInteger(person) || !profile) return null;
    iced = !!(iced && menu[kind]?.cold);
    const lines = iced ? profile.iced : profile.lines;
    let [wish, reply] = Object.hasOwn(lines, kind) ? lines[kind] : [];
    if (menu[kind]?.seasonal || menu[kind]?.archived) {
      [wish, reply] = profile.winter[0] === kind ? profile.winter.slice(1)
        : ["想试试" + menu[kind].name + "。", "闻起来好香，谢谢。"];
    }
    if (repeat) {
      wish = profile.repeat[0].replace("{drink}", drinkName(kind, iced));
      if (pastry) wish += profile.addon + pastries[pastry].name + "。";
      reply = pastry ? profile.combo[1] : profile.repeat[1];
    } else if (pastry) {
      wish = profile.combo[0].replace("{drink}", drinkName(kind, iced)).replace("{pastry}", pastries[pastry].name);
      reply = profile.combo[1];
    }
    return { person, name: profile.name, kind, iced, pastry, reply, wish };
  }

  function counterOrder(person, kind, iced, pastry, repeat, takeaway) {
    const order = guest(person, kind, iced, pastry, repeat);
    if (!order || order.iced) return order;
    const profile = guestById[person];
    const card = byKey[profile.key];
    if (takeaway) {
      order.takeaway = true;
      if (profile.key !== "yue") {
        order.wish = card.orders[1][0].replace(menu[card.drink].name, menu[kind].name);
        if (pastry) order.wish += profile.addon + pastries[pastry].name + "。";
      }
      order.reply = card.orders[1][1];
    } else if (!repeat && !pastry && card.drink === kind) {
      [order.wish, order.reply] = card.orders[0];
    }
    return order;
  }

  // Pick once per ticket. Browsing the album, returning to the counter and retrying
  // a drink must all keep the same words and the same story episode.
  function prepareVisit(order, record, random = Math.random) {
    if (!order || order.visit) return;
    const { chat, topics } = guestById[order.person];
    const repeat = !!record?.cups && record.last === order.kind && !!record.iced === order.iced;
    if (repeat) Object.assign(order, counterOrder(order.person, order.kind, order.iced, order.pastry, true, order.takeaway));

    const roll = random();
    const ordinary = [chat.before, ...topics.ordinary];
    if (record?.cups) ordinary.unshift(chat.again);
    const choices = roll < .45 ? ordinary
      : roll < .70 ? topics.daily : roll < .85 ? topics.mood : roll < .95 ? topics.town : topics.special;
    const available = choices.filter(line => line !== record?.topic);
    const topic = available[Math.floor(random() * available.length)];
    order.visit = { repeat, topic, chapter: record?.chapter ?? 0, read: false, served: false };
  }

  // The tray can prompt a comment, but the guest doesn't need to list its contents.
  function conversation(order, returning, delivery = null) {
    const { chat } = guestById[order.person];
    if (!delivery) {
      if (order.visit) return order.visit.topic.split("\n");
      return returning ? [chat.again, chat.before] : [chat.before];
    }
    const { cup, pastry } = delivery;
    const replies = [];
    if (cup.topping) replies.push(chat.snow);
    if (!cup.iced && cups[cup.color]?.shape === "paper") replies.push(chat.paper);
    if (pastry) replies.push(pastries[pastry].line);
    if (order.visit && replies.length) return [replies[0]];
    return [chat.after, ...replies];
  }

  function nextGuest(last, random = Math.random, waiting = guests, christmas = false) {
    const choose = list => list[Math.floor(random() * list.length)];
    const { person, taste, winter } = choose(waiting.filter(profile => profile.person !== last?.person));
    // Keep the 14% chance to explore even when the preceding ticket
    // blocks a drink. Only substitute within the selected pair.
    const roll = random();
    const explore = roll >= .86;
    const pair = explore ? taste.explore : taste.regular;
    const index = roll < (explore ? .93 : .56) ? 0 : 1;
    const special = christmas && winter[0] !== last?.kind && random() < .3;
    const kind = special ? winter[0] : pair[index] === last?.kind ? pair[1 - index] : pair[index];
    const iced = random() < taste.iced && !!menu[kind].cold;
    const pastry = random() < .5 ? choose(bakes) : null;
    // Mail rounds, shift changes and opening a shop make a quick stop more likely.
    const busy = ["du", "man", "joy", "lin", "mai", "lina", "bai"].includes(guestById[person].key);
    const takeaway = !iced && random() < (busy ? .38 : .2);
    return counterOrder(person, kind, iced, pastry, false, takeaway);
  }

  function recipe() {
    return { color: 0, dose: 18, shot: 36, milk: 0, water: 0, foam: 0, iced: false, ice: 0 };
  }

  function kindOf(cup) {
    if (cup.milk && cup.syrup && Object.hasOwn(menu, cup.flavor) && menu[cup.flavor].syrup) return cup.flavor;
    if (cup.milk) return !cup.iced && cup.foam >= 50 ? "cappuccino" : "latte";
    return cup.water ? "americano" : "espresso";
  }

  function readyLine(cup, order, pastry) {
    if (order) {
      const { name } = order;
      if (kindOf(cup) !== order.kind || !!cup.iced !== !!order.iced) {
        return name + "点的是" + drinkName(order.kind, order.iced) + "。端走前再对一眼单子？";
      }
      if (order.pastry && order.pastry !== pastry) return "还差一份" + pastries[order.pastry].name + "。我看着杯子，你去拿吧。";
      if (order.takeaway) return (pastry ? "点心装好袋了。" : "") + "把这杯送到吧台，" + name + "要带走。";
      if (cup.topping === "cream") return "给" + name + "多带张纸巾。上回有人顶着白胡子就走了。";
      if (cup.topping === "caramel") return "焦糖快淌到杯沿了。托盘端平点。";
      if (cup.topping === "cocoa") return "可可粉刚筛好，别让风扇把它吹到" + name + "身上。";
      if (pastry) return "点心也齐了。连托盘一起给" + name + "端过去吧。";
      if (cup.iced) return "这杯是" + name + "的，趁冰还没化，送过去吧。";
      if (!cup.milk && !cup.water) return "这小杯凉得快，趁热给" + name + "送去吧。";
      return name + "的咖啡好了。端稳，别烫着手。";
    }
    if (cup.topping === "cream") return "纸巾在旁边。一会儿咱俩就都有白胡子了。";
    if (cup.topping === "caramel") return "焦糖快淌下来了。小勺在这儿，接着。";
    if (cup.topping === "cocoa") return "可可粉刚筛好。答应我，喝之前别对着它吹气。";
    if (cup.iced) return "听，冰块还在响。去窗边慢慢喝吧。";
    if (cup.milk) return "要加个雪顶，还是亲手拉朵花？";
    return cup.water ? "今天这杯美式归你。找个舒服的位子吧。" : "这么一小杯，够我巡视整条街了。";
  }

  function feedback(cup, order, pastry = null) {
    const kind = kindOf(cup);
    if (!order) return { ok: true, message: "你也歇会儿吧。我看着店。" };
    const wanted = drinkName(order.kind, order.iced);
    if (order.takeaway && !paperCups.includes(cup.color)) {
      return { ok: false, tip: "选纸杯", message: "这杯我得带走，麻烦换个纸杯。" };
    }
    if (!!order.iced !== !!cup.iced) return { ok: false, tip: "选杯时选「" + (order.iced ? "冰饮" : "热饮") + "」",
      message: "不好意思，我点的是" + wanted + "，能帮我换一杯吗？" };
    if (order.kind === kind) {
      if (order.pastry && pastry !== order.pastry) {
        return { ok: false, tip: "烘焙柜", message: "我还点了份" + pastries[order.pastry].name + "，好了吗？" };
      }
      return { ok: true, message: order.reply };
    }
    const item = menu[order.kind];
    const tip = order.iced ? item.icedTip || item.tip : item.tip;
    return { ok: false, tip, message: "这杯是" + drinkName(kind, cup.iced) + "吗？我点的是" + wanted + "。" };
  }

  // Each stop is manual, within a playable range. The first cup stops at its teaching target.
  const meters = {
    grind: { min: 12, max: 24, target: 18, unit: "g", seconds: 3 },
    tamp: { min: 100, max: 100, target: 100, unit: "%", seconds: 1.2 },
    extract: { min: 18, max: 54, target: 36, unit: "g", seconds: 4.5 },
    steam: { min: 12, max: 100, target: 35, unit: "%", seconds: 5 },
    water: { min: 60, max: 200, target: 130, unit: "ml", seconds: 3.5 },
    syrup: { min: 5, max: 30, target: 15, unit: "ml", seconds: 3 },
    stir: { min: 3, max: 3, target: 3, unit: "圈", seconds: 2.4 },
    ice: { min: 2, max: 6, target: 4, unit: "块", seconds: 3 },
    coldMilk: { min: 60, max: 180, target: 130, unit: "ml", seconds: 3.5 }
  };

  function measure(step, amount, elapsedMs, lesson) {
    const spec = meters[step];
    const limit = lesson ? spec.target : spec.max;
    return Math.min(limit, amount + Math.max(0, elapsedMs) * spec.max / (spec.seconds * 1000));
  }

  // Unwrap the polar angle across ±π. Reversing over the same arc undoes
  // progress, and cutting through the centre never counts as half a turn.
  class Stir {
    constructor(amount, angle) {
      this.start = amount;
      this.angle = angle;
      this.sweep = 0;
    }
    move(angle) {
      if (this.angle !== null && angle !== null) {
        const d = angle - this.angle;
        const change = Math.atan2(Math.sin(d), Math.cos(d));
        if (Math.abs(change) <= Math.PI / 2 + 1e-6) this.sweep += change;
      }
      this.angle = angle;
      const turns = this.start + Math.abs(this.sweep) / (2 * Math.PI);
      return turns >= meters.stir.max - 1e-9 ? meters.stir.max : turns;
    }
  }

  class Shift {
    constructor(taught, random = Math.random, guestKey = null, christmas = false) {
      this.christmas = christmas;
      this.random = random;
      this.reviewTurns = {};
      const first = guests.find(profile => profile.key === guestKey);
      this.start(taught ? "shop" : "lesson", null, first);
    }
    start(mode, target = null, first = null, seated = []) {
      this.mode = mode;
      this.target = target;
      if (mode !== "free") {
        // Draw without replacement. A lesson counts as the first visit in a new round.
        if (mode === "lesson" || !this.waiting?.length) this.waiting = guests;
        const outside = this.waiting.filter(profile => !seated.some(d => d.person === profile.person));
        this.last = mode === "lesson" ? guest(first?.person ?? 0, "latte")
          : nextGuest(this.last, this.random, first ? [first] : outside.length ? outside : this.waiting, this.christmas);
        this.waiting = this.waiting.filter(profile => profile.person !== this.last.person);
      }
      this.order = mode === "free" ? null : this.last;
      this.pastry = null;
      this.settled = false;
      this.reset();
    }
    get lesson() { return this.mode === "lesson"; }
    get needsPastry() { return !!this.order?.pastry && this.pastry !== this.order.pastry; }
    plate(key) {
      if (!this.settled && (key === null || Object.hasOwn(pastries, key))) this.pastry = key;
    }
    // Count a plate only once, after the whole order has been accepted.
    serve(counts) {
      if (this.step !== "review" || this.settled) return null;
      const result = feedback(this.cup, this.order, this.pastry);
      if (!result.ok) return result;
      this.settled = true;
      if (this.order && this.pastry) {
        counts[this.pastry]++;
        result.pastry = pastries[this.pastry];
      }
      return result;
    }
    reset() {
      this.step = "cup";
      this.cup = recipe();
      this.cup.iced = !!(this.order?.iced || this.target?.iced);
      this.selection = null;
      this.pause = null;
      this.verdict = null;
      this.started = false;
    }
    practice() {
      this.start("free");
      this.started = true;
      this.step = "art";
      this.cup.milk = 160;
      this.cup.foam = 35;
    }
    meterGoal() {
      const r = this.target;
      const goals = { grind: r?.dose, extract: r?.shot || 2 * this.cup.dose,
        steam: r?.foam || (this.selection === "cappuccino" ? 75 : 35), water: r?.water,
        syrup: r?.syrup, ice: r?.ice, coldMilk: r?.milk };
      return goals[this.step] || meters[this.step]?.target;
    }
    chooseCup(color) {
      if (this.step !== "cup" || (this.order?.takeaway && !paperCups.includes(color))) return;
      this.cup.color = cupIndex(color);
      this.step = "grind";
    }
    get paper() { return !this.cup.iced && cups[this.cup.color].shape === "paper"; }
    get canTop() { return this.step === "review" && !this.verdict && !this.settled; }
    decorate(key) {
      if (!this.canTop || !Object.hasOwn(toppings, key)) return;
      if (key === "plain") delete this.cup.topping;
      else this.cup.topping = key;
    }
    // Keep the coffee and the optional finishing cream independent for order matching.
    finishPlain() {
      this.step = "review";
      this.decorate(this.target?.topping);
    }
    pourAgain() {
      if (this.step !== "review" || this.settled || this.cup.iced || !this.cup.milk) return;
      delete this.cup.topping;
      this.verdict = null;
      this.step = "art";
    }
    // Count only visible workbench time. Leaving the counter suspends this
    // reading, and resetting the drink discards it with the rest of the cup.
    holdReading(value) {
      const spec = meters[this.step];
      if (this.pause || !spec || !Number.isFinite(value) || value < spec.min) return false;
      this.pause = { value: Math.min(spec.max, Math.floor(value)), remaining: 1000 };
      return true;
    }
    advanceReading(ms) {
      if (!this.pause || !Number.isFinite(ms)) return false;
      this.pause.remaining -= Math.max(0, ms);
      if (this.pause.remaining > 0) return false;
      const { value } = this.pause;
      this.pause = null;
      return this.stop(value);
    }
    stop(value) {
      const spec = meters[this.step];
      if (this.pause || !spec || !Number.isFinite(value) || value < spec.min) return false;
      value = Math.min(spec.max, Math.round(value));
      if (this.lesson) value = this.meterGoal();
      switch (this.step) {
        case "grind": this.cup.dose = value; this.step = "tamp"; break;
        case "tamp": this.step = "extract"; break;
        case "extract": this.cup.shot = value; this.step = this.lesson ? "steam" : "mix"; break;
        case "steam":
          this.cup.milk = value >= 50 ? 100 : 160;
          this.cup.foam = value;
          if (this.paper && !this.lesson) this.finishPlain();
          else this.step = "art";
          break;
        case "water": this.cup.water = value; this.finishPlain(); break;
        case "syrup":
          this.cup.flavor = this.selection;
          this.cup.syrup = value;
          // Bowl-poured tea disperses on contact. Every squeeze bottle
          // needs three turns in the espresso before adding ice or milk.
          this.step = menu[this.selection].bowl ? (this.cup.iced ? "ice" : "steam") : "stir";
          break;
        case "stir":
          this.step = this.cup.iced ? "ice" : "steam";
          break;
        case "ice":
          this.cup.ice = value;
          this.step = this.selection === "americano" ? "water" : "coldMilk";
          break;
        case "coldMilk":
          this.cup.milk = value;
          this.finishPlain();
          break;
      }
      return true;
    }
    temperature(iced) {
      if (!this.lesson && !this.order?.takeaway && (this.step === "cup" || this.step === "mix")) this.cup.iced = !!iced;
    }
    get choices() {
      // A seasonal ticket or a saved recipe can still be completed after closing the event.
      const wanted = this.order?.kind || (this.target && kindOf(this.target));
      const choices = drinks(this.cup.iced, this.christmas);
      if (!this.cup.iced && (menu[wanted]?.archived || (!this.christmas && menu[wanted]?.seasonal))) choices.push(wanted);
      return choices;
    }
    mix(kind) {
      if (this.step !== "mix" || !this.choices.includes(kind)) return;
      this.selection = kind;
      const item = menu[kind];
      if (!this.cup.iced && item.base === "shot") this.finishPlain();
      else this.step = item.syrup ? "syrup" : this.cup.iced ? "ice" : item.base === "water" ? "water" : "steam";
    }
    finishArt(art) {
      if (this.step !== "art") return;
      if (!art.milk) return;
      this.cup.milk = art.volume;
      this.verdict = pouring.judge(art, (key, length) => {
        const saved = this.reviewTurns[key];
        const turn = Number.isSafeInteger(saved) && saved >= 0 ? saved % length : 0;
        this.reviewTurns[key] = (turn + 1) % length;
        return turn;
      });
      this.step = "review";
    }
  }

  const pouring = typeof module !== "undefined" ? require("./pour.js") : Latte;
  return { Shift, menu, drinks, cups, cupIndex, cupLabel, guest, nextGuest, kindOf, drinkName, pastries, bakeryTotals, toppings,
    feedback, readyLine, prepareVisit, conversation, counterOrder, paperCups, meters, measure, Stir, ...pouring };
})();

if (typeof module !== "undefined") module.exports = Coffee;
