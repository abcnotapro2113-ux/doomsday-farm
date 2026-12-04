'use strict';
/* 末日农场 · 游戏逻辑 */
const DAY_SEC=210,NIGHT_SEC=115,WIN_NIGHTS=15,BUILD_R=22;
const RES_KEYS=['wood','stone','scrap','food','seed'];
const RES_NAMES={wood:'木材',stone:'石头',scrap:'废料',food:'食物',seed:'种子'};
const DIFF={easy:{name:'休闲',zc:.7,zh:.75,res:1.25},normal:{name:'普通',zc:1,zh:1,res:1},hard:{name:'噩梦',zc:1.35,zh:1.3,res:.85}};
const BLD={
  wall_wood:{name:'木栅栏',cost:{wood:3},hp:100,solid:true,wall:true,desc:'便宜的木墙，拦住僵尸'},
  wall_stone:{name:'石墙',cost:{stone:4},hp:280,solid:true,wall:true,desc:'很结实，适合守正面'},
  gate:{name:'木门',cost:{wood:6},hp:160,solid:true,wall:true,desc:'你和幸存者能通过，僵尸不能'},
  tower_arrow:{name:'箭塔',cost:{wood:8,stone:4},hp:150,solid:true,range:7,dmg:10,cd:.8,desc:'自动射击 7 格内的僵尸'},
  tower_cannon:{name:'石炮塔',cost:{stone:10,scrap:6},hp:240,solid:true,range:6,dmg:32,cd:2.2,aoe:22,desc:'炮弹落地爆炸，打一片'},
  spikes:{name:'尖刺陷阱',cost:{wood:4,stone:2},hp:60,solid:false,dmg:14,cd:.6,desc:'踩上去的僵尸持续受伤'},
  torch:{name:'火把',cost:{wood:2},hp:40,solid:false,desc:'夜里照亮周围'},
  plot:{name:'耕地',cost:{},desc:'开垦一块农田'},
};
const BUILD_ORDER=['wall_wood','wall_stone','gate','tower_arrow','tower_cannon','spikes','torch','plot','repair','remove'];
const ZT={
  walker:{name:'行尸',hp:30,spd:21,dmg:7,bdmg:9,cd:1.1,r:5},
  runner:{name:'疾跑者',hp:20,spd:44,dmg:5,bdmg:6,cd:.8,r:5},
  spitter:{name:'喷吐者',hp:32,spd:19,dmg:8,bdmg:10,cd:2.2,r:5,ranged:86},
  brute:{name:'胖子',hp:130,spd:14,dmg:18,bdmg:32,cd:1.4,r:8},
  boss:{name:'尸王',hp:620,spd:17,dmg:24,bdmg:38,cd:1.4,r:11},
};
const TRAITS={
  hard:{name:'勤劳',desc:'采集和种田效率 +50%'},
  shot:{name:'神射手',desc:'当守卫时伤害 +60%'},
  scout:{name:'探险家',desc:'远征收获 +50%，风险减半'},
  strong:{name:'壮汉',desc:'生命 +50%，远征多带木石'},
  cook:{name:'厨师',desc:'每天黎明多做 2 份食物'},
  medic:{name:'医生',desc:'黎明时大家多恢复生命'},
  smith:{name:'工匠',desc:'黎明时所有建筑修复 15%'},
};
const NAMES=['老王','小李','阿珍','大壮','秀英','铁柱','小美','阿强','老陈','翠花','二狗','婷婷','老周','阿杰','小芳','建国','红梅','阿福','小雨','大刘','春生','玉兰','阿亮','冬冬','老赵','晓燕','石头','阿宝','小雪','国强','桂芬','阿南'];
const QUOTES=['终于看到活人了！带上我吧！','我还能干活，别丢下我……','这鬼地方，一个人撑不住了。','我知道哪里能找到物资。','你那儿有吃的吗？我可以帮你守夜。','我躲了好几天了，求你了。','让我加入吧，我会种地！'];
const JOBS={gather:'采集',farm:'种田',guard:'守卫',explore:'远征',rest:'休息'};
const FISH=[{name:'鲫鱼',food:2,diff:.3,w:50},{name:'鲈鱼',food:3,diff:.5,w:30},{name:'鲶鱼',food:5,diff:.7,w:15},{name:'金鳞鱼',food:10,diff:.88,w:5,scrap:3}];
const BASE_MODS={chop:1,crop:1,cropBonus:0,fishBar:0,fishBonus:0,arrowDmg:1,towerRate:1,wallHp:1,thorns:0,pDmg:1,leech:0,loot:1,expLoot:1,expRisk:1,burn:false,multi:0,cost:1,autoRepair:0,speed:1,slingDmg:1,slingFree:0,work:1,guardDmg:1,guardRange:0,vision:1,cannonDmg:1,aoe:1,foodDay:0,spike:1};
const PERKS=[
  {id:'axe',name:'锋利斧刃',desc:'砍树挖石速度 +40%',max:3,r:0,ap:m=>{m.chop*=1.4;}},
  {id:'harvest',name:'丰收之神',desc:'作物生长 +35%，每次收获多 1 食物',max:3,r:0,ap:m=>{m.crop*=1.35;m.cropBonus++;}},
  {id:'fisher',name:'老练渔夫',desc:'钓鱼绿条加长 30%，鱼获多 1 食物',max:3,r:0,ap:m=>{m.fishBar+=.3;m.fishBonus++;}},
  {id:'bow',name:'强弓劲弩',desc:'箭塔伤害 +30%',max:4,r:0,ap:m=>{m.arrowDmg*=1.3;}},
  {id:'rapid',name:'速射机关',desc:'所有塔的攻速 +20%',max:3,r:1,ap:m=>{m.towerRate*=1.2;}},
  {id:'fort',name:'坚固工事',desc:'墙和门的生命 +40%，已建的也算',max:3,r:0,ap:m=>{m.wallHp*=1.4;},fx:()=>scaleWalls(1.4)},
  {id:'thorn',name:'荆棘围栏',desc:'僵尸打墙时自己受到 6 点伤害',max:3,r:1,ap:m=>{m.thorns+=6;}},
  {id:'blade',name:'战斗本能',desc:'近战伤害 +30%',max:4,r:0,ap:m=>{m.pDmg*=1.3;}},
  {id:'body',name:'强健体魄',desc:'生命上限 +30 并回满',max:4,r:0,ap:()=>{},fx:()=>{P.maxHp+=30;P.hp=P.maxHp;}},
  {id:'leech',name:'嗜血',desc:'每杀一只僵尸回复 3 生命',max:2,r:1,ap:m=>{m.leech+=3;}},
  {id:'scav',name:'拾荒专家',desc:'搜刮废墟的收获 +50%',max:2,r:0,ap:m=>{m.loot*=1.5;}},
  {id:'call',name:'号召力',desc:'立刻有一名幸存者来投奔',max:9,r:1,ap:()=>{},fx:()=>{const s=joinNewSurvivor();msg(`${s.name}（${TRAITS[s.trait].name}）加入了营地！`,'good');}},
  {id:'vet',name:'远征老兵',desc:'远征收获 +40%，风险 -50%',max:2,r:0,ap:m=>{m.expLoot*=1.4;m.expRisk*=.5;}},
  {id:'fire',name:'燃烧箭',desc:'箭塔和守卫的箭会点燃僵尸',max:1,r:2,ap:m=>{m.burn=true;}},
  {id:'multi',name:'多重射击',desc:'箭塔每次多射 1 支箭',max:2,r:2,ap:m=>{m.multi++;}},
  {id:'supply',name:'补给空投',desc:'立刻获得 木15 石10 废料5 食物6',max:9,r:0,ap:()=>{},fx:()=>give({wood:15,stone:10,scrap:5,food:6})},
  {id:'thrift',name:'节俭建造',desc:'所有建筑花费 -20%',max:2,r:1,ap:m=>{m.cost*=.8;}},
  {id:'repair',name:'自动修复',desc:'每天黎明所有建筑恢复 30% 生命',max:2,r:1,ap:m=>{m.autoRepair+=.3;}},
  {id:'swift',name:'疾风步',desc:'移动速度 +15%',max:2,r:0,ap:m=>{m.speed*=1.15;}},
  {id:'sling',name:'弹弓精通',desc:'弹弓伤害 +50%，25% 几率不耗石头',max:2,r:0,ap:m=>{m.slingDmg*=1.5;m.slingFree=Math.min(.6,m.slingFree+.25);}},
  {id:'work',name:'高效分工',desc:'幸存者采集和种田效率 +40%',max:3,r:0,ap:m=>{m.work*=1.4;}},
  {id:'watch',name:'守夜人',desc:'守卫伤害 +40%，射程 +1',max:3,r:0,ap:m=>{m.guardDmg*=1.4;m.guardRange++;}},
  {id:'eyes',name:'夜视',desc:'夜晚视野 +50%',max:1,r:0,ap:m=>{m.vision*=1.5;}},
  {id:'cannon',name:'火药改良',desc:'石炮塔伤害 +35%，爆炸范围 +30%',max:3,r:1,ap:m=>{m.cannonDmg*=1.35;m.aoe*=1.3;}},
  {id:'barn',name:'粮仓',desc:'每天黎明自动获得 3 食物',max:3,r:0,ap:m=>{m.foodDay+=3;}},
  {id:'core',name:'加固小屋',desc:'小屋生命上限 +250 并修满',max:3,r:1,ap:()=>{},fx:()=>{const c=G.world.core;c.maxHp+=250;c.hp=c.maxHp;}},
  {id:'spike',name:'淬毒尖刺',desc:'尖刺陷阱伤害 +60%，更耐用',max:2,r:1,ap:m=>{m.spike*=1.6;}},
];
const RARITY=[{name:'普通',col:'#6b4a2a'},{name:'稀有',col:'#2f6fb8'},{name:'史诗',col:'#8a3fb0'}];

