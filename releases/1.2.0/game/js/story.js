'use strict';
/* 末日农场 · 剧情模式：第一关「余烬」、第二关「坠落」 */
const ME='你',RADIO='收音机',RADIOF='收音机F',DOC='林医生',PILOT='陈机长';
const L2_START=7;
const flag=f=>!!(G.story&&G.story.flags[f]);
const QUESTS=[
  {title:'劫后余生',
   intro:[[RADIO,'（滋滋——）……重复……所有幸存者……不要……出门……（滋滋——）'],[ME,'先活过今晚再说。得砍点木头，搭一座箭塔。'],[ME,'底下是工具栏，按数字键换工具。直接点树也会自动换上斧头。']],
   goals:[{t:'砍倒 3 棵树',c:()=>G.obj.trees>=3,p:()=>`${Math.min(3,G.obj.trees)}/3`},{t:'建一座箭塔（按 B）',c:()=>G.obj.tower>=1},{t:'守住第一夜',c:()=>G.day>=2}],
   outro:[[ME,'天亮了……我还活着。'],[RADIO,'（滋——）……这里是……救援……频道……需要……信号……（滋——）'],[ME,'有人在发信号！收音机要是能修好就好了。']]},
  {title:'失落的零件',
   intro:[[ME,'收音机的调谐器烧了。镇上的诊所以前有对讲设备，也许能拆到零件。'],[ME,'小地图上闪着问号的就是那家诊所。翻柜子的时候小心，里面可能有碎玻璃。'],[ME,'出了营地，捡到的东西都装在背包里，背包会满。回到营地会自动卸货。']],
   goals:[{t:'进入诊所，找到无线电零件',c:()=>flag('part')},{t:'回小屋，把零件接进收音机',c:()=>flag('radioFixed')}],target:()=>flag('part')?coreKey():G.world.storyClinic,
   outro:[]},
  {title:'同伴',
   intro:[[ME,'一个人撑不了多久。野外有人头顶冒着「！」，那是在求救的幸存者。'],[ME,'人多了要分工：建一座伐木场，就能派人去砍树。']],
   goals:[{t:'招募 2 名幸存者',c:()=>G.stats.recruited>=2,p:()=>`${Math.min(2,G.stats.recruited)}/2`},{t:'建造伐木场',c:()=>bldCount('lumber')>=1}],
   outro:[[ME,'营地总算有点样子了。现在去超市，把那个求救的人救出来。']]},
  {title:'医生',
   intro:[[ME,'信号是从超市传来的。超市大，僵尸肯定也多。'],[ME,'救出她之后，得给她一个地方行医——建一座医院。']],
   goals:[{t:'到超市救出林医生',c:()=>flag('doctor')},{t:'建造医院',c:()=>bldCount('hospital')>=1}],target:()=>flag('doctor')?null:G.world.storyMarket,
   outro:[[DOC,'有件事你必须知道：被抓伤的人可能已经感染了，一开始完全看不出来。'],[DOC,'过一两天才会咳嗽、发青，最后……就变成它们。'],[DOC,'青岚研究所的转运单上写过：48 到 72 小时。']]},
  {title:'看不见的敌人',
   intro:[[DOC,'在医院可以做感染检查，每天能查一次。查出来的早期感染打针还能救。'],[DOC,'有人受伤也要来医院：拔碎片、消毒、缝合，一步都不能少。']],
   goals:[{t:'在医院做一次感染检查',c:()=>flag('checked')}],
   outro:[[DOC,'记住，至少隔两三天就查一次。远征回来的人和新来的人尤其要查。'],[RADIO,'（滋——）……救援直升机……需要……地面信号塔……坐标……（滋——）'],[ME,'只要建起一座信号塔，他们就能找到我们！']]},
  {title:'信号塔',
   intro:[[ME,'信号塔要很多木板和废料。木工坊能把木材加工成木板，废料去镇上搜。'],[ME,'需要：木板 20、废料 30、石头 10。在建造菜单「生产与生活」里。']],
   goals:[{t:'建造信号塔（木板20 废料30 石头10）',c:()=>bldCount('radio')>=1,p:()=>`木板 ${Math.min(20,G.res.plank)}/20 废料 ${Math.min(30,G.res.scrap)}/30`}],
   outro:[]},
  {title:'最后的守夜',
   intro:[[ME,'尸潮会比以往更猛，还会有尸王。加固墙、修好塔、备足药。']],
   goals:[{t:'守住接下来的两夜',c:()=>G.story.signalDay&&G.day>=G.story.signalDay+2,p:()=>G.story.signalDay?`${Math.max(0,Math.min(2,G.day-G.story.signalDay))}/2`:''}],
   outro:[],onDone:()=>{try{localStorage.setItem('mrnc_l1_clear','1');}catch(e){}}},
  /* ---------------- 第二关 ---------------- */
  {title:'坠落',level:2,cine:'crash',
   intro:[[ME,'坠机点在林子里，小地图上闪着问号。'],[ME,'那边离营地很远，捡到的东西都得装进背包。背包满了就先背回来。']],
   goals:[{t:'赶到坠机点',c:()=>flag('atCrash')},{t:'搜索直升机残骸',c:()=>flag('blackbox')},{t:'找到驾驶员',c:()=>flag('pilot')}],
   target:()=>flag('blackbox')&&!flag('pilot')?pilotNPC():G.story.wreck},
  {title:'护送',level:2,
   intro:[[PILOT,'咳……你们是营地的人？我叫陈国栋，救援 07 号的机长。'],[PILOT,'我的腿摔伤了，走不快……你们营地有医生吗？'],[ME,'有。跟紧我，路上的僵尸我来对付。']],
   goals:[{t:'把陈机长护送回营地',c:()=>flag('mutated')}],target:()=>coreKey()},
  {title:'变异',level:2,
   intro:[[ME,'它冲过来了！大家拿起武器！'],[ME,'小心它的冲撞和横扫：地上出现红色警示就赶紧躲开！']],
   goals:[{t:'击败变异机长',c:()=>flag('pilotDead')},{t:'搜他的遗体，找到直升机钥匙',c:()=>flag('key')}],
   target:()=>{const b=G.world.zombies.find(z=>z.type==='pilot');if(b)return {x:b.x,y:b.y};const c=G.corpses.find(q=>q.type==='pilot');return c?{x:c.x,y:c.y}:null;},
   outro:[[ME,'钥匙……还有他的日记。'],[ME,'「她还能飞。」……燃油、线路。好，我们来修好她。']]},
  {title:'燃油',level:2,onStart:()=>setupFuelCars(),
   intro:[[ME,'日记里说，公路上那几辆车的油箱还没干。'],[ME,'燃油桶很占地方，一桶要 2×2 格。背包不够大，就去木工坊做个大背包。'],[ME,'找到燃油直接背到坠机点，点直升机就能加油。']],
   goals:[{t:'给直升机加满油（3 桶）',c:()=>(G.story.fuelIn||0)>=3,p:()=>`${Math.min(3,G.story.fuelIn||0)}/3 · 背包里 ${G.bag.items.filter(i=>i.id==='fuel').length} 桶`}],
   target:()=>G.bag.items.some(i=>i.id==='fuel')?G.story.wreck:nearestFuelCar()},
  {title:'修理',level:2,
   intro:[[DOC,'修理要用不少材料，废料和木板得自己背过去。'],[ME,'背包里装上 废料 20、木板 10，到坠机点点直升机，把烧坏的线路重新接好。']],
   goals:[{t:'修好直升机的三组线路',c:()=>flag('fixed'),p:()=>flag('repairPaid')?`已接好 ${G.story.wireStage||0}/3`:`背包里 废料 ${gCount(G.bag,'scrap')}/20 木板 ${gCount(G.bag,'plank')}/10`}],
   target:()=>G.story.wreck},
  {title:'最后一夜',level:2,
   intro:[[ME,'线路接好了，油也加满了。引擎要预热一整夜，天一亮就能起飞。'],[DOC,'引擎声会把方圆几里的僵尸全引过来。'],[ME,'那就守住最后一夜。天亮，我们离开这里。']],
   goals:[{t:'守住最后一夜',c:()=>G.story.fixDay&&G.day>G.story.fixDay}],
   onDone:()=>playStoryCine('ending')},
];
function newStory(level){return {q:level===2?L2_START:0,level:level||1,flags:{},signalDay:null,shown:-1,cineDone:-1,started:-1,fuel:0,fuelIn:0,wireStage:0};}
function storyStart(level){G.story=newStory(level);}
function storyFlag(f){
  if(!G||!G.story)return;G.story.flags[f]=true;
  if(f==='radio'&&!G.story.signalDay)G.story.signalDay=G.day;
}
function storyQuest(){return G&&G.story?QUESTS[G.story.q]:null;}
function questNo(){const S=G.story;return S.q>=L2_START?S.q-L2_START+1:S.q+1;}
function coreKey(){const c=G.world.core;return c.x+','+c.y;}
function pilotNPC(){const s=G.survivors.find(x=>x.special==='pilot');return s?{x:s.x,y:s.y}:null;}
/* ---------- 触发器 ---------- */
function storyTick(){
  if(!G||G.mode!=='story'||!G.story||G.over||UI.modal||CINE.on)return;
  const S=G.story,Q=QUESTS[S.q];
  if(S.level!==2&&!S.prologue&&S.q===0){playStoryCine('prologue');return;}
  if(!S.flags.seenZ&&S.level!==2&&S.q<=1&&!P.down){const sc=scOf(P);const z=sc.zombies.find(z=>!z.dead&&dist(z,P)<7*TS&&onScreen(z.x,z.y,sc)&&sc.los(P.x,P.y-4,z.x,z.y-4,'p'));if(z){cinePlay('firstZ',()=>scFirstZombie(z),()=>{storyFlag('seenZ');msg('左键攻击，右键用弹弓射击。被抓伤后要留意感染。','warn');});return;}}
  if(!S.flags.metDoc){const d=G.survivors.find(s=>s.special==='doctor'&&!s.recruited);if(d&&scOf(d)===scOf(P)&&dist(d,P)<64){cinePlay('doctor',()=>scDoctor(d),()=>{storyFlag('metDoc');forceRecruit(d);msg('林医生加入了营地！','good');});return;}}
  if(S.level===2&&S.wreck&&!S.flags.atCrash&&scOf(P)===G.world){const [x,y]=S.wreck.split(',').map(Number);if(Math.hypot(P.x-(x+2)*TS,P.y-(y+2)*TS)<7*TS){storyFlag('atCrash');msg('直升机还在冒烟……先翻翻残骸，再找找机长。','warn');}}
  if(S.level!==2&&S.q===1&&S.flags.part&&!S.flags.radioFixed){const sc=scOf(P);if(sc===G.world)S.radioTry=false;
    else if(sc.kind==='cabin'&&!S.radioTry&&!UI.loot){S.radioTry=true;msg('把零件接进收音机：左边的线头拖到同颜色的接口。','warn');
      openWire('修理收音机',4,()=>{storyFlag('radioFixed');playStoryCine('radio');});return;}}
  if(S.level!==2&&G.phase==='night'&&G.day===1&&!S.flags.night1&&scOf(P)===G.world&&!P.down){playStoryCine('night1');return;}
  if(S.level!==2&&S.q===5&&S.flags.radio&&!S.flags.signalCine){const o=bldsOf('radio')[0];if(o&&scOf(P)===G.world){playStoryCine('signal',o);return;}}
  if(S.flags.pilot&&!S.flags.mutated){const s=G.survivors.find(x=>x.special==='pilot');if(s&&scOf(P)===G.world&&scOf(s)===G.world){const c=G.world.core;if(Math.hypot(s.x-(c.x+1.5)*TS,s.y-(c.y+1)*TS)<8*TS){playStoryCine('mutate',s);return;}}}
  if(!Q)return;
  if(Q.cine&&S.cineDone!==S.q){S.cineDone=S.q;playStoryCine(Q.cine);return;}
  if(S.started!==S.q){S.started=S.q;if(Q.onStart)Q.onStart();}
  if(S.shown!==S.q){S.shown=S.q;UI.openDialog(Q.intro,(S.q>=L2_START?'第二关 · ':'')+Q.title);return;}
  if(Q.goals.every(g=>g.c())){
    S.q++;sfx('perk');if(Q.onDone)Q.onDone();
    const next=()=>{const N=QUESTS[S.q];if(N&&!N.cine&&!CINE.on){S.started=S.q;if(N.onStart)N.onStart();S.shown=S.q;UI.openDialog(N.intro,(S.q>=L2_START?'第二关 · ':'')+N.title);}};
    if(Q.outro&&Q.outro.length)UI.openDialog(Q.outro,Q.title+' · 完成',next);else next();
  }
}
function questTarget(){
  const Q=storyQuest();if(!Q||!Q.target)return null;const t=Q.target();if(!t)return null;
  if(typeof t==='object')return {x:t.x,y:t.y,o:null};
  const [x,y]=t.split(',').map(Number);const o=G.world.at(x,y);if(!o)return null;return {x:(o.x+o.w/2)*TS,y:(o.y+o.h)*TS,o};
}
function forceRecruit(s){s.recruited=true;s.job=defaultJob();G.stats.recruited++;G.obj.recruit++;if(s.special==='doctor')storyFlag('doctor');}
/* ---------- 过场入口 ---------- */
function playStoryCine(name,arg){
  if(name==='prologue'){const S=prologueSpots();cinePlay('prologue',()=>scPrologue(S),()=>{G.story.prologue=true;placeTruck(S);G.clock=Math.max(G.clock,6*60);});return;}
  if(name==='crash'){const S=crashSpots();cinePlay('crash',()=>scCrash(S),()=>{setupCrashSite(S);});return;}
  if(name==='mutate'){const s=arg;cinePlay('mutate',()=>scMutate(s),()=>{spawnMutant(s);});return;}
  if(name==='radio'){cinePlay('radio',()=>scRadio(),()=>{storyFlag('radioHeard');});return;}
  if(name==='night1'){cinePlay('night1',()=>scFirstNight(G.spawnDirs[0]||'N'),()=>{storyFlag('night1');});return;}
  if(name==='signal'){const o=arg;cinePlay('signal',()=>scSignal(o),()=>{storyFlag('signalCine');});return;}
  if(name==='ending'){const S=endingSpots();cinePlay('ending',()=>scEnding(S),()=>{G.story.hideWreck=true;victory();});return;}
}
/* 序章：找一条东西向公路上的小镇，冷链车从远处开来翻在镇外 */
function prologueSpots(){
  const W=G.world;let best=null;
  for(const t of W.towns){for(const nm of ['E','W']){const pts=W.roads[nm];if(!pts)continue;let bi=-1,bd=99;pts.forEach((p,i)=>{const d=Math.hypot(p[0]-t.x,p[1]-t.y);if(d<bd){bd=d;bi=i;}});if(bd<3&&(!best||nm==='E'))best={t,nm,pts,i:bi};}}
  if(!best){const t=W.towns[0]||{x:CX+30,y:CY};const pts=W.roads.E;best={t,nm:'E',pts,i:Math.min(pts.length-1,30)};}
  const {pts,i,t}=best,iS=Math.min(pts.length-1,i+15),iC=Math.min(pts.length-1,i+7),path=[];
  for(let k=iS;k>=iC;k--)path.push([pts[k][0]*TS+8,pts[k][1]*TS+12]);
  const face=best.nm==='E'?-1:1;
  return {path,face,town:[t.x*TS+8,t.y*TS+8],crash:path[path.length-1]};
}
function clearArea(x,y,w,h){const W=G.world;for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++){const o=W.at(x+i,y+j);if(o&&o.kind!=='core'&&o.kind!=='ruin'&&!(o.kind==='bld'))W.remove(o);}}
function areaOK(x,y,w,h,minCore){const W=G.world;for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++){const xx=x+i,yy=y+j;if(!W.inb(xx,yy)||W.ground(xx,yy)===WA)return false;const o=W.at(xx,yy);if(o&&(o.kind==='ruin'||o.kind==='core'||o.kind==='bld'))return false;}
  return Math.hypot(x+w/2-CX,y+h/2-CY)>=(minCore||0);}
