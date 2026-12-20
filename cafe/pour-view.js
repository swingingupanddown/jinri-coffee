"use strict";

const PourView = (() => {
  const { mid, size, clamp, sample, supply, shot, dt } = FreePour;
  const cx = 202, cy = 157, unit = 2.02;
  const outline = "#402219", ivory = "#fff5d8", milk = "#fffcef";
  const metal = "#29383b", glint = "#ecffff";
  const point = (x, y) => [cx + x * unit, cy + y * unit];

  // Pixel spans keep the silhouettes sharp when the canvas is enlarged.
  function pen(ctx) {
    function box(color,x,y,w,h) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    }
    function oval(color,x,y,w,h=w) {
      for (let dy = -Math.floor(h); dy <= h; dy++) {
        const a = Math.round(w * Math.sqrt(1-dy*dy/(h*h)));
        box(color,x-a,y+dy,2*a+1,1);
      }
    }
    function line(color,x,y,xx,yy,width=1) {
      const steps = Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));
      const half = (width-1)/2;
      for (let i=0;i<=steps;i++) box(color,x-half+(xx-x)*i/steps,y-half+(yy-y)*i/steps,width,width);
    }
    function poly(color,pts) {
      const ys = pts.map(p=>p[1]);
      for(let y=Math.ceil(Math.min(...ys));y<Math.max(...ys);y++) {
        const edges=[];
        for(let i=0;i<pts.length;i++) {
          const [a,b]=pts[i], [c,d]=pts[(i+1)%pts.length];
          if((y<b)!==(y<d)) edges.push(a+(c-a)*(y-b)/(d-b));
        }
        edges.sort((a,b)=>a-b);
        for(let i=0;i<edges.length;i+=2) box(color,edges[i],y,edges[i+1]-edges[i]+.5,1);
      }
    }
    return {box,oval,line,poly};
  }
  function transform(x,y,a,k=1) {
    const c=Math.cos(a)*k, s=Math.sin(a)*k;
    return ([u,v])=>[x+u*c-v*s,y+u*s+v*c];
  }

  function accessories(ctx) {
    const {box,oval,line,poly}=pen(ctx);
    ctx.save();
    ctx.translate(14,270);
    ctx.rotate(.29);
    box("#4224105c",-40,-88,117,180);
    box("#c19869",-40,-94,114,180);
    box("#fff0cd",-40,-94,111,180);
    for(let i=-5;i<=4;i++) {
      box("#b554414d",i*22,-94,9,170); box("#bf614453",-40,i*22,111,9);
      box("#9d402f66",i*22+12,-94,1,170); box("#a4453066",-40,i*22+12,111,1);
    }
    box("#f6d7ac",65,-94,4,160);
    box("#b1684d",64,-94,1,160);
    for(let y=-90;y<50;y+=5) box("#a96350",67,y,1,3);
    ctx.restore();
    for(const [x,y,a] of [[43,118,-.8],[54,103,.8],[350,238,-.65],[368,248,.5],[361,222,1.05],[326,258,.1]]) {
      const pos=transform(x,y,a);
      oval("#30140555",x+3,y+4,10,6);
      const bean=(col,pts)=>poly(col,pts.map(pos));
      bean("#3b1f18",[[-10,0],[-7,-5],[2,-7],[9,-4],[10,1],[6,6],[-3,7],[-9,4]]);
      bean("#794329",[[-9,0],[-6,-4],[2,-6],[8,-3],[4,3],[-4,5],[-8,3]]);
      bean("#b26c3d",[[-7,-2],[-4,-4],[3,-5],[0,-3]]);
      line("#351b16",...pos([-8,1]),...pos([1,-1]),2);
      line("#351b16",...pos([1,-1]),...pos([7,0]),2);
    }
  }
  function porcelain(ctx,x,y,g) {
    const {oval}=pen(ctx);
    const h=g.c;
    const offset=43*g.s;
    oval("#35150630",x+10,y+17,116,107*h);
    oval("#32170956",x+5,y+10,110,105*h);
    oval("#32170982",x+2,y+7,106,103*h);
    // Porcelain ring handle. Cut the centre out of an offscreen layer.
    const hx = x-109, hy=y+offset*.45;
    ctx.save();
    ctx.beginPath();
    ctx.rect(hx-50,hy-50,100,100);
    ctx.ellipse(hx-6,hy,20,13,0,0,Math.PI*2);
    ctx.clip("evenodd");
    oval(outline,hx,hy+4,46,32);
    oval("#97613c",hx,hy+3,43,29);
    oval("#f2d5aa",hx,hy,43,28);
    oval(ivory,hx,hy-2,42,25);
    oval("#be9065",hx-5,hy+1,24,17);
    oval(outline,hx-6,hy,22,15);
    ctx.restore();
    const ring=(color,r,dy=0)=>oval(color,x,y+dy,r,r*h);
    ring(outline,105,offset*.73+5);
    ring("#a47955",103,offset*.73+3);
    ring("#d6b58c",104,offset*.53);
    ring(outline,106);
    ring("#d7ac78",103);
    ring("#fff7dc",102,-1);
    ring("#326253",99);
    ring("#fcdfad",97);
    ring("#fff9e5",95,-1);
    ring("#a67853",94);
    ring("#cdab80",93,1);
    ring("#e9cda4",91,2);
    ring("#f8e5c2",88,4);
    ring("#fef1d4",84,6);
  }
  function cup(ctx,a,vessel,seasonal) {
    const {oval,box}=pen(ctx);
    const {g,pose:p}=a;
    const [x,y]=point(p.cupX,0);
    if(vessel)vessel(ctx,x,y,g.c,FreePour.radius*unit);
    else porcelain(ctx,x,y,g);
    // Each concentration sample follows the horizontal liquid surface.
    const ry=g.ry*unit, rx=g.rx*unit, row=y+g.cy*unit;
    const foam=a.surface.foam;
    const blend=clamp(a.milk/87);
    const tint=(r,b,c)=>"rgb("+Math.round(r+52*blend)+","+Math.round(b+37*blend)+","+Math.round(c+14*blend)+")";
    const shades=seasonal || [tint(73,29,14),tint(91,39,16),tint(108,49,19),tint(125,61,23),tint(141,73,25),
      tint(158,85,32),tint(178,106,48),"#dfac68","#ecc38b","#f6d6a1","#ffe5b8","#fff0cb","#fff7de","#fffcf0"];
    // Sample at canvas pixel centres. Stretching whole grid cells doubled
    // some thin veins and dropped others as the cup filled.
    for(let py=Math.ceil(row-ry);py<=row+ry;py++) {
      const j=(py-row)*mid/ry;
      const span=Math.floor(rx*Math.sqrt(Math.max(0,1-j*j/(mid*mid))));
      let color=-1, first=-span;
      for(let px=-span;px<=span+1;px++) {
        let next=-1;
        if(px<=span) {
          const i=px*mid/rx, r=Math.sqrt(i*i+j*j);
          const u=i+mid, v=j+mid;
          const pigment=sample(a.surface.crema,u,v);
          next=FreePour.shadeIndex(pigment,sample(foam,u,v),r);
        }
        if(next===color)continue;
        if(color>=0)box(shades[color],x+first,py,px-first,1);
        color=next;
        first=px;
      }
    }
    for(let i=0;i<a.surface.bubbles.length;i++) {
      const bubble=a.surface.bubbles[i];
      if(foam[(mid+Math.round(bubble.y))*size+mid+Math.round(bubble.x)]>.2)continue;
      const xx=x+bubble.x*rx/mid, yy=row+bubble.y*ry/mid;
      box(i%4?"#fff0b959":"#57271570",xx,yy,i%7?1:2,i%7?1:2);
    }
    if (a.jet && a.jet.down>800) {
      const [jx,jy]=point(a.jet.x+p.cupX,a.jet.y);
      const d=Math.sqrt(a.jet.rate);
      oval("#fddca36b",jx,jy,d+3,d+2);
      oval("#632705bd",jx,jy,d+1,d);
    }
  }

  // At a given flow rate a faster, falling jet has a smaller cross section.
  // Keep packets visible after the pitcher is righted, until the tail lands.
  function stream(oval,a,lip,project,scale) {
    const path=[];
    function add(point,rate,speed) {
      const radius=scale*Math.sqrt(1000*rate/(Math.PI*Math.max(330,speed)));
      path.push([...point,Math.max(.5,radius)]);
    }
    if(a.flow)add(lip,a.flow,55);
    for(let i=a.packets.length-1;i>=0;i--){
      const d=a.packets[i];
      add(project(d),d.ml/dt,d.down);
    }
    if(a.jet)add(project({...a.jet,x:a.jet.x+a.pose.cupX,z:a.g.level}),a.jet.rate,a.jet.down);
    // Round the taper and let the lip of a low pour blend into the foam.
    const outline=a.gap>9?"#d4ad7c":"#ffe6bd";
    for(const border of [1,0]) {
      const color=border?outline:milk;
      for(let i=0;i<path.length;i++){
        const [x,y,r]=path[i], [sx,sy,sr]=path[i-1]||path[i];
        const steps=Math.max(1,Math.ceil(Math.hypot(x-sx,y-sy)));
        for(let j=1;j<=steps;j++) {
          const t=j/steps;
          oval(color,sx+(x-sx)*t,sy+(y-sy)*t,sr+(r-sr)*t+border);
        }
      }
    }
  }
  function pitcher(ctx,a) {
    const {oval,poly,line}=pen(ctx);
    const {pose:p,g}=a;
    const [tx,ty]=point(p.x,p.y);
    const rise=clamp(a.gap/70);
    const x=tx+4+rise*34, y=ty-4-rise*54;
    const angle=p.pitch*Math.PI/180;
    const reach=44+12*Math.sin(angle), w=38, h=37-15*Math.sin(angle);
    const pos=transform(x,y,-.6);
    {
      oval("#32170736",x+31,y-17+rise*23,42,36);
      if (a.flow || a.packets.length || a.jet) {
        stream(oval,a,[x,y],d=>{
          const [u,v]=point(d.x,d.y), height=clamp((g.level-d.z)/70);
          return [u+height*34,v-height*54];
        },unit*.54);
      } else {
        line("#472a1a77",x,y,tx,ty);
        oval(outline,tx,ty,4);oval("#ffcc62",tx,ty,2);
      }
    }
    const shape=(color,points)=>poly(color,points.map(pos));
    const stroke=(col,u,v,j,k,r)=>line(col,...pos([u,v]),...pos([j,k]),r);
    const ring=(col,x,y,w,h)=>shape(col,Array.from({length:52},(_,i)=>{
      const f=i*Math.PI/26;return [x+w*Math.cos(f),y+h*Math.sin(f)];
    }));
    // Folded lip, brushed metal sides and open handle.
    for(const [col,width] of [[metal,10],["#809ba1",7],["#d1dcce",3]]) {
      const depth=reach+52+Math.sin(angle)*28;
      stroke(col,reach+25,-14,depth,-14,width);
      stroke(col,depth,-14,depth,14,width);
      stroke(col,depth,14,reach+25,14,width);
    }
    const back=reach+Math.sin(angle)*33;
    ring(metal,back,0,w,h+3);
    for(let j=0;j<16;j++) {
      const edge=Math.sin((j/16-.5)*Math.PI)*h;
      const next=Math.sin(((j+1)/16-.5)*Math.PI)*h;
      const ext=Math.sqrt(1-(edge/h)**2)*w;
      const tint=["#46626a","#76929a","#b6caca","#e9f4e7","#eef3dd","#afc4bf","#728990","#526c76","#48636a","#97b0af","#dce5d6","#9bb2b2","#739098","#4e656c","#384e58","#1e353e"][j];
      shape(tint,[[reach,edge],[back+ext-2,edge],[back+Math.sqrt(1-(next/h)**2)*w-2,next],[reach,next]]);
    }
    ring(metal,reach,0,w,h+2);
    ring("#e7f5ee",reach,0,w-2,h);
    ring("#839d9e",reach,0,w-4,h-2);
    ring("#374a52",reach,0,w-6,h-5);
    const portion=a.remaining/supply;
    if(portion>.002) {
      const r=clamp(.38+.56*Math.sqrt(portion)+Math.sin(angle)*.16);
      ring("#dbc49e",reach-4,1,29*r,(h-7)*r);
      ring(milk,reach-5,0,28*r,(h-8)*r);
    }
    shape(metal,[[-2,0],[reach-27,-h*.58],[reach-23,h*.58]]);
    shape("#b0c5c5",[[0,0],[reach-22,-h*.52],[reach-22,h*.52]]);
    shape("#506973",[[4,0],[reach-19,-h*.38],[reach-19,h*.38]]);
    stroke(glint,1,-1,reach-26,-h*.55,2);
    if(a.flow) {
      const w=2+Math.sqrt(a.flow);
      shape(milk,[[0,-w*.4],[reach-21,-w],[reach-15,w+2],[0,w*.4]]);
      stroke("#b7ccc8",1,2,reach-26,h*.52,2);
    }
  }

  function side(ctx,a,rest,seasonal) {
    ctx.clearRect(0,0,206,104);
    const {oval,poly,line,box}=pen(ctx);
    const {g,pose:p}=a;
    // A fixed camera keeps the cup still when the pitcher lifts to finish.
    const k=.68;
    const center=120, rim=100-47*k;
    const pose=transform(center,rim,-p.tilt*Math.PI/180,k);
    const level=rim+g.level*k;
    oval("#a2663740",128,99,52,3);
    for(const [color,r] of [[outline,16],["#d1a16c",14],[ivory,12],["#ffefcf",9]]) oval(color,...pose([53,18]),r);
    const wall=[[-47,0],[-42.4,17.7],[-33,33],[-16.5,41.2],[16.5,41.2],[33,33],[42.4,17.7],[47,0]];
    const shape=(color,extra,base)=>poly(color,wall.map(([x,y])=>pose([x+Math.sign(x)*extra,y+base])));
    shape(outline,5,4);shape("#c99867",4,3);shape(ivory,4,1);shape("#d6ae79",0,0);
    ctx.save();ctx.beginPath();ctx.rect(0,Math.round(level),206,104);ctx.clip();
    shape(seasonal ? seasonal[3] : a.milk<shot?"#723416":"#ab5926",0,0);
    const edge=center+g.near*k;
    box(seasonal ? seasonal[6] : "#e5a351",edge,level,2*g.ry*k,2);
    for(let i=-mid;i<=mid;i++) {
      if(a.surface.foam[(i+mid)*size+mid]>.52)box(milk,center+(g.cy+i/mid*g.ry)*k,level,1,2);
    }
    ctx.restore();
    line("#246355",...pose([-51,1]),...pose([-49,10]),3);
    line("#246355",...pose([51,1]),...pose([49,10]),3);
    if(rest)return;
    const x=center+p.y*k,y=rim-a.height*k;
    // The projecting lip reaches down inside the level cup. Pivot the entire
    // pitcher around its tip so the body clears the rim during a low pour.
    const lip=32;
    const project=transform(x,y,p.pitch*Math.PI/180,.76*k);
    const jug=([u,v])=>project([u-lip,v]);
    const draw=(col,pts)=>poly(col,pts.map(jug));
    stream(oval,a,[x,y],d=>[center+d.y*k,rim+d.z*k],k*.78);
    if(a.gap>4) {
      const col="#a25528";
      for(let j=y;j<=level;j+=4)box(col,x+9,j,1,2);
      box(col,x+7,y,5,1);box(col,x+7,level,5,1);
    }
    draw(metal,[[-42,4],[-63,4],[-63,32],[-43,32],[-43,25],[-57,25],[-57,10],[-42,10]]);
    draw(metal,[[lip+1,0],[-8,14],[-16,43],[-52,43],[-48,0]]);
    draw("#98b3b7",[[lip-5,2],[-10,13],[-18,40],[-49,40],[-46,2]]);
    draw("#59727a",[[-13,11],[-20,40],[-28,40],[-24,9]]);
    draw("#def0e3",[[-42,4],[-35,4],[-35,40],[-45,40]]);
    draw("#324850",[[lip,0],[-10,8],[-46,8],[-46,1]]);
    if(a.remaining>0)draw(milk,[[a.flow?lip:-15,1],[-10,6],[-45,6],[-45,3]]);
  }
  // The guide is drawn over the finished frame, never into the foam grid.
  function tutorial(ctx,{stage,x:offset,progress,pause,from,to}) {
    const {oval,line}=pen(ctx);
    const gold="#ffd169", ink="#183d34";
    const [x,y]=point(offset,from+(to-from)*progress);
    const end=point(0,to)[1];
    const r=stage===0?18:10;
    if(pause) {
      oval(ink,x,y,11);
      for(const dx of [-3,3])line(gold,x+dx,y-5,x+dx,y+5,3);
      return;
    }
    // The ring follows the dose. The last arrow stays fixed through the cut.
    if(stage===4) {
      for(let i=y+r+6;i<end-6;i+=7) {
        oval(ink,x,i,2);
        oval(gold,x,i,1);
      }
    }
    for(const w of [4,2]) {
      const color=w===4?ink:gold;
      for(const sign of [-1,1]) {
        if(stage===1) {
          const tip=x+sign*(r+10);
          line(color,tip,y,tip-sign*4,y-4,w);
          line(color,tip,y,tip-sign*4,y+4,w);
        } else if(stage>1) {
          const tip=Math.max(y+r+7,end);
          line(color,x,tip,x+sign*5,tip-5,w);
        }
      }
    }
    for(let i=0;i<72;i++) {
      const angle=i*Math.PI/36;
      const u=x+r*Math.sin(angle),v=y-r*Math.cos(angle);
      oval(ink,u,v,2);
    }
    for(let i=0;i<72;i++) {
      const angle=i*Math.PI/36;
      oval(i<progress*72?"#81ebbe":gold,x+r*Math.sin(angle),y-r*Math.cos(angle),1);
    }
  }
  function render(bar,profile,a,rest,guide,vessel,palette) {
    bar.clearRect(0,0,420,294);
    if(!vessel)accessories(bar);
    const seasonal=palette?.(clamp(a.milk/87));
    cup(bar,a,vessel,seasonal);
    if(!rest)pitcher(bar,a);
    if(guide)tutorial(bar,guide);
    side(profile,a,rest,seasonal);
  }
  function pointer(canvas,event) {
    const r=canvas.getBoundingClientRect();
    const ratio=Math.min(r.width/420,r.height/294);
    return {x:((event.clientX-r.left-r.width/2)/ratio+210-cx)/unit,
      y:((event.clientY-r.top-r.height/2)/ratio+147-cy)/unit};
  }
  return { render, pointer };
})();