const rnd=(a,b)=>a+Math.random()*(b-a);
const rint=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const dist2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
function rectDist(px,py,x,y,w,h){const dx=Math.max(x-px,0,px-(x+w)),dy=Math.max(y-py,0,py-(y+h));return Math.hypot(dx,dy);}
function objDist(e,o){return rectDist(e.x,e.y,o.x*TS,o.y*TS,o.w*TS,o.h*TS);}
function moveEnt(e,dx,dy,who){const W=G.world;if(dx){e.x+=dx;if(W.collides(e.x,e.y,e.r,who))e.x-=dx;}if(dy){e.y+=dy;if(W.collides(e.x,e.y,e.r,who))e.y-=dy;}}
function setDirAnim(e,mx,my,dt){
  if(Math.abs(mx)>.01||Math.abs(my)>.01){e.dir=Math.abs(mx)>Math.abs(my)?(mx<0?2:3):(my<0?1:0);e.anim=(e.anim||0)+dt*7;e.fr=[1,0,2,0][Math.floor(e.anim)%4];}
  else e.fr=0;
}
function faceTo(e,t){setDirAnim(e,t.x-e.x,t.y-e.y,0);e.fr=0;}
function doorPos(){const c=G.world.core;return {x:(c.x+1)*TS+8,y:(c.y+c.h)*TS+9};}
function costOf(type){const c=BLD[type].cost,o={};for(const k in c)o[k]=Math.max(1,Math.round(c[k]*G.mods.cost));return o;}
function afford(c){for(const k in c)if((G.res[k]||0)<c[k])return false;return true;}
function pay(c){for(const k in c)G.res[k]-=c[k];}
function fmtRes(L){return Object.keys(L).filter(k=>L[k]>0).map(k=>`${RES_NAMES[k]}+${L[k]}`).join(' ');}
function give(L,x,y,quiet){
  let i=0;for(const k of RES_KEYS){const n=L[k]|0;if(n<=0)continue;G.res[k]+=n;
    if(x!==undefined)addText(x,y-i*9,`+${n} ${RES_NAMES[k]}`,k==='food'?'#ffd0a0':k==='scrap'?'#c8d8e8':'#fff2c0');i++;}
  if(!quiet&&i)sfx('pickup');
}

/* ---------- 状态 ---------- */
let G=null,P=null;
const ZH=new Map();
function makePlayer(){return {x:CX*TS+8,y:(CY+1)*TS+10,r:5,dir:0,fr:0,anim:0,hp:100,maxHp:100,cd:0,slingCd:0,swing:null,chan:null,fish:null,down:false,downT:0,lastHurt:-99,hitT:0,regenT:0};}
function baseState(seed,diff){
  return {seed,diff,D:DIFF[diff],day:1,clock:6*60,phase:'day',time:0,
    res:{wood:20,stone:8,scrap:2,food:8,seed:6},mods:Object.assign({},BASE_MODS),perks:{},
    stats:{kills:0,built:0,recruited:0,fish:0,searched:0},obj:{trees:0,tower:0,search:0,recruit:0},
    survivors:[],zombies:[],proj:[],parts:[],texts:[],spawnQ:[],spawnDirs:['N'],nightT:0,nightKills:0,
    rain:false,bloodMoon:false,merchant:null,endless:false,over:false,msgs:[],flowT:0,mapT:0,flash:[],coreWarnT:0};
}
function newGame(diff,demo){
  const seed=(Math.random()*1e9)|0;
  G=baseState(seed,diff);G.demo=!!demo;
  G.world=new World(seed);G.world.generate();
  P=G.player=makePlayer();
  for(const [x,y] of G.world.survivorSpots)G.survivors.push(makeSurvivor(x*TS+8,y*TS+10,false));
  G.spawnDirs=pickDirs();
  G.world.computeFlow();
  if(!demo)spawnWanderers();
  return G;
}
let SID=1;
function pickName(){const used=new Set(G.survivors.map(s=>s.name));const pool=NAMES.filter(n=>!used.has(n));return pool.length?pool[Math.floor(Math.random()*pool.length)]:'幸存者'+SID;}
function makeSurvivor(x,y,recruited){
  const tk=Object.keys(TRAITS),trait=tk[Math.floor(Math.random()*tk.length)],maxHp=trait==='strong'?90:60;
  return reviveSurvivor({id:SID++,name:pickName(),trait,look:randomLook(Math.random),x,y,hp:maxHp,maxHp,job:'gather',recruited,
    quote:QUOTES[Math.floor(Math.random()*QUOTES.length)],away:false,returnDay:0,injured:0,post:null,inside:false});
}
function reviveSurvivor(s){return Object.assign({r:5,dir:0,fr:0,anim:0,path:null,task:null,cd:0,hitT:0,lastHurt:-99,idleT:0,stuck:0},s);}
function joinNewSurvivor(){
  const d=doorPos();const s=makeSurvivor(d.x+rnd(-10,10),d.y+4,true);G.survivors.push(s);G.stats.recruited++;G.obj.recruit++;return s;
}
function makeZombie(type,x,y,mode){
  const t=ZT[type],lvl=1+(G.day-1)*.09,hp=Math.round(t.hp*lvl*G.D.zh);
  return {type,x,y,r:Math.min(t.r,6),sr:t.r,hp,maxHp:hp,spd:t.spd*rnd(.9,1.1),dmg:Math.round(t.dmg*(1+(G.day-1)*.05)),bdmg:t.bdmg,acd:0,cd:t.cd,
    dir:0,fr:0,anim:Math.random()*4,look:zombieLook(type,Math.random),mode,hitT:0,burn:0,burnT:0,stuck:0,nudge:0,nx:0,ny:0,wT:0,fd:9999,dead:false,
    groanT:rnd(2,10),chaseCd:0,vx:0,vy:0};
}
function pickDirs(){
  const d=G.day,n=d<=2?1:d<=6?2:d<=11?3:4,all=['N','E','S','W'];
  for(let i=all.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[all[i],all[j]]=[all[j],all[i]];}
  return all.slice(0,n);
}
const DIR_NAME={N:'北',E:'东',S:'南',W:'西'};

/* ---------- 消息与特效 ---------- */
function msg(t,type){G.msgs.push({t,type:type||'',time:performance.now()});if(G.msgs.length>6)G.msgs.shift();UI.dirtyLog=true;}
function addPart(x,y,vx,vy,col,life,sz,g){G.parts.push({x,y,vx,vy,col,life,max:life,sz:sz||1,g:g===undefined?200:g});}
function burst(x,y,cols,n,spd,life,sz,g){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=spd*rnd(.3,1);addPart(x,y,Math.cos(a)*s,Math.sin(a)*s-spd*.4,cols[i%cols.length],life*rnd(.6,1.2),sz,g);}}
function addText(x,y,t,col,big){G.texts.push({x,y,t,col,life:1.1,big:!!big});}
let shakeAmt=0;
function shake(a){shakeAmt=Math.max(shakeAmt,a);}

/* ---------- 空间哈希 ---------- */
function rebuildHash(){ZH.clear();for(const z of G.zombies){if(z.dead)continue;const k=(z.x>>5)+(z.y>>5)*1000;let a=ZH.get(k);if(!a){a=[];ZH.set(k,a);}a.push(z);}}
function zombiesNear(x,y,r,cb){
  const x0=(x-r)>>5,x1=(x+r)>>5,y0=(y-r)>>5,y1=(y+r)>>5,r2=r*r;
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const a=ZH.get(cx+cy*1000);if(a)for(const z of a)if(!z.dead&&(z.x-x)**2+(z.y-y)**2<=r2)cb(z);}
}

