"use strict";

// The original bandana has a standalone image. The other six occupy a 3 × 2 sheet.
const Chestnut = (() => {
  const outfits = [
    { key: "classic", name: "绿领巾", lines: [
      "给你打高分的那张单子别扔。那可是我的亲笔爪印。",
      "我这是在闭目品鉴，没睡。",
      "咖啡要趁热，猫要趁醒。",
      "点地板走动。别踩到本店长的尾巴。",
      "手账里能重温教学。翻书时小声点。",
      "风铃响两下是客人，响十下是我在够它。"
    ] },
    { key: "baker", name: "甜点师", lines: [
      "今天的可颂有三层。上层、下层，和我偷吃的那层。",
      "裱花袋先放下。你在拿铁上画的那只鹅还没游走。",
      "饼干上的爪印是防伪标志。每块都由我亲自验过。",
      "烤箱一响就叫我。别的事等我自然醒。",
      "布丁得晃三下才合格。你端盘子的手倒是合格了。",
      "我把最后一块蛋糕留给你了。叉子旁边那一小口。"
    ] },
    { key: "detective", name: "侦探", lines: [
      "现场只有一串梅花脚印。本案到此为止。",
      "谁偷喝了牛奶？先排除戴单片眼镜的。",
      "我跟踪了那束阳光一下午。最后它消失在沙发背后。",
      "你说你没打翻咖啡。那桌子为什么也醒了？",
      "甜点柜少了一块派。我决定潜伏在柜子里。",
      "奶泡留下了线索。顺着它，能一直找到你的袖口。"
    ] },
    { key: "rain", name: "小雨衣", lines: [
      "帽子上的水滴，够泡一杯蚂蚁喝的美式。",
      "门口那把伞借你。回来时记得把晴天也带上。",
      "别擦窗户。左边那滴正要超过右边那滴。",
      "下雨天最重要的工作，是给椅垫保温。我来。",
      "雨停了也别急着走。屋檐还在滴最后几个音。",
      "我穿了雨衣。四只脚各有各的意见。"
    ] },
    { key: "magic", name: "魔法师", lines: [
      "我把凌晨三点封进了这杯浓缩。慎重。",
      "咒语念错了。牛奶变成奶泡，工资变成猫粮。",
      "许愿要小声。上次有人说想要一大笔，我收到了一支毛笔。",
      "这顶帽子能变出兔子。兔子今天调休。",
      "我会让时间停止。先把墙上那两节电池拿来。",
      "魔法有时效。杯子凉之前，先对自己好一点。"
    ] },
    { key: "bloom", name: "花见", lines: [
      "头上这朵花是借的。一朵说，租金是让她摸两下。",
      "花瓣落进咖啡算春天。猫毛落进去请重做。",
      "刚才那阵风替我翻了手账。它也喜欢你做的那杯。",
      "樱花飘了三秒。小禾画了三笔，我打了三个喷嚏。",
      "我留了一张靠窗的椅子给春天。你坐也行。",
      "谁说花期短？小禾把它画在收银台边上了。"
    ] },
    { key: "jazz", name: "燕尾服", lines: [
      "各位晚上好。今晚的低音由我肚子里的呼噜声担任。",
      "这首曲子叫《磨豆机独奏》。请台下的冰箱安静一点。",
      "杯碟碰两下是前奏。碎一地就得换鼓手。",
      "我甩尾巴是在数拍子。别又拿逗猫棒过来。",
      "领结有点紧。高音部分交给蒸汽棒了。",
      "最后一首献给洗杯子的人。掌声等他擦干手再给。"
    ] }
  ];

  function outfitIndex(key) {
    return Math.max(0, outfits.findIndex(outfit => outfit.key === key));
  }

  function dress(picture, index) {
    picture.classList.toggle("costume", index > 0);
    const cell = index - 1;
    picture.style.backgroundPosition = index ? cell % 3 * 50 + "% " + Math.floor(cell / 3) * 100 + "%" : "";
  }

  function createWardrobe({ el, load, save, note, shift }) {
    const rack = el("costumes");
    const portraits = document.querySelectorAll(".cat-art");
    let active = outfitIndex(load("outfit", null));
    let line = 0;

    function updateLabel() {
      el("outfit-name").textContent = shift?.christmas ? "圣诞礼服" : outfits[active].name;
    }

    function showLine() {
      const { name, lines } = outfits[active];
      el("profile-history").textContent = shift?.christmas
        ? "圣诞礼服 · 关闭圣诞模式后换回" + name : "今日穿搭 · " + name;
      el("letter-title").textContent = "栗子语录　" + (line + 1) + " / " + lines.length;
      el("letter-body").textContent = lines[line];
    }

    function apply(index) {
      active = index;
      line = 0;
      el("cat").setAttribute("data-outfit", String(active));
      for (const portrait of portraits) dress(portrait, active);
      for (const [i, button] of buttons.entries()) button.setAttribute("aria-pressed", String(i === active));
      updateLabel();
      if (!rack.hidden) showLine();
    }

    const buttons = outfits.map((outfit, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.title = outfit.name;
      button.setAttribute("aria-label", outfit.name);
      const picture = document.createElement("i");
      picture.className = "cat-art";
      dress(picture, index);
      const label = document.createElement("span");
      label.textContent = outfit.name;
      button.append(picture, label);
      button.onclick = () => {
        if (active === index) return;
        apply(index);
        if (!save("outfit", outfit.key)) el("profile-history").textContent = outfit.name + " · 仅本次有效";
      };
      rack.append(button);
      return button;
    });
    apply(active);
    el("next-line").onclick = () => {
      line = (line + 1) % outfits[active].lines.length;
      showLine();
    };
    el("cat").onclick = () => {
      const lines = outfits[active].lines;
      note(lines[line]);
      line = (line + 1) % lines.length;
    };
    window.addEventListener("storage", event => {
      if (event.key === "sunny-cafe.outfit" || event.key === null) apply(outfitIndex(load("outfit", null)));
    });
    return { showLine, updateLabel };
  }
  return { outfits, outfitIndex, dress, createWardrobe };
})();

if (typeof module !== "undefined") module.exports = Chestnut;
