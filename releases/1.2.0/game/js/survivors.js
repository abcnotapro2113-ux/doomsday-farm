'use strict';
/* 末日农场 · 幸存者：工作、感染、伤口 */
let SID=1;
function pickName(){const used=new Set(G.survivors.map(s=>s.name));const pool=NAMES.filter(n=>!used.has(n));return pool.length?pool[Math.floor(Math.random()*pool.length)]:'幸存者'+SID;}
function reviveSurvivor(s){return Object.assign({r:5,dir:0,fr:0,anim:0,path:null,task:null,cd:0,hitT:0,lastHurt:-99,idleT:0,stuck:0,inside:false,carry:0,carryStone:0,sc:G?G.world:null,coughT:rnd(3,9),inf:null,infKnown:false,wound:null},s);}
function newInfection(){return {t:0,T:rnd(380,520)};}
function makeSurvivor(x,y,recruited){
  const tk=Object.keys(TRAITS),trait=tk[Math.floor(Math.random()*tk.length)],maxHp=trait==='strong'?90:60;
  const s=reviveSurvivor({id:SID++,name:pickName(),trait,look:randomLook(Math.random),x,y,hp:maxHp,maxHp,job:'rest',recruited,
    quote:QUOTES[Math.floor(Math.random()*QUOTES.length)],away:false,returnDay:0,post:null});
  if(!recruited&&Math.random()<(G.rule.recruitInf||.1)){s.inf=newInfection();s.inf.t=rnd(0,80);}
  return s;
}
function team(){return G.survivors.filter(s=>s.recruited);}
function capacity(){return 3+4*bldCount('dorm');}
function defaultJob(){for(const o of G.world.objects)if(o.kind==='plot')return 'farm';return 'rest';}
function joinNewSurvivor(){
  if(G.rule.noRecruit||team().length>=capacity())return null;
  const d=doorPos(),s=makeSurvivor(d.x+rnd(-10,10),d.y+4,true);s.job=defaultJob();G.survivors.push(s);G.stats.recruited++;G.obj.recruit++;return s;
}
function recruit(s){
  if(G.rule.noRecruit)return '挑战规则：不能招募幸存者';
  if(team().length>=capacity())return `床位不够（${team().length}/${capacity()}），先建宿舍`;
  s.recruited=true;s.job=defaultJob();G.stats.recruited++;G.obj.recruit++;if(s.special==='doctor')storyFlag('doctor');return null;
}
function jobCap(job){const b=JOB_BLD[job];return b?BLD[b].cap*bldCount(b):Infinity;}
function jobCount(job){return team().filter(s=>s.job===job).length;}
function jobBlock(s,job){
  if(s.away)return '远征中';const b=JOB_BLD[job];
  if(b&&!bldCount(b))return `需要先建${BLD[b].name}`;
  if(s.job!==job&&jobCount(job)>=jobCap(job))return `${BLD[JOB_BLD[job]].name}名额已满`;
  if(job==='explore'&&(G.phase==='night'||s.wound))return G.phase==='night'?'夜里不能出发':'受伤不能远征';
  return null;
}
function releaseTask(s){if(s.task){if(s.task.obj)s.task.obj.res=0;if(s.task.spot)G.fishRes&&G.fishRes.delete(s.task.spot.join(','));}s.task=null;s.path=null;}
function setJob(s,job){const err=jobBlock(s,job);if(err)return err;releaseTask(s);s.job=job;s.post=null;s.leaving=false;if(job==='explore')msg(`${s.name} 准备出发远征。`);return null;}
function checkJobs(){for(const job of Object.keys(JOB_BLD)){const list=team().filter(s=>s.job===job);const cap=jobCap(job);for(let i=cap;i<list.length;i++){releaseTask(list[i]);list[i].job='rest';msg(`${list[i].name} 没有${BLD[JOB_BLD[job]].name}可用，先去休息了。`,'warn');}}}
function infStage(s){if(!s.inf)return -1;return s.inf.t<s.inf.T*.5?0:s.inf.t<s.inf.T?1:2;}
function eff(s){return (s.trait==='hard'?1.5:1)*G.mods.work*(s.wound?.5:1)*(infStage(s)===1?.7:1);}