/* ---------- 主更新 ---------- */
function update(dt){
  G.time+=dt;
  if(G.demo){updateFx(dt);return;}
  advanceClock(dt);
  if(G.over)return;
  const W=G.world;
  if(W.flowDirty&&G.time-G.flowT>.25){W.computeFlow();G.flowT=G.time;}
  rebuildHash();
  updatePlayer(dt);
  for(const s of G.survivors)updateSurvivor(s,dt);
  if(G.merchant)updateMerchant(dt);
  for(const z of G.zombies)if(!z.dead)updateZombie(z,dt);
  separate();
  G.zombies=G.zombies.filter(z=>!z.dead);
  updateSpawns(dt);
  updateBuildings(dt);
  updateProj(dt);
  updateCrops(dt);
  updateFx(dt);
}
function advanceClock(dt){
  if(G.over)return;
  const rate=G.phase==='day'?720/DAY_SEC:720/NIGHT_SEC,prev=G.clock;G.clock+=dt*rate;
  if(G.phase==='day'){
    if(prev<17*60&&G.clock>=17*60){msg(`天快黑了！今晚尸潮从【${G.spawnDirs.map(d=>DIR_NAME[d]).join('、')}】来袭，快回营地准备！`,'warn');sfx('alarm');}
    if(G.clock>=18*60)startNight();
  } else {
    G.nightT+=dt;
    if(G.clock>=30*60)endNight();
  }
}
function startNight(){
  G.phase='night';G.clock=18*60;G.nightT=0;G.nightKills=0;
  const d=G.day,bm=G.bloodMoon?1.5:1;
  const n=Math.round((5+d*3.6+Math.pow(d,1.5))*G.D.zc*bm);const list=[];
  for(let i=0;i<n;i++){const r=Math.random();let t='walker';if(d>=3&&r<.2)t='runner';else if(d>=5&&r<.3)t='brute';else if(d>=7&&r<.38)t='spitter';list.push(t);}
  if(d%5===0)for(let i=0;i<Math.floor(d/5);i++)list.splice(Math.floor(list.length*.55)+i,0,'boss');
  G.spawnQ=list.map((t,i)=>({t,at:(i/list.length)*NIGHT_SEC*.6+Math.random()*2,dir:G.spawnDirs[i%G.spawnDirs.length]})).sort((a,b)=>a.at-b.at);
  for(const z of G.zombies)z.mode='seek';
  if(G.merchant){msg('流浪商人趁天黑离开了。');G.merchant=null;}
  for(const s of G.survivors){s.task=null;s.path=null;if(s.task&&s.task.obj)s.task.obj.res=0;}
  UI.banner(G.bloodMoon?`第 ${d} 夜 · 血月`:`第 ${d} 夜`,G.bloodMoon?'#ff5040':'#ffe0a0');
  sfx('night');AU.mode='night';
}
function spawnPoint(dir){
  const W=G.world;
  for(let t=0;t<60;t++){
    const k=Math.floor(MW*.12+Math.random()*MW*.76),dd=1+(t>>3);let x,y;
    if(dir==='N'){x=k;y=dd;}else if(dir==='S'){x=k;y=MH-1-dd;}else if(dir==='W'){x=dd;y=k;}else{x=MW-1-dd;y=k;}
    if(!W.blocked(x,y,'z')&&W.flow[y*MW+x]<Infinity)return [x*TS+8,y*TS+8];
  }
  for(let t=0;t<800;t++){const x=Math.floor(Math.random()*MW),y=Math.floor(Math.random()*MH);
    if(Math.hypot(x-CX,y-CY)>26&&!W.blocked(x,y,'z')&&W.flow[y*MW+x]<Infinity)return [x*TS+8,y*TS+8];}
  return [3*TS,3*TS];
}
function updateSpawns(){
  while(G.spawnQ.length&&G.spawnQ[0].at<=G.nightT){
    const s=G.spawnQ.shift(),[x,y]=spawnPoint(s.dir);const z=makeZombie(s.t,x,y,'seek');G.zombies.push(z);
    if(s.t==='boss'){msg('尸王出现了！小心！','bad');UI.banner('尸王来袭','#ff5040');shake(4);}
  }
}
function spawnWanderers(){
  const n=Math.min(1+Math.floor(G.day/2),7),W=G.world;
  for(let i=0;i<n;i++)for(let t=0;t<100;t++){const x=2+Math.floor(Math.random()*(MW-4)),y=2+Math.floor(Math.random()*(MH-4));
    if(Math.hypot(x-CX,y-CY)>18&&!W.blocked(x,y,'z')){G.zombies.push(makeZombie(G.day>=4&&Math.random()<.3?'runner':'walker',x*TS+8,y*TS+8,'wander'));break;}}
}
function endNight(){
  G.phase='day';G.clock=6*60;const prevDay=G.day;G.day++;
  for(const z of G.zombies){burst(z.x,z.y-8,['#ff9a30','#ffd060','#5a4a3a'],8,40,.8,1);}
  G.zombies=[];G.proj=[];
  const rep=[`守住了第 ${prevDay} 夜，击杀 ${G.nightKills} 只僵尸。`];
  const d=doorPos();
  for(const s of G.survivors)if(s.inside){s.inside=false;s.x=d.x+rnd(-12,12);s.y=d.y+rnd(0,8);}
  for(const s of [...G.survivors])if(s.away&&s.returnDay<=G.day)rep.push(expeditionResult(s));
  // 粮食
  const team=G.survivors.filter(s=>s.recruited&&!s.away);
  const cooks=team.filter(s=>s.trait==='cook').length,medics=team.filter(s=>s.trait==='medic').length,smiths=team.filter(s=>s.trait==='smith').length;
  const bonus=cooks*2+G.mods.foodDay;if(bonus){G.res.food+=bonus;rep.push(`厨师和粮仓带来 ${bonus} 份食物。`);}
  const eaters=1+team.length;
  if(G.res.food>=eaters){G.res.food-=eaters;rep.push(`全营 ${eaters} 人吃掉了 ${eaters} 份食物。`);}
  else{
    const short=eaters-G.res.food;G.res.food=0;rep.push(`食物不够！有 ${short} 人挨饿。`);
    const pool=[...team];for(let i=0;i<short;i++){
      if(i===short-1&&pool.length<short){P.hp=Math.max(1,P.hp-15);continue;}
      const s=pool.splice(Math.floor(Math.random()*pool.length),1)[0];if(!s)break;s.hp-=28;
      if(s.hp<=0){G.survivors.splice(G.survivors.indexOf(s),1);rep.push(`${s.name} 饿得受不了，离开了营地……`);}
    }
  }
  // 恢复与修理
  P.hp=Math.min(P.maxHp,P.hp+Math.round(P.maxHp*(.35+.15*medics)));
  for(const s of G.survivors){if(s.injured>0)s.injured--;s.hp=Math.min(s.maxHp,s.hp+Math.round(s.maxHp*(.5+.2*medics)));}
  const rep2=G.mods.autoRepair+smiths*.15;
  if(rep2>0){for(const o of G.world.objects)if(o.kind==='bld')o.hp=Math.min(o.maxHp,o.hp+o.maxHp*rep2);rep.push(`建筑自动修复了 ${Math.round(rep2*100)}%。`);}
  // 世界更新
  const W=G.world;
  for(const o of [...W.objects]){
    if(o.kind==='plot')o.watered=false;
    if(o.kind==='bush')o.berries=true;
    if(o.kind==='stump'){o.age=(o.age||0)+1;if(o.age>=3&&!entityOnTile(o.x,o.y)){W.remove(o);W.place({kind:'tree',x:o.x,y:o.y,t:o.t||'oak',v:rint(0,3),hp:5});}}
  }
  for(let i=0;i<3;i++)W.addRandom('rock',12,{v:rint(0,1),ore:Math.random()<.2,hp:4});
  W.addRandom('ruin',12,{v:'crate',w:1,h:1,searched:false});
  G.rain=false;G.bloodMoon=false;G.merchant=null;
  G.spawnDirs=pickDirs();
  spawnWanderers();
  AU.mode='day';sfx('dawn');
  if(prevDay>=WIN_NIGHTS&&!G.endless){victory();return;}
  UI.openDawn(rep);
}
function expeditionResult(s){
  s.away=false;const d=doorPos();s.x=d.x+rnd(-12,12);s.y=d.y+4;
  const sc=s.trait==='scout',st=s.trait==='strong',risk=G.mods.expRisk*(sc?.5:1);
  if(G.day>=4&&Math.random()<.05*risk){G.survivors.splice(G.survivors.indexOf(s),1);return `${s.name} 在远征中遇难了……`;}
  const m=G.mods.expLoot*(sc?1.5:1)*G.D.res*(1+G.day*.05),ms=st?1.5:1;
  const L={wood:Math.round(rint(3,8)*m*ms),stone:Math.round(rint(2,6)*m*ms),scrap:Math.round((rint(1,4)+Math.floor(G.day/3))*m),food:Math.round(rint(2,6)*m),seed:Math.round(rint(0,2)*m)};
  give(L,undefined,undefined,true);
  let t=`${s.name} 远征归来：${fmtRes(L)}`;
  if(Math.random()<.16*risk){s.injured=1;s.hp=Math.round(s.maxHp*.35);t+='（受了伤，要休息一天）';}
  if(Math.random()<.14){const n=joinNewSurvivor();t+=`，还带回了幸存者 ${n.name}！`;}
  if(s.job==='explore')s.job='gather';
  return t;
}
function rollEvent(){
  if(G.day<2)return;
  const r=Math.random(),W=G.world;
  if(r<.2){G.rain=true;for(const o of W.objects)if(o.kind==='plot')o.watered=true;UI.banner('下雨了 · 农田自动浇水','#a8d8ff');msg('今天下雨，所有农田都浇透了。','good');}
  else if(r<.38){spawnMerchant();UI.banner('流浪商人来到营地','#e0b0ff');msg('流浪商人在小屋旁摆摊，去看看吧。','good');}
  else if(r<.6){W.addRandom('ruin',14,{v:'drop',w:1,h:1,searched:false});UI.banner('空投补给落地了','#ffe080');msg('空投箱落在了地图上（小地图金色标记）。','good');}
  else if(r<.74){spawnLostSurvivor();UI.banner('收到求救信号','#fff0a0');msg('有幸存者在野外求救（小地图黄色感叹号）。','good');}
  else if(r<.86&&G.day>=4){G.bloodMoon=true;UI.banner('血月将至','#ff6050');msg('今晚是血月，尸潮数量增加 50%！','bad');}
}
function spawnLostSurvivor(){
  const W=G.world;for(let t=0;t<300;t++){const x=2+Math.floor(Math.random()*(MW-4)),y=2+Math.floor(Math.random()*(MH-4));
    if(Math.hypot(x-CX,y-CY)>15&&W.free(x,y)){G.survivors.push(makeSurvivor(x*TS+8,y*TS+10,false));return;}}
}
function scaleWalls(f){for(const o of G.world.objects)if(o.kind==='bld'&&BLD[o.type].wall){o.maxHp=Math.round(o.maxHp*f);o.hp=Math.round(o.hp*f);}}

