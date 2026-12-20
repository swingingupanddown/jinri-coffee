"use strict";

const CafePeople = (() => {
  const crew = [
    {
      key: "barista", name: "咖啡师", role: "就是你", person: -1, tint: "#b6c6ab",
      bio: "围裙口袋里插着两支铅笔。一支记配方，另一支专门记栗子偶尔说出口的好话。",
      note: "今天的目标很小。关店以前，记得给自己也做一杯。"
    },
    {
      key: "chestnut", name: "栗子", role: "店长兼拉花评委", person: -2, tint: "#efc184",
      bio: "每天准时巡视甜点柜，顺便在最暖和的地方睡上三小时。自称闭着眼也能看出奶泡粗细。",
      note: "给你打高分的那张单子别扔。那可是我的亲笔爪印。"
    }
  ];
  // Only explicitly written exchanges invite a reply. Other remarks end in place.
  const responses = new Map();
  function ask(line, first, second) {
    responses.set(line, [first, second]);
    return line;
  }

  const neighbors = typeof module !== "undefined" ? require("./town.js") : townGuests;
  const guests = [
    {
      person: 0, key: "he", name: "小禾", role: "插画师", tint: "#e6b399",
      bio: "总坐在窗边画速写。翻开她的本子，每位客人只占一页，栗子却独占了十二页。",
      note: "窗边的位置光线真好。我画完了才发现，连你围裙上的几道折痕都画进去了。",
      taste: { regular: ["latte", "mocha"], explore: ["americano", "espresso"], iced: 0.36 },
      winter: ["strawberry", "草莓拿铁吧，我想坐这儿画会儿树。", "先别动，我想把这杯也画进去。"],
      farewell: "差点把笔落下了。拜拜！",
      lines: {
        latte: ["热拿铁，谢谢啦。", "等我一下，笔还没盖上。"],
        cappuccino: ["来杯卡布奇诺吧。", "哇，这层奶泡好厚。"],
        americano: ["今天得喝热美式了。", "我先把画纸挪开。"],
        espresso: ["一杯意式浓缩，我赶时间。", "好，来得及。谢谢你！"],
        mocha: ["有摩卡吗？我要一杯。", "我就馋这口巧克力。"],
        caramel: ["焦糖玛奇朵！就它了。", "看见焦糖了！"],
        vanilla: ["香草拿铁吧，热的。", "好香啊，隔着桌子都闻到了。"]
      },
      iced: {
        latte: ["冰拿铁，我在这儿喝。", "好，我把笔收一下。"],
        americano: ["冰美式！今天一定要把稿子赶完。", "喝完这口我就开工。"],
        mocha: ["我今天要冰摩卡。", "等等，我腾只手。"],
        caramel: ["想喝甜的。冰焦糖玛奇朵吧。", "我刚还在想要不要换呢，幸好没换。"],
        vanilla: ["一杯冰香草拿铁，谢谢啦。", "我要坐过去慢慢喝。"]
      },
      repeat: ["还是{drink}！我上次喝完就惦记着。", "对对对，就是这个味儿。"], addon: "还要一份",
      combo: ["{drink}，还有那个……{pastry}！", "太好了，我刚还怕桌上放不下。"],
      chat: {
        before: ask("我画会儿画行吗？画纸得摊一桌。",
          ["没事，地方够", "太好了。那我把第二个本子也拿出来。"],
          ["我帮你挪挪", "谢谢！那支没盖帽的笔我自己来。"]),
        after: "我画完这页就收拾，今天能多坐会儿吗？",
        again: ask("我上次是不是落了块橡皮在这儿？",
          ["是这块吗？", "对，就是这个缺了个角的！我找了好几天。"], ["我帮你找找", "看看窗台底下？上回我就坐那儿。"]),
        paper: "纸杯上能画画吗？我试试。",
        snow: "哇，奶油！我先吃一口。"
      },
      topics: {
        ordinary: [ask("你今天几点打烊呀？",
          ["十点左右", "那我再画两笔就收。"], ["今天还早", "太好了，正好够我把这页画完。"]), ask("能借我张纸巾吗？手上蹭了点铅笔灰。",
          ["好呀", "谢谢。还好没蹭到纸上。"], ["这儿有湿巾", "那更好，指头上这一道老擦不掉。"])],
        daily: ["我今天本来不打算出门的。", "家里停水。我脸都是在楼下洗的。", "我妈学会发语音了。刚给我发了六条，问我吃不吃梨。"],
        mood: ["刚交完稿，走到半路还以为忘了什么。", "今天画谁都不太像。算了，歇一会儿。"],
        town: [ask("一朵说要给我留一束花。你看她店里还有人吗？",
          ["灯还亮着呢", "那我等会儿去取。"], ["刚看她出门了", "那我发消息问问，别让她特意跑回来。"]), "松果借我那本书，我一页没看，封面倒是画了三遍。"],
        special: [ask("刚才画了张你和栗子的速写，要看吗？",
          ["好呀", "你看，围裙口袋里还露着一对耳朵呢。"],
          ["先留个悬念", "那我夹在这儿，等你打烊了再翻。"]), "头一回给读者签名，我紧张得把自己的名字都写错了。"]
      },
      story: [
        ["最近在画什么呀？", "想画张这条街的地图，给刚搬来的朋友认路。"],
        ["那张街区地图画完了吗？", "还差街口那几家。昨天过去得太早，店门都没开。"],
        ["地图上能找到咱们店吗？", "看见窗边那只橘猫没？我把栗子画大了点，一眼就能找着。"]
      ]
    },
    {
      person: 1, key: "lin", name: "林叔", role: "钟表匠", tint: "#aabdc6",
      bio: "街角钟表铺的主人。修过店里的老挂钟，唯独不肯修快了五分钟的怀表。",
      note: "墙上那只钟我看过了，走得挺准。哪天要是慢了，顺路来铺子里叫我一声。",
      taste: { regular: ["americano", "cappuccino"], explore: ["latte", "espresso"], iced: 0.16 },
      winter: ["matcha", "来杯抹茶拿铁，喝点热的。", "有股茶香，挺好。"],
      farewell: "我先回铺子了。",
      lines: {
        latte: ["来杯热拿铁。", "行，放这儿就成。"],
        cappuccino: ["今儿想喝杯卡布奇诺。", "对，就是这杯。谢谢你。"],
        americano: ["热美式一杯。", "不急，先晾一晾。"],
        espresso: ["意式浓缩，一小杯就够。", "这杯小，正好。"],
        mocha: ["摩卡吧，我也尝一尝。", "怪不得我孙女爱喝。"],
        caramel: ["给我来个焦糖玛奇朵。", "这上头淋的就是焦糖吧？"],
        vanilla: ["香草拿铁。今天换换口味。", "这香味儿我闻着熟。"]
      },
      iced: {
        latte: ["冰拿铁，天热了。", "凉快。走这一趟值了。"],
        americano: ["给我来杯冰美式。", "好，坐下歇歇脚。"],
        mocha: ["我试试这个冰摩卡。", "看着跟我孙女点的一样。"],
        caramel: ["就这杯，冰焦糖玛奇朵。", "行，搁这儿吧，我自己端。"],
        vanilla: ["冰香草拿铁，劳驾。", "好嘞，辛苦你了。"]
      },
      repeat: ["老样子，{drink}。", "嗯，还是喝这个习惯。"], addon: "再给我拿份",
      combo: ["一杯{drink}，一份{pastry}，就这些。", "好嘞，盘子等会儿我给你送回去。"],
      chat: {
        before: "你这儿的椅子坐着舒服。",
        after: "我再坐一会儿，你忙你的。",
        again: "上回坐那把椅子，差点儿就睡着了。",
        paper: "这纸杯隔热做得挺好。",
        snow: "奶油我得一点一点吃。"
      },
      topics: {
        ordinary: ["这儿坐着晒得着太阳，挺暖和。", "今天铺子里不忙，我能多坐一会儿。"],
        daily: ["门口挂了个牌子，写着「喝咖啡去了」。", "老花镜找了半天，我老伴儿指指我脑门。", ask("早上买了两斤橘子。喏，尝一个。",
          ["那我拿一个", "挑扁的。对，就你手上那个。"],
          ["带给孙女吧", "她那份早揣兜里了。"])],
        mood: ["孙女头一回自己坐车来。我提前半小时就去站台等着了。", "街口那棵树修了枝，走过来差点没认出路。"],
        town: ["我孙女跟梅老师学织手套，才学了两回，就说要给我织一副。", ask("阿渡今天过来没？他的车铃我给拧紧了。",
          ["还没呢", "行，等他来了，让他来铺子取车吧。"], ["刚走没多久", "那我给他打个电话。"])],
        special: [ask("早上有个孩子来修表，自己攒了好久的零花钱。",
          ["修好了吗？", "嗯，换块电池就行，没花几个钱。"],
          ["他自己的表？", "他爷爷的。说想赶在爷爷生日前修好。"]), "别跟我老伴儿说，我也跟着你们排过那家新开的甜品店。"]
      },
      story: [
        ["您那块怀表是不是快了？", "快了五分钟。我自己调的，这么看着习惯了。"],
        ["您怎么把怀表调快了？", "以前接孙女放学，有回去晚了，她一个人等在校门口。从那以后就调快了。"],
        ["现在还接孙女放学吗？", "她都上班啦。现在倒是她常来铺子里接我吃晚饭。"]
      ]
    },
    {
      person: 3, key: "duo", name: "一朵", role: "花店老板", tint: "#d7bc97",
      bio: "隔壁花店开门前，总会来这里坐一会儿。她把卖剩的小雏菊扎成迷你花束。",
      note: "早上来喝咖啡，碰巧看见窗台那盆花开了。明天我带把剪子，帮你修修枝。",
      taste: { regular: ["latte", "vanilla"], explore: ["americano", "cappuccino"], iced: 0.38 },
      winter: ["strawberry", "一杯草莓拿铁，谢谢。", "闻着就像刚切开的草莓。"],
      farewell: "我回去开店啦。",
      lines: {
        latte: ["早呀，热拿铁一杯。", "老远就闻到咖啡味儿了。"],
        cappuccino: ["卡布奇诺吧，谢谢你呀。", "哎，我去拿张纸巾。"],
        americano: ["我来买杯热美式。", "嗯，刚好捂捂手。"],
        espresso: ["意式浓缩吧，我还得回去看店。", "好，正好赶得上回去开店。"],
        mocha: ["今儿想喝摩卡。", "巧克力味好浓啊。"],
        caramel: ["热的焦糖玛奇朵，有吗？", "哎，这个我妹妹肯定喜欢。"],
        vanilla: ["给我杯香草拿铁吧。", "闻着有点像我店里的香荚兰。"]
      },
      iced: {
        latte: ["我来一杯冰拿铁。", "好凉快呀，正渴着呢。"],
        americano: ["冰美式吧。外面好热啊。", "呼，总算凉快了。"],
        mocha: ["今天喝冰摩卡吧。", "我放一会儿再喝，怕冰着牙。"],
        caramel: ["我要一杯冰焦糖玛奇朵。", "哎呀，这个我能喝两杯。"],
        vanilla: ["我想喝冰香草拿铁。", "嗯，没白跑这一趟。"]
      },
      repeat: ["{drink}吧，上回那个就好。", "好，今天就想喝这个。"], addon: "哦，还想吃",
      combo: ["{pastry}还有吗？我想配杯{drink}。", "哎呀，正好赶上。"],
      chat: {
        before: ask("隔壁那家面包店还没开门吗？",
          ["刚拉开卷帘门", "那我等会儿去抢第一炉。"],
          ["你想买什么？", "盐面包。趁热吃，底下那层还脆着。"]),
        after: "我等送花的车到了再回去，今天能多歇会儿。",
        again: ask("你窗边那盆花开了吗？",
          ["开了两朵", "那位置日头好，过两天还能多开几朵。"],
          ["还都是花苞", "别急，最近凉，开得慢些。"]),
        paper: "这个纸杯好看，我想带回店里。",
        snow: "这点奶油得先吃，等会儿该化了。"
      },
      topics: {
        ordinary: [ask("你这儿早上就这么忙呀？",
          ["刚忙完一阵", "那你也坐会儿吧。"], ["平时没这么忙", "难怪，我上回来还有空跟你聊半天呢。"]), "我手有点湿，先擦擦。"],
        daily: ["一早就有人来买花，说是送给自己的。挑了好大一束。", "出门急，左右脚的袜子颜色不一样。", "门口那滩水是我洒的，我一会儿去拖。"],
        mood: ["今天好想歇一天啊。把手机关了，谁也找不着我。", "有人专门跑回来告诉我，昨天那束花她妈妈很喜欢。"],
        town: ["梅婆婆来买花，顺手帮我把扣子缝上了。", "我家小黄狗又趴在店门口。客人来买花，都要先蹲下来摸摸它。"],
        special: ["我刚把花盆里的土松好，栗子就进去踩了几个脚印。", "我小时候以为开花店就可以天天收花。倒也没想错。"]
      },
      story: [
        ["花店最近种了什么？", "花店门口自己冒了棵小苗，我给它挪盆里了。"],
        ["门口那棵小苗长大了吗？", "都开小黄花了。隔壁大姐说是番茄，还帮我搭了个架子。"],
        ["你种的番茄熟了吗？", "昨天摘了头一茬，刚好够炒盘鸡蛋。"]
      ]
    },
    {
      person: 4, key: "pine", name: "松果", role: "旧书店店员", tint: "#bdc8a3",
      bio: "书里夹着一摞旧杯垫。读到喜欢的句子，他会把页码抄在杯垫背面。",
      note: "今天在你这儿读完了半本书。要是有人捡到一张旧车票，麻烦替我收着，那是我的书签。",
      taste: { regular: ["latte", "americano"], explore: ["mocha", "cappuccino"], iced: 0.26 },
      winter: ["matcha", "来杯抹茶拿铁吧。", "正好，书还剩最后一章。"],
      farewell: "我回书店了。",
      lines: {
        latte: ["嗯，一杯热拿铁。", "谢谢。放右边就好。"],
        cappuccino: ["卡布奇诺，可以吗？", "这个奶泡我喜欢。"],
        americano: ["热美式就可以了。", "啊，好。谢谢你。"],
        espresso: ["一杯意式浓缩，谢谢。", "好小一杯啊。"],
        mocha: ["我想要摩卡，热的。", "我夹个书签，马上。"],
        caramel: ["焦糖玛奇朵，麻烦了。", "甜一点也挺好。"],
        vanilla: ["香草拿铁，就这个吧。", "谢谢，我慢慢喝。"]
      },
      iced: {
        latte: ["要一杯冰拿铁。", "书我拿开了，你放这儿吧。"],
        americano: ["嗯……冰美式就好。", "谢谢，正好有点渴。"],
        mocha: ["能给我做杯冰摩卡吗？", "有点像小时候喝的巧克力奶。"],
        caramel: ["冰焦糖玛奇朵，谢谢你。", "我拿的这杯对吧？"],
        vanilla: ["我选冰香草拿铁。", "好闻。谢谢你。"]
      },
      repeat: ["嗯，还想喝上次的{drink}。", "对，是这杯。谢谢。"], addon: "还有一份",
      combo: ["嗯……{drink}和{pastry}，谢谢。", "谢谢。我先把书合上。"],
      chat: {
        before: "刚才光顾着看书了，差点坐过站。",
        after: "我再看两页，这一章就剩个结尾了。",
        again: "上回坐这儿，一抬头天都黑了。",
        paper: "纸杯外面是干的吧？我怕蹭到书。",
        snow: "奶油我想留到最后吃。"
      },
      topics: {
        ordinary: [ask("我能坐这儿看会儿书吗？",
          ["当然，慢慢看", "谢谢。我正看到最要紧的地方。"],
          ["光线够亮吗？", "够了，连底下那行小字都看得清。"]), "这时候店里挺安静，正好坐下来读两页。"],
        daily: [ask("今天收到一箱旧书。里面还有人没写完的暑假作业。",
          ["还差几页？", "只写了名字。"],
          ["哪一年的？", "十二年前。现在应该不用补了。"]), "书刚翻到要紧的地方，公交到站了。", "我带了便当。筷子忘带了。"],
        mood: ["这本书看得我有点难受，想歇会儿再看。", "有本书找了好久，今天碰到了。其实也没那么贵。"],
        town: ["小满借的那本推理小说，我替她续了三次了。", "阿博总来问我们有没有旧唱片。有时候还真有。"],
        special: ["今天整理旧书，才发现有位老先生把每本书买来的日期都写在扉页上了。", "第一次有人来店里，说想买我正看着的那本。"]
      },
      story: [
        ["最近收了什么有意思的书？", "收了本老街的地方志，里面夹着张照片。你看，这是林叔的钟表铺。"],
        ["林叔认得那张老照片吗？", "认得。他说是铺子开张那天拍的，自己那张搬家时弄丢了。"],
        ["老照片送给林叔了吗？", "嗯，今天路过，看见他给装了个框，就摆在柜台上。"]
      ]
    },
    {
      person: 5, key: "man", name: "小满", role: "电台主持人", tint: "#c7b1be",
      bio: "夜间节目的主持人，白天收集街上的声音。进门时总要慢一步，听风铃响完。",
      note: "你们关店要是还开着收音机，听听十点那档节目。今晚上半场都是老歌。",
      taste: { regular: ["americano", "espresso"], explore: ["latte", "mocha"], iced: 0.64 },
      winter: ["matcha", "换个口味，抹茶拿铁。", "稍等，我先把耳机摘了。"],
      farewell: "明儿见。",
      lines: {
        latte: ["醒了。先来杯热拿铁。", "好，手也暖和过来了。"],
        cappuccino: ["卡布奇诺！我还没吃早饭。", "我得找张纸巾，免得沾一嘴。"],
        americano: ["来杯热美式，今晚还有节目。", "好，趁热喝。"],
        espresso: ["意式浓缩，今晚加班。", "谢谢，耳机先搁这儿。"],
        mocha: ["来杯摩卡吧，饿了。", "刚才就闻到巧克力味儿了。"],
        caramel: ["我要焦糖玛奇朵。热的哦。", "我今天就想喝点甜的。"],
        vanilla: ["香草拿铁吧，我还没睡醒。", "嗯，我闭着眼都闻得出来。"]
      },
      iced: {
        latte: ["冰拿铁！谢谢！", "谢谢！刚才说话是不是有点大声？"],
        americano: ["冰美式吧，昨晚三点才睡。", "谢啦。哎，现在几点了？"],
        mocha: ["冰摩卡，我念叨一路了。", "刚才忙着说话，差点忘了拿。"],
        caramel: ["算了算了，就冰焦糖玛奇朵。", "嗯，这次没选错。"],
        vanilla: ["来杯冰香草拿铁呗。", "给我五分钟，我能喝完。"]
      },
      repeat: ["不用看啦，{drink}，跟上回一样。", "就是它！我还怕记错了。"], addon: "对了，再加份",
      combo: ["{drink}。哎，还剩{pastry}！那个也要！", "来得及，我吃完再走。"],
      chat: {
        before: ask("我刚才想跟你说什么来着？",
          ["昨晚的节目？", "对！你听到最后那首歌没？"],
          ["想不起来就算啦", "等我刚走出门，我肯定就想起来了。"]),
        after: ask("我要是趴桌上睡着了，记得喊我。",
          ["几点叫你？", "四点半。四点叫我，我还得赖半小时。"],
          ["要个靠垫吗？", "好啊，谢谢。昨晚趴在桌上睡了一会儿，脖子还酸呢。"]),
        again: "今天难得睡够了，出门都没用闹钟。",
        paper: "这纸杯我带着上班正好。",
        snow: "我想先尝尝奶油，能给我把小勺吗？"
      },
      topics: {
        ordinary: [ask("我说早安是不是有点晚了？",
          ["刚睡醒就不晚", "那正好，我连早饭都还没吃。"], ["昨晚又熬夜了？", "节目结束得晚，到家都两点了。"]), "刚下播，耳机都忘了摘。"],
        daily: ["回家那班车我坐过站了。司机问我要不要跟车回去。", "昨晚收工，早餐摊都摆出来了。", "闹钟响了三回，最后还是楼下装修把我吵醒了。"],
        mood: ["下了播一个人走回家，有时候还挺想找个人说说话的。", "昨晚有人来信，说他考上啦。替他高兴得睡不着。"],
        town: ["阿博写了张歌单给我。这么长，够我播到下个月。", "松果问我书看完没。我说快了。才看了个序。"],
        special: ["昨晚节目里放了首老歌，我妈听见了，发消息说那是她结婚时放的。", "录街口的雨声时，刚好录进来一声猫叫。我听着像栗子，就留着了。"]
      },
      story: [
        ["能在你节目里点首歌吗？", "当然能。你把歌名写给我，我挑你们打烊那会儿放。"],
        ["我点的歌几点播呀？", "今晚十点左右。要是路况播得久，可能得再等几分钟。"],
        ["昨晚那首歌是现场版吗？", "是现场录的。我特别喜欢最后那段，台下的人都跟着唱起来了。"]
      ]
    },
    {
      person: 6, key: "du", name: "阿渡", role: "街区邮差", tint: "#9cb4c7",
      bio: "邮包里有封只写了「给街上最神气的猫」的信。他跑遍三条街，终于在甜点柜旁找到了收件人。",
      note: "以后寄信不用专门跑一趟邮局。信封写好、邮票贴上，我每天早上都从这儿过。",
      taste: { regular: ["latte", "americano"], explore: ["espresso", "mocha"], iced: 0.67 },
      winter: ["matcha", "来杯热的，抹茶拿铁！", "我把手套摘了再接。"],
      farewell: "我还得跑两家，先走了。",
      lines: {
        latte: ["热拿铁！我歇十分钟。", "行，我去门边坐。"],
        cappuccino: ["来杯卡布奇诺，热乎的。", "闻着就饿了。"],
        americano: ["一杯热美式，劳驾了。", "好，先暖暖手指头。"],
        espresso: ["意式浓缩！还有两条街。", "还烫吧？那我等两分钟。"],
        mocha: ["给我杯摩卡呗。", "嗯，巧克力挺香。"],
        caramel: ["我要那个焦糖玛奇朵。", "好，搁我这边吧！"],
        vanilla: ["香草拿铁吧，今天不赶。", "谢了，我坐下喝。"]
      },
      iced: {
        latte: ["一杯冰拿铁！", "哎呀，凉快多了。"],
        americano: ["冰美式！让我先喘口气。", "谢了，我先歇会儿。"],
        mocha: ["来个冰摩卡，跑饿了。", "谢啦，我两只手端。"],
        caramel: ["冰焦糖玛奇朵，今天骑得远。", "啊，这口盼了一路。"],
        vanilla: ["我喝冰香草拿铁吧。", "好凉快！还有纸巾吗？"]
      },
      repeat: ["{drink}！上回喝的那个。", "成，还是这杯解馋。"], addon: "再来份",
      combo: ["来份{pastry}！喝的要{drink}。", "稍等，我把包挪到这边。"],
      chat: {
        before: ask("我邮包搁这儿，不碍事吧？",
          ["放这儿吧", "谢啦，我这边肩膀可算松快了。"],
          ["我帮你拿", "小心，底下装着两大本字典呢。"]),
        after: "等会儿还得上趟坡，我坐够了再走。",
        again: "上回我把帽子落在这儿，又多跑了一趟。",
        paper: "纸杯好，能搁车筐里。",
        snow: "这奶油我得先解决了，再骑车。"
      },
      topics: {
        ordinary: ["我先把邮包放下，肩膀有点酸。", "今天顺路，进来坐坐。"],
        daily: ["早上出门顺风，我还以为自己长力气了。", "刚送了一箱橘子，收件人非往我兜里塞了俩。", "我晒得手背上留了个表印。看。"],
        mood: ["今天没迟到，头一回赶上食堂的红烧肉。", "那条老路终于修好了。我还挺想那几棵梧桐树的。"],
        town: ["刚去一朵那儿送了趟包裹，小王一路跟我跑到街口。", "林叔帮我修了车铃。刚试了一下，给我自己吓一跳。"],
        special: ["老街换门牌号了。今天送信，我还得挨家对一遍。", ask("你家店长会签收吗？摁个爪印也成。",
          ["栗子，来签收", "哎，别摁在地址上！"],
          ["我替它签吧", "好，你签这儿。它的名字我会写。"])]
      },
      story: [
        ["今天去花店送信了吗？", "嗯。一朵最近养了只小黄狗，我一按车铃，它就跑出来。"],
        ["一朵家的小狗叫什么？", "小王。上周我陪一朵去接的，一路都乖乖待在车筐里。"],
        ["小王还坐得进车筐吗？", "快坐不下了。长得这么大了，还是一见我就往车筐里蹦。"]
      ]
    },
    {
      person: 7, key: "mei", name: "梅婆婆", role: "编织老师", tint: "#c5b0ce",
      bio: "她织过整条街的围巾。最近总拿着软尺追栗子，想知道一只猫到底有没有腰。",
      note: "瞧你围裙口袋那儿开了点线。明天我带针线来，趁你歇脚的时候给你缝上。",
      taste: { regular: ["latte", "cappuccino"], explore: ["vanilla", "americano"], iced: 0.12 },
      winter: ["strawberry", "有草莓拿铁呀？给我来一杯。", "真香。我先捧着暖暖手。"],
      farewell: "走啦，你忙。",
      lines: {
        latte: ["给我一杯热拿铁，孩子。", "好，搁这儿吧。"],
        cappuccino: ["卡布奇诺，念对了没有？", "这白沫子真厚实。"],
        americano: ["热美式，慢慢做啊。", "我吹吹再喝。"],
        espresso: ["那小杯的，意式浓缩。", "就这么一小盅啊。"],
        mocha: ["我要杯摩卡，热乎的。", "这不还有巧克力味儿嘛。"],
        caramel: ["焦糖玛奇朵，就要这个。", "焦糖闻着怪香的。"],
        vanilla: ["来杯香草拿铁尝尝。", "今儿挑对了，怪香的。"]
      },
      iced: {
        latte: ["冰拿铁，我也来一杯。", "好，解暑。歇会儿。"],
        americano: ["今天也给我试试那个冰美式吧。", "哎哟，隔着杯子都凉。"],
        mocha: ["给我来个冰摩卡。", "这个好，我记下名字了。"],
        caramel: ["冰焦糖玛奇朵。你看我记性好吧？", "你看，冰都浮在上头了。"],
        vanilla: ["我今天想喝冰香草拿铁。", "嗯，慢慢喝，不急。"]
      },
      repeat: ["还照上回来，{drink}。", "对喽，婆婆就喜欢这一口。"], addon: "再拿份",
      combo: ["给我来杯{drink}吧，再拿份{pastry}。", "够了够了，这就够吃了。"],
      chat: {
        before: ask("你吃过午饭了没有？",
          ["刚吃过", "那就好，我看你忙得脚不沾地的。"],
          ["还没顾上", "那得空赶紧吃点，别饿着了。"]),
        after: "你也坐下歇会儿呀。",
        again: ask("又是你看店啊。中午歇过没有？",
          ["眯了一会儿", "小睡一会儿好，我也有这习惯。"],
          ["今天有点忙", "那婆婆就不拉着你说话了。"]),
        paper: "这纸杯拿着轻巧。",
        snow: "奶油打得真细，我拿勺子尝尝。"
      },
      topics: {
        ordinary: ["你去忙吧，我在这儿坐会儿。", "我把菜篮子往里挪一挪，省得绊着人。"],
        daily: ["早上去买葱，回来才想起来，面条没买。", "我那副眼镜该换了，穿根线得跑到门口去。", "今天班上来了个小伙子，给他奶奶学织围巾的。"],
        mood: ["早上收拾柜子，翻到我闺女小时候那件毛衣。就这么点儿大。", "今天手有点酸，我也给自己放个假。"],
        town: ["林师傅说他孙女儿会织手套了。你没见他笑得那个样儿。", "一朵那孩子，我去买把葱的工夫，她把我菜篮子都插满花了。"],
        special: ["上回栗子跟着我走了半条街，听见你喊，掉头就跑回来了。", "我年轻那会儿也骑摩托车。这条街，来来回回，老远就能听见我。"]
      },
      story: [
        ["您最近教大家织什么？", "织围巾。头一回学，起针最费劲，我先帮孩子们起个头。"],
        ["孩子们学织围巾顺利吗？", "织得挺快。有个孩子想给她爸爸织，昨天还来问我得买几团线。"],
        ["送爸爸的围巾织好了？", "嗯，她爸爸来接她，当场就围上了。我说短了点儿，他说正好。"]
      ]
    },
    {
      person: 8, key: "bo", name: "阿博", role: "唱片收藏家", tint: "#d8a772",
      bio: "在跳蚤市场淘到一张没写名字的唱片。每次放到第二首，栗子就跟着低音提琴甩尾巴。",
      note: "今天店里放的那首歌我听着耳熟，走到家门口才想起来，我爸以前常放。",
      taste: { regular: ["americano", "espresso"], explore: ["cappuccino", "latte"], iced: 0.39 },
      winter: ["matcha", "抹茶拿铁吧。今天放圣诞歌吗？", "这首我也有，家里那张还是黑胶的。"],
      farewell: "歌名我记下了，谢啦。",
      lines: {
        latte: ["来杯热拿铁，谢啦。", "谢了，我找个地方坐。"],
        cappuccino: ["就要杯卡布奇诺。", "奶泡还挺厚的啊。"],
        americano: ["热美式。麻烦你了。", "够香，我喜欢。"],
        espresso: ["一杯意式浓缩，提提神。", "行，够我扛到晚上了。"],
        mocha: ["喝摩卡吧，热的。", "好香，谢了。"],
        caramel: ["焦糖玛奇朵，今天嘴馋。", "我刚就闻见焦糖味了。"],
        vanilla: ["香草拿铁，让我尝尝。", "香草味儿还挺明显。"]
      },
      iced: {
        latte: ["冰拿铁一杯，谢了。", "嗯，过瘾。谢了啊。"],
        americano: ["冰美式。今天放的这首歌叫什么？", "谢谢啊，我再听一会儿。"],
        mocha: ["我喝冰摩卡。", "我坐音箱那边去。"],
        caramel: ["给我杯冰焦糖玛奇朵。", "焦糖淋得挺好看。"],
        vanilla: ["冰香草拿铁吧，试试。", "下次还来喝这个。"]
      },
      repeat: ["{drink}，上次那个。", "嗯，就爱这个味道。"], addon: "顺便来份",
      combo: ["一杯{drink}，再搭份{pastry}吧。", "谢了，正好边吃边听。"],
      chat: {
        before: ask("这首好听，先别切。",
          ["要再放一遍吗？", "好啊，我刚才进门只听着后半段。"],
          ["谁唱的？", "我也在想呢。等副歌出来我就知道了。"]),
        after: "这首我家里也有，唱到这儿老跳针。",
        again: ask("这首我上回来也听到了。你也喜欢这张？",
          ["尤其喜欢这一首", "我也是。前面那段吉他一响就听出来了。"], ["是朋友推荐的", "你朋友挺会挑。后面那首也好听。"]),
        paper: "借支笔，我把歌名写纸杯上。",
        snow: "有纸巾吗？嘴角好像沾了点奶油。"
      },
      topics: {
        ordinary: ["音量这样刚好。", "坐这儿听得真清楚，连开头的吉他声都听见了。"],
        daily: ["我楼上那位开始学钢琴了，目前只会前四小节。", "昨天去逛旧货摊，买了把椅子。唱片倒是一张也没买。", "耳机线缠钥匙上了，刚才在门口解了半天。"],
        mood: ["今天想听点没歌词的。", "好久没跟人一块儿听完一整张唱片了。"],
        town: ["小满把我点的歌放在最后一首。我硬撑着听到两点。", "松果收了几张老唱片，我待会儿去他那儿挑挑。"],
        special: [ask("我以前的邻居是个鼓手，我们常凑在一块儿听唱片。",
          ["还常见面吗？", "搬走以后见得少了。偶尔他来演出，还给我留张票。"],
          ["他在家练鼓吗？", "拿两根筷子敲膝盖，倒没吵着我。"]), "我爸那台旧唱机终于修好了。晚上回去，得挑张他爱听的。"]
      },
      story: [
        ["最近淘到好唱片了吗？", "淘到一张没封套的老唱片。第二首特别好听，就是不知道叫什么。"],
        ["找小满听过那首曲子吗？", "她让我录一小段发过去。昨晚听了几遍，还是那段钢琴最好听。"],
        ["唱片里那首曲子叫什么？", "叫《渡口的雨》。小满在节目里放过，原来还有个带人声的版本。"]
      ]
    },
    {
      person: 9, key: "tao", name: "陶陶", role: "陶艺师", tint: "#ddb6ae",
      bio: "第一次拉坯做了十二只歪杯子。她给每只杯子都配了一个斜度刚好的小碟子。",
      note: "你们家的杯把儿握着真舒服。下次再来，我想量量尺寸，回去也试试。",
      taste: { regular: ["cappuccino", "latte"], explore: ["mocha", "vanilla"], iced: 0.28 },
      winter: ["strawberry", "想尝尝草莓拿铁。", "哎，这个粉色好看。"],
      farewell: "下次见啊。",
      lines: {
        latte: ["热拿铁呀，麻烦你。", "这杯子是手拉坯的吧？"],
        cappuccino: ["我想来杯卡布奇诺。", "这层泡泡好厚啊。"],
        americano: ["热美式吧，想喝点苦的。", "好，我先抿一小口。"],
        espresso: ["意式浓缩，我要小杯的。", "好可爱，能放手心里。"],
        mocha: ["一杯摩卡，辛苦啦。", "还好我没点别的。"],
        caramel: ["今天想喝焦糖玛奇朵。", "刚好想喝甜的。"],
        vanilla: ["来一杯香草拿铁。", "哎，真有点儿像冰淇淋。"]
      },
      iced: {
        latte: ["我要冰拿铁，太热了。", "手心都凉下来了。"],
        americano: ["冰美式，谢谢。哎，你换杯子啦？", "我能拿起来看看杯底吗？"],
        mocha: ["冰摩卡！决定了。", "我得歇一会儿再回去。"],
        caramel: ["冰焦糖玛奇朵，麻烦啦。", "好，我两只手拿着。"],
        vanilla: ["给我一杯冰香草拿铁吧。", "这个香味我刚在门口就闻到了。"]
      },
      repeat: ["我还想喝{drink}，跟上回一样。", "嗯，我就知道这杯好喝。"], addon: "再来份",
      combo: ["想吃{pastry}。喝的嘛，{drink}好了。", "哎，小碟子挺好看。"],
      chat: {
        before: ask("我手上还有泥吗？刚洗了两遍。",
          ["手腕上还有点", "哎，表带底下还藏了一圈。"],
          ["已经干净了", "那我放心了。这可是件白衬衫。"]),
        after: "我在你这儿蹭会儿凉快。",
        again: ask("你喜欢手里有点分量的杯子吗？",
          ["喜欢，拿着稳", "我也是。尤其是喝热茶的时候，厚杯子捧着舒服。"],
          ["我喜欢轻的", "也是，你每天得端那么多杯咖啡。"]),
        paper: "纸杯叠起来倒是省地方。",
        snow: "这个奶油打得挺结实啊。"
      },
      topics: {
        ordinary: ["哎，我怎么穿着围裙就出来了。", "让我把袖子卷上去。"],
        daily: ["我那件白衬衫又沾上泥了，早知道今天就穿旧的来。", "今天有对母女一块儿来做碗，小姑娘还在碗底刻了自己的名字。", "家里堆了好些盘子，周末想带去集市上卖。"],
        mood: ["开窑之前我都不敢吃早饭。", "刚出窑那批，有只小碗特别漂亮。我不打算卖了。"],
        town: ["一朵看上了我那只歪花瓶。她说正好有一枝歪的花。", "小禾画了张我拉坯的速写。原来我干活儿时一直咬着嘴唇啊。"],
        special: ["昨天在外头吃饭，盘子特别好看。等菜一吃完，我就翻过来看是谁做的。", "我爸一直用我刚学做陶时捏的碗。给他换个新的，他还不乐意。"]
      },
      story: [
        ["最近做了什么新杯子？", "给我妈做了只茶杯。她左手拿杯子，我得把花样换一边。"],
        ["给阿姨的杯子上画了什么？", "一只小鸭子。上回画在另一面，她说自己喝水的时候看不见。"],
        ["阿姨喜欢那只鸭子杯吗？", "喜欢。我这回两面都画了，我俩对着喝茶，一人看一只。"]
      ]
    },
    {
      // Keep the original key for saved visits and existing invitation links.
      person: 10, key: "yue", name: "银翎", role: "珠宝设计师", tint: "#b7afd4",
      bio: "刚来小镇的珠宝设计师，似乎格外偏爱银饰。最近一直在尝试给栗子带上银项圈，但栗子表示抗拒。",
      note: "这个银项圈送给你啦，记得给栗子带上哟~",
      taste: { regular: ["americano", "vanilla"], explore: ["mocha", "caramel"], iced: 0.48 },
      winter: ["strawberry", "看了半天，还是草莓拿铁吧。", "跟我今天这对耳环还挺搭。"],
      farewell: "我先走啦。",
      lines: {
        latte: ["给我一杯热拿铁吧。", "谢谢，放我左手边就好。"],
        cappuccino: ["卡布奇诺，热的。", "谢谢，我自己来。"],
        americano: ["热美式吧，今天有点困。", "闻着就醒了一半。"],
        espresso: ["意式浓缩就好。", "谢谢，我还有点时间。"],
        mocha: ["今天想喝点甜的……摩卡吧。", "我正想吃巧克力呢。"],
        caramel: ["焦糖玛奇朵吧。", "嗯，我慢慢喝。"],
        vanilla: ["香草拿铁，热的，谢谢。", "嗯，闻到香草了。"]
      },
      iced: {
        latte: ["冰拿铁吧，我坐一会儿。", "等一下，我先把包放好。"],
        americano: ["冰美式，谢谢。", "谢谢。我去窗边坐。"],
        mocha: ["冰摩卡吧，好久没喝了。", "闻着像小时候喝的可可。"],
        caramel: ["冰焦糖玛奇朵，我要这个。", "我把戒指收好，等一下。"],
        vanilla: ["今天想喝冰香草拿铁。", "香草味淡淡的，挺好闻。"]
      },
      repeat: ["上次那个{drink}挺好喝的，再来一杯。", "嗯，没记错，就是这个。"], addon: "还想要一份",
      combo: ["一杯{drink}，一份{pastry}。谢谢。", "谢谢，一起放这儿吧。"],
      chat: {
        before: ask("借我一下镜子，耳环好像戴反了。",
          ["给你镜子", "果然。难怪走一路都在刮头发。"],
          ["我帮你看看", "你看月牙那只，尖儿是不是该朝外？"]),
        after: "我等会儿再走。栗子好像快睡着了。",
        again: "上次走了二十分钟，今天只用了七分钟。我抄了条近路。",
        paper: "纸杯拿着方便，我一会儿还得去趟邮局。",
        snow: "糟糕，奶油蹭到鼻子了。"
      },
      topics: {
        ordinary: ["我坐哪儿都行。", "等一下，头发勾住耳环了。"],
        daily: ["我搬过来这么久了，还是会在那个路口走错。", ask("栗子呢？刚刚明明还在这里的。",
          ["看咖啡机旁边", "哦，看到尾巴了。"],
          ["你又带什么了？", "这次真的是来喝咖啡的。……小鱼干不算吧？"]), "出门前换了三对耳环。最后还是戴了这对。"],
        mood: [ask("你觉得我适合戴金色的耳环吗？",
          ["想看你试试", "那我下次戴一只金的，一只银的。你帮我挑。"],
          ["我投银色一票", "……算了，我还是喜欢银色的。"]), "今天不想画图了。想找个地方坐到天黑。"],
        town: ["一朵送了我一把薄荷。她说这回总该养得活了。", "我去林叔那儿借了把小钳子。他说不用还了，反正我隔天就借。"],
        special: [ask("今天有个客人来定做婚戒。",
          ["她紧张吗？", "她比我还紧张，量了四次尺寸。"],
          ["选了什么样的？", "就一对素圈。里面要我刻上两个人第一次见面的日子。"]), "栗子刚才蹭了我一下。你看见了吧？是它自己过来的。"]
      },
      story: [
        ["你给猫做过首饰吗？", "你说栗子的脖子有多粗呀？\n我给它做了个银项圈，怎么看都大了一圈。"],
        ["栗子的银项圈改好了吗？", "做好了！给你看看，好看吗？"],
        ["栗子肯戴项圈吗？", "……它抓了我一下。"],
        ["今天又带项圈来了？", "我今天没带项圈，真的。"],
        ["那只银项圈后来怎么处理了？", "我把那个项圈改成手链了。\n……结果它现在天天扒拉我的手。"]
      ]
    }
  ].concat(neighbors(ask));
  // A person is a permanent sprite slot, independent of the order in the album.
  const guestById = Object.fromEntries(guests.map(profile => [profile.person, profile]));
  const profiles = [...crew, ...guests];
  const customer = order => Number.isInteger(order?.person) ? guestById[order.person] : undefined;
  // Keep the barista's lifetime total when upgrading an older guestbook.
  // Only the count survives the next save, never a retired profile or story.
  const retiredKeys = ["lan", "chao", "ji", "xia", "lu", "luo", "miao", "xi"];
  const validCups = n => Number.isSafeInteger(n) && n > 0;

  // A visit is recorded once. Only an accepted order adds a cup and reveals a note.
  class Guestbook {
    constructor(saved, menu, pastries = {}) {
      this.menu = menu;
      this.pastries = pastries;
      this.records = {};
      const validDrink = entry => validCups(entry.cups)
        && typeof entry.last === "string" && Object.hasOwn(menu, entry.last);
      this.pastCups = validCups(saved?.pastCups) ? saved.pastCups : 0;
      for (const key of retiredKeys) {
        const entry = saved?.[key];
        if (entry?.seen === true && validDrink(entry)) this.pastCups += entry.cups;
      }
      for (const { key, story, topics, chat } of guests) {
        const entry = saved?.[key];
        if (entry?.seen !== true) continue;
        const hasDrink = validDrink(entry);
        this.records[key] = { seen: true, cups: hasDrink ? entry.cups : 0, last: hasDrink ? entry.last : null };
        if (hasDrink && Number.isInteger(entry.color)) this.records[key].color = entry.color;
        if (hasDrink && menu[entry.last].cold && entry.iced === true) this.records[key].iced = true;
        if (hasDrink && !this.records[key].iced && entry.takeaway === true) this.records[key].takeaway = true;
        if (hasDrink && typeof entry.pastry === "string" && Object.hasOwn(pastries, entry.pastry)) {
          this.records[key].pastry = entry.pastry;
        }
        if (!hasDrink) continue;
        if (entry.cups > 1 && entry.repeat === true) this.records[key].repeat = true;
        if (Number.isInteger(entry.chapter) && entry.chapter > 0 && entry.chapter <= Math.min(story.length, entry.cups)) {
          this.records[key].chapter = entry.chapter;
        }
        if (entry.topic === chat.before || entry.topic === chat.again ||
            Object.values(topics).some(lines => lines.includes(entry.topic))) {
          this.records[key].topic = entry.topic;
        }
      }
    }
    snapshot() { return this.pastCups ? { ...this.records, pastCups: this.pastCups } : this.records; }
    get cups() { return Object.values(this.records).reduce((n, guest) => n + guest.cups, this.pastCups); }
    get met() { return Object.keys(this.records).length; }
    get notes() { return Object.values(this.records).filter(item => item.cups > 0).length; }
    meet(order) {
      const profile = customer(order);
      if (!profile || this.records[profile.key]) return false;
      this.records[profile.key] = { seen: true, cups: 0, last: null };
      return true;
    }
    // Each accepted order can advance the guest's story once.
    readStory(order) {
      const profile = customer(order);
      const visit = order?.visit;
      if (!visit?.served || visit.read || !profile?.story[visit.chapter]) return false;
      const record = this.records[profile.key];
      if (!record || (record.chapter ?? 0) !== visit.chapter) return false;
      visit.read = true;
      record.chapter = visit.chapter + 1;
      return true;
    }
    serve(order, drink, color) {
      const profile = customer(order);
      if (!profile || order.visit?.served || order.kind !== drink || !Object.hasOwn(this.menu, drink)) return false;
      this.meet(order);
      const record = this.records[profile.key];
      record.cups++;
      record.last = drink;
      if (order.iced) record.iced = true;
      else delete record.iced;
      if (order.takeaway) record.takeaway = true;
      else delete record.takeaway;
      if (order.pastry && Object.hasOwn(this.pastries, order.pastry)) record.pastry = order.pastry;
      else delete record.pastry;
      if (Number.isInteger(color)) record.color = color;
      else delete record.color;
      if (order.visit?.repeat) record.repeat = true;
      else delete record.repeat;
      if (order.visit) {
        order.visit.served = true;
        record.topic = order.visit.topic;
      }
      return true;
    }
  }

  return { profiles, guests, guestById, Guestbook, responses };
})();

if (typeof module !== "undefined") module.exports = CafePeople;