/* ---------- 受伤 / 尸变 ---------- */
function freeSpotNear(sc,x,y){const tx=Math.floor(x/TS),ty=Math.floor(y/TS);for(let r=0;r<5;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;if(!sc.blocked(tx+i,ty+j,'z')&&!sc.collides((tx+i)*TS+8,(ty+j)*TS+10,5,'z'))return [(tx+i)*TS+8,(ty+j)*TS+10];}return [x,y];}
function survivorHurt(s,d,src){
  if(!s.recruited)return;s.hp-=d;s.hitT=.15;s.lastHurt=G.time;
  const it=src&&ZT[src.type];
  if(it&&!s.inf&&Math.random()<it.inf*G.mods.infRes*(G.rule.inf||1)){s.inf=newInfection();s.infKnown=false;}
  if(!s.wound&&s.hp>0&&s.hp<s.maxHp*.6&&Math.random()<.35){s.wound=newWound();msg(`${s.name} 受伤了，要去医院处理伤口。`,'warn');}
  if(s.hp<=0)survivorDie(s,`${s.name} 牺牲了……`);
}
function survivorDie(s,text){
  const i=G.survivors.indexOf(s);if(i<0)return;G.survivors.splice(i,1);releaseTask(s);msg(text,'bad');
  const f=FXS;FXS=scOf(s);burst(s.x,s.y-8,['#7a1f1f','#c04040'],12,50,.7,2);FXS=f;
}
function survivorTurn(s){
  const i=G.survivors.indexOf(s);if(i<0)return;G.survivors.splice(i,1);releaseTask(s);
  if(s.away){msg(`${s.name} 在远征途中尸变了，再也没有回来……`,'bad');return;}
  const sc=scOf(s),fp=freeSpotNear(sc,s.x,s.y),z=makeZombie(Math.random()<.3?'runner':'walker',fp[0],fp[1],sc===G.world?(G.phase==='night'?'seek':'wander'):'indoor',sc);
  z.look=Object.assign(zombieLook('walker',Math.random),{shirt:s.look.shirt,shirtD:s.look.shirtD,pants:s.look.pants,pantsD:s.look.pantsD,hair:s.look.hair,style:s.look.style===2?0:s.look.style});delete z.look.key;
  z.chaseCd=0;sc.zombies.push(z);
  msg(sc===G.world?`${s.name} 尸变了！快处理掉它！`:`${s.name} 在${sc.name}里尸变了！快去救其他人！`,'bad');UI.banner(`${s.name} 尸变了`,'#9be04a');sfx('groan');sfx('alarm');shake(3);
  const f=FXS;FXS=sc;burst(s.x,s.y-10,['#7ab040','#c8f070','#5a7a3a'],16,60,.8,2);FXS=f;
}
function infectionCheck(){
  if(!bldCount('hospital'))return {err:'需要先建医院'};if(G.lastCheck===G.day)return {err:'今天已经检查过了'};
  G.lastCheck=G.day;storyFlag('checked');const found=[];
  for(const s of team())if(!s.away&&s.inf){s.infKnown=true;found.push(s);}
  sfx(found.length?'alarm':'perk');return {found};
}
function cureInfection(s){
  if(!s.inf)return '没有感染';if(G.res.med<3)return '需要 3 份药品';if(infStage(s)>=2)return '已经来不及了';
  G.res.med-=3;s.inf=null;s.infKnown=false;G.stats.cured++;sfx('perk');msg(`${s.name} 打了抗病毒药，感染被压住了。`,'good');return null;
}
function expel(s){const i=G.survivors.indexOf(s);if(i<0)return;G.survivors.splice(i,1);releaseTask(s);msg(`你把 ${s.name} 赶出了营地。`,'warn');}
function treatDone(pt,ok){
  if(!ok)return;G.stats.treated++;storyFlag('treated');
  if(pt===P){P.wound=null;P.hp=Math.min(P.maxHp,P.hp+40);msg('伤口处理好了，感觉好多了。','good');}
  else{pt.wound=null;pt.hp=Math.max(pt.hp,Math.round(pt.maxHp*.8));msg(`${pt.name} 的伤口处理好了。`,'good');}
}

