'use strict';
/* 末日农场 · 画面渲染 */
let W=0,H=0,Z=4,DPR=1,camX=CX*TS+8,camY=CY*TS+8,TK=1;
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const lightC=mk(1,1),lctx=lightC.getContext('2d');
const FONT='"Fusion","Microsoft YaHei","PingFang SC",sans-serif';
function resize(){
  DPR=window.devicePixelRatio||1;W=cv.width=Math.floor(innerWidth*DPR);H=cv.height=Math.floor(innerHeight*DPR);
  Z=Math.max(2,Math.min(8,Math.floor(Math.min(W/(TS*24),H/(TS*14))+.35)));TK=Z>=4?2:1.5;
  lightC.width=W;lightC.height=H;ctx.imageSmoothingEnabled=false;
  const ui=innerHeight>=1350?1.5:innerHeight>=860?1:.75;document.documentElement.style.setProperty('--ui',ui);
}
function w2s(x,y){return [(x-camX)*Z+W/2,(y-camY)*Z+H/2];}
function ambient(){
  const c=G.clock;
  if(G.demo)return {a:.25,tint:'rgba(255,140,60,.16)'};
  if(c<17*60)return {a:0};
  if(c<18.5*60){const f=(c-17*60)/90;return {a:f*.45,tint:`rgba(255,140,60,${.18*f})`};}
  if(c<20*60){const f=(c-18.5*60)/90;return {a:.45+f*.42,tint:`rgba(255,120,60,${.18*(1-f)})`};}
  if(c<28.5*60)return {a:.87};
  const f=(c-28.5*60)/90;return {a:.87*(1-f),tint:`rgba(255,190,130,${.16*f})`};
}
function text(t,x,y,col,size,align){
  ctx.font=`${size}px ${FONT}`;ctx.textAlign=align||'center';ctx.textBaseline='middle';
  const o=Math.max(1,size/12|0);ctx.fillStyle='#2b1b12';
  ctx.fillText(t,x-o,y);ctx.fillText(t,x+o,y);ctx.fillText(t,x,y-o);ctx.fillText(t,x,y+o);
  ctx.fillStyle=col;ctx.fillText(t,x,y);
}
function hpBar(x,y,w,f,col){ctx.fillStyle='#2b1b12';ctx.fillRect(x-1,y-1,w+2,4);ctx.fillStyle='#5a1a14';ctx.fillRect(x,y,w,2);ctx.fillStyle=col||(f>.5?'#6ad04a':f>.25?'#f0c040':'#e04a3a');ctx.fillRect(x,y,Math.max(0,Math.round(w*f)),2);}