/* ---------- 玩家 ---------- */
const DIRV=[[0,1],[0,-1],[-1,0],[1,0]];
function updatePlayer(dt){
  if(P.hitT>0)P.hitT-=dt;
  if(P.down){P.downT-=dt;if(P.downT<=0){P.down=false;const d=doorPos();P.x=d.x;P.y=d.y;P.hp=Math.round(P.maxHp*.5);P.inv=2;msg('你在小屋里醒了过来。');}return;}
  if(P.inv>0)P.inv-=dt;
  P.cd-=dt;P.slingCd-=dt;
  let mx=0,my=0;
  if(!UI.typing){if(K.a||K.arrowleft)mx--;if(K.d||K.arrowright)mx++;if(K.w||K.arrowup)my--;if(K.s||K.arrowdown)my++;}
  const moving=mx||my;
  if(P.fish&&P.fish.ph!=='game'&&moving){P.fish=null;}
  if(P.chan&&moving){P.chan=null;msg('搜刮被打断了。');}
  if(moving&&!(P.fish&&P.fish.ph==='game')){
    const l=Math.hypot(mx,my),sp=82*G.mods.speed*dt;moveEnt(P,mx/l*sp,my/l*sp,'p');setDirAnim(P,mx,my,dt);
  } else if(!P.swing)P.fr=0;
  if(P.swing){P.swing.t+=dt;if(P.swing.t>=P.swing.T)P.swing=null;}
  if(P.chan){P.chan.t+=dt;if(P.chan.t>=P.chan.T){const o=P.chan.obj;P.chan=null;if(G.world.objects.has(o))lootRuin(o);}}
  if(P.fish)updateFishing(dt);
  else if(!UI.buildMode&&(M.down||K[' ']))tryAction(M.down);
  if(M.rdown&&!UI.buildMode)shootSling();
  // 白天脱战回血
  if(G.phase==='day'&&G.time-P.lastHurt>5&&P.hp<P.maxHp){P.regenT+=dt;if(P.regenT>2){P.regenT=0;P.hp++;}}
}
function playerHurt(d){
  if(P.down||P.inv>0)return;P.hp-=d;P.lastHurt=G.time;P.hitT=.15;sfx('hurt');shake(2.5);UI.hurtFlash=.35;
  if(P.hp<=0){P.hp=0;P.down=true;P.downT=8;P.fish=null;P.chan=null;const lost=Math.floor(G.res.food*.3);G.res.food-=lost;
    msg(`你被打倒了！8 秒后在小屋醒来${lost?`，丢失了 ${lost} 份食物`:''}。`,'bad');}
}
function nearestInteract(wx,wy,rad){
  const W=G.world,tx0=Math.floor((wx-rad)/TS),tx1=Math.floor((wx+rad)/TS),ty0=Math.floor((wy-rad)/TS),ty1=Math.floor((wy+rad)/TS);
  let best=null,bd=1e9;
  for(let y=ty0;y<=ty1;y++)for(let x=tx0;x<=tx1;x++){const o=W.at(x,y);if(!o||o.kind==='stump'||(o.kind==='bld'))continue;
    const d=rectDist(wx,wy,o.x*TS,o.y*TS,o.w*TS,o.h*TS);if(d<bd){bd=d;best=o;}}
  return best;
}
function npcAt(wx,wy,rad){
  let best=null,bd=rad;
  for(const s of G.survivors){if(s.recruited||s.away)continue;const d=Math.hypot(s.x-wx,s.y-8-wy);if(d<bd){bd=d;best=s;}}
  if(G.merchant){const d=Math.hypot(G.merchant.x-wx,G.merchant.y-8-wy);if(d<bd)best=G.merchant;}
  return best;
}
function tryAction(fromMouse){
  if(P.cd>0||P.chan||P.down)return;
  const W=G.world;let wx,wy;
  if(fromMouse){wx=M.wx;wy=M.wy;}else{const v=DIRV[P.dir];wx=P.x+v[0]*13;wy=P.y-3+v[1]*13;}
  const npc=npcAt(wx,wy,fromMouse?12:20);
  if(npc&&dist(P,npc)<40){P.cd=.4;M.down=false;K[' ']=false;if(npc===G.merchant)UI.openMerchant();else UI.openRecruit(npc);return;}
  let tx=Math.floor(wx/TS),ty=Math.floor(wy/TS),o=W.at(tx,ty);
  if(!fromMouse&&(!o||o.kind==='stump'||o.kind==='bld'))o=nearestInteract(wx,wy,10);
  if(o&&o.kind!=='bld'&&o.kind!=='stump'&&objDist(P,o)<(o.kind==='core'?26:22)){if(useObject(o))return;}
  if(fromMouse&&W.ground(tx,ty)===WA&&Math.hypot(tx*TS+8-P.x,ty*TS+8-P.y)<3.4*TS){startFishing(tx,ty);return;}
  if(!fromMouse){for(let r=1;r<=3;r++){const v=DIRV[P.dir],x=Math.floor((P.x+v[0]*r*TS)/TS),y=Math.floor((P.y-4+v[1]*r*TS)/TS);if(W.ground(x,y)===WA){startFishing(x,y);return;}if(W.blocked(x,y,'p'))break;}}
  melee(fromMouse?Math.atan2(wy-(P.y-6),wx-P.x):Math.atan2(DIRV[P.dir][1],DIRV[P.dir][0]));
}
function faceAngle(a){const c=Math.cos(a),s=Math.sin(a);P.dir=Math.abs(c)>Math.abs(s)?(c<0?2:3):(s<0?1:0);}
function useObject(o){
  const W=G.world,cx=o.x*TS+o.w*8,cy=o.y*TS+o.h*8;faceAngle(Math.atan2(cy-P.y,cx-P.x));
  switch(o.kind){
    case 'tree':{
      P.cd=.42/G.mods.chop;P.swing={t:0,T:.25,a:Math.atan2(cy-P.y,cx-P.x),tool:'axe'};o.hp--;o.shake=.25;sfx('chop');
      burst(cx,cy-6,['#8f5c2f','#c99a5e','#4c9236'],5,50,.5,1);
      if(o.hp<=0)fellTree(o,P);return true;}
    case 'rock':{
      P.cd=.45/G.mods.chop;P.swing={t:0,T:.25,a:Math.atan2(cy-P.y,cx-P.x),tool:'pick'};o.hp--;o.shake=.2;sfx('mine');
      burst(cx,cy-2,['#b3ada2','#dcd8cf','#8b857a'],5,55,.45,1);
      if(o.hp<=0)breakRock(o,P);return true;}
    case 'bush':
      P.cd=.35;if(o.berries){o.berries=false;give({food:rint(1,2)},cx,cy-12);sfx('harvest');}else msg('浆果还没长出来，明天再来。');return true;
    case 'ruin':
      if(o.searched){msg('这里已经搜过了。');P.cd=.5;return true;}
      P.chan={obj:o,t:0,T:o.v==='drop'?1.6:1.2};P.cd=.3;sfx('click');return true;
    case 'plot':return usePlot(o,P,true);
    case 'core':
      P.cd=.5;M.down=false;K[' ']=false;
      if(G.phase==='day')UI.openSleep();else msg('撑住！天亮前不能休息。','warn');return true;
  }
  return false;
}
function usePlot(o,who,isPlayer){
  const cx=o.x*TS+8,cy=o.y*TS+8;
  if(isPlayer){P.cd=.35;}
  if(o.crop&&o.crop.g>=1){
    const n=2+G.mods.cropBonus+(Math.random()<.5?1:0);const L={food:n,seed:1+(Math.random()<.35?1:0)};give(L,cx,cy-10);o.crop=null;sfx('harvest');
    burst(cx,cy,['#a8dc5e','#f2e6ee'],6,40,.5,1);return true;}
  if(o.crop&&!o.watered){o.watered=true;sfx('water');if(isPlayer)P.swing={t:0,T:.3,a:Math.atan2(cy-P.y,cx-P.x),tool:'can'};burst(cx,cy-2,['#8fc8ff','#d8f0ff'],8,30,.5,1,80);return true;}
  if(!o.crop){if(G.res.seed>0){G.res.seed--;o.crop={g:0};sfx('plant');if(G.rain)o.watered=true;return true;}if(isPlayer)msg('没有种子了：搜刮废墟、远征或收获作物都能得到种子。');return true;}
  if(isPlayer)msg('作物正在生长……');return true;
}
function fellTree(o,who){
  const W=G.world,cx=o.x*TS+8,cy=o.y*TS+8;W.remove(o);W.place({kind:'stump',x:o.x,y:o.y,t:o.t,age:0});
  const n=Math.round((who===P?rint(3,5):rint(2,3))*G.D.res);give({wood:n,seed:Math.random()<.12?1:0},cx,cy-20,who!==P);burst(cx,cy-20,['#4c9236','#72b843','#2d6630'],14,70,.8,2);
  if(who===P){G.obj.trees++;}
}
function breakRock(o,who){
  const W=G.world,cx=o.x*TS+8,cy=o.y*TS+8;W.remove(o);
  const L={stone:Math.round(rint(2,4)*G.D.res*(o.v?1.5:1))};if(o.ore)L.scrap=rint(1,3);give(L,cx,cy-12,who&&who!==P);if(!who||who===P)sfx('break');
}
function lootRuin(o){
  const m=G.mods.loot*G.D.res,L={};const add=(k,a,b)=>{const n=Math.round(rint(a,b)*m);if(n>0)L[k]=(L[k]||0)+n;};
  if(o.v==='house'){add('wood',2,5);add('scrap',1,3);add('food',1,4);if(Math.random()<.6)add('seed',1,3);}
  else if(o.v==='car'){add('scrap',3,6);if(Math.random()<.5)add('food',1,2);}
  else if(o.v==='crate'){add('food',1,3);add(Math.random()<.5?'seed':'stone',1,3);}
  else {add('food',4,7);add('scrap',3,6);add('wood',4,8);add('stone',3,6);add('seed',2,4);}
  o.searched=true;G.stats.searched++;G.obj.search++;G.world.mapDirty=true;
  const cx=o.x*TS+o.w*8,cy=o.y*TS;give(L,cx,cy);
  const ch=o.v==='house'?.3:o.v==='car'?.15:0;
  if(Math.random()<ch){const s=makeSurvivor(cx+rnd(-6,6),(o.y+o.h)*TS+10,false);G.survivors.push(s);msg(`废墟里躲着一个幸存者：${s.name}！`,'good');}
}
function melee(a){
  P.cd=.36;P.swing={t:0,T:.2,a,tool:'sword'};faceAngle(a);sfx('swing');
  const hx=P.x,hy=P.y-6,dmg=14*G.mods.pDmg;
  zombiesNear(hx,hy,30,z=>{
    const zx=z.x-hx,zy=z.y-6-hy,d=Math.hypot(zx,zy);if(d>24+z.sr)return;
    let da=Math.atan2(zy,zx)-a;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)>1.15&&d>8)return;
    hurtZombie(z,dmg);const k=z.type==='boss'?1:z.type==='brute'?3:7;moveEnt(z,zx/(d||1)*k,zy/(d||1)*k,'z');
  });
}
function shootSling(){
  if(P.slingCd>0||P.down||P.fish)return;
  if(G.res.stone<=0){if(P.slingCd>-1){msg('没有石头当弹药了。');}P.slingCd=1;return;}
  P.slingCd=.5;if(Math.random()>=G.mods.slingFree)G.res.stone--;
  const a=Math.atan2(M.wy-(P.y-8),M.wx-P.x);faceAngle(a);P.swing={t:0,T:.18,a,tool:'sling'};
  G.proj.push({k:'stone',x:P.x,y:P.y-8,vx:Math.cos(a)*250,vy:Math.sin(a)*250,dmg:13*G.mods.slingDmg,life:.65});sfx('sling');
}
/* 钓鱼 */
function startFishing(tx,ty){
  if(P.fish)return;P.cd=.3;faceAngle(Math.atan2(ty*TS+8-P.y,tx*TS+8-P.x));
  P.fish={ph:'cast',t:0,bx:tx*TS+8,by:ty*TS+9,wait:rnd(1.6,4.5)};P.swing={t:0,T:.35,a:Math.atan2(ty*TS+8-P.y,tx*TS+8-P.x),tool:'rod'};sfx('swing');
  M.down=false;K[' ']=false;
}
function fishHold(){return M.down||K[' '];}
function fishClick(){
  const f=P.fish;if(!f)return;
  if(f.ph==='bite'){
    let tot=0;for(const x of FISH)tot+=x.w;let r=Math.random()*tot,ft=FISH[0];for(const x of FISH){r-=x.w;if(r<=0){ft=x;break;}}
    Object.assign(f,{ph:'game',t:0,fish:ft,bar:.3,bv:0,fp:.5,fv:0,ft:.5,ftT:0,prog:.3,size:.26*(1+G.mods.fishBar)});
  } else if(f.ph==='wait'||f.ph==='cast'){P.fish=null;msg('收起了鱼竿。');}
}
function updateFishing(dt){
  const f=P.fish;f.t+=dt;
  if(f.ph==='cast'&&f.t>.4){f.ph='wait';f.t=0;sfx('splash');burst(f.bx,f.by,['#d8f0ff','#8fc8ff'],8,40,.5,1,120);}
  else if(f.ph==='wait'&&f.t>f.wait){f.ph='bite';f.t=0;sfx('bite');}
  else if(f.ph==='bite'&&f.t>1.0){P.fish=null;sfx('fail');msg('鱼跑掉了……下次看到「！」立刻点击。');}
  else if(f.ph==='game'){
    const hold=fishHold(),d=f.fish.diff;
    f.bv+=(hold?2.6:-2.3)*dt;f.bv=Math.max(-1.5,Math.min(1.5,f.bv));f.bar+=f.bv*dt;
    if(f.bar<0){f.bar=0;f.bv*=-.3;}if(f.bar>1-f.size){f.bar=1-f.size;f.bv*=-.3;}
    f.ftT-=dt;if(f.ftT<=0){f.ft=Math.random();f.ftT=rnd(.25,1.4)*(1.25-d);}
    f.fp+=(f.ft-f.fp)*Math.min(1,dt*(1.2+d*5))+Math.sin(f.t*(3+d*9))*dt*d*.6;f.fp=Math.max(0,Math.min(1,f.fp));
    const inside=f.fp>=f.bar-.02&&f.fp<=f.bar+f.size+.02;f.prog+=(inside?.32:-.21)*dt;
    if(f.prog>=1){const food=f.fish.food+G.mods.fishBonus;const L={food};if(f.fish.scrap)L.scrap=f.fish.scrap;give(L,P.x,P.y-24);
      addText(P.x,P.y-36,`钓到了${f.fish.name}！`,'#9fe0ff',true);sfx('catch');G.stats.fish++;f.ph='done';f.t=0;}
    else if(f.prog<=0){sfx('fail');msg(`${f.fish.name}挣脱了鱼钩……`);P.fish=null;}
  }
  else if(f.ph==='done'&&f.t>.5)P.fish=null;
}

