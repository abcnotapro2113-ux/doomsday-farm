'use strict';
/* 末日农场 · 核心逻辑 */
const rnd=(a,b)=>a+Math.random()*(b-a);
const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function rectDist(px,py,x,y,w,h){const dx=Math.max(x-px,0,px-(x+w)),dy=Math.max(y-py,0,py-(y+h));return Math.hypot(dx,dy);}
function objDist(e,o){return rectDist(e.x,e.y,o.x*TS,o.y*TS,o.w*TS,o.h*TS);}
const scOf=e=>(e&&e.sc)||G.world;
function moveEnt(e,dx,dy,who){const W=scOf(e);if(dx){e.x+=dx;if(W.collides(e.x,e.y,e.r,who))e.x-=dx;}if(dy){e.y+=dy;if(W.collides(e.x,e.y,e.r,who))e.y-=dy;}}
function setDirAnim(e,mx,my,dt){
  if(Math.abs(mx)>.01||Math.abs(my)>.01){e.dir=Math.abs(mx)>Math.abs(my)?(mx<0?2:3):(my<0?1:0);e.anim=(e.anim||0)+dt*7;e.fr=[1,2,3,2][Math.floor(e.anim)%4];}
  else e.fr=0;
}
function faceTo(e,t){setDirAnim(e,t.x-e.x,t.y-e.y,0);e.fr=0;}
function doorPos(){const c=G.world.core;return {x:(c.x+1)*TS+8,y:(c.y+c.h)*TS+9};}
function costOf(type){const c=BLD[type].cost,o={};for(const k in c)o[k]=Math.max(1,Math.round(c[k]*G.mods.cost));return o;}
function have(k){return (G.res[k]||0)+(G.bag?gCount(G.bag,k):0);}
function afford(c){for(const k in c)if(have(k)<c[k])return false;return true;}
function pay(c){for(const k in c){let n=c[k];const s=Math.max(0,Math.min(n,Math.floor(G.res[k]||0)));G.res[k]-=s;n-=s;if(n>0&&G.bag)gTake(G.bag,k,n);}}
function fmtRes(L){return Object.keys(L).filter(k=>L[k]>0).map(k=>`${RES_NAMES[k]}+${L[k]}`).join(' ');}
function give(L,x,y,quiet){
  let i=0;for(const k of RES_KEYS){const n=L[k]|0;if(n<=0)continue;G.res[k]+=n;
    if(x!==undefined)addText(x,y-i*9,`+${n} ${RES_NAMES[k]}`,k==='food'?'#ffd0a0':k==='scrap'?'#c8d8e8':k==='med'?'#ffb0c0':'#fff2c0');i++;}
  if(!quiet&&i)sfx('pickup');
}
function bldCount(t){let n=0;for(const o of G.world.objects)if(o.kind==='bld'&&o.type===t)n++;return n;}
function bldsOf(t){const a=[];for(const o of G.world.objects)if(o.kind==='bld'&&o.type===t)a.push(o);return a;}

/* ---------- 状态 ---------- */
let G=null,P=null,FXS=null;
const ZH=new Map();
function makePlayer(){return {x:CX*TS+8,y:(CY+1)*TS+10,r:5,dir:0,fr:0,anim:0,hp:100,maxHp:100,cd:0,slingCd:0,swing:null,chan:null,fish:null,down:false,downT:0,lastHurt:-99,hitT:0,regenT:0,sc:null,stepT:0,wound:null,inv:0};}
function ruleFor(mode,chal){
  if(mode==='free')return {zc:.8,grow:.7,start:2};
  if(mode==='challenge'){const c=CHALLENGES.find(c=>c.id===chal);return Object.assign({nights:c.nights},c.rule);}
  return {};
}
function baseState(seed,diff,mode,chal){
  return {seed,diff,D:DIFF[diff],mode,chal,rule:ruleFor(mode,chal),day:1,clock:6*60,phase:'day',time:0,
    res:{wood:20,plank:0,stone:8,scrap:2,food:8,seed:6,med:1},mods:Object.assign({},BASE_MODS),perks:{},
    stats:{kills:0,built:0,recruited:0,fish:0,searched:0,treated:0,cured:0},obj:{trees:0,tower:0,search:0,recruit:0},
    survivors:[],proj:[],parts:[],texts:[],flash:[],spawnQ:[],spawnDirs:['N'],nightT:0,nightKills:0,
    rain:false,bloodMoon:false,merchant:null,endless:false,over:false,msgs:[],flowT:0,mapT:0,coreWarnT:0,
    interiors:{},lastCheck:0,weapon:'stick',ranged:'sling',story:null,bag:newBag(0),piles:[],corpses:[],hb:0,notesFound:[]};
}
function newGame(diff,mode,chal,demo,level){
  const seed=(Math.random()*1e9)|0;
  G=baseState(seed,diff,mode||'free',chal);G.demo=!!demo;FXS=null;
  G.world=new World(seed);G.world.generate();FXS=G.world;
  P=G.player=makePlayer();P.sc=G.world;
  if(G.rule.start)for(const k in G.res)G.res[k]=Math.round(G.res[k]*G.rule.start);
  if(G.rule.food0!==undefined)G.res.food=G.rule.food0;
  for(const [x,y] of G.world.survivorSpots)G.survivors.push(makeSurvivor(x*TS+8,y*TS+10,false));
  G.spawnDirs=pickDirs();G.world.computeFlow();
  if(!demo){if(G.mode==='story'){storyStart(level||1);if(level===2)setupLevel2Camp();}spawnWanderers();}
  return G;
}
function dayLen(){return DAY_SEC*(G.rule.day||1);}
function makeZombie(type,x,y,mode,sc){
  const t=ZT[type],lvl=1+(G.day-1)*.09*(G.rule.grow||1),hp=Math.round(t.hp*lvl*G.D.zh);
  return {type,x,y,r:Math.min(t.r,6),sr:t.r,hp,maxHp:hp,spd:t.spd*rnd(.9,1.1),dmg:Math.round(t.dmg*(1+(G.day-1)*.05)),bdmg:t.bdmg,acd:0,cd:t.cd,
    dir:0,fr:0,anim:Math.random()*4,look:zombieLook(type,Math.random),mode,hitT:0,burn:0,burnT:0,stuck:0,nudge:0,nx:0,ny:0,wT:0,fd:9999,dead:false,
    groanT:rnd(2,10),chaseCd:0,vx:0,vy:0,slow:0,sc:sc||G.world};
}
function pickDirs(){const d=G.day,n=d<=2?1:d<=6?2:d<=11?3:4,all=['N','E','S','W'].sort(()=>Math.random()-.5);return all.slice(0,n);}

/* ---------- 消息与特效 ---------- */
function msg(t,type){G.msgs.push({t,type:type||'',time:performance.now()});if(G.msgs.length>7)G.msgs.shift();}
function addPart(x,y,vx,vy,col,life,sz,g){G.parts.push({x,y,vx,vy,col,life,max:life,sz:sz||1,g:g===undefined?200:g,sc:FXS||G.world});}
function burst(x,y,cols,n,spd,life,sz,g){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=spd*rnd(.3,1);addPart(x,y,Math.cos(a)*s,Math.sin(a)*s-spd*.4,cols[i%cols.length],life*rnd(.6,1.2),sz,g);}}
function addText(x,y,t,col,big){G.texts.push({x,y,t,col,life:1.1,big:!!big,sc:FXS||G.world});}
let shakeAmt=0;function shake(a){shakeAmt=Math.max(shakeAmt,a);}
function onScreen(x,y,sc){if((sc||G.world)!==scOf(P))return false;return Math.abs(x-camX)<W/Z/2+20&&Math.abs(y-camY)<H/Z/2+20;}

/* ---------- 空间哈希（室外） ---------- */
function rebuildHash(){ZH.clear();for(const z of G.world.zombies){if(z.dead)continue;const k=(z.x>>5)+(z.y>>5)*1000;let a=ZH.get(k);if(!a){a=[];ZH.set(k,a);}a.push(z);}}
function zombiesNear(x,y,r,cb,sc){
  const r2=r*r;
  if(sc&&sc!==G.world){for(const z of sc.zombies)if(!z.dead&&(z.x-x)**2+(z.y-y)**2<=r2)cb(z);return;}
  const x0=(x-r)>>5,x1=(x+r)>>5,y0=(y-r)>>5,y1=(y+r)>>5;
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const a=ZH.get(cx+cy*1000);if(a)for(const z of a)if(!z.dead&&(z.x-x)**2+(z.y-y)**2<=r2)cb(z);}
}