function render(dt){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1d140c';ctx.fillRect(0,0,W,H);
  if(!G)return;
  const Wd=G.world;if(Wd.groundDirty)Wd.renderGround();
  let cx=camX,cy=camY;if(shakeAmt>0){cx+=(Math.random()-.5)*shakeAmt;cy+=(Math.random()-.5)*shakeAmt;}
  const ox=Math.round(W/2-cx*Z),oy=Math.round(H/2-cy*Z);
  ctx.setTransform(Z,0,0,Z,ox,oy);ctx.imageSmoothingEnabled=false;
  const hw=W/2/Z,hh=H/2/Z;
  const x0=Math.max(0,Math.floor((cx-hw)/TS)-1),x1=Math.min(MW-1,Math.ceil((cx+hw)/TS)+1),y0=Math.max(0,Math.floor((cy-hh)/TS)-1),y1=Math.min(MH-1,Math.ceil((cy+hh)/TS)+3);
  ctx.drawImage(Wd.groundC,x0*TS,y0*TS,(x1-x0+1)*TS,(y1-y0+1)*TS,x0*TS,y0*TS,(x1-x0+1)*TS,(y1-y0+1)*TS);
  // 水面波光
  const tt=G.time;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(Wd.g[y*MW+x]!==WA)continue;const h=(x*73856093^y*19349663)>>>0;const ph=(tt*.8+(h%100)/100)%1;
    if(ph<.5){ctx.fillStyle=`rgba(216,240,255,${.6-ph})`;ctx.fillRect(x*TS+(h%11),y*TS+((h>>4)%12)+3,3+((h>>8)%3),1);}}
  // 地面层 + 收集排序列表
  const list=[];
  for(let y=y0-1;y<=y1+2;y++)for(let x=x0-3;x<=x1+1;x++){
    const o=Wd.at(x,y);if(!o||o.x!==x||o.y!==y)continue;
    if(o.kind==='plot'){ctx.drawImage(o.watered?SPR.plotWet:SPR.plot,x*TS,y*TS);if(o.crop){const st=cropStage(o.crop);ctx.drawImage(SPR.crop[st],x*TS,y*TS-(st?2:0));if(st===3&&Math.sin(tt*4+x)>.85){ctx.fillStyle='#fff';ctx.fillRect(x*TS+12,y*TS+2,1,1);}}}
    else if(o.kind==='stump')ctx.drawImage(SPR.stump,x*TS,y*TS);
    else if(o.kind==='bld'&&o.type==='spikes'){ctx.drawImage(SPR.spikes,x*TS,y*TS);if(o.hp<o.maxHp)hpBar(x*TS+2,y*TS+14,12,o.hp/o.maxHp);}
    else list.push({y:(o.y+o.h)*TS-1,o});
  }
  const vis=e=>e.x>cx-hw-40&&e.x<cx+hw+40&&e.y>cy-hh-20&&e.y<cy+hh+60;
  if(!G.demo&&P)list.push({y:P.y,e:P,k:'p'});
  for(const s of G.survivors)if(!s.away&&!s.inside&&vis(s))list.push({y:s.y,e:s,k:'s'});
  for(const z of G.zombies)if(vis(z))list.push({y:z.y,e:z,k:'z'});
  if(G.merchant)list.push({y:G.merchant.y,e:G.merchant,k:'m'});
  list.sort((a,b)=>a.y-b.y);
  for(const it of list){if(it.o)drawObject(it.o);else drawEntity(it.e,it.k);}
  // 投射物
  for(const q of G.proj){
    if(q.k==='arrow'){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx));ctx.fillStyle='#e8d8b0';ctx.fillRect(-5,0,7,1);ctx.fillStyle='#9aa0a6';ctx.fillRect(2,-.5,2,2);ctx.fillStyle='#d0573a';ctx.fillRect(-6,-1,2,1);ctx.fillRect(-6,1,2,1);ctx.restore();}
    else if(q.k==='stone'){ctx.fillStyle='#8b857a';ctx.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,3,3);ctx.fillStyle='#dcd8cf';ctx.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,1,1);}
    else if(q.k==='shell'){const f=q.t/q.T,x=q.sx+(q.tx-q.sx)*f,y=q.sy+(q.ty-q.sy)*f,h=Math.sin(Math.PI*f)*36;ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(Math.round(x)-2,Math.round(y)-1,5,2);ctx.fillStyle='#2a2826';ctx.fillRect(Math.round(x)-2,Math.round(y-h)-2,5,5);ctx.fillStyle='#6a6660';ctx.fillRect(Math.round(x)-1,Math.round(y-h)-1,2,2);}
    else if(q.k==='spit'){ctx.fillStyle='#6aa82a';ctx.fillRect(Math.round(q.x)-2,Math.round(q.y)-2,4,4);ctx.fillStyle='#c8f070';ctx.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,2,1);}
  }
  for(const p of G.parts){ctx.globalAlpha=Math.min(1,p.life/p.max*1.5);ctx.fillStyle=p.col;ctx.fillRect(Math.round(p.x),Math.round(p.y),p.sz,p.sz);}
  ctx.globalAlpha=1;
  if(!G.demo&&UI.buildMode)drawBuildGhost();
  if(!G.demo&&P&&P.fish&&P.fish.ph!=='done')drawFishLine();
  // —— 屏幕空间 ——
  ctx.setTransform(1,0,0,1,0,0);
  drawLighting();
  if(G.rain&&G.phase==='day')drawRain();
  if(G.demo)return;
  for(const t of G.texts){const [sx,sy]=w2s(t.x,t.y);ctx.globalAlpha=Math.min(1,t.life*2);text(t.t,sx,sy,t.col,(t.big?18:12)*TK);}
  ctx.globalAlpha=1;
  for(const s of G.survivors){if(s.away||s.inside||!vis(s))continue;const [sx,sy]=w2s(s.x,s.y-26);
    if(!s.recruited){const b=Math.sin(G.time*5)*2*TK;text('！',sx,sy-6*TK+b,'#ffe040',18*TK);text(s.name,sx,sy+8*TK,'#fff2c0',12*TK);}
    else if(UI.showNames||dist(s,{x:M.wx,y:M.wy})<20)text(`${s.name}·${JOBS[s.job]}`,sx,sy,'#e0f4ff',12*TK);}
  if(G.merchant){const [sx,sy]=w2s(G.merchant.x,G.merchant.y-28);text('商人',sx,sy,'#e8c8ff',12*TK);}
  if(P.chan){const [sx,sy]=w2s(P.x,P.y-30);const w=28*TK;ctx.fillStyle='#2b1b12';ctx.fillRect(sx-w/2-2,sy-2,w+4,8*TK/2+4);ctx.fillStyle='#e9a14a';ctx.fillRect(sx-w/2,sy,w*P.chan.t/P.chan.T,4*TK/2+0);text('搜刮中…',sx,sy-9*TK,'#fff2c0',12*TK);}
  if(P.fish)drawFishUI();
  drawSpawnArrows();
  if(UI.hurtFlash>0||P.hp<P.maxHp*.25){const a=UI.hurtFlash>0?UI.hurtFlash:.12+.08*Math.sin(G.time*5);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(0,'rgba(200,0,0,0)');g.addColorStop(1,`rgba(200,20,10,${a})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  if(P.down){ctx.fillStyle='rgba(20,0,0,.45)';ctx.fillRect(0,0,W,H);text(`你倒下了…… ${Math.ceil(P.downT)}`,W/2,H/2,'#ffb0a0',36*TK);}
}
function drawShadow(x,y,big){const s=big?SPR.shadowBig:SPR.shadow;ctx.drawImage(s,Math.round(x-s.width/2),Math.round(y-s.height/2));}
function drawObject(o){
  const X=o.x*TS,Y=o.y*TS,t=G.time;
  switch(o.kind){
    case 'tree':{
      const pine=o.t==='pine',spr=pine?SPR.pine[o.v%3]:o.t==='aut'?SPR.aut[o.v%2]:SPR.oak[o.v%4];
      const sh=o.shake>0?Math.round(Math.sin(t*70)):0,sx=X-8+sh,sy=Y+15-(pine?45:42);
      drawShadow(X+8,Y+14,true);
      let a=1;if(P&&!G.demo&&P.y<Y+12&&P.y>sy+4&&Math.abs(P.x-(X+8))<15)a=.5;
      ctx.globalAlpha=a;ctx.drawImage(spr,sx,sy);ctx.globalAlpha=1;break;}
    case 'rock':{const sh=o.shake>0?Math.round(Math.sin(t*80)):0;ctx.drawImage(o.ore?SPR.ore:SPR.rock[o.v?1:0],X+sh,Y);break;}
    case 'bush':ctx.drawImage(SPR.bush[o.berries?1:0],X,Y);break;
    case 'ruin':{
      const k=o.v,spr=o.searched?SPR[k+'S']:SPR[k];const dy=k==='house'?-8:k==='car'?-6:-2;ctx.drawImage(spr,X,Y+dy);
      if(!o.searched){if(k==='drop'&&Math.sin(t*6)>0){ctx.fillStyle='#ff4030';ctx.fillRect(X+7,Y-5,2,2);}
        const ph=(t*.7+o.x*.13)%3;if(ph<.3){ctx.fillStyle='#fff8d0';const sx=X+o.w*8,sy=Y+dy+4;ctx.fillRect(sx,sy-2,1,5);ctx.fillRect(sx-2,sy,5,1);}}
      break;}
    case 'core':{
      ctx.drawImage(SPR.cabin,X,Y-18);
      const night=G.phase==='night'||G.clock>17.5*60||G.demo;
      if(night){ctx.fillStyle=`rgba(255,214,110,${.85+.1*Math.sin(t*3)})`;ctx.fillRect(X+8,Y-18+33,7,6);ctx.fillRect(X+33,Y-18+33,7,6);}
      if(o.hitT>0){ctx.globalAlpha=.5;ctx.drawImage(tint(SPR.cabin,'#ff4030',.6),X,Y-18);ctx.globalAlpha=1;}
      if(Math.random()<.05)addPart(X+36+Math.random()*2,Y-18,rnd(-3,3),-12,Math.random()<.5?'#c8c4be':'#a8a49e',2.5,2,-2);
      if(o.hp<o.maxHp)hpBar(X+4,Y-24,40,o.hp/o.maxHp);break;}
    case 'bld':{
      const tp=o.type;
      if(tp==='wall_wood')ctx.drawImage(SPR.wall_wood[(o.x*3+o.y*7)%3],X,Y-10);
      else if(tp==='wall_stone')ctx.drawImage(SPR.wall_stone,X,Y-8);
      else if(tp==='gate'){const near=e=>Math.abs(e.x-(X+8))<18&&Math.abs(e.y-(Y+8))<18;const open=(P&&near(P))||G.survivors.some(s=>!s.inside&&!s.away&&near(s));ctx.drawImage(open?SPR.gateOpen:SPR.gate,X,Y-10);}
      else if(tp==='tower_arrow'){ctx.drawImage(SPR.tower_arrow,X,Y-20);ctx.save();ctx.translate(X+8,Y-9);ctx.rotate(o.ang||0);ctx.fillStyle='#6e4423';ctx.fillRect(-2,-1,8,2);ctx.fillStyle='#3a2a1a';ctx.fillRect(3,-4,1,8);ctx.fillStyle='#e8d8b0';ctx.fillRect(4,-4,1,8);ctx.restore();}
      else if(tp==='tower_cannon'){ctx.drawImage(SPR.tower_cannon,X,Y-10);ctx.save();ctx.translate(X+8,Y-4);ctx.rotate(o.ang||0);ctx.fillStyle='#2a2826';ctx.fillRect(-1,-2,9,4);ctx.fillStyle='#5a5650';ctx.fillRect(0,-2,8,1);ctx.fillStyle='#1a1816';ctx.fillRect(7,-2,2,4);ctx.restore();}
      else if(tp==='torch'){ctx.drawImage(SPR.torch,X,Y-6);const f=Math.floor(t*10+o.x)%3;ctx.fillStyle='#ff8a20';ctx.fillRect(X+6,Y-5,4,4);ctx.fillStyle='#ffd040';ctx.fillRect(X+7,Y-6-f%2,2,4);ctx.fillStyle='#fff6c0';ctx.fillRect(X+7,Y-3,1,1);}
      if(o.hitT>0){ctx.fillStyle='rgba(255,80,60,.35)';ctx.fillRect(X,Y-8,16,24);}
      if(o.hp<o.maxHp*.5&&tp!=='torch'){ctx.fillStyle='#2b1b12';ctx.fillRect(X+4,Y,1,4);ctx.fillRect(X+5,Y+3,2,1);ctx.fillRect(X+11,Y-4,1,5);}
      if(o.hp<o.maxHp||UI.buildMode)hpBar(X+2,Y-(tp==='tower_arrow'?24:tp==='torch'?10:14),12,o.hp/o.maxHp);
      break;}
  }
}
function drawEntity(e,k){
  if(k==='p'){
    if(e.down){ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y)-4);ctx.rotate(Math.PI/2);const s=charSprites(PLAYER_LOOK);ctx.globalAlpha=.8;ctx.drawImage(s.n[0][0],-12,-8);ctx.restore();ctx.globalAlpha=1;return;}
    if(e.inv>0&&Math.floor(G.time*12)%2)return;
    drawShadow(e.x,e.y);
    const sw=e.swing,behind=sw&&e.dir===1;
    if(behind)drawTool(e,sw);
    const s=charSprites(PLAYER_LOOK);const img=e.hitT>0?s.flash(e.dir,e.fr):s.n[e.dir][e.fr];
    ctx.drawImage(img,Math.round(e.x-s.W/2),Math.round(e.y-s.H+2));
    if(sw&&!behind)drawTool(e,sw);
    else if(e.fish&&e.fish.ph!=='done'){drawRod(e);}
    return;
  }
  const look=k==='m'?MERCHANT_LOOK:e.look,s=charSprites(look);
  if(k==='m'){ctx.fillStyle='#7a4a22';ctx.fillRect(Math.round(e.x)+7,Math.round(e.y)-12,14,9);ctx.fillStyle='#c4503a';ctx.fillRect(Math.round(e.x)+6,Math.round(e.y)-16,16,4);ctx.fillStyle='#f0e0b0';ctx.fillRect(Math.round(e.x)+8,Math.round(e.y)-16,3,4);ctx.fillRect(Math.round(e.x)+14,Math.round(e.y)-16,3,4);ctx.fillStyle='#d8402f';ctx.fillRect(Math.round(e.x)+9,Math.round(e.y)-14,2,2);ctx.fillStyle='#e0b040';ctx.fillRect(Math.round(e.x)+15,Math.round(e.y)-14,3,2);}
  drawShadow(e.x,e.y,k==='z'&&e.sr>6);
  let img=e.hitT>0?s.flash(e.dir,e.fr):s.n[e.dir][e.fr];
  const bob=k==='z'&&e.fr?1:0;
  ctx.drawImage(img,Math.round(e.x-s.W/2),Math.round(e.y-s.H+2+bob));
  if(k==='z'){
    if(e.burn>0){ctx.fillStyle='rgba(255,140,40,.35)';ctx.fillRect(Math.round(e.x-s.W/2)+2,Math.round(e.y-s.H)+4,s.W-4,s.H-6);}
    if(e.hp<e.maxHp){const w=e.type==='boss'?28:e.sr>6?18:12;hpBar(Math.round(e.x-w/2),Math.round(e.y-s.H-2),w,e.hp/e.maxHp,e.type==='boss'?'#e04a3a':null);}
  }
  if(k==='s'){
    if(e.swing>0&&e.task){const t=e.task.obj;drawTool(e,{t:.2-e.swing,T:.2,a:Math.atan2(t.y*TS+8-e.y,t.x*TS+8-e.x),tool:t.kind==='rock'?'pick':'axe'});}
    if(e.job==='guard'){ctx.fillStyle='#6e4423';const bx=Math.round(e.x)+(e.dir===2?-7:5),by=Math.round(e.y)-14;ctx.fillRect(bx,by,1,8);ctx.fillStyle='#e8d8b0';ctx.fillRect(bx+(e.dir===2?1:-1),by+1,1,6);}
    if(e.injured>0){ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(e.x)-3,Math.round(e.y)-21,6,2);ctx.fillStyle='#e04040';ctx.fillRect(Math.round(e.x),Math.round(e.y)-21,1,2);}
    if(e.hp<e.maxHp)hpBar(Math.round(e.x)-6,Math.round(e.y)-26,12,e.hp/e.maxHp);
  }
}
function drawTool(e,sw){
  const f=Math.min(1,sw.t/sw.T),tool=SPR.tool[sw.tool]||SPR.tool.sword;
  const swingA=sw.tool==='can'||sw.tool==='sling'?0:(-1.1+f*1.9);
  ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y)-9);ctx.rotate(sw.a+swingA+Math.PI/4);ctx.drawImage(tool,-3,-13);ctx.restore();
  if(sw.tool==='sword'&&f<.8){ctx.strokeStyle=`rgba(255,255,255,${.6*(1-f)})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(e.x,e.y-9,16,sw.a-1.1,sw.a-1.1+f*1.9);ctx.stroke();}
}
function rodTip(e){const v=[[2,6],[0,-18],[-12,-16],[12,-16]][e.dir];return [e.x+v[0],e.y-12+v[1]*.5];}
function drawRod(e){const [tx,ty]=rodTip(e);ctx.strokeStyle='#6e4423';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(e.x,e.y-9);ctx.lineTo(tx,ty);ctx.stroke();}
function drawFishLine(){
  const f=P.fish;if(f.ph==='cast'&&f.t<.35)return;const [tx,ty]=rodTip(P);
  const bob=f.ph==='bite'?Math.sin(G.time*30)*1.5+1.5:Math.sin(G.time*3)*.6;
  ctx.strokeStyle='rgba(240,240,240,.8)';ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo((tx+f.bx)/2,Math.max(ty,f.by)+6,f.bx,f.by+bob);ctx.stroke();
  ctx.fillStyle='#e04040';ctx.fillRect(Math.round(f.bx)-1,Math.round(f.by+bob)-2,3,2);ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(f.bx)-1,Math.round(f.by+bob),3,1);
}
function drawFishUI(){
  const f=P.fish,[px,py]=w2s(P.x,P.y);
  if(f.ph==='bite'){text('！',px,py-34*Z,'#ffe040',36*TK);text('快点击！',px,py-34*Z+30*TK,'#fff',12*TK);return;}
  if(f.ph==='wait'&&f.t<1.5){text('等鱼上钩……',px,py-30*Z,'#e0f4ff',12*TK);}
  if(f.ph!=='game')return;
  const s=Math.max(2,Math.round(Z*.7)),iw=12*s,ih=84*s;let bx=px+14*Z,by=py-ih/2-12*Z;
  bx=Math.min(bx,W-iw-40*s);by=Math.max(10,Math.min(by,H-ih-20));
  ctx.fillStyle='#5a2d0c';ctx.fillRect(bx-4*s,by-4*s,iw+16*s,ih+8*s);ctx.fillStyle='#e9a14a';ctx.fillRect(bx-3*s,by-3*s,iw+14*s,ih+6*s);ctx.fillStyle='#b3611d';ctx.fillRect(bx-1*s,by-1*s,iw+2*s,ih+2*s);
  ctx.fillStyle='#3b6fa8';ctx.fillRect(bx,by,iw,ih);ctx.fillStyle='#4a82bc';for(let i=0;i<6;i++)ctx.fillRect(bx+s,by+((G.time*20*s+i*14*s)%ih),2*s,s);
  const bt=by+ih*(1-f.bar-f.size),bh=ih*f.size;ctx.fillStyle='#62c44a';ctx.fillRect(bx,bt,iw,bh);ctx.fillStyle='#9ae070';ctx.fillRect(bx,bt,iw,s);ctx.fillStyle='#3a8a2a';ctx.fillRect(bx,bt+bh-s,iw,s);
  const fy=by+ih*(1-f.fp);ctx.imageSmoothingEnabled=false;ctx.drawImage(SPR.icon.fish,bx-2*s,fy-8*s/2*1.2,16*s*.8,16*s*.8);
  const gx=bx+iw+4*s,gw=5*s;ctx.fillStyle='#2b1b12';ctx.fillRect(gx,by,gw,ih);const pc=Math.max(0,Math.min(1,f.prog));
  ctx.fillStyle=pc>.66?'#62c44a':pc>.33?'#f0c040':'#e04a3a';ctx.fillRect(gx+s,by+ih*(1-pc),gw-2*s,ih*pc);
  text(f.fish.name,bx+iw/2+3*s,by-12*s,'#fff2c0',12*TK);text('按住左键/空格 抬起绿条',bx+iw/2,by+ih+12*s,'#ffffff',12*TK);
}
function drawBuildGhost(){
  const sel=UI.sel;if(!sel)return;const tx=Math.floor(M.wx/TS),ty=Math.floor(M.wy/TS);
  ctx.strokeStyle='rgba(255,240,180,.35)';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(CX*TS+8,CY*TS+8,BUILD_R*TS,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  if(sel==='repair'||sel==='remove'){
    const o=G.world.at(tx,ty);const ok=o&&(o.kind==='bld'||(sel==='remove'&&o.kind==='plot')||(sel==='repair'&&o.kind==='core'));
    ctx.strokeStyle=ok?(sel==='repair'?'#ffe060':'#ff6050'):'rgba(255,255,255,.4)';ctx.lineWidth=1;
    if(o&&ok)ctx.strokeRect(o.x*TS+.5,o.y*TS+.5,o.w*TS-1,o.h*TS-1);else ctx.strokeRect(tx*TS+.5,ty*TS+.5,TS-1,TS-1);return;
  }
  const err=canPlace(sel,tx,ty);ctx.fillStyle=err?'rgba(255,60,40,.35)':'rgba(120,255,120,.3)';ctx.fillRect(tx*TS,ty*TS,TS,TS);
  const spr=ghostSprite(sel);ctx.globalAlpha=.65;ctx.drawImage(spr.img,tx*TS,ty*TS+spr.dy);ctx.globalAlpha=1;
  if(sel==='tower_arrow'||sel==='tower_cannon'){ctx.strokeStyle='rgba(255,255,255,.3)';ctx.beginPath();ctx.arc(tx*TS+8,ty*TS+8,BLD[sel].range*TS,0,Math.PI*2);ctx.stroke();}
}
function ghostSprite(t){
  switch(t){case 'wall_wood':return {img:SPR.wall_wood[0],dy:-10};case 'wall_stone':return {img:SPR.wall_stone,dy:-8};case 'gate':return {img:SPR.gate,dy:-10};
    case 'tower_arrow':return {img:SPR.tower_arrow,dy:-20};case 'tower_cannon':return {img:SPR.tower_cannon,dy:-10};case 'spikes':return {img:SPR.spikes,dy:0};
    case 'torch':return {img:SPR.torch,dy:-6};case 'plot':return {img:SPR.plot,dy:0};}
  return {img:SPR.icon.hammer,dy:0};
}
function drawLighting(){
  const amb=ambient();if(amb.tint){ctx.fillStyle=amb.tint;ctx.fillRect(0,0,W,H);}
  if(amb.a<=.01)return;
  lctx.globalCompositeOperation='source-over';lctx.clearRect(0,0,W,H);
  lctx.fillStyle=G.bloodMoon&&G.phase==='night'?`rgba(46,6,12,${amb.a})`:`rgba(8,12,36,${amb.a})`;lctx.fillRect(0,0,W,H);
  lctx.globalCompositeOperation='destination-out';
  const lights=[],glow=[];const t=G.time,vw=W/Z/2+120,vh=H/Z/2+120;
  const add=(x,y,r,g)=>{if(Math.abs(x-camX)>vw||Math.abs(y-camY)>vh)return;lights.push([x,y,r]);if(g)glow.push([x,y,r*g]);};
  if(!G.demo&&P)add(P.x,P.y-8,P.down?30:78*G.mods.vision);
  const Wd=G.world,cx0=Math.floor((camX-vw)/TS),cx1=Math.ceil((camX+vw)/TS),cy0=Math.floor((camY-vh)/TS),cy1=Math.ceil((camY+vh)/TS);
  for(let y=Math.max(0,cy0);y<=Math.min(MH-1,cy1);y++)for(let x=Math.max(0,cx0);x<=Math.min(MW-1,cx1);x++){const o=Wd.obj[y*MW+x];if(!o||o.x!==x||o.y!==y)continue;
    if(o.kind==='bld'){if(o.type==='torch')add(x*TS+8,y*TS,70+Math.sin(t*9+x)*4,.6);else if(o.type.startsWith('tower'))add(x*TS+8,y*TS-6,36);}
    else if(o.kind==='core')add((x+1.5)*TS,(y+2)*TS,72,.5);}
  for(const s of G.survivors)if(s.recruited&&!s.away&&!s.inside)add(s.x,s.y-8,s.job==='guard'?44:30);
  if(G.merchant)add(G.merchant.x+12,G.merchant.y-10,50,.5);
  for(const z of G.zombies)if(z.burn>0)add(z.x,z.y-8,22,.8);
  for(const f of G.flash||[])add(f.x,f.y,f.r*(f.life/.25),.8);
  for(const [x,y,r] of lights){const [sx,sy]=w2s(x,y),R=r*Z;const g=lctx.createRadialGradient(sx,sy,0,sx,sy,R);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.5,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');lctx.fillStyle=g;lctx.fillRect(sx-R,sy-R,R*2,R*2);}
  ctx.drawImage(lightC,0,0);
  ctx.globalCompositeOperation='lighter';
  for(const [x,y,r] of glow){const [sx,sy]=w2s(x,y),R=r*Z;const g=ctx.createRadialGradient(sx,sy,0,sx,sy,R);g.addColorStop(0,`rgba(255,150,60,${.22*amb.a})`);g.addColorStop(1,'rgba(255,120,40,0)');ctx.fillStyle=g;ctx.fillRect(sx-R,sy-R,R*2,R*2);}
  ctx.globalCompositeOperation='source-over';
}
const RAIN=Array.from({length:140},()=>[Math.random(),Math.random(),.6+Math.random()*.6]);
function drawRain(){
  ctx.fillStyle='rgba(40,60,90,.12)';ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(200,220,255,.45)';
  for(const r of RAIN){const x=((r[0]*W+G.time*120*r[2]*DPR)%W),y=((r[1]*H+G.time*700*r[2]*DPR)%H);ctx.fillRect(x,y,Math.max(1,DPR),10*DPR*r[2]);}
}
function drawSpawnArrows(){
  if(!(G.phase==='night'||G.clock>=17*60))return;
  const a=.5+.4*Math.sin(G.time*6),s=8*TK*DPR;ctx.fillStyle=`rgba(255,60,40,${a})`;
  for(const d of G.spawnDirs){
    ctx.beginPath();
    if(d==='N'){ctx.moveTo(W/2,8);ctx.lineTo(W/2-s*2,8+s*2);ctx.lineTo(W/2+s*2,8+s*2);}
    if(d==='S'){ctx.moveTo(W/2,H-8);ctx.lineTo(W/2-s*2,H-8-s*2);ctx.lineTo(W/2+s*2,H-8-s*2);}
    if(d==='W'){ctx.moveTo(8,H/2);ctx.lineTo(8+s*2,H/2-s*2);ctx.lineTo(8+s*2,H/2+s*2);}
    if(d==='E'){ctx.moveTo(W-8,H/2);ctx.lineTo(W-8-s*2,H/2-s*2);ctx.lineTo(W-8-s*2,H/2+s*2);}
    ctx.fill();
  }
}
/* 小地图 */
const mapBase=mk(MW,MH),mapCtx=mapBase.getContext('2d');
function rebuildMinimap(){
  const Wd=G.world,id=mapCtx.createImageData(MW,MH),d=id.data;
  const GC={[GR]:[94,158,62],[FO]:[70,127,51],[DI]:[180,133,80],[WA]:[59,143,214]};
  for(let i=0;i<MW*MH;i++){let c=GC[Wd.g[i]];const o=Wd.obj[i];
    if(o){if(o.kind==='tree')c=[45,102,48];else if(o.kind==='rock')c=[154,149,140];else if(o.kind==='bush')c=[64,134,54];else if(o.kind==='ruin')c=o.searched?[110,96,80]:[224,176,64];
      else if(o.kind==='core')c=[208,64,48];else if(o.kind==='plot')c=[110,68,38];else if(o.kind==='bld')c=o.type==='wall_stone'?[200,200,200]:o.type.startsWith('tower')?[230,120,60]:[160,103,58];}
    d[i*4]=c[0];d[i*4+1]=c[1];d[i*4+2]=c[2];d[i*4+3]=255;}
  mapCtx.putImageData(id,0,0);Wd.mapDirty=false;
}
function drawMinimap(mc){
  const g=mc.getContext('2d'),s=mc.width/MW;g.imageSmoothingEnabled=false;
  if(G.world.mapDirty&&G.time-G.mapT>.5){rebuildMinimap();G.mapT=G.time;}
  g.drawImage(mapBase,0,0,mc.width,mc.height);
  const dot=(x,y,c,r)=>{g.fillStyle=c;g.fillRect(Math.round(x/TS*s-r/2),Math.round(y/TS*s-r/2),r,r);};
  const blink=Math.sin(G.time*6)>0;
  for(const o of G.world.objects)if(o.kind==='ruin'&&o.v==='drop'&&!o.searched&&blink)dot(o.x*TS+8,o.y*TS+8,'#ffd700',6);
  for(const z of G.zombies)if(G.phase==='night'||Math.hypot(z.x-P.x,z.y-P.y)<12*TS)dot(z.x,z.y,'#ff3030',3);
  for(const sv of G.survivors){if(sv.away||sv.inside)continue;if(!sv.recruited){if(blink)dot(sv.x,sv.y,'#fff040',6);}else dot(sv.x,sv.y,'#40e0ff',3);}
  if(G.merchant)dot(G.merchant.x,G.merchant.y,'#d080ff',5);
  dot(P.x,P.y,'#ffffff',5);
  g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;const vw=W/Z/TS*s,vh=H/Z/TS*s;g.strokeRect(camX/TS*s-vw/2,camY/TS*s-vh/2,vw,vh);
}