/* ---------- 作物 ---------- */
function updateCrops(dt){
  if(G.phase!=='day')return;
  for(const o of G.world.objects)if(o.kind==='plot'&&o.crop&&o.watered&&o.crop.g<1)o.crop.g=Math.min(1,o.crop.g+dt/(DAY_SEC*1.25)*G.mods.crop);
}
function cropStage(c){return c.g>=1?3:c.g>=.55?2:c.g>=.2?1:0;}

/* ---------- 建造 ---------- */
function entityOnTile(tx,ty){
  const x0=tx*TS,y0=ty*TS,hit=e=>e.x+e.r>x0&&e.x-e.r<x0+TS&&e.y+e.r>y0&&e.y-e.r<y0+TS;
  if(hit(P))return true;for(const s of G.survivors)if(!s.away&&!s.inside&&hit(s))return true;
  for(const z of G.zombies)if(hit(z))return true;if(G.merchant&&hit(G.merchant))return true;return false;
}
function canPlace(type,tx,ty){
  const W=G.world;if(!W.inb(tx,ty))return '超出地图';
  if(Math.hypot(tx-CX,ty-CY)>BUILD_R)return '离小屋太远了';
  if(W.ground(tx,ty)===WA)return '不能建在水上';
  if(W.at(tx,ty))return '这里已经有东西了';
  if(type!=='plot'&&BLD[type].solid&&entityOnTile(tx,ty))return '有人挡着';
  if(!afford(costOf(type)))return '材料不够';
  return null;
}
function placeBuilding(type,tx,ty){
  const err=canPlace(type,tx,ty);if(err)return err;
  const W=G.world;pay(costOf(type));
  if(type==='plot')W.place({kind:'plot',x:tx,y:ty,watered:G.rain,crop:null});
  else{const hp=Math.round(BLD[type].hp*(BLD[type].wall?G.mods.wallHp:1));W.place({kind:'bld',type,x:tx,y:ty,hp,maxHp:hp,cd:0,ang:-Math.PI/2});G.stats.built++;if(type==='tower_arrow'||type==='tower_cannon')G.obj.tower++;}
  sfx('build');burst(tx*TS+8,ty*TS+12,['#c99a5e','#8b857a','#e8d8b0'],8,40,.5,1);
  return null;
}
function repairCost(o){
  if(o.kind==='core'){const f=1-o.hp/o.maxHp;return {wood:Math.max(1,Math.ceil(16*f)),stone:Math.max(1,Math.ceil(8*f))};}
  const c=costOf(o.type),f=1-o.hp/o.maxHp,r={};for(const k in c)r[k]=Math.max(1,Math.ceil(c[k]*.6*f));return r;
}
function repairObj(o){
  if(!o||(o.kind!=='bld'&&o.kind!=='core'))return '这里没有可修理的建筑';
  if(o.hp>=o.maxHp)return '它完好无损';
  const c=repairCost(o);if(!afford(c))return '材料不够';
  pay(c);o.hp=o.maxHp;sfx('build');burst(o.x*TS+8,o.y*TS+8,['#e8d8b0','#c99a5e'],8,30,.5,1);G.world.flowDirty=true;return null;
}
function removeObj(o){
  if(!o||(o.kind!=='bld'&&o.kind!=='plot'))return '这里没有可拆除的建筑';
  const W=G.world;if(o.kind==='bld'){const c=costOf(o.type),r={};for(const k in c)r[k]=Math.floor(c[k]*.5*o.hp/o.maxHp);give(r,o.x*TS+8,o.y*TS);}
  W.remove(o);sfx('break');burst(o.x*TS+8,o.y*TS+10,['#c99a5e','#8b857a'],8,40,.5,1);return null;
}

