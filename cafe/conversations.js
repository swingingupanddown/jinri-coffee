"use strict";

const CafeConversations = (() => {
  const { byKey, cards, picture } = typeof module !== "undefined" ? require("./keepsakes.js") : CafeKeepsakes;
  const { guests, responses } = typeof module !== "undefined" ? require("./people.js") : CafePeople;

  // An extra turn on the guest's first story, without using the next visit's chapter.
  const stories = {
    he: ["那我帮你认认路？", "好啊。后门那条小巷我绕了好几回，还是没弄清楚。"],
    lin: ["那您看店里的钟，得往回算吗？", "不用。看你的钟我就知道，我还能多坐五分钟。"],
    duo: ["没认出来是什么？", "才两片叶子呢。再长几天就知道啦。"],
    pine: ["窗里摆的都是闹钟？", "嗯。林叔说那会儿一到整点，隔壁都能听见。"],
    man: ["我写在小票背面行吗？", "行，折一下递给我。我夹在今晚的节目单里。"],
    du: ["它追得上你吗？", "我可不敢骑。得先下车陪它玩一会儿，才肯让我走。"],
    mei: ["我小时候老把线绕得太紧。", "我教你个法子，起针的时候把两根针并在一起。"],
    bo: ["唱片上也没写吗？", "那张纸都磨白了。回头我找小满听听，她兴许知道。"],
    tao: ["你怎么发现她用左手的？", "她每次喝茶前都要把杯子转半圈，我上回才留意。"],
    yue: ["我帮你量量？", "*银翎递来一把软尺，朝睡着的栗子指了指。"],
    mai: ["栗子给你当模特了？", "嗯，趴着睡了一下午。画了三张，全是一个姿势。"],
    qing: ["能分清谁在说话吗？", "开始分不清。后来发现，只要有人喊添饭，一定是小儿子。"],
    dong: ["您那时站哪儿？", "最后一排，靠着窗户。那年我比班里几个男生还矮。"],
    mimi: ["得一直牵着她吗？", "头两天要。昨天她悄悄把手松开了，自己还没发现。"],
    lina: ["早上去摘花吗？", "等露水干了再去。拿块干净的布铺在下面，轻轻一摇就行。"],
    shan: ["它们一趟能衔多少？", "就嘴尖上那么一点儿。你看，右边那只又要飞走了。"],
    zhai: ["是讲到狼来敲门那儿吗？", "对呀。昨天还有孩子来问我，那扇门到底结不结实。"],
    joy: ["那么早就有船回来了？", "嗯，先回来的是两条小船。船还没靠岸，就有人去等着买鱼了。"],
    ke: ["从店门口怎么过去？", "沿着这条街往下走，到柳树那儿左拐，过了桥就到河边了。"],
    tong: ["坐车里能听出是哪儿响吗？", "我爸开车，我坐后排听。来回跑了三趟，才听出是后备厢。"],
    bai: ["正中间的票好买吗？", "周末的得早点儿。要是平时去，开场前买也来得及。"]
  };

  // Lead into the object with a line from the player. The second line recalls
  // the earlier visit. A gesture is displayed as an action, never as a quote.
  const leads = {
    he: ["栗子最爱扒我这条围裙。", "上次画的那张，画完了吗？"],
    lin: ["这儿一安静，就听得见墙上的钟。", "您说的那只小钟还在吗？"],
    duo: ["今天窗边空出来了。", "今天带花来啦？"],
    pine: ["我最近那本书，半个月还没看完。", "今天有空，能看两页书了。"],
    man: ["这两天有没有好听的歌？", "最近收店时，我都听你的节目。"],
    du: ["今天有我们店的信吗？", "栗子刚睡着，今天我替它签收。"],
    mei: ["早晨开门，手都冻红了。", "您上回找到毛线了吗？"],
    bo: ["我正打算去补点咖啡豆。", "这就是音乐节发的袋子？"],
    tao: ["今天又碰断了一枝花。", "这只小瓶子是新烧的？"],
    yue: ["*目光落在银翎耳边。", "*凑近一点。"],
    mai: ["早上路过你们店，闻着可香了。", "今天又烤牛角包啦？"],
    qing: ["你爸妈看过你翻的电影吗？", "你爸以前开的巴士长什么样？"],
    dong: ["等我把这笔账记上。", "今天这支笔又不出墨了。"],
    mimi: ["今天还要帮孩子们装水吗？", "孩子们画的徽章做好了吗？"],
    lina: ["你身上有股花香。", "是上次摘的桂花吗？"],
    shan: ["刚才窗边可热闹了。", "还记得那只圆滚滚的麻雀吗？"],
    zhai: ["下回故事会，有什么我能帮忙的？", "那天的合照拍清楚了吗？"],
    joy: ["退潮的时候，海边好玩吗？", "今天赶上退潮了吗？"],
    ke: ["上次骑到桥头，差点儿迷了路。", "上回那条路怎么走来着？"],
    tong: ["你爸最近还出来拍照吗？", "你们厂的台历印好了吗？"],
    bai: ["剧院里是不是有点热？", "这是你们剧院的扇子？"],
    shen: ["木头上这一圈白印能擦掉吗？", "上回那块木料够用吗？"]
  };

  const scenes = [
    ["林叔的钟表铺", "开张那天，左右两扇橱窗里各摆了三只闹钟。"],
    ["老街上的咖啡店", "以前招牌就这么大，远远看过去，只认得一只小杯子。"],
    ["吧台后面的门", "架子旁边那扇门还在，吧台上已经有两圈浅浅的杯印了。"],
    ["五月的店门口", "窗台上的花刚开，遮阳篷也换了新的。"],
    ["两块木料", "左边这块是胡桃木，右边那块是枫木。"],
    ["栗子的银项圈", "扣子往里移了一格，下面还挂着一只小铃铛。"],
    ["屋檐下的燕子", "两只燕子挨着停在窝边，窝沿的泥还没干。"],
    ["滑板队的水壶", "孩子们一人画了一块滑板，特意挑了不同的颜色。"],
    ["月牙耳环", "银面上有一片细细的锤纹，光一照就能看清。"]
  ];
  const albums = {
    street: [0, 1, 2], shop: [0], may: [3], wood: [4],
    collar: [5], nest: [6], bottles: [7], earring: [8]
  };

  // A route is keyed by the actual prompt and the answer the player chose.
  // Reconstructing it from the transcript also works in the keepsake cabinet.
  const routes = new Map();
  function add(prompt, reply, details) {
    if (!routes.has(prompt)) routes.set(prompt, new Map());
    routes.get(prompt).set(reply, details);
  }
  function route(lines) {
    // The same invitation can follow a story question or start a casual chat.
    if (!lines[0] && responses.has(lines[2])) {
      if (lines.length === 3) return { choices: responses.get(lines[2]) };
      return route(lines.slice(2));
    }
    const [opener, reply] = lines;
    const item = routes.get(opener || reply);
    if (!item) return;
    const result = item.get(reply) || item.get(null);
    if (!result) return;
    if (lines.length > 3 || (item.has(null) && reply)) {
      return { exhibit: result.exhibit, replayOnly: true };
    }
    return result;
  }
  function invite(prompt, exhibit, choices) {
    const [[yes],[no]] = responses.get(prompt);
    add(prompt, yes, { exhibit, choices });
    add(prompt, no, { end: true });
  }
  for (const { key, story, chat, topics } of guests) {
    const card = byKey[key];
    const first = story[0][0];
    if (stories[key]) add(first, first, {
      exhibit: { pine: "shop", shan: "nest" }[key],
      choices: [stories[key]]
    });
    if (key === "shen") {
      invite(chat.again, "street", [
        ["那时候就用这张吧台了？", "嗯。我来装门的时候，吧台就在这儿了。你看，连木纹都对得上。"],
        ["以前的招牌这么小呀。", "原先只打算做吧台。剩了块小木头，我就刻了个杯子挂在门口。"]
      ]);
      add(card.chat[1][0], null, { exhibit: "wood" });
      for (const [q] of story.slice(1)) add(q, q, { exhibit: "street", replayOnly: true });
    } else if (key === "he") {
      invite(topics.special[0], "he", [["栗子怎么钻进口袋里了？", "画到一半它跳上来了。我就顺手把它也画进去了。"]]);
      add(card.chat[1][0], card.chat[1][1], { exhibit: "he" });
    } else if (key === "shan") {
      invite(topics.special[0], "nest", [["看见了，有两只！", "刚才一只在这儿守着，另一只去河边衔泥了。"]]);
    } else if (key === "yue") {
      add(story[1][0], story[1][0], {
        exhibit: "collar",
        choices: [
          ["好看！铃铛也配上啦。", "*银翎晃了晃项圈，小铃铛轻轻响了两声。"],
          ["让栗子试试？", "*银翎点点头，悄悄把项圈藏到了背后。"]
        ]
      });
      add(card.chat[1][0], "我帮你看看", { exhibit: "earring" });
    }
  }

  function giftExhibit(key, stage) {
    if (stage === 1) return { yue: "earring", tong: "may", mimi: "bottles" }[key];
    // Keep guesses and the contents of a closed hand a surprise until the reply.
    if (!["he", "duo", "man", "yue", "joy", "tong"].includes(key)) return key;
  }

  function frames(id) {
    const card = byKey[id];
    if (card) return [{ title: card.title, caption: card.desc, art: picture(cards.indexOf(card)) }];
    return albums[id].map(index => {
      const [title, caption] = scenes[index];
      return { title, caption, art: `<svg viewBox="0 0 144 88" aria-hidden="true">
        <image href="assets/cafe-memories.png" x="-${index%3*144}" y="-${Math.floor(index/3)*88}"
          width="432" height="264" style="image-rendering:pixelated"/></svg>` };
    });
  }
  function exhibit(el, id, name, back = "接着聊") {
    const pages = frames(id), panel = el("showcase");
    const prev = el("show-prev"), next = el("show-next"), close = el("show-return");
    const single = pages.length === 1;
    el("show-owner").textContent = name;
    el("show-art").className = byKey[id] ? "object" : "print";
    close.textContent = back;
    prev.hidden = next.hidden = single;
    function render(index) {
      const { title, caption, art } = pages[index];
      el("show-position").textContent = single ? "" : (index+1) + " / " + pages.length;
      el("show-title").textContent = title;
      el("show-caption").textContent = caption;
      el("show-art").innerHTML = art;
      prev.disabled = index === 0;
      next.disabled = index === pages.length-1;
      prev.onclick = () => { if (index > 0) render(index-1); };
      next.onclick = () => { if (index+1 < pages.length) render(index+1); };
    }
    render(0);
    panel.showModal();
    (single ? close : next).focus();
  }
  return { leads, route, giftExhibit, frames, exhibit };
})();
if (typeof module !== "undefined") module.exports = CafeConversations;