/* ---------- 黎明结算 ---------- */
function dawnSurvivors(rep){
  const d=doorPos();
  for(const s of G.survivors)if(s.inside){s.inside=false;s.sc=G.world;s.x=d.x+rnd(-12,12);s.y=d.y+rnd(0,8);}
  for(const s of [...G.survivors])if(s.away&&s.returnDay<=G.day)rep.push(expeditionResult(s));
  const tm=team().filter(s=>!s.away),cooks=tm.filter(s=>s.trait==='cook').length,medics=tm.filter(s=>s.trait==='medic').length,smiths=tm.filter(s=>s.trait==='smith').length;
  const bonus=cooks*2+G.mods.foodDay;if(bonus){G.res.food+=bonus;rep.push(`厨师和粮仓带来 ${bonus} 份食物。`);}
  const eaters=1+tm.length;
  if(G.res.food>=eaters){G.res.food-=eaters;rep.push(`全营 ${eaters} 人吃掉了 ${eaters} 份食物。`);}
  else{const short=eaters-G.res.food;G.res.food=0;rep.push(`食物不够！有 ${short} 人挨饿。`);
    const pool=[...tm];for(let i=0;i<short;i++){if(!pool.length){P.hp=Math.max(1,P.hp-15);continue;}const s=pool.splice(Math.floor(Math.random()*pool.length),1)[0];s.hp-=28;if(s.hp<=0){G.survivors.splice(G.survivors.indexOf(s),1);rep.push(`${s.name} 饿得受不了，离开了营地……`);}}}
  const pcap=P.wound?Math.round(P.maxHp*.6):P.maxHp;P.hp=Math.min(pcap,P.hp+Math.round(P.maxHp*(.35+.15*medics)));
  for(const s of [...team()]){if(s.away)continue;if(s.wound){s.hp-=12;if(s.hp<=0){survivorDie(s,`${s.name} 的伤口恶化，没能撑过去……`);continue;}rep.push(`${s.name} 的伤口还没处理，情况在变差。`);}else s.hp=Math.min(s.maxHp,s.hp+Math.round(s.maxHp*(.5+.2*medics)));}
  const rep2=G.mods.autoRepair+smiths*.15;if(rep2>0){for(const o of G.world.objects)if(o.kind==='bld')o.hp=Math.min(o.maxHp,o.hp+o.maxHp*rep2);rep.push(`建筑自动修复了 ${Math.round(rep2*100)}%。`);}
  if(bldCount('hospital')&&medics){G.res.med+=medics;rep.push(`医生在医院配出了 ${medics} 份药品。`);}
  if(bldCount('hospital')&&tm.length&&G.day-(G.lastCheck||0)>=3)rep.push(`距离上次感染检查已经 ${G.day-(G.lastCheck||0)} 天了，去医院查一查吧。`);
  const sick=tm.filter(s=>s.infKnown);if(sick.length)rep.push(`已知感染者：${sick.map(s=>s.name).join('、')}，尽快打针或者隔离。`);
}
function expeditionResult(s){
  s.away=false;const d=doorPos();s.x=d.x+rnd(-12,12);s.y=d.y+4;s.sc=G.world;
  const sc=s.trait==='scout',st=s.trait==='strong',risk=G.mods.expRisk*(sc?.5:1);
  if(G.day>=4&&Math.random()<.05*risk){G.survivors.splice(G.survivors.indexOf(s),1);return `${s.name} 在远征中遇难了……`;}
  const m=G.mods.expLoot*(sc?1.5:1)*G.D.res*(1+G.day*.05),ms=st?1.5:1;
  const L={wood:Math.round(rint(3,8)*m*ms),plank:Math.round(rint(0,3)*m),stone:Math.round(rint(2,6)*m*ms),scrap:Math.round((rint(1,4)+Math.floor(G.day/3))*m),food:Math.round(rint(2,6)*m),seed:Math.round(rint(0,2)*m),med:Math.random()<.35?1:0};
  give(L,undefined,undefined,true);let t=`${s.name} 远征归来：${fmtRes(L)}`;
  if(Math.random()<.18*risk){s.wound=newWound();s.hp=Math.round(s.maxHp*.4);t+='（受了伤，要去医院处理）';}
  if(!s.inf&&Math.random()<.08*risk*(G.rule.inf||1))s.inf=newInfection();
  if(Math.random()<.14){const n=joinNewSurvivor();if(n){if(Math.random()<.15)n.inf=newInfection();t+=`，还带回了幸存者 ${n.name}！`;}}
  if(s.job==='explore')s.job=defaultJob();return t;
}