/* ---------- 建筑行为 ---------- */
function updateBuildings(dt){
  const m=G.mods;
  for(const o of G.world.objects){
    if(o.shake>0)o.shake-=dt;if(o.hitT>0)o.hitT-=dt;
    if(o.kind!=='bld')continue;
    if(o.type==='tower_arrow'||o.type==='tower_cannon'){
      o.cd-=dt*m.towerRate;if(o.cd>0)continue;
      const def=BLD[o.type],cx=o.x*TS+8,cy=o.y*TS+8;let best=null,bv=Infinity;
      zombiesNear(cx,cy,def.range*TS,z=>{if(z.fd<bv){bv=z.fd;best=z;}});
      if(!best){o.cd=.2;continue;}
      o.ang=Math.atan2(best.y-6-(cy-12),best.x-cx);
      if(o.type==='tower_arrow'){
        fireArrow(cx,cy-12,best,def.dmg*m.arrowDmg,m.burn);
        if(m.multi){const others=[];zombiesNear(cx,cy,def.range*TS,z=>{if(z!==best)others.push(z);});for(let i=0;i<m.multi;i++){const t=others.length?others.splice(Math.floor(Math.random()*others.length),1)[0]:best;fireArrow(cx,cy-12,t,def.dmg*m.arrowDmg,m.burn,i+1);}}
        sfx('shoot');
      } else {G.proj.push({k:'shell',sx:cx,sy:cy-14,tx:best.x+best.vx*.6,ty:best.y+best.vy*.6,t:0,T:Math.max(.45,Math.hypot(best.x-cx,best.y-cy)/150),dmg:def.dmg*m.cannonDmg,aoe:def.aoe*m.aoe});sfx('boom');}
      o.cd=def.cd;
    } else if(o.type==='spikes'){
      o.cd-=dt;if(o.cd>0)continue;o.cd=BLD.spikes.cd;let hit=false;
      zombiesNear(o.x*TS+8,o.y*TS+8,11,z=>{if(z.type!=='boss'||Math.random()<.5){hurtZombie(z,BLD.spikes.dmg*m.spike,null,true);hit=true;}});
      if(hit){o.hp-=m.spike>1?2.5:4;if(o.hp<=0)destroyObj(o);}
    }
  }
}
function fireArrow(x,y,z,dmg,burn,spread){
  const t=Math.hypot(z.x-x,z.y-6-y)/300,tx=z.x+z.vx*t,ty=z.y-6+z.vy*t;let a=Math.atan2(ty-y,tx-x);if(spread)a+=(spread%2?1:-1)*.06*Math.ceil(spread/2);
  G.proj.push({k:'arrow',x,y,vx:Math.cos(a)*300,vy:Math.sin(a)*300,dmg,burn,life:Math.min(1.2,t*1.6+.1)});
}
function damageObj(o,d){
  o.hp-=d;o.hitT=.15;
  if(o.kind==='core'&&(!G.coreWarnT||G.time-G.coreWarnT>12)){G.coreWarnT=G.time;msg('僵尸在攻击小屋！','bad');sfx('alarm');}
  if(o.hp<=0)destroyObj(o);
}
function destroyObj(o){
  if(o.kind==='core'){o.hp=0;gameOver();return;}
  const W=G.world;if(!W.objects.has(o))return;W.remove(o);
  burst(o.x*TS+8,o.y*TS+6,['#8b5a2b','#c99a5e','#8b857a','#5e3a1a'],14,70,.8,2);sfx('break');
  if(o.kind==='bld'&&o.type!=='spikes'&&o.type!=='torch')msg(`${BLD[o.type].name}被摧毁了！`,'bad');
}

/* ---------- 僵尸 ---------- */
function hurtZombie(z,d,src,quiet){
  if(z.dead)return;z.hp-=d;z.hitT=.1;
  if(!quiet){addText(z.x+rnd(-3,3),z.y-z.sr*2-12,Math.round(d)+'',d>=25?'#ffd040':'#ffffff');sfx('hit');}
  burst(z.x,z.y-8,['#5a7a3a','#7a1f1f'],3,40,.4,1);
  if(z.hp<=0)killZombie(z);
}
function killZombie(z){
  z.dead=true;G.stats.kills++;G.nightKills++;sfx('zdie');burst(z.x,z.y-6,['#5a7a3a','#7a1f1f','#3a2a20',z.look.shirt],12,60,.7,2);
  if(G.mods.leech&&!P.down)P.hp=Math.min(P.maxHp,P.hp+G.mods.leech);
  if(z.type==='boss'){give({scrap:12,food:6},z.x,z.y-30);msg('尸王倒下了！','good');shake(5);}
  else if(z.type==='brute')give({scrap:2},z.x,z.y-20,true);
  else if(Math.random()<.1)give({scrap:1},z.x,z.y-16,true);
}
function attackObj(z,o){
  if(z.acd>0)return;z.acd=z.cd;damageObj(o,z.bdmg);
  if(G.mods.thorns&&o.kind==='bld'&&BLD[o.type].wall)hurtZombie(z,G.mods.thorns,null,true);
  burst(o.x*TS+8+rnd(-4,4),o.y*TS+8,['#c99a5e','#8b857a'],3,40,.4,1);
  if(onScreen(z.x,z.y))sfx('hit');
}
function onScreen(x,y){return Math.abs(x-camX)<W/Z/2+20&&Math.abs(y-camY)<H/Z/2+20;}
function nearestBuilding(z,r){
  const W=G.world,tx=Math.floor(z.x/TS),ty=Math.floor(z.y/TS),R=Math.ceil(r/TS);let best=null,bd=r;
  for(let y=ty-R;y<=ty+R;y++)for(let x=tx-R;x<=tx+R;x++){const o=W.at(x,y);if(o&&(o.kind==='bld'&&BLD[o.type].solid||o.kind==='core')){const d=objDist(z,o);if(d<bd){bd=d;best=o;}}}
  return best;
}
function updateZombie(z,dt){
  const W=G.world,t=ZT[z.type];
  if(z.hitT>0)z.hitT-=dt;z.acd-=dt;if(z.chaseCd>0)z.chaseCd-=dt;
  if(z.burn>0){z.burn-=dt;z.burnT-=dt;if(z.burnT<=0){z.burnT=.5;hurtZombie(z,3,null,true);if(z.dead)return;}if(Math.random()<.25)addPart(z.x+rnd(-4,4),z.y-8-Math.random()*10,0,-25,Math.random()<.5?'#ff9a30':'#ffd060',.4,1,0);}
  if((z.groanT-=dt)<=0){z.groanT=rnd(6,14);if(onScreen(z.x,z.y))sfx('groan');}
  const ox=z.x,oy=z.y;
  // 选目标
  let tgt=null;const aggro=(G.phase==='night'?6.5:5)*TS;
  if(!P.down&&z.chaseCd<=0&&dist2(z,P)<aggro*aggro&&W.los(z.x,z.y-4,P.x,P.y-4,'z'))tgt=P;
  if(!tgt)for(const s of G.survivors){if(!s.recruited||s.away||s.inside)continue;if(dist2(z,s)<(3.2*TS)**2){tgt=s;break;}}
  if(t.ranged){
    const shootAt=(x,y,ent,obj)=>{if(z.acd<=0){z.acd=z.cd;const a=Math.atan2(y-(z.y-8),x-z.x);G.proj.push({k:'spit',x:z.x,y:z.y-8,vx:Math.cos(a)*120,vy:Math.sin(a)*120,tx:x,ty:y,ent,obj,dmg:z.dmg,life:Math.hypot(x-z.x,y-z.y)/120});sfx('spit');}setDirAnim(z,x-z.x,y-z.y,0);z.fr=0;};
    if(tgt&&dist(z,tgt)<t.ranged){shootAt(tgt.x,tgt.y-6,tgt,null);z.vx=z.vy=0;return;}
    if(!tgt&&z.mode!=='wander'){const b=nearestBuilding(z,t.ranged*.85);if(b){shootAt(b.x*TS+b.w*8,b.y*TS+b.h*8,null,b);z.vx=z.vy=0;return;}}
  }
  let mx=0,my=0;
  if(tgt){
    const d=dist(z,tgt);
    if(d<z.r+tgt.r+6){if(z.acd<=0){z.acd=z.cd;if(tgt===P)playerHurt(z.dmg);else survivorHurt(tgt,z.dmg);}faceTo(z,tgt);z.vx=z.vy=0;return;}
    mx=tgt.x-z.x;my=tgt.y-z.y;
  } else if(z.mode==='wander'){
    z.wT-=dt;if(z.wT<=0){z.wT=rnd(2,5);const a=Math.random()*6.283,go=Math.random()<.65;z.nx=go?Math.cos(a):0;z.ny=go?Math.sin(a):0;}
    mx=z.nx*.5;my=z.ny*.5;
  } else {
    const tx=Math.floor(z.x/TS),ty=Math.floor(z.y/TS),k=ty*MW+tx;z.fd=W.flow[k];
    const core=W.core;
    if(objDist(z,core)<z.r+3){attackObj(z,core);faceTo(z,{x:(core.x+1.5)*TS,y:(core.y+1)*TS});z.vx=z.vy=0;return;}
    let best=null,bv=Infinity;
    for(const [dx,dy] of DIRS8){const nx=tx+dx,ny=ty+dy;if(!W.inb(nx,ny))continue;const ec=W.enterCost(nx,ny);if(ec===Infinity)continue;
      if(dx&&dy&&(W.blocked(tx+dx,ty,'z')||W.blocked(tx,ty+dy,'z')))continue;const v=W.flow[ny*MW+nx]+Math.max(ec,1)*(dx&&dy?1.414:1);if(v<bv){bv=v;best=[nx,ny];}}
    if(!best||z.fd===Infinity){mx=CX*TS-z.x;my=CY*TS-z.y;}
    else{
      const o=W.at(best[0],best[1]);
      if(o&&isSolid(o,'z')&&objDist(z,o)<z.r+4){attackObj(z,o);faceTo(z,{x:o.x*TS+8,y:o.y*TS+8});z.vx=z.vy=0;return;}
      mx=best[0]*TS+8-z.x;my=best[1]*TS+8-z.y;
    }
  }
  if(z.nudge>0){z.nudge-=dt;mx=z.nx;my=z.ny;}
  const len=Math.hypot(mx,my);
  if(len>.001){
    const sp=z.spd*(z.mode==='wander'&&!tgt?.6:1)*dt;moveEnt(z,mx/len*sp,my/len*sp,'z');
    const moved=Math.hypot(z.x-ox,z.y-oy);
    if(moved<sp*.25){
      z.stuck+=dt;
      if(tgt&&z.stuck>.3){const fx=Math.floor((z.x+mx/len*9)/TS),fy=Math.floor((z.y+my/len*9)/TS),o=W.at(fx,fy);if(o&&o.kind==='bld'&&isSolid(o,'z')){attackObj(z,o);z.stuck=0;}}
      if(z.stuck>.9){z.stuck=0;z.nudge=.45;const a=Math.random()*6.283;z.nx=Math.cos(a);z.ny=Math.sin(a);if(tgt)z.chaseCd=2.5;}
    } else z.stuck=Math.max(0,z.stuck-dt);
    setDirAnim(z,mx,my,dt*.8);
  } else z.fr=0;
  z.vx=(z.x-ox)/dt;z.vy=(z.y-oy)/dt;
}
function separate(){
  for(const z of G.zombies){if(z.dead)continue;
    zombiesNear(z.x,z.y,z.sr+8,o=>{if(o===z)return;const dx=z.x-o.x,dy=z.y-o.y,d=Math.hypot(dx,dy)||.01,min=(z.sr+o.sr)*.8;
      if(d<min){const push=(min-d)*.25;moveEnt(z,dx/d*push,dy/d*push,'z');}});}
}