/* ---------- 主更新 ---------- */
function update(dt){
  G.time+=dt;
  if(G.demo){FXS=G.world;for(const s of G.survivors)if(s.recruited){s.anim+=dt;}updateFx(dt);return;}
  if(CINE.on){FXS=G.world;updateFx(dt);for(const s of G.survivors)if(s.special==='pilot'&&s.fr)s.fr=0;return;}
  advanceClock(dt);
  if(G.over)return;
  const W=G.world;
  if(W.flowDirty&&G.time-G.flowT>.25){W.computeFlow();G.flowT=G.time;}
  rebuildHash();
  FXS=scOf(P);updatePlayer(dt);
  FXS=W;for(const s of [...G.survivors])updateSurvivor(s,dt);
  if(G.merchant)updateMerchant(dt);
  for(const z of W.zombies)if(!z.dead)updateZombie(z,dt);
  separate(W.zombies);W.zombies=W.zombies.filter(z=>!z.dead);
  updateSpawns();updateBuildings(dt);updateCrops(dt);
  const act=new Set();if(scOf(P)!==W)act.add(scOf(P));const cab=G.interiors.cabin;if(cab&&cab.zombies.length)act.add(cab);
  for(const it of act){FXS=it;for(const z of it.zombies)if(!z.dead)updateZombie(z,dt);separate(it.zombies);it.zombies=it.zombies.filter(z=>!z.dead);}
  FXS=W;updateProj(dt);updateFx(dt);corpseTick();
}
function advanceClock(dt){
  if(G.over)return;
  const rate=G.phase==='day'?720/dayLen():720/NIGHT_SEC,prev=G.clock;G.clock+=dt*rate;
  if(G.phase==='day'){
    if(prev<17*60&&G.clock>=17*60){msg(`天快黑了！今晚尸潮从【${G.spawnDirs.map(d=>DIR_NAME[d]).join('、')}】来袭，快回营地准备！`,'warn');sfx('alarm');}
    if(G.clock>=18*60)startNight();
  } else {G.nightT+=dt;if(G.clock>=30*60)endNight();}
}
function waveSize(d){
  const S=G.story,story=S&&S.level===2&&S.fixDay&&d>=S.fixDay?2:S&&S.level===2?1.25:S&&S.signalDay&&d>=S.signalDay?1.5:1;
  return Math.round((6+d*5+Math.pow(d,1.55))*G.D.zc*(G.rule.zc||1)*(G.bloodMoon?1.5:1)*story);
}
function startNight(){
  G.phase='night';G.clock=18*60;G.nightT=0;G.nightKills=0;
  const d=G.day,n=waveSize(d),list=[];
  for(let i=0;i<n;i++){const r=Math.random();let t='walker';
    if(d>=2&&r<.15)t='runner';else if(d>=4&&r<.25)t='brute';else if(d>=5&&r<.31)t='bloater';else if(d>=6&&r<.39)t='spitter';list.push(t);}
  const S=G.story,bosses=(d%5===0?Math.floor(d/5):0)+(S&&S.level!==2&&S.signalDay&&d>=S.signalDay?1:0)+(S&&S.level===2&&S.fixDay&&d>=S.fixDay?2:0);
  for(let i=0;i<bosses;i++)list.splice(Math.floor(list.length*.55)+i,0,'boss');
  G.spawnQ=list.map((t,i)=>({t,at:(i/list.length)*NIGHT_SEC*.65+Math.random()*2,dir:G.spawnDirs[i%G.spawnDirs.length]})).sort((a,b)=>a.at-b.at);
  for(const z of G.world.zombies)z.mode='seek';
  if(G.merchant){msg('流浪商人趁天黑离开了。');G.merchant=null;}
  UI.banner(G.bloodMoon?`第 ${d} 夜 · 血月`:`第 ${d} 夜`,G.bloodMoon?'#ff5040':'#ffe0a0');
  sfx('night');AU.mode='night';
}
function spawnPoint(dir){
  const W=G.world;
  for(let t=0;t<60;t++){const k=Math.floor(MW*.12+Math.random()*MW*.76),dd=1+(t>>3);let x,y;
    if(dir==='N'){x=k;y=dd;}else if(dir==='S'){x=k;y=MH-1-dd;}else if(dir==='W'){x=dd;y=k;}else{x=MW-1-dd;y=k;}
    if(!W.blocked(x,y,'z')&&W.flow[y*MW+x]<Infinity)return [x*TS+8,y*TS+8];}
  for(let t=0;t<800;t++){const x=Math.floor(Math.random()*MW),y=Math.floor(Math.random()*MH);if(Math.hypot(x-CX,y-CY)>30&&!W.blocked(x,y,'z')&&W.flow[y*MW+x]<Infinity)return [x*TS+8,y*TS+8];}
  return [3*TS,3*TS];
}
function updateSpawns(){
  while(G.spawnQ.length&&G.spawnQ[0].at<=G.nightT){const s=G.spawnQ.shift(),[x,y]=spawnPoint(s.dir);G.world.zombies.push(makeZombie(s.t,x,y,'seek'));
    if(s.t==='boss'){msg('尸王出现了！小心！','bad');UI.banner('尸王来袭','#ff5040');shake(4);}}
}
function spawnWanderers(){
  const n=Math.min(3+G.day,16),W=G.world;
  for(let i=0;i<n;i++)for(let t=0;t<100;t++){const x=2+Math.floor(Math.random()*(MW-4)),y=2+Math.floor(Math.random()*(MH-4));
    if(Math.hypot(x-CX,y-CY)>20&&!W.blocked(x,y,'z')){W.zombies.push(makeZombie(G.day>=4&&Math.random()<.3?'runner':'walker',x*TS+8,y*TS+8,'wander'));break;}}
}
function endNight(){
  G.phase='day';G.clock=6*60;const prevDay=G.day;G.day++;
  for(const z of G.world.zombies)burst(z.x,z.y-8,['#ff9a30','#ffd060','#5a4a3a'],8,40,.8,1);
  G.world.zombies=G.world.zombies.filter(z=>ZT[z.type].mega);G.proj=G.proj.filter(q=>q.sc!==G.world);
  const nc=G.corpses.length;G.corpses=G.corpses.filter(c=>c.keep||c.sc!==G.world);
  const rep=[`守住了第 ${prevDay} 夜，击杀 ${G.nightKills} 只僵尸。`];
  dawnSurvivors(rep);
  const W=G.world;
  if(G.mode!=='story'&&bldCount('radio')){const o=W.addRandom('ruin',10,{v:'drop',w:1,h:1,searched:false});if(o)rep.push('信号塔引来了一个空投箱（小地图金色标记）。');}
  for(const o of [...W.objects]){
    if(o.kind==='plot')o.watered=false;if(o.kind==='bush')o.berries=true;
    if(o.kind==='stump'){o.age=(o.age||0)+1;if(o.age>=3&&!entityOnTile(o.x,o.y)&&!W.cover[o.y*MW+o.x]){W.remove(o);W.place({kind:'tree',x:o.x,y:o.y,t:o.t||'oak',v:rint(0,3),hp:5});}}
  }
  for(let i=0;i<4;i++)W.addRandom('rock',12,{v:rint(0,1),ore:Math.random()<.2,hp:4});
  W.addRandom('ruin',12,{v:'crate',w:1,h:1,searched:false});
  for(const it of Object.values(G.interiors))if(it.kind!=='cabin'&&it.zombies.length<2&&Math.random()<.25)spawnInteriorZombies(it,1);
  G.rain=false;G.bloodMoon=false;G.merchant=null;G.spawnDirs=pickDirs();spawnWanderers();
  AU.mode='day';sfx('dawn');
  if(G.mode==='challenge'&&prevDay>=G.rule.nights&&!G.endless){victory();return;}
  UI.openDawn(rep);
}
function rollEvent(){
  if(G.day<2)return;
  const r=Math.random(),W=G.world;
  if(r<.18){G.rain=true;for(const o of W.objects)if(o.kind==='plot')o.watered=true;UI.banner('下雨了 · 农田自动浇水','#a8d8ff');msg('今天下雨，所有农田都浇透了。','good');}
  else if(r<.36){spawnMerchant();UI.banner('流浪商人来到营地','#e0b0ff');msg('流浪商人在小屋旁摆摊，去看看吧。','good');}
  else if(r<.56){W.addRandom('ruin',14,{v:'drop',w:1,h:1,searched:false});UI.banner('空投补给落地了','#ffe080');msg('空投箱落在了地图上（小地图金色标记）。','good');}
  else if(r<.7&&!G.rule.noRecruit){spawnLostSurvivor();UI.banner('收到求救信号','#fff0a0');msg('有幸存者在野外求救（小地图黄色感叹号）。','good');}
  else if(r<.82&&G.day>=4){G.bloodMoon=true;UI.banner('血月将至','#ff6050');msg('今晚是血月，尸潮数量增加 50%！','bad');}
}
function spawnLostSurvivor(){const W=G.world;for(let t=0;t<300;t++){const x=3+Math.floor(Math.random()*(MW-6)),y=3+Math.floor(Math.random()*(MH-6));if(Math.hypot(x-CX,y-CY)>16&&W.free(x,y)){G.survivors.push(makeSurvivor(x*TS+8,y*TS+10,false));return;}}}
function scaleWalls(f){for(const o of G.world.objects)if(o.kind==='bld'&&BLD[o.type].wall){o.maxHp=Math.round(o.maxHp*f);o.hp=Math.round(o.hp*f);}}

/* ---------- 室内 ---------- */
function interiorFor(o){
  const key=o.kind==='core'?'cabin':o.x+','+o.y;let it=G.interiors[key];
  if(!it){it=new Interior(o.kind==='core'?'cabin':o.v,key,(G.seed^(o.x*7919+o.y*104729))>>>0);it.gen();it.src=o;G.interiors[key]=it;populateInterior(it);}
  it.src=o;return it;
}
function spawnInteriorZombies(it,n){
  const spots=it.floorSpots(4);
  for(let i=0;i<n&&spots.length;i++){const [x,y]=spots.splice(Math.floor(Math.random()*spots.length),1)[0];
    const r=Math.random(),t=G.day>=3&&r<.2?'runner':G.day>=5&&r<.3?'brute':'walker';it.zombies.push(makeZombie(t,x*TS+8,y*TS+10,'indoor',it));}
}
function populateInterior(it){
  if(it.kind==='cabin')return;
  const base={house:[1,3],market:[3,5],clinic:[2,4]}[it.kind];spawnInteriorZombies(it,rint(base[0],base[1])+Math.floor(G.day/5));
  if(G.mode==='story'&&it.key===G.world.storyClinic&&!G.story.flags.part){const s=it.floorSpots(3).filter(([x,y])=>x>8);const [x,y]=s.length?s[0]:[10,8];it.put('radiopart',x,y,{special:'radio'});}
  if(G.mode==='story'&&it.key===G.world.storyMarket&&!G.story.flags.doctor){
    const d=makeSurvivor((it.w-3)*TS+8,3*TS+12,false);Object.assign(d,{name:'林医生',trait:'medic',look:DOCTOR_LOOK,quote:'谢天谢地……我被困在这里三天了。我是医生，带我走吧。',special:'doctor',inf:null});
    d.sc=it;G.survivors.push(d);spawnInteriorZombies(it,2);
  } else if(!G.rule.noRecruit&&Math.random()<(it.kind==='house'?.22:.12)){const s=it.floorSpots(5);if(s.length){const [x,y]=s[Math.floor(Math.random()*s.length)];const sv=makeSurvivor(x*TS+8,y*TS+10,false);sv.sc=it;G.survivors.push(sv);}}
}
function enterInterior(o){
  const it=interiorFor(o);P.sc=it;P.x=it.spawn.x;P.y=it.spawn.y;P.dir=1;P.fish=null;P.chan=null;
  if(UI.buildMode)UI.setBuild(false);UI._snap=true;sfx('door');UI.banner(it.name,'#fff2c0');
  if(it.zombies.length)msg(`里面有动静……小心，${it.name}里还有僵尸。`,'warn');
}
function exitInterior(){
  const it=P.sc,o=it.src;P.sc=G.world;
  if(o.kind==='core'){const d=doorPos();P.x=d.x;P.y=d.y+2;}else{P.x=(o.x+o.w/2)*TS;P.y=(o.y+o.h)*TS+10;}
  P.dir=0;UI._snap=true;sfx('door');
  if(o.kind==='ruin'&&!o.searched&&it.lootLeft()===0){o.searched=true;G.world.mapDirty=true;}
}