function findSpotNear(px,py,w,h,minCore){const tx=Math.floor(px/TS)-(w>>1),ty=Math.floor(py/TS)-(h>>1);for(let r=0;r<14;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;if(areaOK(tx+i,ty+j,w,h,minCore))return [tx+i,ty+j];}return null;}
function placeTruck(S){
  if(G.story.truck)return;const sp=findSpotNear(S.crash[0],S.crash[1],3,2,8);if(!sp)return;clearArea(sp[0],sp[1],3,2);
  G.world.place({kind:'ruin',v:'truck',x:sp[0],y:sp[1],w:3,h:2,searched:false});G.story.truck=sp.join(',');G.world.groundDirty=true;
}
/* 第二关：坠机点 */
function crashSpots(){
  const W=G.world,S=G.story;let site=S.crashAt;
  if(!site){let best=null,bs=-1e9;
    for(let t=0;t<500;t++){const a=Math.random()*6.283,d=22+Math.random()*10,x=Math.round(CX+Math.cos(a)*d),y=Math.round(CY+Math.sin(a)*d);
      if(!areaOK(x-2,y-1,4,3,18))continue;const tn=Math.min(...W.towns.map(tw=>Math.hypot(tw.x-x,tw.y-y)),99);let sc=Math.min(tn,16)+(W.ground(x,y)===FO?6:0)+Math.random()*3;if(sc>bs){bs=sc;best=[x,y];}}
    site=best||[CX+24,CY-6];S.crashAt=site;}
  const c=W.core,hover=[(c.x+1.5)*TS,(c.y-3)*TS];
  return {site:[(site[0])*TS+8,(site[1])*TS+8],tile:site,hover,from:[hover[0]+60,hover[1]-24*TS]};
}
function storyPlaceWreck(S){
  const W=G.world,G2=G.story;if(G2.wreck)return;const [x0,y0]=S.tile,x=x0-2,y=y0-1;
  for(let j=-2;j<=3;j++)for(let i=-2;i<=5;i++){const o=W.at(x+i,y+j);if(o&&o.kind!=='core'&&o.kind!=='bld'&&o.kind!=='ruin')W.remove(o);}
  for(let j=-1;j<=3;j++)for(let i=-1;i<=4;i++)if(W.inb(x+i,y+j)&&W.ground(x+i,y+j)===FO)W.g[(y+j)*MW+x+i]=GR;
  W.place({kind:'ruin',v:'wreck',x,y,w:4,h:2,searched:false});G2.wreck=x+','+y;W.groundDirty=true;W.mapDirty=true;
}
function setupCrashSite(S){
  storyPlaceWreck(S);const G2=G.story,W=G.world;G2.level=2;if(G2.q<L2_START)G2.q=L2_START;G2.cineDone=G2.q;
  const [x,y]=G2.wreck.split(',').map(Number),cx=(x+2)*TS,cy=(y+2)*TS;
  if(!G.survivors.some(s=>s.special==='pilot')&&!G2.flags.mutated){const fp=freeSpotNear(W,cx+36,cy+30);const p=makeSurvivor(fp[0],fp[1],false);
    Object.assign(p,{name:'陈机长',trait:'strong',look:PILOT_LOOK,quote:'你们是营地的人？',special:'pilot',inf:null,follow:false});G.survivors.push(p);}
  const n=6+Math.min(8,Math.floor(G.day/2));
  for(let i=0;i<n;i++){const a=Math.random()*6.283,d=rnd(4,9)*TS,fp=freeSpotNear(W,cx+Math.cos(a)*d,cy+Math.sin(a)*d);W.zombies.push(makeZombie(i%4===3?'runner':'walker',fp[0],fp[1],'wander'));}
  W.computeFlow();msg('直升机坠毁在林子里！小地图上闪烁的问号就是坠机点。','bad');
}
function spawnMutant(s){
  const i=G.survivors.indexOf(s),x=s.x,y=s.y;if(i>=0)G.survivors.splice(i,1);
  storyFlag('mutated');if(G.world.zombies.some(z=>z.type==='pilot'))return;
  const z=makeZombie('pilot',x,y,'hunt');z.hp=z.maxHp=Math.round(ZT.pilot.hp*G.D.zh*(1+(G.day-1)*.03));z.look=MUTANT_LOOK;z.sp=2.5;G.world.zombies.push(z);
  UI.banner('变异机长','#ff5040');sfx('roar');shake(5);
}
/* 燃油：挑三辆离营地远的车 */
function setupFuelCars(){
  const S=G.story;if(S.fuelCars)return;const W=G.world;
  const cars=[...W.objects].filter(o=>o.kind==='ruin'&&(o.v==='car'||o.v==='crate')&&Math.hypot(o.x-CX,o.y-CY)>14).sort((a,b)=>(b.v==='car')-(a.v==='car')||Math.random()-.5);
  const pick=[];for(const o of cars){if(pick.length>=3)break;if(pick.every(p=>Math.hypot(p.x-o.x,p.y-o.y)>10))pick.push(o);}
  for(const o of cars){if(pick.length>=3)break;if(!pick.includes(o))pick.push(o);}
  while(pick.length<3){const o=W.addRandom('ruin',16,{v:'crate',w:1,h:1,searched:false});if(!o)break;pick.push(o);}
  for(const o of pick){o.fuel=true;o.searched=false;if(o.cont){const it={id:'fuel',n:1,x:0,y:0,r:false};let t=0;while(!gAuto(o.cont,it,true)&&t++<6){o.cont.h++;o.cont.dirt.push(...new Array(o.cont.w).fill(1));}}}
  S.fuelCars=pick.map(o=>o.x+','+o.y);W.mapDirty=true;
}
function nearestFuelCar(){
  const S=G.story;if(!S.fuelCars)return null;let best=null,bd=1e9;
  for(const k of S.fuelCars){const [x,y]=k.split(',').map(Number),o=G.world.at(x,y);if(!o)continue;const has=!o.cont||o.cont.items.some(i=>i.id==='fuel');if(!has)continue;const d=Math.hypot(o.x*TS-P.x,o.y*TS-P.y);if(d<bd){bd=d;best=k;}}
  return best;
}
/* 点直升机残骸 */
function useWreck(o){
  const S=G.story;
  if(!S||S.level!==2){openLootable(o);return;}
  const fuel=G.bag.items.filter(i=>i.id==='fuel');
  if(fuel.length&&(S.fuelIn||0)<3){for(const it of fuel)gRemove(G.bag,it);S.fuelIn=Math.min(3,(S.fuelIn||0)+fuel.length);sfx('water');msg(`给直升机加了 ${fuel.length} 桶油（${S.fuelIn}/3）。`,'good');return;}
  if(flag('key')&&(S.fuelIn||0)>=3&&!flag('fixed')){
    if(!flag('repairPaid')){
      if(gCount(G.bag,'scrap')<20||gCount(G.bag,'plank')<10){UI.toast(`修理要背来 废料 20、木板 10（背包里：废料 ${gCount(G.bag,'scrap')}、木板 ${gCount(G.bag,'plank')}）`);return;}
      gTake(G.bag,'scrap',20);gTake(G.bag,'plank',10);storyFlag('repairPaid');sfx('construct');msg('把材料都用上了。接下来是线路。','good');
    }
    wireStage();return;
  }
  if(!flag('key')&&flag('blackbox')&&o.cont&&!o.cont.items.length){UI.toast('没有钥匙，直升机发动不了');return;}
  if((S.fuelIn||0)<3&&flag('key')&&o.cont&&!o.cont.items.length){UI.toast(`油箱还差 ${3-(S.fuelIn||0)} 桶燃油`);return;}
  openLootable(o);
}
function wireStage(){
  const S=G.story,st=S.wireStage||0,stages=[['引擎线路',4],['旋翼控制',5],['无线电与仪表',6]];
  if(st>=3){storyFlag('fixed');return;}
  const [nm,n]=stages[st];
  openWire(`修理 ${st+1}/3：${nm}`,n,()=>{S.wireStage=st+1;sfx('perk');
    if(S.wireStage>=3){storyFlag('fixed');S.fixDay=G.day;UI.banner('直升机修好了！','#9fe0ff');msg('直升机修好了！引擎要预热一夜，今晚会是最凶的一夜。','good');}
    else{msg(`${nm}接好了。`,'good');setTimeout(()=>{if(!UI.loot&&scOf(P)===G.world)wireStage();},500);}});
}
function endingSpots(){const S=G.story,[x,y]=S.wreck.split(',').map(Number),c=G.world.core;return {site:[(x+2)*TS,(y+2)*TS],hover:[(c.x+1.5)*TS,(c.y+4)*TS]};}
/* 直接开始第二关：准备好一个像样的营地 */
function setupLevel2Camp(){
  const W=G.world;G.day=9;G.clock=7*60;
  Object.assign(G.res,{wood:70,plank:30,stone:45,scrap:30,food:30,seed:10,med:6});G.weapon='machete';
  const put=(t,x,y)=>{const b=BLD[t],w=b.w||1,h=b.h||1;if(!areaOK(x,y,w,h))return false;for(let j=-(b.oh||0);j<h;j++)for(let i=0;i<w;i++){const o=W.at(x+i,y+j);if(o&&o.kind!=='core'&&o.kind!=='bld'&&o.kind!=='plot')W.remove(o);}
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){if(W.ground(x+i,y+j)===WA)return false;}
    const hp=b.hp;W.place({kind:'bld',type:t,x,y,w,h,hp,maxHp:hp,cd:0,ang:-Math.PI/2});return true;};
  const tries=(t,list)=>{for(const [dx,dy] of list)if(put(t,CX+dx,CY+dy))return;};
  tries('hospital',[[3,-4],[-6,-4],[4,3],[-7,4]]);tries('workshop',[[-5,-4],[4,-4],[-6,6],[6,6]]);tries('lumber',[[6,0],[-8,0],[6,4]]);tries('dorm',[[-4,4],[3,5],[-8,-2]]);tries('radio',[[0,-6],[3,-7],[-3,-7]]);
  for(const list of [[[-4,-3],[-6,-3],[-7,-2],[-6,-6]],[[5,-3],[6,-3],[7,-2],[6,-6]],[[-5,5],[-7,5],[-6,7],[-8,3]],[[5,6],[7,5],[6,8],[8,3]]])tries('tower_arrow',list);
  tries('tower_ballista',[[1,-9],[3,-9],[-2,-9],[1,9]]);
  for(const [dx,dy] of [[-2,-2],[2,-2]])put('torch',CX+dx,CY+dy);
  const d=makeSurvivor((CX+1)*TS+8,(CY+3)*TS+10,true);Object.assign(d,{name:'林医生',trait:'medic',look:DOCTOR_LOOK,quote:'',special:'doctor',inf:null});G.survivors.push(d);
  for(let i=0;i<2;i++){const s=makeSurvivor((CX-2+i*3)*TS+8,(CY+4)*TS+10,true);s.inf=null;G.survivors.push(s);}
  for(const s of G.survivors)if(s.recruited)s.job=defaultJob();
  G.stats.recruited=3;
  Object.assign(G.story.flags,{part:true,doctor:true,metDoc:true,checked:true,seenZ:true,radio:true});G.story.prologue=true;G.story.signalDay=1;
  W.computeFlow();W.mapDirty=true;
}
/* 机长跟随 */
function pilotAI(s,dt){
  if(!s.follow||scOf(P)!==G.world||scOf(s)!==G.world){s.fr=0;if(scOf(P)===scOf(s)&&dist(s,P)<70)faceTo(s,P);
    if(!s.coughT2||(s.coughT2-=dt)<=0){s.coughT2=rnd(5,10);if(onScreen(s.x,s.y,scOf(s)))sfx('cough');}return;}
  const d=dist(s,P);
  if(d>30){const dx=P.x-s.x,dy=P.y-s.y,l=Math.hypot(dx,dy),sp=Math.min(d-24,58*dt),ox=s.x,oy=s.y;moveEnt(s,dx/l*sp,dy/l*sp,'p');setDirAnim(s,dx,dy,dt*.8);
    if(Math.hypot(s.x-ox,s.y-oy)<sp*.2){s.stuckF=(s.stuckF||0)+dt;if(s.stuckF>1.2||d>16*TS){s.stuckF=0;const fp=freeSpotNear(G.world,P.x-Math.sign(dx)*14,P.y+8);s.x=fp[0];s.y=fp[1];}}else s.stuckF=0;}
  else{s.fr=0;faceTo(s,P);}
  if(!s.coughT2||(s.coughT2-=dt)<=0){s.coughT2=rnd(6,12);if(onScreen(s.x,s.y,G.world))sfx('cough');}
}
/* 变异机长：冲撞、横扫、嘶吼 */
function bossAI(z,dt){
  const sc=scOf(z);z.acd-=dt;if(z.hitT>0)z.hitT-=dt;if(z.slow>0)z.slow-=dt;
  if(z.burn>0){z.burn-=dt;z.burnT-=dt;if(z.burnT<=0){z.burnT=.5;hurtZombie(z,3,null,true);if(z.dead)return;}}
  let tgt=null;if(!P.down&&scOf(P)===sc&&dist(z,P)<22*TS)tgt=P;
  if(!tgt){let bd=1e9;for(const s of G.survivors){if(!s.recruited||s.away||s.inside||scOf(s)!==sc)continue;const d=dist(z,s);if(d<bd){bd=d;tgt=s;}}}
  const core=G.world.core,tx=tgt?tgt.x:(core.x+1.5)*TS,ty=tgt?tgt.y:(core.y+1)*TS,dx=tx-z.x,dy=ty-z.y,d=Math.hypot(dx,dy)||1;
  z.st=z.st||'walk';z.stT=(z.stT||0)+dt;
  const go=(st)=>{z.st=st;z.stT=0;};
  if(z.st==='walk'){
    z.sp-=dt;
    if(tgt&&d<z.sr+tgt.r+8){if(z.acd<=0){z.acd=z.cd;hitEntity(z,tgt);}faceTo(z,tgt);}
    else if(objDist(z,core)<z.r+4){attackObj(z,core);}
    else{const sp=z.spd*(z.slow>0?.5:1)*dt,ox=z.x,oy=z.y;moveEnt(z,dx/d*sp,dy/d*sp,'z');setDirAnim(z,dx,dy,dt*.7);
      if(Math.hypot(z.x-ox,z.y-oy)<sp*.25){const fx=Math.floor((z.x+dx/d*12)/TS),fy=Math.floor((z.y+dy/d*12)/TS),o=G.world.at(fx,fy);if(o&&(o.kind==='bld'||o.kind==='core')&&isSolid(o,'z'))attackObj(z,o);}}
    if(z.sp<=0){z.n=(z.n||0)+1;if(z.n%3===0)go('roar');else if(d>60)go('tc');else go('ts');z.cdx=dx/d;z.cdy=dy/d;}
  } else if(z.st==='tc'){faceTo(z,{x:tx,y:ty});if(z.stT>.8){go('charge');z.hitDone=false;sfx('whoosh');}}
  else if(z.st==='charge'){
    const sp=175*dt,ox=z.x,oy=z.y;moveEnt(z,z.cdx*sp,z.cdy*sp,'z');setDirAnim(z,z.cdx,z.cdy,dt*2);
    if(Math.random()<.6)addPart(z.x,z.y-4,rnd(-20,20),-rnd(5,20),'#8a7a5a',.5,2,40);
    if(!z.hitDone&&scOf(P)===sc&&!P.down&&dist(z,P)<z.sr+10){z.hitDone=true;playerHurt(28,z);moveEnt(P,z.cdx*24,z.cdy*24,'p');shake(4);}
    for(const s of G.survivors)if(s.recruited&&!s.away&&!s.inside&&scOf(s)===sc&&dist(z,s)<z.sr+8)survivorHurt(s,20,z);
    const blocked=Math.hypot(z.x-ox,z.y-oy)<sp*.3;
    if(blocked){const fx=Math.floor((z.x+z.cdx*14)/TS),fy=Math.floor((z.y+z.cdy*14)/TS),o=G.world.at(fx,fy);if(o&&(o.kind==='bld'||o.kind==='core')){damageObj(o,70);shake(4);sfx('thud');}}
    if(z.stT>.7||blocked){go('walk');z.sp=rnd(3.2,4.6);}
  } else if(z.st==='ts'){if(z.stT>.7){sfx('whoosh');shake(3);G.flash.push({x:z.x,y:z.y-10,r:50,life:.2,sc});
      if(scOf(P)===sc&&!P.down&&dist(z,P)<46)playerHurt(22,z);
      for(const s of G.survivors)if(s.recruited&&!s.away&&!s.inside&&scOf(s)===sc&&dist(z,s)<46)survivorHurt(s,18,z);
      const t0x=Math.floor(z.x/TS),t0y=Math.floor(z.y/TS),hit=new Set();for(let y=t0y-3;y<=t0y+3;y++)for(let x=t0x-3;x<=t0x+3;x++){const o=G.world.at(x,y);if(o&&(o.kind==='bld'||o.kind==='core')&&!hit.has(o)&&objDist(z,o)<44){hit.add(o);damageObj(o,35);}}
      for(let i=0;i<24;i++){const a=i/24*6.283;addPart(z.x+Math.cos(a)*30,z.y-6+Math.sin(a)*14,Math.cos(a)*60,Math.sin(a)*30,'#c8c0b0',.4,2,0);}
      go('walk');z.sp=rnd(3,4.5);}}
  else if(z.st==='roar'){if(z.stT<.05){sfx('roar');shake(5);UI.banner('变异机长在嘶吼！','#ff6050');}
    if(z.stT>1){for(let i=0;i<3;i++){const a=Math.random()*6.283,fp=freeSpotNear(G.world,z.x+Math.cos(a)*80,z.y+Math.sin(a)*60);const r=makeZombie('runner',fp[0],fp[1],'seek');r.chaseCd=0;G.world.zombies.push(r);}go('walk');z.sp=rnd(3,4.5);}}
  z.vx=z.vy=0;
}