/* ---------- 幸存者 ---------- */
function survivorHurt(s,d){
  s.hp-=d;s.hitT=.15;s.lastHurt=G.time;
  if(s.hp<=0){G.survivors.splice(G.survivors.indexOf(s),1);if(s.task&&s.task.obj)s.task.obj.res=0;msg(`${s.name} 牺牲了……`,'bad');burst(s.x,s.y-8,['#7a1f1f','#c04040'],12,50,.7,2);}
}
function walkPath(s,dt){
  if(!s.path)return true;if(!s.path.length){s.path=null;return true;}
  const [tx,ty]=s.path[0],gx=tx*TS+8,gy=ty*TS+10,dx=gx-s.x,dy=gy-s.y,d=Math.hypot(dx,dy);
  if(d<2.5){s.path.shift();if(!s.path.length){s.path=null;return true;}return false;}
  if(G.world.blocked(tx,ty,'p')){s.path=null;s.task=null;return false;}
  const sp=Math.min(d,54*dt),ox=s.x,oy=s.y;moveEnt(s,dx/d*sp,dy/d*sp,'p');
  if(Math.hypot(s.x-ox,s.y-oy)<sp*.2){s.stuck+=dt;if(s.stuck>.8){s.x=gx;s.y=gy;s.stuck=0;}}else s.stuck=0;
  setDirAnim(s,dx,dy,dt);return false;
}
function goTile(s,tx,ty,adj){
  const p=G.world.findPath(Math.floor(s.x/TS),Math.floor(s.y/TS),tx,ty,adj);
  if(p===null)return false;s.path=p;return true;
}
function eff(s){return (s.trait==='hard'?1.5:1)*G.mods.work*(s.injured>0?.5:1);}
function findResource(s){
  const W=G.world;let best=null,bd=1e9;
  for(const o of W.objects){if((o.kind!=='tree'&&o.kind!=='rock')||o.res||(o.noPath&&o.noPath>G.time))continue;
    const dc=Math.hypot(o.x-CX,o.y-CY);if(dc>16)continue;const d=Math.hypot(o.x*TS+8-s.x,o.y*TS+8-s.y)+(o.kind==='rock'&&G.res.stone>G.res.wood?60:0)+(o.kind==='tree'&&G.res.wood>G.res.stone*2?80:0);if(d<bd){bd=d;best=o;}}
  return best;
}
function updateSurvivor(s,dt){
  if(s.hitT>0)s.hitT-=dt;
  if(!s.recruited){s.fr=0;if(dist(s,P)<60)faceTo(s,P);return;}
  if(s.away||s.inside)return;
  s.cd-=dt;
  const W=G.world;
  if(G.phase==='night'&&s.job!=='guard'){
    const d=doorPos();
    if(!s.path&&!s.goingIn){s.goingIn=true;if(!goTile(s,Math.floor(d.x/TS),Math.floor(d.y/TS),false)){s.inside=true;s.goingIn=false;return;}}
    if(walkPath(s,dt)||Math.hypot(s.x-d.x,s.y-d.y)<8){s.inside=true;s.goingIn=false;s.path=null;}
    return;
  }
  s.goingIn=false;
  if(s.job==='guard'){guardAI(s,dt);return;}
  if(s.job==='explore'){
    if(G.phase!=='day'){s.job='gather';return;}
    if(!s.path&&!s.leaving){s.leaving=true;const tx=Math.floor(s.x/TS),ty=Math.floor(s.y/TS);const cands=[[0,ty],[MW-1,ty],[tx,0],[tx,MH-1]].sort((a,b)=>Math.hypot(a[0]-tx,a[1]-ty)-Math.hypot(b[0]-tx,b[1]-ty));
      let ok=false;for(const [ex,ey] of cands){for(let k=0;k<12&&!ok;k++){const xx=ex===0||ex===MW-1?ex:Math.max(0,Math.min(MW-1,ex+((k>>1)*(k%2?1:-1)))),yy=ey===0||ey===MH-1?ey:Math.max(0,Math.min(MH-1,ey+((k>>1)*(k%2?1:-1))));if(!W.blocked(xx,yy,'p')&&goTile(s,xx,yy,false))ok=true;}if(ok)break;}
      if(!ok)s.path=[];}
    if(walkPath(s,dt)){s.away=true;s.leaving=false;s.returnDay=G.day+1;msg(`${s.name} 出发远征了，明早回来。`);}
    return;
  }
  s.leaving=false;
  if(s.injured>0||s.job==='rest'){idleAI(s,dt,3);return;}
  if(s.job==='gather')gatherAI(s,dt);else if(s.job==='farm')farmAI(s,dt);else idleAI(s,dt,3);
}
function idleAI(s,dt,rad){
  if(s.path){walkPath(s,dt);return;}
  s.idleT-=dt;s.fr=0;
  if(s.idleT<=0){s.idleT=rnd(2,6);for(let t=0;t<10;t++){const x=CX+rint(-rad-2,rad+2),y=CY+rint(1,rad+2);if(!G.world.blocked(x,y,'p')){goTile(s,x,y,false);break;}}}
}
function gatherAI(s,dt){
  const W=G.world;let t=s.task;
  if(t&&!W.objects.has(t.obj)){s.task=null;s.path=null;t=null;}
  if(!t){
    if(s.idleT>0){s.idleT-=dt;idleAI(s,dt,2);return;}
    const o=findResource(s);if(!o){s.idleT=4;return;}
    if(!goTile(s,o.x,o.y,true)){o.noPath=G.time+40;s.idleT=1;return;}
    o.res=s.id;s.task={obj:o,ph:'walk'};return;
  }
  if(t.ph==='walk'){if(walkPath(s,dt))t.ph='work';return;}
  const o=t.obj;faceTo(s,{x:o.x*TS+8,y:o.y*TS+8});
  if(s.cd<=0){s.cd=1.5/eff(s);o.hp--;o.shake=.2;if(onScreen(s.x,s.y))sfx(o.kind==='tree'?'chop':'mine');s.swing=.2;
    if(o.hp<=0){if(o.kind==='tree')fellTree(o,s);else breakRock(o,s);s.task=null;}}
  if(s.swing>0)s.swing-=dt;
}
function farmAI(s,dt){
  const W=G.world;let t=s.task;
  if(t&&!W.objects.has(t.obj)){s.task=null;s.path=null;t=null;}
  if(!t){
    if(s.idleT>0){s.idleT-=dt;idleAI(s,dt,2);return;}
    let best=null,bv=1e9;
    for(const o of W.objects){if(o.kind!=='plot'||(o.res&&o.res!==s.id))continue;
      let pr=-1;if(o.crop&&o.crop.g>=1)pr=0;else if(o.crop&&!o.watered)pr=1;else if(!o.crop&&G.res.seed>0)pr=2;if(pr<0)continue;
      const v=pr*400+Math.hypot(o.x*TS-s.x,o.y*TS-s.y);if(v<bv){bv=v;best=o;}}
    if(!best){s.idleT=3;return;}
    if(!goTile(s,best.x,best.y,true)){s.idleT=2;return;}
    best.res=s.id;s.task={obj:best,ph:'walk'};return;
  }
  if(t.ph==='walk'){if(walkPath(s,dt)){t.ph='work';s.cd=.8/eff(s);}return;}
  faceTo(s,{x:t.obj.x*TS+8,y:t.obj.y*TS+8});
  if(s.cd<=0){usePlot(t.obj,s,false);t.obj.res=0;s.task=null;}
}
function guardAI(s,dt){
  const W=G.world;
  if(!s.post||W.blocked(s.post[0],s.post[1],'p')){
    for(let t=0;t<40;t++){const a=Math.random()*6.283,r=rnd(2.5,4.5),x=Math.round(CX+Math.cos(a)*r),y=Math.round(CY+.5+Math.sin(a)*r);if(!W.blocked(x,y,'p')&&!(y>=CY-1&&y<=CY&&x>=CX-1&&x<=CX+1)){s.post=[x,y];break;}}
    s.path=null;
  }
  if(s.post&&!s.path&&Math.hypot(s.x-(s.post[0]*TS+8),s.y-(s.post[1]*TS+10))>6)goTile(s,s.post[0],s.post[1],false);
  if(s.path){walkPath(s,dt);}
  if(s.cd<=0){
    const range=(6+G.mods.guardRange)*TS;let best=null,bd=1e9;
    zombiesNear(s.x,s.y,range,z=>{const d=dist2(z,s);if(d<bd){bd=d;best=z;}});
    if(best){s.cd=1.1;const dmg=7*(s.trait==='shot'?1.6:1)*G.mods.guardDmg;fireArrow(s.x,s.y-10,best,dmg,G.mods.burn);faceTo(s,best);if(onScreen(s.x,s.y))sfx('shoot');s.shootT=.25;}
    else s.cd=.25;
  }
  if(s.shootT>0)s.shootT-=dt;
  if(!s.path)s.fr=0;
}