/* ---------- 玩家 ---------- */
const DIRV=[[0,1],[0,-1],[-1,0],[1,0]];
function updatePlayer(dt){
  if(P.hitT>0)P.hitT-=dt;
  if(P.down){P.downT-=dt;if(P.downT<=0){P.down=false;P.sc=G.world;const d=doorPos();P.x=d.x;P.y=d.y;P.hp=Math.round(P.maxHp*.5);P.inv=2;UI._snap=true;msg('你在小屋里醒了过来。');}return;}
  if(P.inv>0)P.inv-=dt;P.cd-=dt;P.slingCd-=dt;
  let mx=0,my=0;
  if(K.a||K.arrowleft)mx--;if(K.d||K.arrowright)mx++;if(K.w||K.arrowup)my--;if(K.s||K.arrowdown)my++;
  const moving=mx||my;
  if(P.fish&&P.fish.ph!=='game'&&moving)P.fish=null;
  if(UI.loot&&moving)closeLoot();
  const inC=inCamp();if(inC&&P.wasOut){bagUnload('camp');}P.wasOut=!inC&&scOf(P)===G.world;
  if(P.chan&&moving){P.chan=null;msg('搜刮被打断了。');}
  if(moving&&!(P.fish&&P.fish.ph==='game')){
    const l=Math.hypot(mx,my),sp=82*G.mods.speed*(P.wound?.85:1)*dt;moveEnt(P,mx/l*sp,my/l*sp,'p');setDirAnim(P,mx,my,dt);
    P.stepT-=dt;if(P.stepT<=0){P.stepT=.3/G.mods.speed;const sc=scOf(P),g=sc.ground(Math.floor(P.x/TS),Math.floor(P.y/TS));sfx(sc.isInt?'stepWood':g===DI?'stepDirt':'stepGrass');}
  } else if(!P.swing)P.fr=0;
  const sc=scOf(P);
  if(sc.isInt&&sc.ground(Math.floor(P.x/TS),Math.floor((P.y+3)/TS))===DR){exitInterior();return;}
  if(P.swing){P.swing.t+=dt;if(P.swing.t>=P.swing.T)P.swing=null;}
  if(P.chan){P.chan.t+=dt;if(P.chan.t>=P.chan.T){const o=P.chan.obj;P.chan=null;if(scOf(P).objects.has(o)){if(o.kind==='furn')lootFurn(o);else lootRuin(o);}}}
  if(P.fish)updateFishing(dt);
  else if(!UI.buildMode&&!UI.loot&&(M.down||K[' ']))tryAction(M.down);
  if(M.rdown&&!UI.buildMode)shootSling();
  const cap=P.wound?Math.round(P.maxHp*.6):P.maxHp;
  if(G.phase==='day'&&G.time-P.lastHurt>5&&P.hp<cap){P.regenT+=dt;if(P.regenT>2){P.regenT=0;P.hp++;}}
}
function playerHurt(d,src){
  if(P.down||P.inv>0)return;if(UI.loot&&UI.loot.mode!=='wire'){closeLoot();UI.toast('被打断了！');}P.hp-=d;P.lastHurt=G.time;P.hitT=.15;sfx('hurt');shake(2.5);UI.hurtFlash=.35;
  if(!P.wound&&P.hp<P.maxHp*.5&&Math.random()<.3){P.wound=newWound();msg('你受伤了！伤口里扎进了碎片，要去医院处理，不然血回不满。','bad');}
  if(P.hp<=0){P.hp=0;P.down=true;P.downT=8;P.fish=null;P.chan=null;const lost=Math.floor(G.res.food*.3);G.res.food-=lost;
    const bagN=G.bag.items.length;if(bagN)dropPile(P.x,P.y,G.bag.items.splice(0),scOf(P));
    msg(`你被打倒了！8 秒后在小屋醒来${lost?`，丢失了 ${lost} 份食物`:''}${bagN?'。背包掉在了倒下的地方':''}。`,'bad');}
}
function newWound(){return {shards:rint(1,3),dirt:rint(4,6),stitch:rint(5,7)};}
function nearestInteract(wx,wy,rad){
  const W=scOf(P),tx0=Math.floor((wx-rad)/TS),tx1=Math.floor((wx+rad)/TS),ty0=Math.floor((wy-rad)/TS),ty1=Math.floor((wy+rad)/TS);let best=null,bd=1e9;
  for(let y=ty0;y<=ty1;y++)for(let x=tx0;x<=tx1;x++){const o=W.at(x,y);if(!o||o.kind==='stump'||(o.kind==='bld'&&!BLD_PANEL[o.type]))continue;if(o.kind==='furn'&&!o.loot&&!o.special&&!((o.t==='bed'||o.t==='chest')&&W.kind==='cabin'))continue;
    const d=rectDist(wx,wy,o.x*TS,o.y*TS,o.w*TS,o.h*TS);if(d<bd){bd=d;best=o;}}
  return best;
}
function npcAt(wx,wy,rad){
  const sc=scOf(P);let best=null,bd=rad;
  for(const s of G.survivors){if(s.recruited||s.away||scOf(s)!==sc)continue;const d=Math.hypot(s.x-wx,s.y-8-wy);if(d<bd){bd=d;best=s;}}
  if(G.merchant&&sc===G.world){const d=Math.hypot(G.merchant.x-wx,G.merchant.y-8-wy);if(d<bd)best=G.merchant;}
  return best;
}
const BLD_PANEL={workshop:1,hospital:1,lumber:1,fishery:1,dorm:1,radio:1};
function zombieNearPt(x,y,r){let f=false;zombiesNear(x,y,r,z=>{if(!z.dead)f=true;},scOf(P));return f;}
function talkTo(s){
  if(s===G.merchant){UI.openMerchant();return;}
  if(s.special==='pilot'){
    if(!flag('pilot')){storyFlag('pilot');s.follow=true;msg('陈机长：我跟着你走……你走慢点。','good');}
    else{s.follow=!s.follow;msg(s.follow?'陈机长：走吧，我跟着你。':'陈机长：我在这儿等你。');}
    return;}
  UI.openRecruit(s);
}
function tryAction(fromMouse){
  if(P.cd>0||P.chan||P.down||UI.loot)return;
  const W=scOf(P);let wx,wy;
  if(fromMouse){wx=M.wx;wy=M.wy;}else{const v=DIRV[P.dir];wx=P.x+v[0]*13;wy=P.y-3+v[1]*13;}
  const tool=hbTool();
  if(tool==='med'||tool==='food'){useConsumable(tool);return;}
  if(tool==='ranged'&&fromMouse){shootSling();return;}
  const npc=npcAt(wx,wy,fromMouse?12:20);
  if(npc&&dist(P,npc)<40){P.cd=.4;M.down=false;K[' ']=false;talkTo(npc);return;}
  const lt=lootableAt(wx,wy,fromMouse?11:16);
  if(lt&&Math.hypot(lt.x-P.x,lt.y-P.y)<34){P.cd=.4;M.down=false;K[' ']=false;
    if(zombieNearPt(P.x,P.y,44)&&!lt.fake){UI.toast('附近有僵尸，没法安心搜');return;}openLootable(lt);return;}
  const tx=Math.floor(wx/TS),ty=Math.floor(wy/TS);let o=W.at(tx,ty);
  if(!fromMouse&&(!o||o.kind==='stump'||(o.kind==='bld'&&!BLD_PANEL[o.type])))o=nearestInteract(wx,wy,10);
  if(o&&o.kind!=='stump'&&objDist(P,o)<(o.kind==='core'||o.kind==='bld'||o.kind==='ruin'?28:22)){if(useObject(o,tool))return;}
  if(!W.isInt){
    let water=null;
    if(fromMouse&&W.ground(tx,ty)===WA&&Math.hypot(tx*TS+8-P.x,ty*TS+8-P.y)<3.4*TS)water=[tx,ty];
    if(!fromMouse){for(let r=1;r<=3;r++){const v=DIRV[P.dir],x=Math.floor((P.x+v[0]*r*TS)/TS),y=Math.floor((P.y-4+v[1]*r*TS)/TS);if(W.ground(x,y)===WA){water=[x,y];break;}if(W.blocked(x,y,'p'))break;}}
    if(water){if(needTool('rod'))startFishing(water[0],water[1]);return;}
    if(tool==='hoe'&&!zombieNearPt(wx,wy,16)){tillAt(tx,ty);return;}
  }
  const a=fromMouse?Math.atan2(wy-(P.y-6),wx-P.x):Math.atan2(DIRV[P.dir][1],DIRV[P.dir][0]);
  if(tool!=='weapon'){
    if(G.autoTool!==false)setHB(0);
    else if(tool==='axe'||tool==='pick'){melee(a,.6,tool==='axe'?(G.weapon==='fireaxe'?'faxe':'axe'):'pick');return;}
    else{P.cd=.35;UI.toast(`${HB_NAME[tool]}：${HB_TIP[tool]}`);return;}
  }
  melee(a);
}
function faceAngle(a){const c=Math.cos(a),s=Math.sin(a);P.dir=Math.abs(c)>Math.abs(s)?(c<0?2:3):(s<0?1:0);}
function stopClick(){M.down=false;K[' ']=false;}
function useObject(o,tool){
  const cx=o.x*TS+o.w*8,cy=o.y*TS+o.h*8;faceAngle(Math.atan2(cy-P.y,cx-P.x));
  const chopMul=G.mods.chop*(WEAPONS[G.weapon].chop||1);
  switch(o.kind){
    case 'tree':
      if(!needTool('axe'))return true;
      P.cd=.42/chopMul;P.swing={t:0,T:.25,a:Math.atan2(cy-P.y,cx-P.x),tool:G.weapon==='fireaxe'?'faxe':'axe'};o.hp--;o.shake=.25;sfx('chop');
      burst(cx,cy-6,['#8f5c2f','#c99a5e','#4c9236'],5,50,.5,1);if(o.hp<=0)fellTree(o,P);return true;
    case 'rock':
      if(!needTool('pick'))return true;
      P.cd=.45/chopMul;P.swing={t:0,T:.25,a:Math.atan2(cy-P.y,cx-P.x),tool:'pick'};o.hp--;o.shake=.2;sfx('mine');
      burst(cx,cy-2,['#b3ada2','#dcd8cf','#8b857a'],5,55,.45,1);if(o.hp<=0)breakRock(o,P);return true;
    case 'bush':P.cd=.35;if(o.berries){o.berries=false;gain({food:rint(1,2)},cx,cy-12);sfx('harvest');}else msg('浆果还没长出来，明天再来。');return true;
    case 'ruin':
      if(o.v==='house'||o.v==='market'||o.v==='clinic'){P.cd=.4;stopClick();enterInterior(o);return true;}
      P.cd=.45;stopClick();
      if(o.v==='wreck'){useWreck(o);return true;}
      if(o.searched&&(!o.cont||!o.cont.items.length)){msg('这里已经搜过了。');return true;}
      if(zombieNearPt(P.x,P.y,44)){UI.toast('附近有僵尸，没法安心搜');return true;}
      openLootable(o);return true;
    case 'furn':
      if(o.t==='bed'&&scOf(P).kind==='cabin'){P.cd=.5;stopClick();if(G.phase==='day')UI.openSleep();else msg('外面还在打，不能睡！','warn');return true;}
      if(o.t==='chest'&&scOf(P).kind==='cabin'){P.cd=.4;stopClick();openStash();return true;}
      if(!o.loot&&!o.special)return false;
      P.cd=.45;stopClick();
      if(o.searched&&(!o.cont||!o.cont.items.length)){msg('这里已经搜过了。');return true;}
      if(zombieNearPt(P.x,P.y,40)){UI.toast('附近有僵尸，没法安心搜');return true;}
      openLootable(o);return true;
    case 'plot':return usePlot(o,P,true);
    case 'core':P.cd=.5;stopClick();enterInterior(o);return true;
    case 'bld':
      if(!BLD_PANEL[o.type])return false;P.cd=.5;stopClick();UI.openBuilding(o);return true;
  }
  return false;
}
/* ---------- 工具栏 ---------- */
function hbTool(){return HOTBAR[G.hb||0];}
function setHB(i){if(G.hb===i)return;G.hb=i;if(UI.hbRefresh)UI.hbRefresh();}
function needTool(t){
  if(hbTool()===t)return true;
  if(G.autoTool!==false){setHB(HOTBAR.indexOf(t));return true;}
  const i=HOTBAR.indexOf(t);P.cd=.35;UI.toast(`要用${HB_NAME[t]}（按 ${(i+1)%10}）`);return false;
}
function useConsumable(t){
  P.cd=.6;stopClick();const cap=P.wound?Math.round(P.maxHp*.6):P.maxHp;
  if(t==='med'){if(have('med')<1){UI.toast('没有药品了');return;}if(P.hp>=cap){UI.toast(P.wound?'伤口没处理，血回不满，去医院吧':'现在不需要吃药');return;}
    pay({med:1});const h=Math.min(cap,P.hp+35)-P.hp;P.hp+=h;sfx('pills');addText(P.x,P.y-30,'+'+Math.round(h),'#7ef07e');}
  else{if(have('food')<1){UI.toast('没有食物了');return;}if(P.hp>=cap){UI.toast('现在不饿');return;}
    pay({food:1});const h=Math.min(cap,P.hp+12)-P.hp;P.hp+=h;sfx('eat');addText(P.x,P.y-30,'+'+Math.round(h),'#7ef07e');}
}
function tillAt(tx,ty){
  P.cd=.42;const cx=tx*TS+8,cy=ty*TS+8;
  if(Math.hypot(cx-P.x,cy-P.y)>2.4*TS){UI.toast('离得太远了，走近一点');return;}
  const err=canPlace('plot',tx,ty);if(err){UI.toast(err==='这里已经有东西了'?'这里没法开垦':err);return;}
  const a=Math.atan2(cy-P.y,cx-P.x);faceAngle(a);P.swing={t:0,T:.3,a,tool:'hoe'};
  G.world.place({kind:'plot',x:tx,y:ty,watered:G.rain,crop:null});G.world.mapDirty=true;sfx('till');burst(cx,cy+2,['#8a5a2a','#b8894a','#6e4423'],8,40,.5,1);
}
function usePlot(o,who,isPlayer){
  const cx=o.x*TS+8,cy=o.y*TS+8;if(isPlayer)P.cd=.35;
  if(o.crop&&o.crop.g>=1){const n=2+G.mods.cropBonus+(Math.random()<.5?1:0);(isPlayer?gain:give)({food:n,seed:1+(Math.random()<.35?1:0)},cx,cy-10,!isPlayer);o.crop=null;if(isPlayer)sfx('harvest');burst(cx,cy,['#a8dc5e','#f2e6ee'],6,40,.5,1);return true;}
  if(o.crop&&!o.watered){if(isPlayer&&!needTool('can'))return true;o.watered=true;if(isPlayer){sfx('water');P.swing={t:0,T:.3,a:Math.atan2(cy-P.y,cx-P.x),tool:'can'};}burst(cx,cy-2,['#8fc8ff','#d8f0ff'],8,30,.5,1,80);return true;}
  if(!o.crop){if(isPlayer&&!needTool('seed'))return true;if(have('seed')>0){pay({seed:1});o.crop={g:0};if(isPlayer)sfx('plant');if(G.rain)o.watered=true;return true;}if(isPlayer)msg('没有种子了：搜刮、远征或收获作物都能得到种子。');return true;}
  if(isPlayer)msg('作物正在生长……');return true;
}
function fellTree(o,who){
  const W=G.world,cx=o.x*TS+8,cy=o.y*TS+8;W.remove(o);W.place({kind:'stump',x:o.x,y:o.y,t:o.t,age:0});
  const n=Math.round((who===P?rint(3,5):rint(2,3))*G.D.res);
  if(who===P){gain({wood:n,seed:Math.random()<.12?1:0},cx,cy-20);G.obj.trees++;}else who.carry=(who.carry||0)+n;
  burst(cx,cy-20,['#4c9236','#72b843','#2d6630'],14,70,.8,2);sfx('treefall');
}
function breakRock(o,who){
  const W=G.world,cx=o.x*TS+8,cy=o.y*TS+8;W.remove(o);
  const L={stone:Math.round(rint(2,4)*G.D.res*(o.v?1.5:1))};if(o.ore)L.scrap=rint(1,3);
  if(who&&who!==P){who.carry=(who.carry||0);who.carryStone=(who.carryStone||0)+L.stone;if(L.scrap)G.res.scrap+=L.scrap;}else{gain(L,cx,cy-12);sfx('break');}
}
const LOOT={
  shelf:[['scrap',1,2],['seed',0,2],['med',0,1,.3]],fridge:[['food',2,4]],counter:[['food',1,2],['seed',0,1]],wardrobe:[['scrap',1,2],['plank',1,2],['med',0,1,.3]],
  desk:[['scrap',1,3],['med',0,1,.35]],medcab:[['med',2,4]],register:[['scrap',3,5]],freezer:[['food',3,5]],shelfL:[['food',1,3],['seed',1,2]],
};
function lootFurn(o){
  o.searched=true;G.stats.searched++;G.obj.search++;
  if(o.special==='radio'){storyFlag('part');addText(o.x*TS+8,o.y*TS,'找到了无线电零件！','#9fe0ff',true);sfx('catch');return;}
  const m=G.mods.loot*G.D.res,L={};
  for(const [k,a,b,ch] of LOOT[o.loot]||[]){if(ch&&Math.random()>ch)continue;const n=Math.round(rint(a,b)*m);if(n>0)L[k]=(L[k]||0)+n;}
  if(Object.keys(L).length)give(L,o.x*TS+o.w*8,o.y*TS);else{addText(o.x*TS+8,o.y*TS,'空的','#c8c0b0');sfx('click');}
  if(Math.random()<.08&&!P.wound){P.wound=newWound();P.hp=Math.max(1,P.hp-8);msg('翻找时被碎玻璃划伤了手！去医院处理伤口。','bad');sfx('hurt');}
}
function lootRuin(o){
  const m=G.mods.loot*G.D.res,L={};const add=(k,a,b)=>{const n=Math.round(rint(a,b)*m);if(n>0)L[k]=(L[k]||0)+n;};
  if(o.v==='car'){add('scrap',3,6);if(Math.random()<.5)add('food',1,2);if(Math.random()<.2)add('med',1,1);}
  else if(o.v==='crate'){add('food',1,3);add(Math.random()<.5?'seed':'stone',1,3);if(Math.random()<.3)add('plank',1,3);}
  else {add('food',4,7);add('scrap',3,6);add('wood',4,8);add('plank',2,4);add('stone',3,6);add('seed',2,4);add('med',1,2);}
  o.searched=true;G.stats.searched++;G.obj.search++;G.world.mapDirty=true;
  give(L,o.x*TS+o.w*8,o.y*TS);
  if(o.v==='car'&&Math.random()<.15&&!G.rule.noRecruit){const s=makeSurvivor(o.x*TS+8,(o.y+o.h)*TS+10,false);G.survivors.push(s);msg(`车里躲着一个幸存者：${s.name}！`,'good');}
}
function melee(a,mul,spr){
  const wp=WEAPONS[G.weapon];P.cd=.36;P.swing={t:0,T:.2,a,tool:spr||wp.spr};faceAngle(a);sfx('swing');
  const hx=P.x,hy=P.y-6,dmg=wp.dmg*G.mods.pDmg*(mul||1);
  zombiesNear(hx,hy,32,z=>{const zx=z.x-hx,zy=z.y-6-hy,d=Math.hypot(zx,zy);if(d>24+z.sr)return;
    let da=Math.atan2(zy,zx)-a;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)>1.15&&d>8)return;
    hurtZombie(z,dmg);const k=z.type==='boss'?1:z.sr>6?3:7;moveEnt(z,zx/(d||1)*k,zy/(d||1)*k,'z');},scOf(P));
}
function shootSling(){
  if(P.slingCd>0||P.down||P.fish)return;const rw=RANGED[G.ranged];
  if(have('stone')<1){if(P.slingCd>-1)msg('没有石头当弹药了。');P.slingCd=1;return;}
  P.slingCd=rw.cd;if(Math.random()>=G.mods.slingFree)pay({stone:1});
  const a=Math.atan2(M.wy-(P.y-8),M.wx-P.x);faceAngle(a);P.swing={t:0,T:.18,a,tool:G.ranged==='crossbow'?'bow':'sling'};
  G.proj.push({k:G.ranged==='crossbow'?'bolt':'stone',x:P.x,y:P.y-8,vx:Math.cos(a)*rw.spd,vy:Math.sin(a)*rw.spd,dmg:rw.dmg*G.mods.slingDmg,life:.7,sc:scOf(P)});sfx(G.ranged==='crossbow'?'shoot':'sling');
}
/* 钓鱼（v1.1 降低难度） */
function startFishing(tx,ty){
  if(P.fish)return;P.cd=.3;const a=Math.atan2(ty*TS+8-P.y,tx*TS+8-P.x);faceAngle(a);
  P.fish={ph:'cast',t:0,bx:tx*TS+8,by:ty*TS+9,wait:rnd(1.2,3.4)};P.swing={t:0,T:.35,a,tool:'rod'};sfx('cast');M.down=false;K[' ']=false;
}
function fishHold(){return M.down||K[' '];}
function fishClick(){
  const f=P.fish;if(!f)return;
  if(f.ph==='bite'){let tot=0;for(const x of FISH)tot+=x.w;let r=Math.random()*tot,ft=FISH[0];for(const x of FISH){r-=x.w;if(r<=0){ft=x;break;}}
    Object.assign(f,{ph:'game',t:0,fish:ft,bar:.3,bv:0,fp:.45,ft:.5,ftT:0,prog:.35,size:.38*(1+G.mods.fishBar),reelT:0});sfx('reel');}
  else if(f.ph==='wait'||f.ph==='cast'){P.fish=null;msg('收起了鱼竿。');}
}
function updateFishing(dt){
  const f=P.fish;f.t+=dt;
  if(f.ph==='cast'&&f.t>.4){f.ph='wait';f.t=0;sfx('plop');burst(f.bx,f.by,['#d8f0ff','#8fc8ff'],8,40,.5,1,120);}
  else if(f.ph==='wait'){if(Math.random()<dt*.6)burst(f.bx+rnd(-3,3),f.by,['#d8f0ff'],1,10,.4,1,0);if(f.t>f.wait){f.ph='bite';f.t=0;sfx('bite');burst(f.bx,f.by,['#d8f0ff','#8fc8ff'],6,30,.4,1,100);}}
  else if(f.ph==='bite'&&f.t>1.6){P.fish=null;sfx('fail');msg('鱼跑掉了……下次看到「！」立刻点击。');}
  else if(f.ph==='game'){
    const hold=fishHold(),d=f.fish.diff;
    f.bv+=(hold?2.4:-2.1)*dt;f.bv=Math.max(-1.3,Math.min(1.3,f.bv));f.bar+=f.bv*dt;
    if(f.bar<0){f.bar=0;f.bv*=-.3;}if(f.bar>1-f.size){f.bar=1-f.size;f.bv*=-.3;}
    f.ftT-=dt;if(f.ftT<=0){f.ft=Math.random()*.9+.05;f.ftT=rnd(.5,1.6)*(1.2-d);}
    f.fp+=(f.ft-f.fp)*Math.min(1,dt*(.8+d*3.2))+Math.sin(f.t*(2+d*6))*dt*d*.4;f.fp=Math.max(0,Math.min(1,f.fp));
    const inside=f.fp>=f.bar-.03&&f.fp<=f.bar+f.size+.03;f.prog+=(inside?.4:-.15)*dt;
    f.reelT-=dt;if(inside&&f.reelT<=0){f.reelT=.12;sfx('reel');}
    if(f.prog>=1){const food=Math.max(1,Math.round((f.fish.food+G.mods.fishBonus)*(G.rule.fish||1)));const L={food};if(f.fish.scrap)L.scrap=f.fish.scrap;gain(L,P.x,P.y-24,false,{food:'fish'});
      addText(P.x,P.y-36,`钓到了${f.fish.name}！`,'#9fe0ff',true);sfx('catch');sfx('flop');G.stats.fish++;f.ph='done';f.t=0;burst(f.bx,f.by,['#d8f0ff','#5aa0d8'],10,50,.5,1,150);}
    else if(f.prog<=0){sfx('fail');msg(`${f.fish.name}挣脱了鱼钩……`);P.fish=null;}
  }
  else if(f.ph==='done'&&f.t>.5)P.fish=null;
}