/* ---------- 移动与寻路 ---------- */
function walkPath(s,dt){
  if(!s.path)return true;if(!s.path.length){s.path=null;return true;}
  const sc=scOf(s),[tx,ty]=s.path[0],gx=tx*TS+8,gy=ty*TS+10,dx=gx-s.x,dy=gy-s.y,d=Math.hypot(dx,dy);
  if(d<2.5){s.path.shift();if(!s.path.length){s.path=null;return true;}return false;}
  if(sc.blocked(tx,ty,'p')){s.path=null;releaseTask(s);return false;}
  const sp=Math.min(d,54*dt),ox=s.x,oy=s.y;moveEnt(s,dx/d*sp,dy/d*sp,'p');
  if(Math.hypot(s.x-ox,s.y-oy)<sp*.2){s.stuck+=dt;if(s.stuck>.8){s.x=gx;s.y=gy;s.stuck=0;}}else s.stuck=0;
  setDirAnim(s,dx,dy,dt);return false;
}
function goTile(s,tx,ty,adj){const sc=scOf(s),p=sc.findPath(Math.floor(s.x/TS),Math.floor(s.y/TS),tx,ty,adj);if(p===null)return false;s.path=p;return true;}
function nearestBld(s,t){let best=null,bd=1e9;for(const o of bldsOf(t)){const d=objDist(s,o);if(d<bd){bd=d;best=o;}}return best;}