/* ---------- 商人 ---------- */
const TRADES=[
  {give:{wood:8},get:{food:4}},{give:{stone:6},get:{scrap:3}},{give:{food:5},get:{seed:4}},{give:{scrap:4},get:{stone:8}},
  {give:{wood:10},get:{scrap:3}},{give:{food:6},get:{wood:10}},{give:{scrap:3},get:{food:5}},{give:{stone:5},get:{wood:8}},
  {give:{scrap:8,food:4},get:{perk:1}},
];
function spawnMerchant(){
  const d=doorPos();const offers=[];const pool=[...TRADES];
  for(let i=0;i<3;i++)offers.push(Object.assign({left:2},pool.splice(Math.floor(Math.random()*(pool.length-1)),1)[0]));
  offers.push(Object.assign({left:1},TRADES[TRADES.length-1]));
  G.merchant={x:d.x+3*TS,y:d.y+6,r:5,dir:0,fr:0,anim:0,offers,hitT:0};
}
function updateMerchant(){const m=G.merchant;m.fr=0;if(dist(m,P)<70)faceTo(m,P);}

/* ---------- 投射物与粒子 ---------- */
function updateProj(dt){
  const W=G.world;
  for(const q of G.proj){
    q.life-=dt;
    if(q.k==='arrow'||q.k==='stone'){
      q.x+=q.vx*dt;q.y+=q.vy*dt;let hit=null;
      zombiesNear(q.x,q.y+6,10,z=>{if(!hit)hit=z;});
      if(hit){hurtZombie(hit,q.dmg,q,q.k==='arrow'&&!onScreen(hit.x,hit.y));if(q.burn&&!hit.dead){hit.burn=3;}q.dead=true;}
      if(q.k==='stone'){const o=W.at(Math.floor(q.x/TS),Math.floor((q.y+6)/TS));if(o&&(o.kind==='tree'||o.kind==='rock'||o.kind==='ruin')){q.dead=true;burst(q.x,q.y,['#b3ada2'],3,30,.3,1);}}
      if(q.life<=0)q.dead=true;
    } else if(q.k==='shell'){
      q.t+=dt;if(q.t>=q.T){q.dead=true;explode(q.tx,q.ty,q.dmg,q.aoe);}
    } else if(q.k==='spit'){
      q.x+=q.vx*dt;q.y+=q.vy*dt;
      if(q.ent===P&&!P.down&&Math.hypot(P.x-q.x,P.y-6-q.y)<9){playerHurt(q.dmg);q.dead=true;}
      if(q.life<=0){q.dead=true;if(q.ent&&q.ent!==P&&G.survivors.includes(q.ent)&&Math.hypot(q.ent.x-q.x,q.ent.y-6-q.y)<14)survivorHurt(q.ent,q.dmg);else if(q.obj&&W.objects.has(q.obj))damageObj(q.obj,q.dmg);}
      if(q.dead)burst(q.x,q.y,['#9be04a','#6aa82a'],6,40,.4,1);
    }
  }
  G.proj=G.proj.filter(q=>!q.dead);
}
function explode(x,y,dmg,r){
  zombiesNear(x,y,r+8,z=>{hurtZombie(z,dmg*(z.type==='boss'?.7:1),null,!onScreen(z.x,z.y));});
  burst(x,y-4,['#ffd060','#ff9a30','#7a7068','#4a443e'],18,90,.6,2,60);G.flash.push({x,y,r:60,life:.25});
  if(onScreen(x,y))shake(1.5);
}
function updateFx(dt){
  for(const p of G.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.vx*=.96;}
  G.parts=G.parts.filter(p=>p.life>0);if(G.parts.length>900)G.parts.splice(0,G.parts.length-900);
  for(const t of G.texts){t.life-=dt;t.y-=18*dt;}G.texts=G.texts.filter(t=>t.life>0);
  if(G.flash)for(const f of G.flash)f.life-=dt;G.flash=(G.flash||[]).filter(f=>f.life>0);
  if(shakeAmt>0)shakeAmt=Math.max(0,shakeAmt-dt*12);
}

/* ---------- 天赋 ---------- */
function rollPerks(n){
  const out=[],pool=PERKS.filter(p=>(G.perks[p.id]||0)<p.max);
  for(let i=0;i<n&&pool.length;i++){
    const r=Math.random(),want=r<.12?2:r<.42?1:0;
    let cand=pool.filter(p=>p.r===want);if(!cand.length)cand=pool;
    const p=cand[Math.floor(Math.random()*cand.length)];out.push(p);pool.splice(pool.indexOf(p),1);
  }
  return out;
}
function takePerk(p){G.perks[p.id]=(G.perks[p.id]||0)+1;p.ap(G.mods);if(p.fx)p.fx();sfx('perk');}

/* ---------- 结局 ---------- */
function bestKey(){return 'mrnc_best_'+G.diff;}
function recordBest(n){try{const b=+(localStorage.getItem(bestKey())||0);if(n>b)localStorage.setItem(bestKey(),n);}catch(e){}}
function gameOver(){
  if(G.over)return;G.over=true;const n=G.day-1;recordBest(n);clearSave();sfx('fail');shake(6);
  setTimeout(()=>UI.openEnd(false,n),900);
}
function victory(){G.over=true;recordBest(WIN_NIGHTS);clearSave();UI.openEnd(true,WIN_NIGHTS);}

/* ---------- 存档 ---------- */
const SAVE_KEY='mrnc_save_v1';
const TRANSIENT=new Set(['shake','hitT','res','noPath','cd']);
function saveGame(){
  if(!G||G.demo||G.over)return false;
  try{
    const W=G.world;
    const objs=[...W.objects].map(o=>{const r={};for(const k in o)if(!TRANSIENT.has(k))r[k]=o[k];return r;});
    const sv=G.survivors.map(s=>({id:s.id,name:s.name,trait:s.trait,look:s.look,x:s.x,y:s.y,hp:s.hp,maxHp:s.maxHp,job:s.job,recruited:s.recruited,quote:s.quote,away:s.away,returnDay:s.returnDay,injured:s.injured,post:s.post,inside:false}));
    const data={v:1,seed:G.seed,diff:G.diff,day:G.day,clock:G.phase==='day'?G.clock:6*60,res:G.res,mods:G.mods,perks:G.perks,stats:G.stats,obj:G.obj,
      ground:Array.from(W.g).join(''),objects:objs,survivors:sv,player:{x:P.x,y:P.y,hp:Math.max(1,P.hp),maxHp:P.maxHp},
      rain:G.rain,blood:G.bloodMoon,dirs:G.spawnDirs,merchant:G.merchant?{x:G.merchant.x,y:G.merchant.y,offers:G.merchant.offers}:null,endless:G.endless,time:Date.now()};
    localStorage.setItem(SAVE_KEY,JSON.stringify(data));return true;
  }catch(e){return false;}
}
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY);}catch(e){return false;}}
function saveInfo(){try{const d=JSON.parse(localStorage.getItem(SAVE_KEY));return d?{day:d.day,diff:DIFF[d.diff]?DIFF[d.diff].name:'',n:d.survivors.filter(s=>s.recruited).length}:null;}catch(e){return null;}}
function clearSave(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
function loadGame(){
  let d;try{d=JSON.parse(localStorage.getItem(SAVE_KEY));}catch(e){return false;}
  if(!d||d.v!==1)return false;
  G=baseState(d.seed,d.diff);Object.assign(G,{day:d.day,clock:d.clock,res:d.res,mods:Object.assign({},BASE_MODS,d.mods),perks:d.perks,stats:d.stats,obj:d.obj||G.obj,rain:d.rain,bloodMoon:d.blood,spawnDirs:d.dirs||['N'],endless:!!d.endless});
  const W=G.world=new World(d.seed);for(let i=0;i<W.g.length;i++)W.g[i]=+d.ground[i];
  for(const o of d.objects){W.place(o);if(o.kind==='core')W.core=o;}
  P=G.player=Object.assign(makePlayer(),d.player);
  for(const s of d.survivors){G.survivors.push(reviveSurvivor(s));SID=Math.max(SID,s.id+1);}
  if(d.merchant)G.merchant=Object.assign({r:5,dir:0,fr:0,anim:0,hitT:0},d.merchant);
  W.groundDirty=true;W.computeFlow();spawnWanderers();AU.mode='day';
  return true;
}