/* ---------- 作物 ---------- */
function updateCrops(dt){if(G.phase!=='day')return;const k=dt/(dayLen()*1.25)*G.mods.crop*(G.rule.crop||1);for(const o of G.world.objects)if(o.kind==='plot'&&o.crop&&o.watered&&o.crop.g<1)o.crop.g=Math.min(1,o.crop.g+k);}
function cropStage(c){return c.g>=1?3:c.g>=.55?2:c.g>=.2?1:0;}

/* ---------- 建造（含不重叠检查） ---------- */
function entityOnRect(x0,y0,w,h){
  const X0=x0*TS,Y0=y0*TS,X1=(x0+w)*TS,Y1=(y0+h)*TS,hit=e=>e.x+e.r>X0&&e.x-e.r<X1&&e.y+e.r>Y0&&e.y-e.r<Y1;
  if(scOf(P)===G.world&&hit(P))return true;for(const s of G.survivors)if(!s.away&&!s.inside&&scOf(s)===G.world&&hit(s))return true;
  for(const z of G.world.zombies)if(hit(z))return true;if(G.merchant&&hit(G.merchant))return true;return false;
}
function entityOnTile(tx,ty){return entityOnRect(tx,ty,1,1);}
const SMALL_BLD=t=>{const b=BLD[t];return t==='plot'||b.wall||t==='torch'||!b.oh;};
function nearWater(x0,y0,w,h,r){for(let y=y0-r;y<y0+h+r;y++)for(let x=x0-r;x<x0+w+r;x++)if(G.world.ground(x,y)===WA&&G.world.inb(x,y))return true;return false;}
function placeRect(type,tx,ty){const b=BLD[type],w=b.w||1,h=b.h||1;return {x:tx-((w-1)>>1),y:ty-(h-1),w,h};}
function canPlace(type,tx,ty){
  const W=G.world,b=BLD[type],r=placeRect(type,tx,ty);
  if(scOf(P)!==W)return '只能在室外建造';
  if(Math.hypot(r.x+r.w/2-CX-.5,r.y+r.h/2-CY)>BUILD_R)return '离小屋太远了';
  const small=SMALL_BLD(type);
  for(let j=0;j<r.h;j++)for(let i=0;i<r.w;i++){const x=r.x+i,y=r.y+j;if(!W.inb(x,y))return '超出地图';if(W.ground(x,y)===WA)return '不能建在水上';if(W.at(x,y))return '这里已经有东西了';
    if(!small&&W.cover[y*MW+x])return '会和后面的建筑或树重叠';}
  if(!small)for(let j=1;j<=(b.oh||0);j++)for(let i=0;i<r.w;i++){const x=r.x+i,y=r.y-j;if(!W.inb(x,y))continue;const o=W.at(x,y);
    if(o&&(o.kind==='core'||o.kind==='ruin'||(o.kind==='bld'&&!SMALL_BLD(o.type))))return '屋顶会盖住后面的建筑';if(W.cover[y*MW+x])return '会和旁边的建筑重叠';}
  if(b.solid&&entityOnRect(r.x,r.y,r.w,r.h))return '有人挡着';
  if(b.water&&!nearWater(r.x,r.y,r.w,r.h,3))return '渔夫房要建在水边 3 格内';
  if(type==='radio'&&bldCount('radio'))return '已经有一座信号塔了';
  if(!afford(costOf(type)))return '材料不够';
  return null;
}
function placeBuilding(type,tx,ty){
  const err=canPlace(type,tx,ty);if(err)return err;
  const W=G.world,r=placeRect(type,tx,ty);pay(costOf(type));
  if(type==='plot')W.place({kind:'plot',x:r.x,y:r.y,watered:G.rain,crop:null});
  else{const hp=Math.round(BLD[type].hp*(BLD[type].wall?G.mods.wallHp:1));W.place({kind:'bld',type,x:r.x,y:r.y,w:r.w,h:r.h,hp,maxHp:hp,cd:0,ang:-Math.PI/2});G.stats.built++;
    if(type.startsWith('tower'))G.obj.tower++;if(type==='radio')storyFlag('radio');}
  sfx(r.w>1?'construct':'build');burst((r.x+r.w/2)*TS,(r.y+r.h)*TS-4,['#c99a5e','#8b857a','#e8d8b0'],8+r.w*6,40,.5,1);
  return null;
}
function repairCost(o){
  const f=1-o.hp/o.maxHp;if(o.kind==='core')return {wood:Math.max(1,Math.ceil(16*f)),stone:Math.max(1,Math.ceil(8*f))};
  const c=costOf(o.type),r={};for(const k in c)r[k]=Math.max(1,Math.ceil(c[k]*.6*f));return r;
}
function repairObj(o){
  if(!o||(o.kind!=='bld'&&o.kind!=='core'))return '这里没有可修理的建筑';if(o.hp>=o.maxHp)return '它完好无损';
  const c=repairCost(o);if(!afford(c))return '材料不够';pay(c);o.hp=o.maxHp;sfx('build');burst(o.x*TS+8,o.y*TS+8,['#e8d8b0','#c99a5e'],8,30,.5,1);G.world.flowDirty=true;return null;
}
function removeObj(o){
  if(!o||(o.kind!=='bld'&&o.kind!=='plot'))return '这里没有可拆除的建筑';
  if(o.kind==='bld'){const c=costOf(o.type),r={};for(const k in c)r[k]=Math.floor(c[k]*.5*o.hp/o.maxHp);give(r,o.x*TS+8,o.y*TS);}
  G.world.remove(o);sfx('break');burst(o.x*TS+8,o.y*TS+10,['#c99a5e','#8b857a'],8,40,.5,1);checkJobs();return null;
}

