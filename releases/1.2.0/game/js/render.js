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
  document.documentElement.style.setProperty('--ui',innerHeight>=1350?1.5:innerHeight>=860?1:.75);
}
function w2s(x,y){return [(x-camX)*Z+W/2,(y-camY)*Z+H/2];}
function ambient(sc){
  const c=G.clock;
  if(G.demo)return {a:.25,tint:'rgba(255,140,60,.16)'};
  let a=0,tint=null;
  if(c<17*60)a=0;
  else if(c<18.5*60){const f=(c-17*60)/90;a=f*.45;tint=`rgba(255,140,60,${.18*f})`;}
  else if(c<20*60){const f=(c-18.5*60)/90;a=.45+f*.42;tint=`rgba(255,120,60,${.18*(1-f)})`;}
  else if(c<28.5*60)a=.87;
  else{const f=(c-28.5*60)/90;a=.87*(1-f);tint=`rgba(255,190,130,${.16*f})`;}
  if(sc&&sc.isInt){a=Math.max(.32,a*.92);tint=null;}
  return {a,tint};
}
function text(t,x,y,col,size,align){
  ctx.font=`${size}px ${FONT}`;ctx.textAlign=align||'center';ctx.textBaseline='middle';
  const o=Math.max(1,size/12|0);ctx.fillStyle='#2b1b12';ctx.fillText(t,x-o,y);ctx.fillText(t,x+o,y);ctx.fillText(t,x,y-o);ctx.fillText(t,x,y+o);
  ctx.fillStyle=col;ctx.fillText(t,x,y);
}
function hpBar(x,y,w,f,col){ctx.fillStyle='#2b1b12';ctx.fillRect(x-1,y-1,w+2,4);ctx.fillStyle='#5a1a14';ctx.fillRect(x,y,w,2);ctx.fillStyle=col||(f>.5?'#6ad04a':f>.25?'#f0c040':'#e04a3a');ctx.fillRect(x,y,Math.max(0,Math.round(w*f)),2);}
function viewScene(){return G.demo?G.world:scOf(P);}