/* ---------- 每帧 ---------- */
function updateSurvivor(s,dt){
  if(s.hitT>0)s.hitT-=dt;
  if(s.inf&&(s.recruited||s.away)){s.inf.t+=dt;const st=infStage(s);
    if(st>=2){survivorTurn(s);return;}
    if(st===1&&!s.away){s.coughT-=dt;if(s.coughT<=0){s.coughT=rnd(6,12);const f=FXS;FXS=scOf(s);burst(s.x,s.y-18,['#9ac070','#c8e0a0'],4,20,.6,1,-20);FXS=f;if(onScreen(s.x,s.y,scOf(s)))sfx('cough');
      if(!s.symMsg&&s.recruited){s.symMsg=true;msg(`${s.name} 一直在咳嗽，脸色发青……`,'warn');}}}}
  if(s.special==='pilot'){pilotAI(s,dt);return;}
  if(!s.recruited){s.fr=0;if(scOf(P)===scOf(s)&&dist(s,P)<60)faceTo(s,P);return;}
  if(s.away||s.inside)return;
  s.cd-=dt;if(s.swing>0)s.swing-=dt;FXS=scOf(s);
  const sc=scOf(s);
  if(sc!==G.world){
    if(!s.path&&!goTile(s,sc.door.x,sc.door.y-1,false)){s.path=[];}
    if(walkPath(s,dt)){const o=sc.src;s.sc=G.world;if(o.kind==='core'){const d=doorPos();s.x=d.x;s.y=d.y;}else{s.x=(o.x+o.w/2)*TS;s.y=(o.y+o.h)*TS+10;}s.path=null;}
    FXS=G.world;return;
  }
  if(G.phase==='night'&&s.job!=='guard'){
    releaseTask(s);const d=doorPos();
    if(!s.goingIn){s.goingIn=true;if(!goTile(s,Math.floor(d.x/TS),Math.floor(d.y/TS),false))s.path=[];}
    if(walkPath(s,dt)||Math.hypot(s.x-d.x,s.y-d.y)<8){s.goingIn=false;goInside(s);}
    return;
  }
  s.goingIn=false;
  if(JOB_BLD[s.job]&&!bldCount(JOB_BLD[s.job])){s.job='rest';releaseTask(s);}
  switch(s.job){
    case 'guard':guardAI(s,dt);break;case 'explore':exploreAI(s,dt);break;case 'lumber':lumberAI(s,dt);break;
    case 'fish':fishAI(s,dt);break;case 'craft':craftAI(s,dt);break;case 'farm':farmAI(s,dt);break;default:idleAI(s,dt,3);
  }
}
function goInside(s){
  const cab=interiorFor(G.world.core);s.inside=true;s.sc=cab;s.path=null;
  const used=new Set(G.survivors.filter(o=>o!==s&&o.inside).map(o=>o.sleepI));let i=0;while(used.has(i))i++;s.sleepI=i;
  const spot=cab.sleep[i%cab.sleep.length];s.x=spot[0]+(i>=cab.sleep.length?6:0);s.y=spot[1];s.bed=!!spot[2];s.dir=0;s.fr=0;
}
function idleAI(s,dt,rad){
  if(s.path){walkPath(s,dt);return;}s.idleT-=dt;s.fr=0;
  if(s.idleT<=0){s.idleT=rnd(2,6);for(let t=0;t<10;t++){const x=CX+rint(-rad-2,rad+2),y=CY+rint(1,rad+2);if(!G.world.blocked(x,y,'p')){goTile(s,x,y,false);break;}}}
}
function exploreAI(s,dt){
  const W=G.world;
  if(G.phase!=='day'){s.job=defaultJob();return;}
  if(!s.path&&!s.leaving){s.leaving=true;const tx=Math.floor(s.x/TS),ty=Math.floor(s.y/TS);const cands=[[0,ty],[MW-1,ty],[tx,0],[tx,MH-1]].sort((a,b)=>Math.hypot(a[0]-tx,a[1]-ty)-Math.hypot(b[0]-tx,b[1]-ty));
    let ok=false;for(const [ex,ey] of cands){for(let k=0;k<14&&!ok;k++){const off=(k>>1)*(k%2?1:-1),xx=ex===0||ex===MW-1?ex:Math.max(0,Math.min(MW-1,ex+off)),yy=ey===0||ey===MH-1?ey:Math.max(0,Math.min(MH-1,ey+off));if(!W.blocked(xx,yy,'p')&&goTile(s,xx,yy,false))ok=true;}if(ok)break;}
    if(!ok)s.path=[];}
  if(walkPath(s,dt)){s.away=true;s.leaving=false;s.returnDay=G.day+1;msg(`${s.name} 出发远征了，明早回来。`);}
}
function gatherTarget(s,yard){
  let best=null,bd=1e9;
  for(const o of G.world.objects){if((o.kind!=='tree'&&o.kind!=='rock')||o.res||(o.noPath&&o.noPath>G.time))continue;const dy=Math.hypot(o.x-(yard.x+1),o.y-(yard.y+1));if(dy>13)continue;
    const d=dy+(o.kind==='rock'&&G.res.stone>G.res.wood?6:0)+(o.kind==='tree'&&G.res.wood>G.res.stone*2?6:0);if(d<bd){bd=d;best=o;}}
  return best;
}
function lumberAI(s,dt){
  const yard=nearestBld(s,'lumber');if(!yard)return;
  if(s.carry>0||s.carryStone>0){
    if(!s.task||s.task.ph!=='deliver'){releaseTask(s);if(!goTile(s,yard.x,yard.y,{x:yard.x,y:yard.y,w:yard.w,h:yard.h})){s.x=(yard.x+1)*TS;s.y=(yard.y+2)*TS+8;s.path=[];}s.task={ph:'deliver'};}
    if(walkPath(s,dt)){const L={wood:s.carry,stone:s.carryStone};give(L,s.x,s.y-24,true);s.carry=0;s.carryStone=0;s.task=null;s.idleT=.5;}
    return;
  }
  let t=s.task;if(t&&t.obj&&!G.world.objects.has(t.obj)){releaseTask(s);t=null;}
  if(!t){if(s.idleT>0){s.idleT-=dt;s.fr=0;return;}const o=gatherTarget(s,yard);if(!o){s.idleT=4;idleAI(s,dt,2);return;}
    if(!goTile(s,o.x,o.y,true)){o.noPath=G.time+40;s.idleT=1;return;}o.res=s.id;s.task={obj:o,ph:'walk'};return;}
  if(t.ph==='walk'){if(walkPath(s,dt))t.ph='work';return;}
  const o=t.obj;faceTo(s,{x:o.x*TS+8,y:o.y*TS+8});
  if(s.cd<=0){s.cd=1.5/eff(s);o.hp--;o.shake=.2;if(onScreen(s.x,s.y))sfx(o.kind==='tree'?'chop':'mine');s.swing=.2;
    if(o.hp<=0){if(o.kind==='tree')fellTree(o,s);else breakRock(o,s);s.task=null;}}
}
function fishSpots(f){
  const W=G.world,out=[];
  for(let y=f.y-6;y<=f.y+f.h+5;y++)for(let x=f.x-6;x<=f.x+f.w+5;x++){if(W.blocked(x,y,'p'))continue;
    for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]])if(W.ground(x+dx,y+dy)===WA&&W.inb(x+dx,y+dy)){out.push({spot:[x,y],water:[x+dx,y+dy]});break;}}
  return out;
}
function fishAI(s,dt){
  const f=nearestBld(s,'fishery');if(!f)return;G.fishRes=G.fishRes||new Map();
  let t=s.task;
  if(!t){const spots=fishSpots(f).filter(c=>!G.fishRes.has(c.spot.join(',')));if(!spots.length){idleAI(s,dt,2);return;}
    spots.sort((a,b)=>Math.hypot(a.spot[0]*TS-s.x,a.spot[1]*TS-s.y)-Math.hypot(b.spot[0]*TS-s.x,b.spot[1]*TS-s.y));
    const c=spots[0];if(!goTile(s,c.spot[0],c.spot[1],false)){s.idleT=2;return;}G.fishRes.set(c.spot.join(','),s.id);s.task={spot:c.spot,water:c.water,ph:'walk',t:0};return;}
  if(t.ph==='walk'){if(walkPath(s,dt)){t.ph='fish';t.t=0;}return;}
  faceTo(s,{x:t.water[0]*TS+8,y:t.water[1]*TS+8});t.t+=dt;s.fishing=t;
  if(t.t>=14/eff(s)){t.t=0;const n=Math.max(1,Math.round(rint(1,3)*(s.trait==='angler'?2:1)*(G.rule.fish||1)));G.res.food+=n;addText(s.x,s.y-26,`+${n} 食物`,'#ffd0a0');if(onScreen(s.x,s.y))sfx('flop');burst(t.water[0]*TS+8,t.water[1]*TS+8,['#d8f0ff','#5aa0d8'],6,40,.4,1,120);}
}
function craftAI(s,dt){
  const w=nearestBld(s,'workshop');if(!w)return;let t=s.task;
  if(!t){if(!goTile(s,w.x,w.y,{x:w.x,y:w.y,w:w.w,h:w.h})){s.idleT=2;idleAI(s,dt,2);return;}s.task={ph:'walk'};return;}
  if(t.ph==='walk'){if(walkPath(s,dt)){t.ph='work';s.cd=4;}return;}
  faceTo(s,{x:(w.x+1)*TS,y:(w.y+1)*TS});
  if(s.cd<=0){s.cd=6/(eff(s)*(s.trait==='smith'?1.5:1));if(G.res.wood>=2){G.res.wood-=2;G.res.plank++;addText(s.x,s.y-26,'+1 木板','#fff2c0');if(onScreen(s.x,s.y))sfx('saw');s.swing=.3;}}
}
function farmAI(s,dt){
  const W=G.world;let t=s.task;if(t&&!W.objects.has(t.obj)){releaseTask(s);t=null;}
  if(!t){if(s.idleT>0){s.idleT-=dt;idleAI(s,dt,2);return;}
    let best=null,bv=1e9;
    for(const o of W.objects){if(o.kind!=='plot'||(o.res&&o.res!==s.id))continue;let pr=-1;if(o.crop&&o.crop.g>=1)pr=0;else if(o.crop&&!o.watered)pr=1;else if(!o.crop&&G.res.seed>0)pr=2;if(pr<0)continue;
      const v=pr*400+Math.hypot(o.x*TS-s.x,o.y*TS-s.y);if(v<bv){bv=v;best=o;}}
    if(!best){s.idleT=3;return;}if(!goTile(s,best.x,best.y,true)){s.idleT=2;return;}best.res=s.id;s.task={obj:best,ph:'walk'};return;}
  if(t.ph==='walk'){if(walkPath(s,dt)){t.ph='work';s.cd=.8/eff(s);}return;}
  faceTo(s,{x:t.obj.x*TS+8,y:t.obj.y*TS+8});if(s.cd<=0){usePlot(t.obj,s,false);t.obj.res=0;s.task=null;}
}
function guardAI(s,dt){
  const W=G.world;
  if(!s.post||W.blocked(s.post[0],s.post[1],'p')){for(let t=0;t<40;t++){const a=Math.random()*6.283,r=rnd(2.5,4.5),x=Math.round(CX+Math.cos(a)*r),y=Math.round(CY+.5+Math.sin(a)*r);if(!W.blocked(x,y,'p')&&!(y>=CY-1&&y<=CY&&x>=CX-1&&x<=CX+1)){s.post=[x,y];break;}}s.path=null;}
  if(s.post&&!s.path&&Math.hypot(s.x-(s.post[0]*TS+8),s.y-(s.post[1]*TS+10))>6)goTile(s,s.post[0],s.post[1],false);
  if(s.path)walkPath(s,dt);
  if(s.cd<=0){const range=(6+G.mods.guardRange)*TS;let best=null,bd=1e9;zombiesNear(s.x,s.y,range,z=>{const d=dist2(z,s);if(d<bd){bd=d;best=z;}});
    if(best){s.cd=1.1;fireArrow(s.x,s.y-10,best,7*(s.trait==='shot'?1.6:1)*G.mods.guardDmg,G.mods.burn);faceTo(s,best);if(onScreen(s.x,s.y))sfx('shoot');s.shootT=.25;}else s.cd=.25;}
  if(s.shootT>0)s.shootT-=dt;if(!s.path)s.fr=0;
}