/* ---------- 建筑行为 ---------- */
function updateBuildings(dt){
  const m=G.mods;
  for(const o of G.world.objects){
    if(o.shake>0)o.shake-=dt;if(o.hitT>0)o.hitT-=dt;if(o.kind!=='bld')continue;
    const tp=o.type;
    if(tp==='tower_arrow'||tp==='tower_cannon'||tp==='tower_ballista'){
      o.cd-=dt*m.towerRate;if(o.cd>0)continue;
      const def=BLD[tp],cx=o.x*TS+8,cy=o.y*TS+8;let best=null,bv=Infinity;
      zombiesNear(cx,cy,def.range*TS,z=>{if(z.fd<bv){bv=z.fd;best=z;}});
      if(!best){o.cd=.2;continue;}
      o.ang=Math.atan2(best.y-6-(cy-12),best.x-cx);
      if(tp==='tower_arrow'){fireArrow(cx,cy-12,best,def.dmg*m.arrowDmg,m.burn);
        if(m.multi){const others=[];zombiesNear(cx,cy,def.range*TS,z=>{if(z!==best)others.push(z);});for(let i=0;i<m.multi;i++){const t=others.length?others.splice(Math.floor(Math.random()*others.length),1)[0]:best;fireArrow(cx,cy-12,t,def.dmg*m.arrowDmg,m.burn,i+1);}}
        if(onScreen(cx,cy))sfx('shoot');}
      else if(tp==='tower_ballista'){const t=Math.hypot(best.x-cx,best.y-6-cy)/360,a=Math.atan2(best.y-6+best.vy*t-(cy-12),best.x+best.vx*t-cx);
        G.proj.push({k:'bolt',x:cx,y:cy-12,vx:Math.cos(a)*360,vy:Math.sin(a)*360,dmg:def.dmg*m.arrowDmg,life:def.range*TS/360+.1,pierce:4,hit:new Set(),sc:G.world});if(onScreen(cx,cy))sfx('ballista');}
      else{G.proj.push({k:'shell',sx:cx,sy:cy-14,tx:best.x+best.vx*.6,ty:best.y+best.vy*.6,t:0,T:Math.max(.45,Math.hypot(best.x-cx,best.y-cy)/150),dmg:def.dmg*m.cannonDmg,aoe:def.aoe*m.aoe,sc:G.world});if(onScreen(cx,cy))sfx('cannon');}
      o.cd=def.cd;
    } else if(tp==='spikes'||tp==='wire'){
      o.cd-=dt;if(o.cd>0)continue;o.cd=tp==='spikes'?BLD.spikes.cd:.5;let hit=false;
      zombiesNear(o.x*TS+8,o.y*TS+8,11,z=>{if(tp==='wire'){z.slow=.6;hurtZombie(z,3,null,true);hit=true;}else if(z.type!=='boss'||Math.random()<.5){hurtZombie(z,BLD.spikes.dmg*m.spike,null,true);hit=true;}});
      if(hit){o.hp-=tp==='wire'?2:(m.spike>1?2.5:4);if(o.hp<=0)destroyObj(o);}
    }
  }
}
function fireArrow(x,y,z,dmg,burn,spread,sc){
  const t=Math.hypot(z.x-x,z.y-6-y)/300,tx=z.x+z.vx*t,ty=z.y-6+z.vy*t;let a=Math.atan2(ty-y,tx-x);if(spread)a+=(spread%2?1:-1)*.06*Math.ceil(spread/2);
  G.proj.push({k:'arrow',x,y,vx:Math.cos(a)*300,vy:Math.sin(a)*300,dmg,burn,life:Math.min(1.2,t*1.6+.1),sc:sc||G.world});
}
function damageObj(o,d){
  o.hp-=d;o.hitT=.15;
  if(o.kind==='core'&&(!G.coreWarnT||G.time-G.coreWarnT>12)){G.coreWarnT=G.time;msg('僵尸在攻击小屋！','bad');sfx('alarm');}
  if(o.hp<=0)destroyObj(o);
}
function destroyObj(o){
  if(o.kind==='core'){o.hp=0;gameOver();return;}
  const W=G.world;if(!W.objects.has(o))return;W.remove(o);
  burst((o.x+o.w/2)*TS,o.y*TS+6,['#8b5a2b','#c99a5e','#8b857a','#5e3a1a'],14+o.w*8,70,.8,2);sfx('break');
  if(o.kind==='bld'&&!['spikes','torch','wire'].includes(o.type))msg(`${BLD[o.type].name}被摧毁了！`,'bad');checkJobs();
}