function render(dt){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#1d140c';ctx.fillRect(0,0,W,H);
  if(!G)return;
  const sc=viewScene();if(sc.groundDirty)sc.renderGround();
  let cx=camX,cy=camY;if(shakeAmt>0){cx+=(Math.random()-.5)*shakeAmt;cy+=(Math.random()-.5)*shakeAmt;}
  const ox=Math.round(W/2-cx*Z),oy=Math.round(H/2-cy*Z);ctx.setTransform(Z,0,0,Z,ox,oy);ctx.imageSmoothingEnabled=false;
  const hw=W/2/Z,hh=H/2/Z,SW=sc.w,SH=sc.h;
  const x0=Math.max(0,Math.floor((cx-hw)/TS)-1),x1=Math.min(SW-1,Math.ceil((cx+hw)/TS)+1),y0=Math.max(0,Math.floor((cy-hh)/TS)-1),y1=Math.min(SH-1,Math.ceil((cy+hh)/TS)+4);
  ctx.drawImage(sc.groundC,x0*TS,y0*TS,(x1-x0+1)*TS,(y1-y0+1)*TS,x0*TS,y0*TS,(x1-x0+1)*TS,(y1-y0+1)*TS);
  const tt=G.time;
  if(!sc.isInt)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(sc.g[y*SW+x]!==WA)continue;const h=(x*73856093^y*19349663)>>>0,ph=(tt*.8+(h%100)/100)%1;
    if(ph<.5){ctx.fillStyle=`rgba(216,240,255,${.6-ph})`;ctx.fillRect(x*TS+(h%11),y*TS+((h>>4)%12)+3,3+((h>>8)%3),1);}}
  const list=[];
  for(let y=y0-1;y<=y1+3;y++)for(let x=x0-3;x<=x1+1;x++){
    const o=sc.at(x,y);if(!o||o.x!==x||o.y!==y)continue;
    if(o.kind==='plot'){ctx.drawImage(o.watered?SPR.plotWet:SPR.plot,x*TS,y*TS);if(o.crop){const st=cropStage(o.crop);ctx.drawImage(SPR.crop[st],x*TS,y*TS-(st?2:0));if(st===3&&Math.sin(tt*4+x)>.85){ctx.fillStyle='#fff';ctx.fillRect(x*TS+12,y*TS+2,1,1);}}}
    else if(o.kind==='stump')ctx.drawImage(SPR.stump,x*TS,y*TS);
    else if(o.kind==='bld'&&(o.type==='spikes'||o.type==='wire')){ctx.drawImage(SPR[o.type],x*TS,y*TS);if(o.hp<o.maxHp)hpBar(x*TS+2,y*TS+14,12,o.hp/o.maxHp);}
    else if(o.kind==='furn'&&FURN[o.t].flat)ctx.drawImage(SPR.furn[o.t][o.v%4],x*TS,y*TS);
    else list.push({y:(o.y+o.h)*TS-1,o});
  }
  const vis=e=>e.x>cx-hw-40&&e.x<cx+hw+40&&e.y>cy-hh-20&&e.y<cy+hh+60;
  if(!G.demo){for(const q of G.piles)if(q.sc===sc&&vis(q))drawPile(q);for(const c of G.corpses)if(c.sc===sc&&vis(c))drawCorpse(c);drawBossTells(sc);}
  const hideW=CINE.on&&CINE.hideWorld;
  if(!G.demo&&scOf(P)===sc&&!hideW)list.push({y:P.y,e:P,k:'p'});
  if(!hideW)for(const s of G.survivors)if(!s.away&&!s.hidden&&scOf(s)===sc&&vis(s))list.push({y:s.y,e:s,k:'s'});
  const tops=[];if(CINE.on&&sc===G.world)for(const a of CINE.actors){if(!a.draw)continue;if(a.top)tops.push(a);else list.push({y:a.y,a});}
  if(!hideW)for(const z of sc.zombies)if(vis(z))list.push({y:z.y,e:z,k:'z'});
  if(G.merchant&&sc===G.world&&!hideW)list.push({y:G.merchant.y,e:G.merchant,k:'m'});
  list.sort((a,b)=>a.y-b.y);
  for(const it of list){if(it.o)drawObject(it.o,sc);else if(it.a)it.a.draw(ctx);else drawEntity(it.e,it.k);}
  for(const a of tops)a.draw(ctx);
  for(const q of G.proj){if((q.sc||G.world)!==sc)continue;
    if(q.k==='arrow'||q.k==='bolt'){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(Math.atan2(q.vy,q.vx));const L=q.k==='bolt'?10:7;ctx.fillStyle=q.k==='bolt'?'#c8a060':'#e8d8b0';ctx.fillRect(-L+2,0,L,q.k==='bolt'?2:1);ctx.fillStyle='#9aa0a6';ctx.fillRect(2,-.5,2,2);ctx.fillStyle='#d0573a';ctx.fillRect(-L+1,-1,2,1);ctx.fillRect(-L+1,1,2,1);ctx.restore();}
    else if(q.k==='stone'){ctx.fillStyle='#8b857a';ctx.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,3,3);ctx.fillStyle='#dcd8cf';ctx.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,1,1);}
    else if(q.k==='shell'){const f=q.t/q.T,x=q.sx+(q.tx-q.sx)*f,y=q.sy+(q.ty-q.sy)*f,h=Math.sin(Math.PI*f)*36;ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(Math.round(x)-2,Math.round(y)-1,5,2);ctx.fillStyle='#2a2826';ctx.fillRect(Math.round(x)-2,Math.round(y-h)-2,5,5);ctx.fillStyle='#6a6660';ctx.fillRect(Math.round(x)-1,Math.round(y-h)-1,2,2);}
    else if(q.k==='spit'){ctx.fillStyle='#6aa82a';ctx.fillRect(Math.round(q.x)-2,Math.round(q.y)-2,4,4);ctx.fillStyle='#c8f070';ctx.fillRect(Math.round(q.x)-1,Math.round(q.y)-1,2,1);}
  }
  for(const p of G.parts){if(p.sc!==sc)continue;ctx.globalAlpha=Math.min(1,p.life/p.max*1.5);ctx.fillStyle=p.col;ctx.fillRect(Math.round(p.x),Math.round(p.y),p.sz,p.sz);}
  ctx.globalAlpha=1;
  if(!G.demo&&UI.buildMode&&sc===G.world)drawBuildGhost();
  if(!G.demo&&P.fish&&P.fish.ph!=='done')drawFishLine();
  ctx.setTransform(1,0,0,1,0,0);
  drawLighting(sc);
  if(((G.rain&&G.phase==='day')||(CINE.on&&CINE.rain))&&!sc.isInt)drawRain();
  if(G.demo)return;
  if(CINE.on||CINE.bars>.02){for(const t of G.texts){if(t.sc!==sc)continue;const [sx,sy]=w2s(t.x,t.y);ctx.globalAlpha=Math.min(1,t.life*2);text(t.t,sx,sy,t.col,(t.big?18:12)*TK);}ctx.globalAlpha=1;drawCineOverlay();return;}
  for(const t of G.texts){if(t.sc!==sc)continue;const [sx,sy]=w2s(t.x,t.y);ctx.globalAlpha=Math.min(1,t.life*2);text(t.t,sx,sy,t.col,(t.big?18:12)*TK);}
  ctx.globalAlpha=1;
  for(const s of G.survivors){if(s.away||s.hidden||scOf(s)!==sc||!vis(s))continue;const [sx,sy]=w2s(s.x,s.y-30);
    if(s.special==='pilot'){text(s.follow?'陈机长 · 跟随中':'陈机长',sx,sy+8*TK,'#fff2c0',12*TK);if(!flag('pilot')){const b=Math.sin(G.time*5)*2*TK;text('！',sx,sy-6*TK+b,'#ffe040',18*TK);}}
    else if(!s.recruited){const b=Math.sin(G.time*5)*2*TK;text('！',sx,sy-6*TK+b,'#ffe040',18*TK);text(s.name,sx,sy+8*TK,'#fff2c0',12*TK);}
    else if(s.inside)text('Zzz',sx+6*TK,sy-2*TK+Math.sin(G.time*2)*2,'#c8d8ff',12*TK);
    else if(UI.showNames||dist(s,{x:M.wx,y:M.wy})<20)text(`${s.name}·${JOBS[s.job]}`,sx,sy,s.infKnown?'#b8f070':'#e0f4ff',12*TK);}
  if(G.merchant&&sc===G.world){const [sx,sy]=w2s(G.merchant.x,G.merchant.y-30);text('商人',sx,sy,'#e8c8ff',12*TK);}
  if(P.chan){const [sx,sy]=w2s(P.x,P.y-32);const w=28*TK;ctx.fillStyle='#2b1b12';ctx.fillRect(sx-w/2-2,sy-2,w+4,4*TK+4);ctx.fillStyle='#e9a14a';ctx.fillRect(sx-w/2,sy,w*P.chan.t/P.chan.T,4*TK);text('翻找中…',sx,sy-9*TK,'#fff2c0',12*TK);}
  if(P.fish)drawFishUI();
  if(!sc.isInt){drawSpawnArrows();drawQuestArrow();}
  else{text(`${sc.name}（走到门口离开）`,W/2,30*TK,'#fff2c0',12*TK);}
  if(UI.hurtFlash>0||P.hp<P.maxHp*.25){const a=UI.hurtFlash>0?UI.hurtFlash:.12+.08*Math.sin(G.time*5);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(0,'rgba(200,0,0,0)');g.addColorStop(1,`rgba(200,20,10,${a})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
  if(P.down){ctx.fillStyle='rgba(20,0,0,.45)';ctx.fillRect(0,0,W,H);text(`你倒下了…… ${Math.ceil(P.downT)}`,W/2,H/2,'#ffb0a0',36*TK);}
  drawBossBar(sc);
  drawCineOverlay();
}
/* v1.2：尸体、包裹、Boss 预警与血条 */
function drawCorpse(c){
  const s=charSprites(c.look),X=Math.round(c.x),Y=Math.round(c.y);
  if(!c._img)c._img=tint(s.n[0][0],'#3a3020',.3);
  ctx.fillStyle='rgba(110,20,16,.5)';ctx.beginPath();ctx.ellipse(X,Y-2,s.H*.45,s.W>20?7:5,0,0,7);ctx.fill();
  ctx.save();ctx.translate(X,Y-5);ctx.rotate(c.dir===2?-Math.PI/2:Math.PI/2);ctx.drawImage(c._img,-s.W/2,-s.H/2);ctx.restore();
  if((!c.cont||c.cont.items.length)&&((G.time*.8+c.x*.07)%2.2)<.3)sparkle(X+4,Y-10);
}
function drawPile(q){const X=Math.round(q.x),Y=Math.round(q.y);ctx.drawImage(SPR.pile,X-7,Y-11);if(((G.time*.9+q.x*.05)%2)<.3)sparkle(X+3,Y-12);}
function drawBossTells(sc){
  for(const z of sc.zombies){if(!ZT[z.type].mega)continue;
    if(z.st==='tc'){const f=Math.min(1,z.stT/.8),L=125,w=z.sr*2;ctx.save();ctx.translate(z.x,z.y-4);ctx.rotate(Math.atan2(z.cdy,z.cdx));ctx.fillStyle=`rgba(230,40,30,${.18+.25*f})`;ctx.fillRect(0,-w/2,L,w);ctx.fillStyle=`rgba(255,80,60,${.5*f})`;ctx.fillRect(0,-w/2,L*f,w);ctx.restore();}
    if(z.st==='ts'){const f=Math.min(1,z.stT/.7);ctx.fillStyle=`rgba(230,40,30,${.15+.2*f})`;ctx.beginPath();ctx.ellipse(z.x,z.y-4,46,24,0,0,7);ctx.fill();ctx.strokeStyle=`rgba(255,90,60,${.6+.4*f})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(z.x,z.y-4,46*f,24*f,0,0,7);ctx.stroke();}
  }
}
function drawBossBar(sc){
  const b=sc.zombies.find(z=>ZT[z.type].mega&&!z.dead);if(!b)return;
  const w=Math.min(W*.5,640*DPR),h=10*TK,x=W/2-w/2,y=18*TK+Math.max(0,(UI.bannerUp||0));
  ctx.fillStyle='#2b1b12';ctx.fillRect(x-3*DPR,y-3*DPR,w+6*DPR,h+6*DPR);ctx.fillStyle='#5a1a14';ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#e04a3a';ctx.fillRect(x,y,w*Math.max(0,b.hp/b.maxHp),h);ctx.fillStyle='rgba(255,255,255,.25)';ctx.fillRect(x,y,w*Math.max(0,b.hp/b.maxHp),h*.35);
  text(ZT[b.type].name,W/2,y+h+12*TK,'#ffd0c0',14*TK);
}
function drawShadow(x,y,big){const s=big?SPR.shadowBig:SPR.shadow;ctx.drawImage(s,Math.round(x-s.width/2),Math.round(y-s.height/2));}
function sparkle(x,y){ctx.fillStyle='#fff8d0';ctx.fillRect(x,y-2,1,5);ctx.fillRect(x-2,y,5,1);}
function drawObject(o,sc){
  const X=o.x*TS,Y=o.y*TS,t=G.time,bottom=(o.y+o.h)*TS;
  switch(o.kind){
    case 'tree':{const pine=o.t==='pine',spr=pine?SPR.pine[o.v%3]:o.t==='aut'?SPR.aut[o.v%2]:SPR.oak[o.v%4];const sh=o.shake>0?Math.round(Math.sin(t*70)):0,sx=X-8+sh,sy=Y+15-(pine?45:42);
      drawShadow(X+8,Y+14,true);let a=1;if(!G.demo&&scOf(P)===sc&&P.y<Y+12&&P.y>sy+4&&Math.abs(P.x-(X+8))<15)a=.5;ctx.globalAlpha=a;ctx.drawImage(spr,sx,sy);ctx.globalAlpha=1;break;}
    case 'rock':{const sh=o.shake>0?Math.round(Math.sin(t*80)):0;ctx.drawImage(o.ore?SPR.ore:SPR.rock[o.v?1:0],X+sh,Y);break;}
    case 'bush':ctx.drawImage(SPR.bush[o.berries?1:0],X,Y);break;
    case 'ruin':{const k=o.v;if(k==='wreck'&&G.story&&G.story.hideWreck)break;const spr=o.searched&&k!=='wreck'?SPR[k+'S']:SPR[k];ctx.drawImage(spr,X,bottom-spr.height);
      if(k==='wreck'&&!G.demo&&!(G.story&&G.story.flags&&G.story.flags.fixed)&&Math.random()<.5){const f=FXS;FXS=G.world;addPart(X+20+Math.random()*24,bottom-30,rnd(-4,4),-rnd(14,26),Math.random()<.7?'#4a4440':'#6a6460',2.2,3,-10);if(Math.random()<.4)addPart(X+24+Math.random()*16,bottom-18,rnd(-5,5),-rnd(15,30),Math.random()<.5?'#ff9a30':'#ffd060',.5,2,-10);FXS=f;}
      if(!o.searched){if(k==='drop'&&Math.sin(t*6)>0){ctx.fillStyle='#ff4030';ctx.fillRect(X+7,Y-5,2,2);}const ph=(t*.7+o.x*.13)%3;if(ph<.3)sparkle(X+o.w*8,bottom-spr.height+4);}
      if(!G.demo&&G.mode==='story'&&!CINE.on){const q=questTarget();if(q&&q.o===o){const b=Math.sin(t*4)*2;ctx.drawImage(SPR.icon.quest,X+o.w*8-8,bottom-spr.height-18+b);}}
      break;}
    case 'core':{ctx.drawImage(SPR.cabin,X,Y-18);
      const night=G.phase==='night'||G.clock>17.5*60||G.demo;if(night){ctx.fillStyle=`rgba(255,214,110,${.85+.1*Math.sin(t*3)})`;ctx.fillRect(X+8,Y-18+33,7,6);ctx.fillRect(X+33,Y-18+33,7,6);}
      if(o.hitT>0){ctx.globalAlpha=.5;ctx.fillStyle='#ff4030';ctx.fillRect(X+3,Y+7,42,24);ctx.globalAlpha=1;}
      if(Math.random()<.05){const f=FXS;FXS=G.world;addPart(X+36+Math.random()*2,Y-18,rnd(-3,3),-12,Math.random()<.5?'#c8c4be':'#a8a49e',2.5,2,-2);FXS=f;}
      if(o.hp<o.maxHp)hpBar(X+4,Y-24,40,o.hp/o.maxHp);break;}
    case 'furn':{const spr=SPR.furn[o.t][o.v%4];ctx.drawImage(spr,X,bottom-spr.height);
      if((o.loot||o.special)&&!o.searched){const ph=(t*.8+o.x*.31+o.y*.17)%2.5;if(ph<.3||o.special)sparkle(X+o.w*8,bottom-spr.height+3);if(o.special){ctx.globalAlpha=.4+.3*Math.sin(t*5);ctx.fillStyle='#9fe0ff';ctx.fillRect(X+2,bottom-spr.height,12,spr.height);ctx.globalAlpha=1;}}
      break;}
    case 'bld':{
      const tp=o.type;let spr=tp==='wall_wood'?SPR.wall_wood[(o.x*3+o.y*7)%3]:SPR[tp];
      if(tp==='gate'){const near=e=>Math.abs(e.x-(X+8))<18&&Math.abs(e.y-(Y+8))<18;const open=(scOf(P)===G.world&&near(P))||G.survivors.some(s=>!s.inside&&!s.away&&scOf(s)===G.world&&near(s));spr=open?SPR.gateOpen:SPR.gate;}
      const sy=bottom-spr.height;ctx.drawImage(spr,X,sy);
      if(tp==='tower_arrow'){ctx.save();ctx.translate(X+8,Y-9);ctx.rotate(o.ang||0);ctx.fillStyle='#6e4423';ctx.fillRect(-2,-1,8,2);ctx.fillStyle='#3a2a1a';ctx.fillRect(3,-4,1,8);ctx.fillStyle='#e8d8b0';ctx.fillRect(4,-4,1,8);ctx.restore();}
      else if(tp==='tower_ballista'){ctx.save();ctx.translate(X+8,Y-12);ctx.rotate(o.ang||0);ctx.fillStyle='#6e4423';ctx.fillRect(-4,-1.5,13,3);ctx.fillStyle='#4a2c16';ctx.fillRect(5,-7,2,14);ctx.fillStyle='#e8e8e8';ctx.fillRect(4,-6,1,12);ctx.fillStyle='#c8a060';ctx.fillRect(6,-.5,6,1);ctx.restore();}
      else if(tp==='tower_cannon'){ctx.save();ctx.translate(X+8,Y-4);ctx.rotate(o.ang||0);ctx.fillStyle='#2a2826';ctx.fillRect(-1,-2,9,4);ctx.fillStyle='#5a5650';ctx.fillRect(0,-2,8,1);ctx.fillStyle='#1a1816';ctx.fillRect(7,-2,2,4);ctx.restore();}
      else if(tp==='torch'){const f=Math.floor(t*10+o.x)%3;ctx.fillStyle='#ff8a20';ctx.fillRect(X+6,Y-5,4,4);ctx.fillStyle='#ffd040';ctx.fillRect(X+7,Y-6-f%2,2,4);ctx.fillStyle='#fff6c0';ctx.fillRect(X+7,Y-3,1,1);}
      else if(tp==='radio'){if(Math.sin(t*4)>0){ctx.fillStyle='#ff3020';ctx.fillRect(X+14,sy,4,2);}}
      else if(tp==='workshop'&&Math.random()<.03){const f=FXS;FXS=G.world;addPart(X+24,sy+8,rnd(-2,2),-10,'#a8a49e',2,2,-2);FXS=f;}
      if(o.hitT>0){ctx.fillStyle='rgba(255,80,60,.35)';ctx.fillRect(X,sy+4,o.w*TS,spr.height-4);}
      if(o.hp<o.maxHp*.5&&tp!=='torch'){ctx.fillStyle='#2b1b12';ctx.fillRect(X+4,Y,1,4);ctx.fillRect(X+5,Y+3,2,1);ctx.fillRect(X+11,Y-4,1,5);}
      if(o.hp<o.maxHp||UI.buildMode)hpBar(X+2,sy-4,o.w*TS-4,o.hp/o.maxHp);
      break;}
  }
}
function drawEntity(e,k){
  if(k==='p'){
    if(e.down){ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y)-4);ctx.rotate(Math.PI/2);const s=charSprites(PLAYER_LOOK);ctx.globalAlpha=.8;ctx.drawImage(s.n[0][0],-13,-8);ctx.restore();ctx.globalAlpha=1;return;}
    if(e.inv>0&&Math.floor(G.time*12)%2)return;drawShadow(e.x,e.y);
    const sw=e.swing,behind=sw&&e.dir===1;if(behind)drawTool(e,sw);
    const s=charSprites(PLAYER_LOOK),img=e.hitT>0?s.flash(e.dir,e.fr):s.n[e.dir][e.fr];ctx.drawImage(img,Math.round(e.x-s.W/2),Math.round(e.y-s.H+2));
    if(e.wound){ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(e.x)-4,Math.round(e.y)-12,3,2);ctx.fillStyle='#e04040';ctx.fillRect(Math.round(e.x)-3,Math.round(e.y)-12,1,1);}
    if(sw&&!behind)drawTool(e,sw);else if(e.fish&&e.fish.ph!=='done')drawRod(e);return;
  }
  const look=k==='m'?MERCHANT_LOOK:e.look,s=charSprites(look);
  if(k==='m'){const X=Math.round(e.x),Y=Math.round(e.y);ctx.fillStyle='#7a4a22';ctx.fillRect(X+7,Y-12,14,9);ctx.fillStyle='#c4503a';ctx.fillRect(X+6,Y-16,16,4);ctx.fillStyle='#f0e0b0';ctx.fillRect(X+8,Y-16,3,4);ctx.fillRect(X+14,Y-16,3,4);ctx.fillStyle='#d8402f';ctx.fillRect(X+9,Y-14,2,2);ctx.fillStyle='#e0b040';ctx.fillRect(X+15,Y-14,3,2);}
  if(k==='s'&&e.inside){const X=Math.round(e.x),Y=Math.round(e.y);if(!e.bed)ctx.drawImage(SPR.furn.bag[0],X-8,Y-12);ctx.drawImage(s.n[0][0],0,0,s.W,13,X-(s.W>>1),Y-(e.bed?35:22),s.W,13);return;}
  drawShadow(e.x,e.y,k==='z'&&e.sr>6);
  const sick=k==='s'&&infStage(e)===1;
  const img=e.hitT>0?s.flash(e.dir,e.fr):sick?s.sick(e.dir,e.fr):s.n[e.dir][e.fr];
  ctx.drawImage(img,Math.round(e.x-s.W/2),Math.round(e.y-s.H+2+(k==='z'&&e.fr===2?1:0)));
  if(k==='z'){
    if(e.burn>0){ctx.fillStyle='rgba(255,140,40,.35)';ctx.fillRect(Math.round(e.x-s.W/2)+2,Math.round(e.y-s.H)+4,s.W-4,s.H-6);}
    if(e.hp<e.maxHp){const w=e.type==='boss'?28:e.sr>6?18:12;hpBar(Math.round(e.x-w/2),Math.round(e.y-s.H-2),w,e.hp/e.maxHp,e.type==='boss'?'#e04a3a':null);}
  }
  if(k==='s'){
    const X=Math.round(e.x),Y=Math.round(e.y);
    if(e.swing>0&&e.task&&e.task.obj){const t=e.task.obj;drawTool(e,{t:.2-e.swing,T:.2,a:Math.atan2(t.y*TS+8-e.y,t.x*TS+8-e.x),tool:t.kind==='rock'?'pick':'axe'});}
    if(e.job==='craft'&&e.swing>0){ctx.drawImage(SPR.tool.hoe,X-2,Y-22);}
    if(e.carry>0||e.carryStone>0)ctx.drawImage(e.carryStone&&!e.carry?SPR.icon.stone:SPR.log,X-6,Y-32);
    if(e.job==='guard'){ctx.fillStyle='#6e4423';const bx=X+(e.dir===2?-7:5),by=Y-14;ctx.fillRect(bx,by,1,8);ctx.fillStyle='#e8d8b0';ctx.fillRect(bx+(e.dir===2?1:-1),by+1,1,6);}
    if(e.job==='fish'&&e.task&&e.task.ph==='fish'){const wx=e.task.water[0]*TS+8,wy=e.task.water[1]*TS+8,tx=X+(e.dir===2?-10:e.dir===3?10:2),ty=Y-22;ctx.strokeStyle='#6e4423';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(X,Y-10);ctx.lineTo(tx,ty);ctx.stroke();
      ctx.strokeStyle='rgba(240,240,240,.7)';ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo((tx+wx)/2,Math.max(ty,wy)+4,wx,wy);ctx.stroke();ctx.fillStyle='#e04040';ctx.fillRect(wx-1,wy-1+Math.round(Math.sin(G.time*3)),3,2);}
    if(e.wound){ctx.fillStyle='#ffffff';ctx.fillRect(X-3,Y-23,6,2);ctx.fillStyle='#e04040';ctx.fillRect(X,Y-23,1,2);}
    if(e.infKnown)ctx.drawImage(SPR.icon.virus,X+4,Y-36,8,8);
    if(e.hp<e.maxHp)hpBar(X-6,Y-30,12,e.hp/e.maxHp);
  }
}
function drawTool(e,sw){
  const f=Math.min(1,sw.t/sw.T),tool=SPR.tool[sw.tool]||SPR.tool.sword,swingA=sw.tool==='can'||sw.tool==='sling'||sw.tool==='bow'?0:(-1.1+f*1.9);
  ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y)-10);ctx.rotate(sw.a+swingA+Math.PI/4);ctx.drawImage(tool,-3,-13);ctx.restore();
  if((sw.tool==='sword'||sw.tool==='club'||sw.tool==='faxe')&&f<.8&&e===P){ctx.strokeStyle=`rgba(255,255,255,${.6*(1-f)})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(e.x,e.y-10,16,sw.a-1.1,sw.a-1.1+f*1.9);ctx.stroke();}
}
function rodTip(e){const v=[[2,6],[0,-18],[-12,-16],[12,-16]][e.dir];return [e.x+v[0],e.y-13+v[1]*.5];}
function drawRod(e){const [tx,ty]=rodTip(e);ctx.strokeStyle='#6e4423';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(e.x,e.y-10);ctx.lineTo(tx,ty);ctx.stroke();}
function drawFishLine(){
  const f=P.fish;if(f.ph==='cast'&&f.t<.35)return;const [tx,ty]=rodTip(P),bob=f.ph==='bite'?Math.sin(G.time*30)*1.5+1.5:Math.sin(G.time*3)*.6;
  ctx.strokeStyle='rgba(240,240,240,.8)';ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo((tx+f.bx)/2,Math.max(ty,f.by)+6,f.bx,f.by+bob);ctx.stroke();
  ctx.fillStyle='#e04040';ctx.fillRect(Math.round(f.bx)-1,Math.round(f.by+bob)-2,3,2);ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(f.bx)-1,Math.round(f.by+bob),3,1);
}
function drawFishUI(){
  const f=P.fish,[px,py]=w2s(P.x,P.y);
  if(f.ph==='bite'){text('！',px,py-34*Z,'#ffe040',36*TK);text('快点击！',px,py-34*Z+30*TK,'#fff',12*TK);return;}
  if(f.ph==='wait'&&f.t<1.5)text('等鱼上钩……',px,py-30*Z,'#e0f4ff',12*TK);
  if(f.ph!=='game')return;
  const s=Math.max(2,Math.round(Z*.7)),iw=12*s,ih=84*s;let bx=px+14*Z,by=py-ih/2-12*Z;bx=Math.min(bx,W-iw-40*s);by=Math.max(10,Math.min(by,H-ih-20));
  ctx.fillStyle='#5a2d0c';ctx.fillRect(bx-4*s,by-4*s,iw+16*s,ih+8*s);ctx.fillStyle='#e9a14a';ctx.fillRect(bx-3*s,by-3*s,iw+14*s,ih+6*s);ctx.fillStyle='#b3611d';ctx.fillRect(bx-s,by-s,iw+2*s,ih+2*s);
  ctx.fillStyle='#3b6fa8';ctx.fillRect(bx,by,iw,ih);ctx.fillStyle='#4a82bc';for(let i=0;i<6;i++)ctx.fillRect(bx+s,by+((G.time*20*s+i*14*s)%ih),2*s,s);
  const bt=by+ih*(1-f.bar-f.size),bh=ih*f.size;ctx.fillStyle='#62c44a';ctx.fillRect(bx,bt,iw,bh);ctx.fillStyle='#9ae070';ctx.fillRect(bx,bt,iw,s);ctx.fillStyle='#3a8a2a';ctx.fillRect(bx,bt+bh-s,iw,s);
  const fy=by+ih*(1-f.fp);ctx.imageSmoothingEnabled=false;ctx.drawImage(SPR.icon.fish,bx-2*s,fy-6*s,16*s*.8,16*s*.8);
  const gx=bx+iw+4*s,gw=5*s;ctx.fillStyle='#2b1b12';ctx.fillRect(gx,by,gw,ih);const pc=Math.max(0,Math.min(1,f.prog));ctx.fillStyle=pc>.66?'#62c44a':pc>.33?'#f0c040':'#e04a3a';ctx.fillRect(gx+s,by+ih*(1-pc),gw-2*s,ih*pc);
  text(f.fish.name,bx+iw/2+3*s,by-12*s,'#fff2c0',12*TK);text('按住左键/空格 抬起绿条',bx+iw/2,by+ih+12*s,'#ffffff',12*TK);
}
function drawBuildGhost(){
  const sel=UI.sel;if(!sel)return;const tx=Math.floor(M.wx/TS),ty=Math.floor(M.wy/TS);
  ctx.strokeStyle='rgba(255,240,180,.35)';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(CX*TS+8,CY*TS+8,BUILD_R*TS,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  if(sel==='repair'||sel==='remove'){const o=G.world.at(tx,ty);const ok=o&&(o.kind==='bld'||(sel==='remove'&&o.kind==='plot')||(sel==='repair'&&o.kind==='core'));
    ctx.strokeStyle=ok?(sel==='repair'?'#ffe060':'#ff6050'):'rgba(255,255,255,.4)';if(o&&ok)ctx.strokeRect(o.x*TS+.5,o.y*TS+.5,o.w*TS-1,o.h*TS-1);else ctx.strokeRect(tx*TS+.5,ty*TS+.5,TS-1,TS-1);return;}
  const r=placeRect(sel,tx,ty),err=canPlace(sel,tx,ty),b=BLD[sel];
  if(!SMALL_BLD(sel)&&b.oh){ctx.fillStyle=err?'rgba(255,60,40,.12)':'rgba(255,255,160,.12)';ctx.fillRect(r.x*TS,(r.y-b.oh)*TS,r.w*TS,b.oh*TS);}
  ctx.fillStyle=err?'rgba(255,60,40,.35)':'rgba(120,255,120,.3)';ctx.fillRect(r.x*TS,r.y*TS,r.w*TS,r.h*TS);
  const spr=ghostSprite(sel);ctx.globalAlpha=.65;ctx.drawImage(spr,r.x*TS,(r.y+r.h)*TS-spr.height);ctx.globalAlpha=1;
  if(b.range){ctx.strokeStyle='rgba(255,255,255,.3)';ctx.beginPath();ctx.arc(r.x*TS+8,r.y*TS+8,b.range*TS,0,Math.PI*2);ctx.stroke();}
  if(err){const [sx,sy]=w2s((r.x+r.w/2)*TS,r.y*TS-(b.oh||0)*TS);ctx.setTransform(1,0,0,1,0,0);text(err,sx,sy-10*TK,'#ffb0a0',12*TK);ctx.setTransform(Z,0,0,Z,Math.round(W/2-camX*Z),Math.round(H/2-camY*Z));}
}
function ghostSprite(t){if(t==='wall_wood')return SPR.wall_wood[0];if(t==='repair')return SPR.icon.wrench;if(t==='remove')return SPR.icon.x;return SPR[t]||SPR.icon.hammer;}
function drawLighting(sc){
  const amb=ambient(sc);if(CINE.on&&CINE.dark>amb.a){amb.a=CINE.dark;amb.tint=null;}if(amb.tint){ctx.fillStyle=amb.tint;ctx.fillRect(0,0,W,H);}
  if(amb.a<=.01)return;
  lctx.globalCompositeOperation='source-over';lctx.clearRect(0,0,W,H);
  lctx.fillStyle=G.bloodMoon&&G.phase==='night'&&!sc.isInt?`rgba(46,6,12,${amb.a})`:`rgba(8,12,36,${amb.a})`;lctx.fillRect(0,0,W,H);
  lctx.globalCompositeOperation='destination-out';
  const lights=[],glow=[],t=G.time,vw=W/Z/2+120,vh=H/Z/2+120;
  const add=(x,y,r,g)=>{if(Math.abs(x-camX)>vw||Math.abs(y-camY)>vh)return;lights.push([x,y,r]);if(g)glow.push([x,y,r*g]);};
  if(!G.demo&&scOf(P)===sc)add(P.x,P.y-8,P.down?30:(sc.isInt?70:78*G.mods.vision));
  if(sc.isInt){for(let x=0;x<sc.w;x++)if(sc.g[x+sc.w]===IW&&G.phase==='day')add(x*TS+8,2*TS+4,26);add(sc.door.x*TS+8,sc.door.y*TS,40);}
  const cx0=Math.max(0,Math.floor((camX-vw)/TS)),cx1=Math.min(sc.w-1,Math.ceil((camX+vw)/TS)),cy0=Math.max(0,Math.floor((camY-vh)/TS)),cy1=Math.min(sc.h-1,Math.ceil((camY+vh)/TS));
  if(!sc.isInt)for(let y=cy0;y<=cy1;y++)for(let x=cx0;x<=cx1;x++){const o=sc.obj[y*sc.w+x];if(!o||o.x!==x||o.y!==y)continue;
    if(o.kind==='bld'){if(o.type==='torch')add(x*TS+8,y*TS,70+Math.sin(t*9+x)*4,.6);else if(o.type.startsWith('tower'))add(x*TS+8,y*TS-6,36);else if(o.w>1)add((x+o.w/2)*TS,(y+o.h)*TS,46,.35);}
    else if(o.kind==='core')add((x+1.5)*TS,(y+2)*TS,72,.5);}
  for(const s of G.survivors)if(s.recruited&&!s.away&&scOf(s)===sc&&!s.inside)add(s.x,s.y-8,s.job==='guard'?44:30);
  if(G.merchant&&sc===G.world)add(G.merchant.x+12,G.merchant.y-10,50,.5);
  for(const z of sc.zombies)if(z.burn>0)add(z.x,z.y-8,22,.8);
  if(CINE.on&&sc===G.world)for(const a of CINE.actors){const l=a.light&&a.light();if(l)add(l[0],l[1],l[2],.7);}
  if(!sc.isInt&&G.story&&G.story.wreck&&!G.story.hideWreck&&!(G.story.flags&&G.story.flags.fixed)){const [x,y]=G.story.wreck.split(',').map(Number);add((x+2)*TS,(y+1)*TS,64,.7);}
  for(const f of G.flash)if((f.sc||G.world)===sc)add(f.x,f.y,f.r*(f.life/.25),.8);
  for(const [x,y,r] of lights){const [sx,sy]=w2s(x,y),R=r*Z,g=lctx.createRadialGradient(sx,sy,0,sx,sy,R);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.5,'rgba(0,0,0,.8)');g.addColorStop(1,'rgba(0,0,0,0)');lctx.fillStyle=g;lctx.fillRect(sx-R,sy-R,R*2,R*2);}
  ctx.drawImage(lightC,0,0);ctx.globalCompositeOperation='lighter';
  for(const [x,y,r] of glow){const [sx,sy]=w2s(x,y),R=r*Z,g=ctx.createRadialGradient(sx,sy,0,sx,sy,R);g.addColorStop(0,`rgba(255,150,60,${.22*amb.a})`);g.addColorStop(1,'rgba(255,120,40,0)');ctx.fillStyle=g;ctx.fillRect(sx-R,sy-R,R*2,R*2);}
  ctx.globalCompositeOperation='source-over';
}
const RAIN=Array.from({length:140},()=>[Math.random(),Math.random(),.6+Math.random()*.6]);
function drawRain(){ctx.fillStyle='rgba(40,60,90,.12)';ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(200,220,255,.45)';for(const r of RAIN){const x=((r[0]*W+G.time*120*r[2]*DPR)%W),y=((r[1]*H+G.time*700*r[2]*DPR)%H);ctx.fillRect(x,y,Math.max(1,DPR),10*DPR*r[2]);}}
function edgeArrow(dx,dy,col,label){
  const m=40*DPR,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,k=Math.min((W/2-m)/Math.abs(ux||1e-6),(H/2-m)/Math.abs(uy||1e-6)),x=W/2+ux*k,y=H/2+uy*k,s=8*TK*DPR;
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(uy,ux));ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(s*1.6,0);ctx.lineTo(-s,-s);ctx.lineTo(-s*.4,0);ctx.lineTo(-s,s);ctx.fill();ctx.restore();
  if(label)text(label,x-ux*30*TK,y-uy*24*TK,'#fff2c0',12*TK);
}
function drawSpawnArrows(){
  if(!(G.phase==='night'||G.clock>=17*60))return;const a=.5+.4*Math.sin(G.time*6);
  for(const d of G.spawnDirs)edgeArrow(d==='E'?1:d==='W'?-1:0,d==='S'?1:d==='N'?-1:0,`rgba(255,60,40,${a})`);
}
function drawQuestArrow(){
  if(G.mode!=='story')return;const q=questTarget();if(!q)return;const [sx,sy]=w2s(q.x,q.y);
  if(sx<0||sy<0||sx>W||sy>H)edgeArrow(q.x-camX,q.y-camY,'rgba(255,220,60,.9)','目标');
}
/* 小地图 */
const mapBase=mk(MW,MH),mapCtx=mapBase.getContext('2d');
function rebuildMinimap(){
  const Wd=G.world,id=mapCtx.createImageData(MW,MH),d=id.data,GC={[GR]:[94,158,62],[FO]:[70,127,51],[DI]:[180,133,80],[WA]:[59,143,214]};
  for(let i=0;i<MW*MH;i++){let c=GC[Wd.g[i]]||[94,158,62];const o=Wd.obj[i];
    if(o){if(o.kind==='tree')c=[45,102,48];else if(o.kind==='rock')c=[154,149,140];else if(o.kind==='bush')c=[64,134,54];
      else if(o.kind==='ruin')c=o.v==='wreck'?[60,56,52]:o.searched?[110,96,80]:o.v==='clinic'?[240,240,240]:o.v==='market'?[230,90,60]:o.v==='truck'?[200,220,210]:[224,176,64];
      else if(o.kind==='core')c=[208,64,48];else if(o.kind==='plot')c=[110,68,38];else if(o.kind==='bld')c=o.type==='wall_stone'?[200,200,200]:o.type.startsWith('tower')?[230,120,60]:o.w>1?[90,160,220]:[160,103,58];}
    d[i*4]=c[0];d[i*4+1]=c[1];d[i*4+2]=c[2];d[i*4+3]=255;}
  mapCtx.putImageData(id,0,0);Wd.mapDirty=false;
}
function drawMinimap(mc){
  const g=mc.getContext('2d'),s=mc.width/MW;g.imageSmoothingEnabled=false;
  if(G.world.mapDirty&&G.time-G.mapT>.5){rebuildMinimap();G.mapT=G.time;}
  g.drawImage(mapBase,0,0,mc.width,mc.height);
  const dot=(x,y,c,r)=>{g.fillStyle=c;g.fillRect(Math.round(x/TS*s-r/2),Math.round(y/TS*s-r/2),r,r);};const blink=Math.sin(G.time*6)>0;
  for(const o of G.world.objects)if(o.kind==='ruin'&&o.v==='drop'&&!o.searched&&blink)dot(o.x*TS+8,o.y*TS+8,'#ffd700',6);
  for(const z of G.world.zombies)if(G.phase==='night'||Math.hypot(z.x-P.x,z.y-P.y)<12*TS)dot(z.x,z.y,'#ff3030',3);
  for(const sv of G.survivors){if(sv.away||scOf(sv)!==G.world)continue;if(!sv.recruited){if(blink)dot(sv.x,sv.y,'#fff040',6);}else dot(sv.x,sv.y,'#40e0ff',3);}
  if(G.merchant)dot(G.merchant.x,G.merchant.y,'#d080ff',5);
  if(G.mode==='story'){const q=questTarget();if(q){g.strokeStyle=blink?'#ffe040':'#a08020';g.lineWidth=2;g.strokeRect(q.x/TS*s-6,q.y/TS*s-8,12,12);}}
  const pp=scOf(P)===G.world?P:(()=>{const o=P.sc.src;return {x:(o.x+o.w/2)*TS,y:(o.y+o.h)*TS};})();dot(pp.x,pp.y,'#ffffff',5);
  g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;const vw=W/Z/TS*s,vh=H/Z/TS*s;if(scOf(P)===G.world)g.strokeRect(camX/TS*s-vw/2,camY/TS*s-vh/2,vw,vh);
}
