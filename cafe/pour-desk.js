"use strict";

function createPourDesk(host = null) {
  const { Pour, coach, initial, capacity, artVolume, shot, dt, clamp } = FreePour;
  const $ = id => document.getElementById(host ? "latte-"+id : id);
  const board = $("bar"), ctx = board.getContext("2d"), profile = $("profile").getContext("2d");
  const modes = host ? [] : document.querySelectorAll("[data-mode]");
  const patterns = document.querySelectorAll("[data-pattern]");
  let pattern = "tulip";
  let ownCup=null, active=!host;
  const end = Number($("timeline").max);
  // Keep half-second checkpoints for the current demonstration only.
  // Rewinding a fold then requires at most 29 new simulation ticks.
  const checkpoints = new Map();
  const interval = Math.round(.5/dt);
  let lang = (host || navigator.language.startsWith("zh")) ? 0 : 1;
  const tr = (zh,en) => lang ? en : zh;
  const words = {
    title:["拉花练习","Latte workshop"],watch:["看示范","Watch"],
    jug:["自己练习","Practice"],how:["操作说明","Controls"],
    pattern:["示范图案","Demonstration"],heart:["爱心","Heart"],rosetta:["叶子","Rosetta"],tulip:["展翼郁金香","Winged tulip"],
    mix:["融合","Mix"],base:["铺底","Base"],petal:["叠推","Stack"],bud:["花苞","Bud"],sweep:["收尾","Sweep"],
    drink:["杯中","Cup"],try:["我来试试","Try it yourself"],profile:["侧面观察","Side view"],
    gap:["壶嘴距离","Spout gap"],flow:["流量","Flow"],stock:["剩余牛奶","Milk left"],
    controls:["倒奶操作","Pour controls"],
    left:["左键","Left button"],leftShift:["左键 + Shift","Left + Shift"],high:["高位注奶","Pour high"],low:["贴面拉花","Pour low"],
    reset:["重来","Reset"],close:["关闭","Close"],
    original:["回吧台练习","Back to practice"]
  };
  const manual = [
    ["按住左键高位注奶，再按住 Shift 贴面拉花。松开 Shift 回到高位，松开左键停流。",
      "Hold the left mouse button to pour high. Hold Shift to lower the spout. Release Shift to lift it, and release the mouse button to stop."],
    ["到半杯时杯子自动回正。移出杯面或杯满时自动停流。",
      "The cup levels at half full. Moving outside the cup or filling it stops the flow."],
    ["触屏先选「高位注奶」或「贴面拉花」，在杯里按住移动。松手即停。",
      "On touchscreens, select Pour high or Pour low, then press and drag in the cup. Lift to stop."],
    ["打开「展翼郁金香教程」，跟着金圈左右摆两个来回，第二次幅度收小。停流后分别推入花瓣和花苞。最后从花苞上方用高位细流一笔向下穿过，拉出心形。",
      "For a winged tulip, rock twice, making the second swing smaller. Pause between the base, middle petal and small bud. Start the high sweep just above the bud to give the heart its notch."],
    ["看示范时，拖动进度条可以逐步观察。点「接手练习」继续倒这一杯。",
      "Scrub a demonstration to inspect a step. Choose Take over to continue the same cup."]
  ];
  let mode="jug", sim, paused, done, slow=false, frame, elapsed, last;
  let pointer=null, action=null, aim=initial(), hovering=false;
  let touchPour="high", touch=!!window.matchMedia?.("(pointer: coarse)").matches;
  let priorCue="", wasPlaying=false;
  const practice=()=>mode==="jug";
  // Watch follows the recorded pitcher. Practice advances with milk actually
  // caught and a deliberate release between the three low pours.
  // Give the player about 150 ms to react at 27 mL/s before the nominal
  // 32, 22 and 15 mL layers are full. The guide never throttles the pitcher.
  const chapters=[
    {start:0,   volume:shot,      dose:artVolume-shot, from:-6,  to:-6},
    {start:337, volume:artVolume, dose:28,             from:-8,  to:-1},
    {start:406, volume:134,       dose:18,             from:-17, to:-8},
    {start:481, volume:154,       dose:11,             from:-27, to:-20},
    {start:515, volume:167,       dose:0,              from:-35, to:26}
  ];
  const chapter=()=>chapters.findLastIndex(c=>frame>=c.start);
  let lesson=false, stage=0, poured=0, swept=false;
  function startLesson(active,fromWatch=false) {
    lesson=active;
    swept=false;
    stage=sim.drawing?1:0;
    poured=stage===0 ? sim.milk : 0;
    if(!active || !sim.drawing || sim.surface.foam.every(f=>f<.5))return;
    // Hand off the actual chapter, including a partly poured petal.
    stage=fromWatch?chapter():chapters.findLastIndex(c=>sim.volume>=c.volume);
    poured=stage===4?0:Math.max(0,sim.volume-chapters[stage].volume);
    // A handoff has already stopped the stream at a completed layer.
    if(stage>0 && stage<4 && poured>=chapters[stage].dose)nextStage();
  }
  function nextStage() {
    stage++;
    poured=0;
  }
  function followPour(added) {
    if(stage===0) {
      poured=sim.milk;
      if(sim.drawing)nextStage();
    } else if(stage<4 && action==="low") {
      poured+=added;
      if(stage===3 && poured>=chapters[stage].dose)nextStage();
    } else if(stage===4 && action==="high" && sim.jet && sim.jet.y>=22 && Math.abs(sim.jet.x)<10)swept=true;
  }
  function target() {
    if(!lesson || done || sim.full || swept)return null;
    const {from,to,dose}=chapters[stage];
    const progress=dose?clamp(poured/dose):0;
    // Two tapering swings wrap the outer leaves around the next two pours.
    // Keep the stop cue on the bud until the player raises the spout.
    const x=stage===1 ? -6*Math.sin(4*Math.PI*progress)*(1-.48*progress) : 0;
    if(stage===4 && action==="low")return {stage,x,progress:0,pause:true,from:chapters[3].to,to};
    const pause=stage>0 && stage<3 && progress>=1;
    return {stage,x,progress,pause,from,to};
  }
  function release() {
    // Allow a slightly early release, but keep a short tap on the same step.
    if(lesson && pointer!==null && stage>0 && stage<4 && poured>=.8*chapters[stage].dose)nextStage();
    pointer=null;
    action=null;
    if(practice())sim.stop();
  }
  const fill=volume=>host?(volume-shot)/FreePour.milkCapacity:volume/capacity;
  $("art-mark").style.left=(100*fill(artVolume))+"%";
  function setMode(next) {
    mode=next;
    (host ? $("station") : document.body).dataset.mode=mode;
    for(const button of modes)button.setAttribute("aria-pressed",button.dataset.mode===mode);
    release();
    last=performance.now();
    $("timeline").hidden=$("speed").hidden=practice();
    $("patterns").hidden=!host && practice();
  }
  function reset(next=mode) {
    sim=new Pour(host && next==="jug" ? host.texture() : 1);
    startLesson(next==="jug" && lesson);
    aim=initial();
    frame=elapsed=0;
    touchPour="high";
    paused=done=hovering=false;
    setMode(next);
    paint();
  }
  function tulipCue() {
    const i=practice()?stage:chapter();
    const label=[
      tr("高位融合","Mix high"),tr("两次摆出双翼","Rock twice for the wings"),tr("叠推第二层","Stack the petals"),
      tr("推出小花苞","Pour a small bud"),tr("穿心收尾","Cut the heart")
    ][i];
    const title=tr("展翼郁金香 ","Winged tulip ")+(i+1)+"/5  ·  "+label;
    if(!practice())return [title,[
      tr("高位绕小圈，让牛奶沉入咖啡。到半杯时杯子会回正。","Circle high so the milk sinks into the coffee. The cup levels at half full."),
      tr("贴面左右摆两个来回，第二次摆幅收小。向下轻推，看到两侧卷起后停流。","Rock left and right twice, narrowing the second swing. Push down slightly, then stop as the wings curl up."),
      tr("往上退，贴面向下推第二层。第一层会向两侧卷起，再次断流。","Move up, then push a second low pour down into the base. Watch the first layer curl around it. Stop again."),
      tr("再往上退，贴面推出一个小圆点，别左右摆。给花苞上方留一点咖啡色。","Move up again. Push a small, round bud straight down. Leave a strip of coffee above it for the cut."),
      tr("提缸退到花苞上方，沿中线向下穿过三层花瓣。这一笔拉出顶部的心形凹口。","Lift and move just above the bud. A straight sweep through all three layers forms the notch at the top of the heart.")
    ][i]];
    if(i===0)return [title,touch
      ?tr("选高位注奶，在金圈内绕小圈。到半杯时松手。","Choose Pour high. Circle inside the ring and lift at half full.")
      :tr("按住左键在金圈内绕小圈。到半杯时松手，准备贴面摆动。","Hold left and circle inside the ring. Release at half full to get ready for the two swings.")];
    if(i===4) {
      if(swept)return [title,action ? tr("到尖端了，松手停流。","Release now to finish the tip.") :
        host ? "收好尖了，点「请猫打分」看看这朵花。" : tr("点击「出杯」查看你的郁金香。","Choose Set down to see your tulip.")];
      if(action==="low")return [title,touch
        ?tr("现在松手，切换到高位注奶。","Lift your finger now and select Pour high.")
        :tr("松开左键和 Shift。把壶嘴移到花苞上方的金圈。","Release the mouse and Shift. Move to the ring just above the bud.")];
      return [title,touch
        ?tr("选高位注奶，从花苞上方的金圈一笔向下穿过三层，到尖端松手。","Choose Pour high. Start just above the bud and sweep straight down the arrow in one stroke.")
        :tr("只按左键，从花苞上方的金圈一笔向下穿过三层，到尖端松手。","Use left alone. Start just above the bud and sweep straight down the arrow in one stroke.")];
    }
    if(poured>=chapters[i].dose)return [title,tr("现在松手断流，再移到上方的新圆环。","Release now. Move up to the next ring before pouring again.")];
    const low=touch?tr("选贴面拉花。","Select Pour low. "):tr("按住左键和 Shift。","Hold left + Shift. ");
    return [title,low+[
      null,
      tr("跟着金圈左右摆两个来回，第二次幅度收小。看到暂停标记就松手。","Follow the ring left and right twice. Make the second swing smaller, then release."),
      tr("从新圆环向下推，让底层包住花瓣。看到暂停标记就松手。","Follow the ring down into the base. Release at the pause sign."),
      tr("保持居中，向下轻推一个小圆点，看到暂停标记就松手。","Push a small dot straight down without rocking. Release at the pause sign.")
    ][i]];
  }
  function phrasing() {
    const a=sim;
    if(done) {
      if(mode==="watch")return [words[pattern][lang]+tr("完成"," complete"),host ? "拖动进度条回看，或试着自己倒一杯。" : tr("拖动进度条再看一次，或接手练习这一杯。","Scrub back to see how the foam moved, or take over at any point.")];
      if(a.surface.foam.every(x=>x<.5))return [tr("奶泡沉下去了","The foam sank"),tr("下次降低壶嘴，留意与液面的距离。","Next time, lower the spout and watch its distance to the coffee.")];
      if(lesson && swept)return [tr("展翼郁金香完成","Winged tulip complete"),tr("看看两侧花瓣是否包住花心。下次试试改变第二次推入的距离。","Look at how the petals wrap around the bud. Try a shorter second push on your next cup.")];
      return [tr("这杯完成了","Pour complete"),tr("再来一杯，换个时机提缸，看看收尾有什么变化。","Replay with a different lift timing and compare the finish.")];
    }
    if((lesson && !a.full) || (!practice() && pattern==="tulip"))return tulipCue();
    if(!practice()){
      if(frame<60)return [tr("01　自动倾杯","01   Automatic tilt"),tr("杯子会自动倾斜。你只需要控制奶缸。","The cup tilts toward the spout. You only need to handle the pitcher.")];
      if(!a.drawing)return [tr("02　高处融合","02   Mix high"),tr("高处绕圈注奶，细流沉入咖啡，油脂随之旋转。到半杯时杯子停稳。","The thin stream sinks and sets the crema swirling. The cup levels at half full.")];
      if(pattern==="rosetta" && frame<504)return [tr("03　摆动后退","03   Rock and retreat"),tr("贴面左右摆出宽底，向画面上方退时逐渐收小摆幅。到叶尖停摆，让奶泡聚成小圆点。","Rock the spout to spread a wide base. Narrow each swing as you move up, then hold still to form a small bud.")];
      if(frame<501)return [tr("03　贴面出白","03   Float the foam"),tr("在杯心偏上方压低壶嘴，保持平稳，等奶泡向两侧铺成圆形。","Lower the spout just above the centre of the cup. Hold steady as the foam spreads into a rounded pool.")];
      return [tr("04　提缸穿过","04   Lift and sweep"),tr("提缸减流，沿中线向画面下方穿过。细流把已有的奶泡拉成尖端。","Lift and ease the flow. Sweep down the centre to draw the foam into a point.")];
    }
    if(a.full)return [tr("杯满已停","Cup full"),host ? "点击「请猫打分」查看成品。" : tr("点击「出杯」查看成品。","Choose Set down to see your finished pour.")];
    if(!a.drawing)return [tr("高位融合","Mix high"),touch
      ?tr("选高位注奶，按住杯心绕小圈。松手即停。","Select Pour high and circle the centre. Lift to stop.")
      :tr("按住左键在杯心绕小圈。到半杯白线时，杯子会自动回正。","Hold left and circle the centre. The cup levels at the halfway mark.")];
    if(a.volume>169)return [tr("提缸收尾","Finish the pour"),touch
      ?tr("切回高位，沿中线向下穿过奶泡。到图案底部就松手。","Switch to high and sweep down the centre. Lift at the base of the pattern.")
      :tr("松开 Shift，按住左键沿中线向下穿过奶泡。到图案底部就松手。","Release Shift. Keep the left button held and sweep down the centre. Let go at the base of the pattern.")];
    return [tr("贴面拉花","Float the foam"),touch
      ?tr("切到贴面拉花，从杯心左右轻摆，慢慢往上退，摆幅逐渐收小。","Select Pour low. Rock gently from the centre, narrowing each swing as you move up.")
      :tr("按住左键和 Shift，从杯心左右轻摆，慢慢往上退，摆幅逐渐收小。","Hold the left button and Shift. Rock gently from the centre, narrowing each swing as you move up.")];
  }
  function paint() {
    const a=sim;
    const rest=done || (practice() && (!hovering || a.full));
    PourView.render(ctx,profile,a,rest,target(),host?.vessel,host?.palette);
    const value=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v;};
    $("lesson").hidden=!practice() || done || a.full;
    $("lesson").setAttribute("aria-pressed",String(lesson));
    value("lesson",lesson?tr("退出教程","Exit tutorial"):tr("展翼郁金香教程","Winged tulip tutorial"));
    $("tulip-steps").hidden=!(lesson || (!practice() && pattern==="tulip"));
    if(!$("tulip-steps").hidden) {
      value("lesson-title",practice()?tr("展翼郁金香","Winged tulip"):tr("选择步骤回看","Jump to a step"));
      const current=practice()?stage:chapter();
      chapters.forEach((_,i)=>{
        const button=$("stage-"+i);
        button.disabled=practice();
        button.setAttribute("aria-current",i===current?"step":"false");
      });
    }
    $("play").hidden=practice()&&!done;
    $("mouse-guide").hidden=touch;
    $("touch-guide").hidden=!practice() || !touch || done;
    $("high").setAttribute("aria-pressed",touchPour==="high");
    $("low").setAttribute("aria-pressed",touchPour==="low");
    $("left").className=action==="high"?"held":"";
    $("left-shift").className=action==="low"?"held":"";
    value("gesture",host && !practice() ? "拖动进度条回看，点「1×」切换半速。"
      :!practice() ? tr("拖动进度条，点「接手练习」继续这一杯。","Scrub to a step and choose Take over to practice.")
      :touch ? tr("选好高度，在杯内按住拖动，松开停流。","Select a height, then drag in the cup. Lift to stop.")
      :tr("松开 Shift 回到高位，松开左键停流。","Release Shift to lift the pitcher. Release the left button to stop."));
    const scale=host ? host.capacity()/FreePour.milkCapacity : 1;
    value("amount",Math.round(host ? a.milk*scale : a.volume));
    if(host)value("capacity",Math.round(FreePour.milkCapacity*scale));
    $("level").style.width=(100*fill(a.volume))+"%";
    value("cup-status",a.drawing ? tr("杯子已停稳","Cup steady") : tr("自动倾杯 ","Auto tilt ")+Math.round(a.pose.tilt)+"°");
    value("gap",rest?"—":a.gap.toFixed(1));
    value("flow",(a.flow*scale).toFixed(1));
    value("stock",Math.round(host ? (FreePour.milkCapacity-a.milk-a.airborne)*scale : a.remaining));
    value("state",done?tr("完成","Finished"):a.full?tr("杯满","Full"):a.flow<.1?tr("停流","At rest"):a.gap<9?words.low[lang]:words.high[lang]);
    if(!host) {
      $("try").hidden=practice() && (done || !a.milk);
      value("try",done?tr("我来试试","Try it yourself"):mode==="watch"?tr("接手练习","Take over"):tr("出杯","Set down"));
    }
    $("timeline").value=Math.min(frame,end);
    value("play",done?tr("重播","Replay"):paused?(frame?tr("继续","Resume"):tr("开始","Start")):tr("暂停","Pause"));
    const [name,tip]=phrasing();
    if(host) {
      host.describe(name,tip,practice(),!!ownCup,done);
      return;
    }
    if (priorCue!==name) { value("step",name);priorCue=name; }
    value("tip",tip);
  }
  function language() {
    document.documentElement.lang=lang?"en":"zh-CN";
    document.title=tr("拉花练习 · 今日有咖啡","Latte workshop · Free pour");
    $("language").textContent=lang?"中文":"EN";
    for (const node of document.querySelectorAll("[data-copy]"))node.textContent=words[node.dataset.copy][lang];
    $("manual").replaceChildren(...manual.map(row=>{
      const p=document.createElement("p");p.textContent=row[lang];return p;
    }));
    paint();
  }
  function tick() {
    if(practice()) {
      const before=sim.milk;
      sim.practice(aim,action);
      if(lesson)followPour(sim.milk-before);
    }
    else sim.tick(coach(frame*dt,pattern));
    frame++;
    if(mode==="watch" && frame%interval===0 && !checkpoints.has(frame) && typeof structuredClone==="function") {
      checkpoints.set(frame,structuredClone(sim));
    }
    if(!practice() && frame>=end) {done=paused=true;setMode(mode);}
  }
  function update(now) {
    if (!paused) {
      elapsed+=Math.min(.12,Math.max(0,(now-last)/1000))*(slow && !practice() ? .5 : 1);
      let changed=false;
      while (elapsed>=dt && !paused) {tick();elapsed-=dt;changed=true;}
      if(changed)paint();
    }
    last=now;
    if(!host)requestAnimationFrame(update);
  }
  function pause() { paused=true;release();paint(); }
  function toggle() {
    if(done) {reset();return;}
    if(paused) {paused=false;last=performance.now();paint();}
    else pause();
  }
  for(const height of ["high","low"])$(height).onclick=()=>{
    touchPour=height;
    release();
    hovering=false;
    paint();
  };
  $("play").onclick=toggle;
  $("lesson").onclick=()=>{
    startLesson(!lesson);
    paint();
  };
  $("reset").onclick=()=>reset();
  function confirm() {
    if(host && practice()) {
      release();
      return host.finish(sim);
    }
    if(ownCup) {
      ({sim,aim,frame,lesson,stage,poured,swept,touchPour}=ownCup);
      ownCup=null;
      done=paused=hovering=false;
      elapsed=0;
      setMode("jug");
      return paint();
    }
    if(done) {
      if(!practice())lesson=pattern==="tulip";
      return reset("jug");
    }
    if(!practice()) {
      aim={x:sim.pose.x,y:sim.pose.y};
      if(host)sim.texture=host.texture();
      setMode("jug");
      startLesson(pattern==="tulip",true);
      hovering=paused=false;
    } else {
      release();
      paused=done=true;
    }
    paint();
  };
  if(!host) {
    $("try").onclick=confirm;
    $("language").onclick=()=>{lang=1-lang;language();};
  }
  $("speed").onclick=()=>{
    slow=!slow;
    $("speed").textContent=slow?"½×":"1×";
    $("speed").setAttribute("aria-pressed",String(slow));
  };
  for(const button of modes)button.onclick=()=>{
    if(lesson && button.dataset.mode==="watch")return watch("tulip");
    if(!practice() && button.dataset.mode==="jug")lesson=pattern==="tulip";
    reset(button.dataset.mode);
  };
  for(const button of patterns)button.onclick=()=>watch(button.dataset.pattern);
  function selectPattern(next) {
    if(pattern!==next)checkpoints.clear();
    pattern=next;
    for(const option of patterns)option.setAttribute("aria-pressed",option.dataset.pattern===pattern);
  }
  function watch(next) {
    if(host && practice() && sim.milk>0) {
      release();
      ownCup={sim,aim,frame,lesson,stage,poured,swept,touchPour};
    }
    selectPattern(next);
    reset("watch");
  }
  if(!host) {
    $("help").onclick=()=>{wasPlaying=!paused;pause();$("instructions").showModal();};
    $("close").onclick=()=>$("instructions").close();
    $("instructions").onclose=()=>{if(wasPlaying)toggle();};
  }
  $("timeline").oninput=()=>seek(Number($("timeline").value));
  chapters.forEach(({start},i)=>{
    $("stage-"+i).onclick=()=>seek(start);
  });
  function seek(to) {
    const at=to-to%interval;
    if(checkpoints.has(at) && (to<frame || at>frame)) {
      const restored=structuredClone(checkpoints.get(at));
      // structuredClone copies the typed arrays but drops class methods.
      Object.assign(sim.surface,restored.surface);
      Object.assign(sim,{...restored,surface:sim.surface});
      frame=at;
      elapsed=0;
      done=frame>=end;
    } else if(to<frame)reset("watch");
    paused=true;
    release();
    while(frame<to)tick();
    paint();
  }
  function move(e) {
    const pos=PourView.pointer(board,e);
    aim={x:clamp(pos.x,-83,83),y:clamp(pos.y,-58,58)};
    hovering=sim.inside(aim);
    // Releasing left while another button is held sends a move, not an up.
    if(pointer===e.pointerId && !touch && !(e.buttons&1))return release();
    if(!hovering || pointer!==e.pointerId)action=null;
    else if(touch)action=touchPour;
    else action=e.shiftKey?"low":"high";
    if(!action)sim.stop();
  }
  // A stationary mouse sends no move when Shift is pressed or released.
  function changeHeight(e) {
    if(active && e.key==="Shift" && action && !touch)action=e.shiftKey?"low":"high";
  }
  window.addEventListener("keydown",changeHeight);
  window.addEventListener("keyup",changeHeight);
  board.oncontextmenu=e=>e.preventDefault();
  board.onpointerdown=e=>{
    if(!practice() || pointer!==null || done || e.button!==0)return;
    e.preventDefault();
    if(e.pointerType!=="mouse")board.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    touch=e.pointerType==="touch";
    if(paused){paused=false;last=performance.now();}
    move(e);
    paint();
  };
  board.onpointermove=e=>{
    if(!practice() || done || (pointer!==null && pointer!==e.pointerId))return;
    if(pointer===e.pointerId || e.pointerType!=="touch")move(e);
  };
  board.onpointerleave=e=>{
    if(!practice() || (pointer!==null && pointer!==e.pointerId))return;
    if(e.pointerType==="mouse")release();
    if(pointer===null){hovering=false;paint();}
  };
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
    if(e.pointerId!==pointer)return;
    release();
    hovering=false;
    paint();
  };
  window.addEventListener("blur",()=>{if(active && practice()) {release();hovering=false;paint();}});
  document.addEventListener("visibilitychange",()=>{
    if(active && document.hidden) {
      if(practice()){release();hovering=false;paint();}
      else if(!paused)pause();
    }
  });
  if(host)return {
    start(guided) {
      ownCup=null;
      selectPattern("tulip");
      lesson=guided;
      active=true;
      reset("jug");
    },
    resume() {active=true;last=performance.now();paint();},
    suspend() {release();active=hovering=false;},
    update,watch,confirm
  };
  reset();language();
  if(window.location?.hash==="#watch")watch("tulip");
  requestAnimationFrame(update);
}

if(!document.getElementById("latte-station"))createPourDesk();