/* ---------- 僵尸 ---------- */
function hurtZombie(z,d,src,quiet){
  if(z.dead)return;z.hp-=d;z.hitT=.1;
  if(!quiet){FXS=scOf(z);addText(z.x+rnd(-3,3),z.y-z.sr*2-12,Math.round(d)+'',d>=25?'#ffd040':'#ffffff');if(onScreen(z.x,z.y,scOf(z)))sfx('hit');}
  const f=FXS;FXS=scOf(z);burst(z.x,z.y-8,['#5a7a3a','#7a1f1f'],3,40,.4,1);FXS=f;
  if(z.hp<=0)killZombie(z);
}
function killZombie(z){
  z.dead=true;G.stats.kills++;G.nightKills++;const f=FXS;FXS=scOf(z);
  if(onScreen(z.x,z.y,scOf(z)))sfx('zdie');burst(z.x,z.y-6,['#5a7a3a','#7a1f1f','#3a2a20',z.look.shirt],12,60,.7,2);
  if(ZT[z.type].boom)explodeBloater(z);
  if(G.mods.leech&&!P.down)P.hp=Math.min(P.maxHp,P.hp+G.mods.leech);
  addCorpse(z);
  if(z.type==='boss'){msg('尸王倒下了！搜搜它的尸体。','good');shake(5);}
  if(z.type==='pilot'){storyFlag('pilotDead');msg('变异机长倒下了……搜搜他的遗体。','good');UI.banner('变异机长倒下了','#ffe080');shake(7);sfx('roar');}
  FXS=f;
}
function explodeBloater(z){
  const sc=scOf(z),R=30;burst(z.x,z.y-8,['#9be04a','#6aa82a','#c8f070','#5a7a3a'],26,110,.8,2,60);if(onScreen(z.x,z.y,sc)){sfx('splat');shake(2);}
  G.flash.push({x:z.x,y:z.y,r:40,life:.25,sc});
  if(scOf(P)===sc&&!P.down&&dist(P,z)<R)playerHurt(25,z);
  for(const s of G.survivors)if(scOf(s)===sc&&!s.away&&dist(s,z)<R)survivorHurt(s,20,z);
  if(sc===G.world){const tx=Math.floor(z.x/TS),ty=Math.floor(z.y/TS),hit=new Set();for(let y=ty-2;y<=ty+2;y++)for(let x=tx-2;x<=tx+2;x++){const o=sc.at(x,y);if(o&&(o.kind==='bld'||o.kind==='core')&&!hit.has(o)&&objDist(z,o)<R){hit.add(o);damageObj(o,45);}}}
  zombiesNear(z.x,z.y,R,o=>{if(o!==z)hurtZombie(o,15,null,true);},sc);
}
function attackObj(z,o){
  if(z.acd>0)return;z.acd=z.cd;
  if(ZT[z.type].boom){z.hp=0;killZombie(z);return;}
  damageObj(o,z.bdmg);
  if(G.mods.thorns&&o.kind==='bld'&&BLD[o.type].wall)hurtZombie(z,G.mods.thorns,null,true);
  burst(o.x*TS+8+rnd(-4,4),o.y*TS+8,['#c99a5e','#8b857a'],3,40,.4,1);if(onScreen(z.x,z.y))sfx('hit');
}
function nearestBuilding(z,r){
  const W=G.world,tx=Math.floor(z.x/TS),ty=Math.floor(z.y/TS),R=Math.ceil(r/TS);let best=null,bd=r;
  for(let y=ty-R;y<=ty+R;y++)for(let x=tx-R;x<=tx+R;x++){const o=W.at(x,y);if(o&&(o.kind==='bld'&&isSolid(o,'z')||o.kind==='core')){const d=objDist(z,o);if(d<bd){bd=d;best=o;}}}
  return best;
}
function hitEntity(z,t){
  if(ZT[z.type].boom){z.hp=0;killZombie(z);return;}
  if(t===P)playerHurt(z.dmg,z);else survivorHurt(t,z.dmg,z);
}
function updateZombie(z,dt){
  const sc=scOf(z),t=ZT[z.type];
  if(t.mega){bossAI(z,dt);return;}
  if(z.hitT>0)z.hitT-=dt;z.acd-=dt;if(z.chaseCd>0)z.chaseCd-=dt;if(z.slow>0)z.slow-=dt;
  if(z.burn>0){z.burn-=dt;z.burnT-=dt;if(z.burnT<=0){z.burnT=.5;hurtZombie(z,3,null,true);if(z.dead)return;}if(Math.random()<.25)addPart(z.x+rnd(-4,4),z.y-8-Math.random()*10,0,-25,Math.random()<.5?'#ff9a30':'#ffd060',.4,1,0);}
  if((z.groanT-=dt)<=0){z.groanT=rnd(6,14);if(onScreen(z.x,z.y,sc))sfx('groan');}
  const ox=z.x,oy=z.y,indoor=sc!==G.world;
  let tgt=null;const aggro=(indoor?8:G.phase==='night'?6.5:5)*TS;
  if(!P.down&&scOf(P)===sc&&z.chaseCd<=0&&dist2(z,P)<aggro*aggro&&sc.los(z.x,z.y-4,P.x,P.y-4,'z'))tgt=P;
  if(!tgt)for(const s of G.survivors){if(!s.recruited||s.away||scOf(s)!==sc)continue;if(dist2(z,s)<(indoor?6:3.2)**2*TS*TS){tgt=s;break;}}
  if(t.ranged){
    const shootAt=(x,y,ent,obj)=>{if(z.acd<=0){z.acd=z.cd;const a=Math.atan2(y-(z.y-8),x-z.x);G.proj.push({k:'spit',x:z.x,y:z.y-8,vx:Math.cos(a)*120,vy:Math.sin(a)*120,tx:x,ty:y,ent,obj,dmg:z.dmg,life:Math.hypot(x-z.x,y-z.y)/120,sc});if(onScreen(z.x,z.y,sc))sfx('spit');}setDirAnim(z,x-z.x,y-z.y,0);z.fr=0;};
    if(tgt&&dist(z,tgt)<t.ranged){shootAt(tgt.x,tgt.y-6,tgt,null);z.vx=z.vy=0;return;}
    if(!tgt&&!indoor&&z.mode!=='wander'){const b=nearestBuilding(z,t.ranged*.85);if(b){shootAt(b.x*TS+b.w*8,b.y*TS+b.h*8,null,b);z.vx=z.vy=0;return;}}
  }
  let mx=0,my=0;
  if(tgt){const d=dist(z,tgt);if(d<z.r+tgt.r+6){if(z.acd<=0){z.acd=z.cd;hitEntity(z,tgt);}faceTo(z,tgt);z.vx=z.vy=0;return;}mx=tgt.x-z.x;my=tgt.y-z.y;}
  else if(z.mode==='wander'||indoor){z.wT-=dt;if(z.wT<=0){z.wT=rnd(2,5);const a=Math.random()*6.283,go=Math.random()<.6;z.nx=go?Math.cos(a):0;z.ny=go?Math.sin(a):0;}mx=z.nx*.5;my=z.ny*.5;}
  else{
    const W=G.world,tx=Math.floor(z.x/TS),ty=Math.floor(z.y/TS),k=ty*MW+tx;z.fd=W.flow[k];const core=W.core;
    if(objDist(z,core)<z.r+3){attackObj(z,core);faceTo(z,{x:(core.x+1.5)*TS,y:(core.y+1)*TS});z.vx=z.vy=0;return;}
    let best=null,bv=Infinity;
    for(const [dx,dy] of DIRS8){const nx=tx+dx,ny=ty+dy;if(!W.inb(nx,ny))continue;const ec=W.enterCost(nx,ny);if(ec===Infinity)continue;if(dx&&dy&&(W.blocked(tx+dx,ty,'z')||W.blocked(tx,ty+dy,'z')))continue;
      const v=W.flow[ny*MW+nx]+Math.max(ec,1)*(dx&&dy?1.414:1);if(v<bv){bv=v;best=[nx,ny];}}
    if(!best||z.fd===Infinity){mx=CX*TS-z.x;my=CY*TS-z.y;}
    else{const o=W.at(best[0],best[1]);if(o&&isSolid(o,'z')&&objDist(z,o)<z.r+4){attackObj(z,o);faceTo(z,{x:o.x*TS+8,y:o.y*TS+8});z.vx=z.vy=0;return;}mx=best[0]*TS+8-z.x;my=best[1]*TS+8-z.y;}
  }
  if(z.nudge>0){z.nudge-=dt;mx=z.nx;my=z.ny;}
  const len=Math.hypot(mx,my);
  if(len>.001){
    const sp=z.spd*((z.mode==='wander'||indoor)&&!tgt?.6:1)*(z.slow>0?.45:1)*dt;moveEnt(z,mx/len*sp,my/len*sp,'z');
    const moved=Math.hypot(z.x-ox,z.y-oy);
    if(moved<sp*.25){z.stuck+=dt;
      if(tgt&&z.stuck>.3&&!indoor){const fx=Math.floor((z.x+mx/len*9)/TS),fy=Math.floor((z.y+my/len*9)/TS),o=G.world.at(fx,fy);if(o&&o.kind==='bld'&&isSolid(o,'z')){attackObj(z,o);z.stuck=0;}}
      if(z.stuck>.9){z.stuck=0;z.nudge=.45;const a=Math.random()*6.283;z.nx=Math.cos(a);z.ny=Math.sin(a);if(tgt)z.chaseCd=2.5;}}
    else z.stuck=Math.max(0,z.stuck-dt);
    setDirAnim(z,mx,my,dt*.8);
  } else z.fr=0;
  z.vx=(z.x-ox)/dt;z.vy=(z.y-oy)/dt;
}
function separate(list){
  const sc=list.length?scOf(list[0]):G.world;
  for(const z of list){if(z.dead)continue;zombiesNear(z.x,z.y,z.sr+8,o=>{if(o===z)return;const dx=z.x-o.x,dy=z.y-o.y,d=Math.hypot(dx,dy)||.01,min=(z.sr+o.sr)*.8;if(d<min){const push=(min-d)*.25;moveEnt(z,dx/d*push,dy/d*push,'z');}},sc);}
}

/* ---------- 商人 ---------- */
const TRADES=[
  {give:{wood:8},get:{food:4}},{give:{stone:6},get:{scrap:3}},{give:{food:5},get:{seed:4}},{give:{scrap:4},get:{stone:8}},
  {give:{wood:10},get:{plank:4}},{give:{food:6},get:{wood:10}},{give:{scrap:3},get:{food:5}},{give:{food:4},get:{med:1}},{give:{scrap:5},get:{med:2}},
  {give:{scrap:8,food:4},get:{perk:1}},
];
function spawnMerchant(){
  const d=doorPos(),offers=[],pool=TRADES.slice(0,-1);
  for(let i=0;i<4;i++)offers.push(Object.assign({left:2},pool.splice(Math.floor(Math.random()*pool.length),1)[0]));
  offers.push(Object.assign({left:1},TRADES[TRADES.length-1]));
  G.merchant={x:d.x+3*TS,y:d.y+6,r:5,dir:0,fr:0,anim:0,offers,hitT:0,sc:G.world};
}
function updateMerchant(){const m=G.merchant;m.fr=0;if(scOf(P)===G.world&&dist(m,P)<70)faceTo(m,P);}

/* ---------- 投射物与粒子 ---------- */
function updateProj(dt){
  for(const q of G.proj){
    q.life-=dt;const sc=q.sc||G.world;
    if(q.k==='arrow'||q.k==='stone'||q.k==='bolt'){
      q.x+=q.vx*dt;q.y+=q.vy*dt;let hit=null;
      zombiesNear(q.x,q.y+6,10,z=>{if(!hit&&!(q.hit&&q.hit.has(z)))hit=z;},sc);
      if(hit){hurtZombie(hit,q.dmg,q,!onScreen(hit.x,hit.y,sc));if(q.burn&&!hit.dead)hit.burn=3;
        if(q.pierce){q.hit.add(hit);q.pierce--;if(q.pierce<=0)q.dead=true;}else q.dead=true;}
      if(q.k!=='arrow'){const o=sc.at(Math.floor(q.x/TS),Math.floor((q.y+6)/TS));if(sc.blocked(Math.floor(q.x/TS),Math.floor((q.y+6)/TS),'p')&&(!o||o.kind!=='bld')&&q.k==='stone'){q.dead=true;}}
      if(q.life<=0)q.dead=true;
    } else if(q.k==='shell'){q.t+=dt;if(q.t>=q.T){q.dead=true;explode(q.tx,q.ty,q.dmg,q.aoe);}}
    else if(q.k==='spit'){
      q.x+=q.vx*dt;q.y+=q.vy*dt;
      if(q.ent===P&&!P.down&&scOf(P)===sc&&Math.hypot(P.x-q.x,P.y-6-q.y)<9){playerHurt(q.dmg);q.dead=true;}
      if(q.life<=0){q.dead=true;if(q.ent&&q.ent!==P&&G.survivors.includes(q.ent)&&Math.hypot(q.ent.x-q.x,q.ent.y-6-q.y)<14)survivorHurt(q.ent,q.dmg,{type:'spitter'});else if(q.obj&&G.world.objects.has(q.obj))damageObj(q.obj,q.dmg);}
      if(q.dead){const f=FXS;FXS=sc;burst(q.x,q.y,['#9be04a','#6aa82a'],6,40,.4,1);FXS=f;}
    }
  }
  G.proj=G.proj.filter(q=>!q.dead);
}
function explode(x,y,dmg,r){
  zombiesNear(x,y,r+8,z=>{hurtZombie(z,dmg*(z.type==='boss'?.7:1),null,!onScreen(z.x,z.y));});
  burst(x,y-4,['#ffd060','#ff9a30','#7a7068','#4a443e'],18,90,.6,2,60);G.flash.push({x,y,r:60,life:.25,sc:G.world});if(onScreen(x,y))shake(1.5);
}
function updateFx(dt){
  for(const p of G.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.vx*=.96;}
  G.parts=G.parts.filter(p=>p.life>0);if(G.parts.length>1200)G.parts.splice(0,G.parts.length-1200);
  for(const t of G.texts){t.life-=dt;t.y-=18*dt;}G.texts=G.texts.filter(t=>t.life>0);
  for(const f of G.flash)f.life-=dt;G.flash=G.flash.filter(f=>f.life>0);
  if(shakeAmt>0)shakeAmt=Math.max(0,shakeAmt-dt*12);
}

/* ---------- 制作 ---------- */
function upgradeBag(lv){const old=G.bag,nb=newBag(lv);for(const it of old.items.sort((a,b)=>itW(b)*itH(b)-itW(a)*itH(a))){if(!gFits(nb,it,it.x,it.y)||!(nb.items.push(it),true))gAuto(nb,it);}G.bag=nb;}
function craft(id,times){
  const r=RECIPES.find(x=>x.id===id);if(!r)return '没有这个配方';let n=0;
  for(let i=0;i<(times||1);i++){if(!afford(r.need))break;if(r.weapon&&(G.weapon===r.weapon||WEAPONS[G.weapon].dmg>=WEAPONS[r.weapon].dmg))return '已经有更好的武器了';if(r.ranged&&G.ranged===r.ranged)return '已经有了';if(r.bag&&G.bag.lv>=r.bag)return '已经有这个背包了';if(r.bag&&G.bag.lv<r.bag-1)return '要先做登山背包';
    pay(r.need);n++;if(r.get)give(r.get,undefined,undefined,true);if(r.weapon){G.weapon=r.weapon;msg(`打造了${r.name}！近战伤害提升。`,'good');}if(r.ranged){G.ranged=r.ranged;msg(`做好了一把${r.name}！右键射击。`,'good');}if(r.bag){upgradeBag(r.bag);msg(`换上了${r.name}！背包变成 ${G.bag.w}×${G.bag.h} 格。`,'good');break;}}
  if(!n)return '材料不够';sfx('saw');return null;
}

/* ---------- 天赋 ---------- */
function rollPerks(n){
  const out=[],pool=PERKS.filter(p=>(G.perks[p.id]||0)<p.max&&(!p.ok||p.ok()));
  for(let i=0;i<n&&pool.length;i++){const r=Math.random(),want=r<.12?2:r<.42?1:0;let cand=pool.filter(p=>p.r===want);if(!cand.length)cand=pool;
    const p=cand[Math.floor(Math.random()*cand.length)];out.push(p);pool.splice(pool.indexOf(p),1);}
  return out;
}
function takePerk(p){G.perks[p.id]=(G.perks[p.id]||0)+1;p.ap(G.mods);if(p.fx)p.fx();sfx('perk');}

/* ---------- 结局 ---------- */
function bestKey(){return 'mrnc_best_'+(G.mode==='challenge'?'c_'+G.chal:G.mode+'_'+G.diff);}
function recordBest(n){try{const b=+(localStorage.getItem(bestKey())||0);if(n>b)localStorage.setItem(bestKey(),n);}catch(e){}}
function gameOver(){if(G.over)return;G.over=true;const n=G.day-1;recordBest(n);clearSave();sfx('fail');shake(6);setTimeout(()=>UI.openEnd(false,n),900);}
function victory(){G.over=true;const n=G.day-1;recordBest(G.mode==='story'?999:n);clearSave();sfx('catch');UI.openEnd(true,n);}

/* ---------- 存档 ---------- */
const SAVE_KEY='mrnc_save_v2';
const TRANSIENT=new Set(['shake','hitT','res','noPath','cd']);
const gStr=g=>Array.from(g).map(v=>v.toString(36)).join('');
const objsOut=sc=>[...sc.objects].map(o=>{const r={};for(const k in o)if(!TRANSIENT.has(k)&&k!=='src')r[k]=o[k];return r;});
const SURV_KEYS=['id','name','trait','look','x','y','hp','maxHp','job','recruited','quote','away','returnDay','post','inf','infKnown','wound','special','follow'];
const scKey=sc=>!sc||sc===G.world?'w':sc.key;
const scFrom=k=>k==='w'?G.world:G.interiors[k]||null;
function saveGame(){
  if(!G||G.demo||G.over)return false;
  try{
    const W=G.world,ints={};
    for(const [k,it] of Object.entries(G.interiors))ints[k]={kind:it.kind,seed:it.seed,g:gStr(it.g),objects:objsOut(it),zombies:it.zombies.map(z=>({type:z.type,x:z.x,y:z.y,hp:z.hp})),srcX:it.src.x,srcY:it.src.y,srcCore:it.src.kind==='core'};
    const sv=G.survivors.map(s=>{const r={};for(const k of SURV_KEYS)r[k]=s[k];r.inInt=s.sc&&s.sc!==W&&!s.inside?s.sc.key:null;return r;});
    const inInt=scOf(P)!==W;const pp=inInt?(()=>{const o=P.sc.src;return o.kind==='core'?doorPos():{x:(o.x+o.w/2)*TS,y:(o.y+o.h)*TS+10};})():P;
    const data={v:2,seed:G.seed,diff:G.diff,mode:G.mode,chal:G.chal,day:G.day,clock:G.phase==='day'?G.clock:6*60,res:G.res,mods:G.mods,perks:G.perks,stats:G.stats,obj:G.obj,
      ground:gStr(W.g),objects:objsOut(W),interiors:ints,survivors:sv,player:{x:pp.x,y:pp.y,hp:Math.max(1,P.hp),maxHp:P.maxHp,wound:P.wound},
      rain:G.rain,blood:G.bloodMoon,dirs:G.spawnDirs,merchant:G.merchant?{x:G.merchant.x,y:G.merchant.y,offers:G.merchant.offers}:null,endless:G.endless,
      lastCheck:G.lastCheck,weapon:G.weapon,ranged:G.ranged,story:G.story,storyClinic:W.storyClinic,storyMarket:W.storyMarket,towns:W.towns,time:Date.now(),
      bag:G.bag,hb:G.hb,autoTool:G.autoTool,notesFound:G.notesFound,piles:G.piles.filter(q=>!q.temp).map(q=>({x:q.x,y:q.y,sk:scKey(q.sc),cont:q.cont})),
      corpses:G.corpses.filter(c=>c.keep||c.cont).slice(-40).map(c=>({x:c.x,y:c.y,sk:scKey(c.sc),type:c.type,look:c.look,dir:c.dir,cont:c.cont,keep:c.keep}))};
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));return true;
  }catch(e){console.error(e);return false;}
}
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY);}catch(e){return false;}}
function saveInfo(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY));return d?{day:d.day,diff:DIFF[d.diff]?DIFF[d.diff].name:'',mode:MODES[d.mode]?MODES[d.mode].name:''}:null;}catch(e){return null;}}
function clearSave(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
function loadGame(){
  let d;try{d=JSON.parse(localStorage.getItem(SAVE_KEY));}catch(e){return false;}
  if(!d||d.v!==2)return false;
  G=baseState(d.seed,d.diff,d.mode,d.chal);
  Object.assign(G,{day:d.day,clock:d.clock,res:Object.assign(G.res,d.res),mods:Object.assign({},BASE_MODS,d.mods),perks:d.perks,stats:Object.assign(G.stats,d.stats),obj:d.obj||G.obj,rain:d.rain,bloodMoon:d.blood,spawnDirs:d.dirs||['N'],endless:!!d.endless,lastCheck:d.lastCheck||0,weapon:d.weapon||'stick',ranged:d.ranged||'sling',story:d.story||null});
  const W=G.world=new World(d.seed);FXS=W;for(let i=0;i<W.g.length;i++)W.g[i]=parseInt(d.ground[i],36);
  for(const o of d.objects){W.place(o);if(o.kind==='core')W.core=o;}
  W.storyClinic=d.storyClinic;W.storyMarket=d.storyMarket;W.towns=d.towns||[];
  for(const [k,s] of Object.entries(d.interiors||{})){const it=new Interior(s.kind,k,s.seed);it.gen();for(const o of [...it.objects])it.remove(o);for(let i=0;i<it.g.length;i++)it.g[i]=parseInt(s.g[i],36);
    for(const o of s.objects)it.place(o);it.src=s.srcCore?W.core:W.at(s.srcX,s.srcY)||{kind:'ruin',x:s.srcX,y:s.srcY,w:2,h:2,v:s.kind};
    G.interiors[k]=it;for(const z of s.zombies){const zz=makeZombie(z.type,z.x,z.y,'indoor',it);zz.hp=Math.min(zz.maxHp,z.hp);it.zombies.push(zz);}}
  P=G.player=Object.assign(makePlayer(),d.player);P.sc=W;
  for(const s of d.survivors){const r=reviveSurvivor(s);r.sc=s.inInt&&G.interiors[s.inInt]?G.interiors[s.inInt]:W;G.survivors.push(r);SID=Math.max(SID,s.id+1);}
  if(d.merchant)G.merchant=Object.assign({r:5,dir:0,fr:0,anim:0,hitT:0,sc:W},d.merchant);
  if(d.bag&&d.bag.items)G.bag=d.bag;G.hb=d.hb||0;if(d.autoTool===false)G.autoTool=false;G.notesFound=d.notesFound||[];
  for(const q of d.piles||[]){const sc=scFrom(q.sk);if(sc)G.piles.push({x:q.x,y:q.y,sc,cont:q.cont});}
  for(const c of d.corpses||[]){const sc=scFrom(c.sk);if(sc)G.corpses.push(Object.assign({},c,{sc,t:G.time,fake:false}));}
  if(G.story&&G.story.flags&&G.story.flags.mutated&&!G.story.flags.pilotDead){const c=W.core,fp=freeSpotNear(W,(c.x+1.5)*TS,(c.y+6)*TS),z=makeZombie('pilot',fp[0],fp[1],'hunt');z.hp=z.maxHp=Math.round(ZT.pilot.hp*G.D.zh*(1+(G.day-1)*.03));z.look=MUTANT_LOOK;z.sp=3;W.zombies.push(z);}
  W.groundDirty=true;W.computeFlow();spawnWanderers();AU.mode='day';
  return true;
}
